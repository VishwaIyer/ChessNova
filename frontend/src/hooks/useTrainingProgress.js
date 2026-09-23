import { useCallback, useEffect, useRef, useState } from 'react'
import { getProgress, saveProgress } from '@/lib/dashboard'

/**
 * Trainer progress stored on the server (so it follows the student to any device).
 * area: 'OPENINGS' | 'MIDDLEGAME' | 'ENDGAME'. Changes are saved a moment after the last update.
 */
export function useTrainingProgress(area, { delayMs = 800 } = {}) {
  const [progress, setProgress] = useState({})
  const [loaded, setLoaded] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const timer = useRef(null)
  const latest = useRef({})

  useEffect(() => {
    let cancelled = false
    getProgress(area)
      .then((data) => {
        if (cancelled) return
        latest.current = data || {}
        setProgress(latest.current)
      })
      .catch(() => setSaveError('Your saved progress could not be loaded.'))
      .finally(() => !cancelled && setLoaded(true))
    return () => {
      cancelled = true
    }
  }, [area])

  const flush = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = null
    return saveProgress(area, latest.current)
      .then(() => setSaveError(null))
      .catch(() => setSaveError('Progress could not be saved. It will retry with your next answer.'))
  }, [area])

  // Save anything still pending when leaving the screen.
  useEffect(() => () => timer.current && flush(), [flush])

  const update = useCallback(
    (updater) => {
      setProgress((previous) => {
        const next = typeof updater === 'function' ? updater(previous) : updater
        latest.current = next
        return next
      })
      clearTimeout(timer.current)
      timer.current = setTimeout(flush, delayMs)
    },
    [flush, delayMs]
  )

  return { progress, update, loaded, saveError }
}
