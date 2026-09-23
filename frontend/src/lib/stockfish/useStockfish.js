import { useCallback, useEffect, useRef, useState } from 'react'

export const ENGINE_URL = '/engine/stockfish.js'

/**
 * Starts a Stockfish engine in a background thread (Web Worker) for as long as the component is mounted.
 * The engine is served by our own site (see scripts/copy-engine.mjs). It speaks UCI: we send text
 * commands with `send` and receive text lines through `listen`.
 */
export function useStockfish() {
  const workerRef = useRef(null)
  const listenersRef = useRef(new Set())
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let worker
    try {
      worker = new Worker(ENGINE_URL)
    } catch {
      // Browsers without Web Workers: report once; the effect does not re-run.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setError('The chess engine could not be started in this browser.')
      return undefined
    }
    workerRef.current = worker
    worker.onmessage = (event) => {
      const line = typeof event.data === 'string' ? event.data : String(event.data)
      if (line === 'uciok') worker.postMessage('isready')
      if (line === 'readyok') setReady(true)
      listenersRef.current.forEach((listener) => listener(line))
    }
    worker.onerror = () => setError('The chess engine could not be loaded.')
    worker.postMessage('uci')
    return () => {
      worker.postMessage('quit')
      worker.terminate()
      workerRef.current = null
      setReady(false)
    }
  }, [])

  const send = useCallback((command) => {
    workerRef.current?.postMessage(command)
  }, [])

  const listen = useCallback((listener) => {
    listenersRef.current.add(listener)
    return () => listenersRef.current.delete(listener)
  }, [])

  return { ready, error, send, listen }
}
