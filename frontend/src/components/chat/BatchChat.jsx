import { useEffect, useRef, useState } from 'react'
import { Loader2, Send, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getChatMessages, sendChatMessage } from '@/lib/classes'
import { errorMessage } from '@/lib/api'
import { useSubscription } from '@/lib/realtime'
import { useAuthStore } from '@/store/authStore'

/**
 * Live chat for one batch. Students always see their own batch (the server enforces this); admins pass
 * `batch` and can remove messages with `onDelete`.
 */
export default function BatchChat({ batch, onDelete, height = 'h-96' }) {
  const me = useAuthStore((s) => s.user)
  const [messages, setMessages] = useState(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const bottom = useRef(null)

  useEffect(() => {
    getChatMessages({ batch }).then(setMessages).catch((e) => setError(errorMessage(e)))
  }, [batch])

  const topic = me?.role === 'ADMIN' ? (batch ? `/topic/chat/${batch}` : null) : me?.student ? `/topic/chat/${me.student.batch}` : null
  useSubscription(topic, (event) => {
    setMessages((list) => {
      if (!list) return list
      if (event.type === 'DELETED') return list.map((m) => (m.id === event.message.id ? event.message : m))
      return list.some((m) => m.id === event.message.id) ? list : [...list, event.message]
    })
  })

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [messages])

  async function send(e) {
    e.preventDefault()
    const body = draft.trim()
    if (!body) return
    setSending(true)
    setError('')
    try {
      const message = await sendChatMessage(body, batch)
      setMessages((list) => (list?.some((m) => m.id === message.id) ? list : [...(list || []), message]))
      setDraft('')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex flex-col">
      <div className={`${height} overflow-y-auto space-y-3 pr-1`} aria-live="polite">
        {messages === null ? (
          <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading chat…</p>
        ) : messages.length === 0 ? (
          <p className="text-sm text-muted-foreground">No messages yet. Say hello!</p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`rounded-md p-2 ${m.senderRole === 'ADMIN' ? 'bg-primary/10 border border-primary/30' : 'bg-background'}`}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold">
                  {m.senderName}
                  {m.senderRole === 'ADMIN' && <span className="ml-2 text-xs text-primary">Coach</span>}
                </span>
                <span className="text-xs text-muted-foreground">
                  {new Date(m.createdAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              {m.deleted ? (
                <p className="text-sm italic text-muted-foreground">Message removed by a moderator</p>
              ) : (
                <p className="text-sm whitespace-pre-wrap break-words">{m.body}</p>
              )}
              {onDelete && !m.deleted && (
                <button type="button" onClick={() => onDelete(m.id)} className="mt-1 text-xs text-red-400 hover:underline flex items-center gap-1">
                  <Trash2 className="w-3 h-3" /> Remove
                </button>
              )}
            </div>
          ))
        )}
        <div ref={bottom} />
      </div>
      <form onSubmit={send} className="mt-3 flex gap-2">
        <Input value={draft} maxLength={1000} onChange={(e) => setDraft(e.target.value)} placeholder="Write a message…" aria-label="Message" />
        <Button type="submit" disabled={sending || !draft.trim()} aria-label="Send"><Send className="w-4 h-4" /></Button>
      </form>
      {error && <p className="text-sm text-red-400 mt-1">{error}</p>}
    </div>
  )
}
