import { Client } from '@stomp/stompjs'
import { useEffect, useRef } from 'react'
import { useAuthStore } from '@/store/authStore'

/**
 * One shared WebSocket (STOMP) connection for live games, chat and tournament updates. It connects on
 * first use with the current sign-in token and reconnects automatically after network drops, re-creating
 * every active subscription.
 */
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws'

let client = null
let clientToken = null
const subscriptions = new Map() // key -> { destination, handler, sub }
const connectionListeners = new Set()
let nextKey = 1

function ensureClient() {
  const token = useAuthStore.getState().token
  if (!token) return null
  if (client && clientToken === token) return client
  disconnectRealtime()
  clientToken = token
  client = new Client({
    brokerURL: WS_URL,
    connectHeaders: { Authorization: `Bearer ${token}` },
    reconnectDelay: 3000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    onConnect: () => {
      for (const entry of subscriptions.values()) {
        entry.sub = client.subscribe(entry.destination, (message) => entry.handler(JSON.parse(message.body)))
      }
      connectionListeners.forEach((listener) => listener(true))
    },
    onWebSocketClose: () => connectionListeners.forEach((listener) => listener(false)),
  })
  client.activate()
  return client
}

export function subscribe(destination, handler) {
  const key = nextKey++
  const entry = { destination, handler, sub: null }
  subscriptions.set(key, entry)
  const c = ensureClient()
  if (c?.connected) {
    entry.sub = c.subscribe(destination, (message) => handler(JSON.parse(message.body)))
  }
  return () => {
    entry.sub?.unsubscribe()
    subscriptions.delete(key)
  }
}

export function onConnectionChange(listener) {
  connectionListeners.add(listener)
  return () => connectionListeners.delete(listener)
}

export function disconnectRealtime() {
  if (client) {
    client.deactivate()
    client = null
    clientToken = null
  }
}

/** Subscribe to a STOMP destination for as long as the component is mounted. */
export function useSubscription(destination, handler) {
  const handlerRef = useRef(handler)
  useEffect(() => {
    handlerRef.current = handler
  })
  useEffect(() => {
    if (!destination) return undefined
    return subscribe(destination, (payload) => handlerRef.current(payload))
  }, [destination])
}
