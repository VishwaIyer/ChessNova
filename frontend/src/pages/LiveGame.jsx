import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Chess } from 'chess.js'
import { AlertTriangle, Flag, Handshake, Loader2, ShieldCheck, Trophy, WifiOff } from 'lucide-react'
import ChessBoard from '@/components/board/ChessBoard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorState, Loading } from '@/components/common/States'
import { declineDraw, getGame, offerOrAcceptDraw, playMove, reportFairPlayEvent, resign } from '@/lib/tournaments'
import { errorCode, errorMessage } from '@/lib/api'
import { onConnectionChange, useSubscription } from '@/lib/realtime'
import { formatClock, remainingTimes, TERMINATION_TEXT } from '@/lib/chess/clock'
import { useAuthStore } from '@/store/authStore'
import { useChessStore } from '@/store/useChessStore'

/**
 * A live tournament game. The server owns the position and the clocks; this screen shows them, sends
 * moves, and pushes fair-play signals (leaving the tab, opening a second tab).
 */
export default function LiveGame() {
  const { id } = useParams()
  const me = useAuthStore((s) => s.user)
  const setActiveGame = useChessStore((s) => s.setActiveGame)
  const [game, setGame] = useState(null)
  const [receivedAt, setReceivedAt] = useState(0)
  const [pendingFen, setPendingFen] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [connected, setConnected] = useState(true)
  const [secondTab, setSecondTab] = useState(false)
  const [confirmResign, setConfirmResign] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  const accept = useCallback((state) => {
    setGame((current) => {
      // Ignore stale pushes that arrive after a newer response.
      if (current && current.status === 'FINISHED' && state.status !== 'FINISHED') return current
      if (current && state.moves.length < current.moves.length) return current
      return state
    })
    setReceivedAt(Date.now())
    setPendingFen(null)
  }, [])

  const load = useCallback(() => {
    getGame(id).then(accept).catch((e) => setError(errorMessage(e)))
  }, [id, accept])

  useEffect(() => {
    load()
  }, [load])

  useSubscription(`/topic/games/${id}`, accept)

  // Reload after the connection comes back, and every 15 s as a safety net while the game is on.
  useEffect(() => onConnectionChange((up) => {
    setConnected(up)
    if (up) load()
  }), [load])
  useEffect(() => {
    if (game?.status !== 'ACTIVE') return undefined
    const t = setInterval(load, 15000)
    return () => clearInterval(t)
  }, [game?.status, load])

  // Smooth clock display.
  useEffect(() => {
    if (game?.status !== 'ACTIVE') return undefined
    const t = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(t)
  }, [game?.status])

  const myColor = game && me?.student
    ? game.white.studentId === me.student.id ? 'white' : game.black.studentId === me.student.id ? 'black' : null
    : null
  const playing = Boolean(myColor && game?.status === 'ACTIVE')

  // When the game ends, unlock the engine tools.
  useEffect(() => {
    if (game?.status === 'FINISHED') setActiveGame(null)
  }, [game?.status, setActiveGame])

  useFairPlay(id, playing, setSecondTab)

  if (error) return <ErrorState message={error} onRetry={() => { setError(''); load() }} />
  if (!game) return <Loading label="Loading game…" />

  const clocks = remainingTimes(game, receivedAt, now)
  const orientation = myColor || 'white'
  const top = orientation === 'white' ? 'black' : 'white'
  const lastUci = game.moves[game.moves.length - 1]
  const myTurn = playing && game.turn === myColor.toUpperCase()
  const opponentColor = myColor === 'white' ? 'BLACK' : 'WHITE'

  async function handleMove({ from, to, promotion }) {
    if (!myTurn || pendingFen) return false
    const chess = new Chess(game.fen)
    try {
      chess.move({ from, to, promotion })
    } catch {
      return false
    }
    setPendingFen(chess.fen()) // show it straight away; the server confirms or rejects
    setNotice('')
    try {
      accept(await playMove(id, from + to + (promotion || ''), game.moves.length))
    } catch (e) {
      setPendingFen(null)
      if (errorCode(e) === 'OUT_OF_SYNC' || errorCode(e) === 'GAME_OVER') load()
      setNotice(errorMessage(e))
    }
    return true
  }

  async function run(action) {
    setNotice('')
    try {
      accept(await action(id))
    } catch (e) {
      setNotice(errorMessage(e))
    }
  }

  const player = (color) => {
    const p = game[color]
    const upper = color.toUpperCase()
    const active = game.status === 'ACTIVE' && game.turn === upper
    const ms = clocks[color]
    return (
      <div className={`flex items-center justify-between rounded-lg px-4 py-2 ${active ? 'bg-card border border-primary' : 'bg-card border border-transparent'}`}>
        <span className="font-medium truncate">{p.name} <span className="text-muted-foreground text-sm">({p.rating})</span></span>
        <span className={`font-mono text-2xl tabular-nums px-3 rounded ${active ? (ms < 20000 ? 'bg-red-600 text-white' : 'bg-primary text-primary-foreground') : ''}`}>
          {formatClock(ms)}
        </span>
      </div>
    )
  }

  const resultText = game.result === 'DRAW' ? 'Draw' : game.result === 'WHITE_WIN' ? `${game.white.name} won` : `${game.black.name} won`
  const iWon = (game.result === 'WHITE_WIN' && myColor === 'white') || (game.result === 'BLACK_WIN' && myColor === 'black')

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,600px)_1fr] items-start">
      <div className="space-y-2 w-full max-w-[600px] mx-auto">
        {player(top)}
        <ChessBoard id="live-board" fen={pendingFen || game.fen} orientation={orientation}
          movable={myTurn && !pendingFen ? myColor : null} onMove={handleMove}
          lastMove={lastUci ? [lastUci.slice(0, 2), lastUci.slice(2, 4)] : null} />
        {player(orientation)}
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              {game.tournamentName ? <Link to={`/tournaments/${game.tournamentId}`} className="hover:underline">{game.tournamentName}</Link> : 'Live game'}
              {game.round && <span className="text-muted-foreground font-normal"> · round {game.round}</span>}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {Math.round(game.baseTimeMs / 60000)}+{Math.round(game.incrementMs / 1000)} · {game.rated ? 'rated' : 'unrated'}
              {!myColor && ' · you are watching'}
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {!connected && <p className="text-sm text-yellow-400 flex items-center gap-2"><WifiOff className="w-4 h-4" /> Reconnecting… your clock keeps running on the server.</p>}
            {secondTab && <p className="text-sm text-yellow-400 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> This game is also open in another tab.</p>}

            {game.status === 'FINISHED' ? (
              <div className={`rounded p-4 ${myColor ? (game.result === 'DRAW' ? 'bg-secondary' : iWon ? 'bg-green-900/40' : 'bg-red-900/40') : 'bg-secondary'}`} role="status">
                <p className="text-xl font-bold flex items-center gap-2"><Trophy className="w-5 h-5" /> {resultText}</p>
                <p className="text-sm text-muted-foreground">{TERMINATION_TEXT[game.termination] ?? ''}</p>
              </div>
            ) : myColor ? (
              <>
                <p className="font-medium">{myTurn ? 'Your move' : "Opponent's move"}</p>
                {game.drawOfferBy === opponentColor && (
                  <div className="rounded border border-primary p-3 flex flex-wrap items-center justify-between gap-2">
                    <span>Your opponent offers a draw.</span>
                    <span className="flex gap-2">
                      <Button size="sm" onClick={() => run(offerOrAcceptDraw)}>Accept</Button>
                      <Button size="sm" variant="outline" onClick={() => run(declineDraw)}>Decline</Button>
                    </span>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" disabled={game.drawOfferBy === myColor.toUpperCase()} onClick={() => run(offerOrAcceptDraw)}>
                    <Handshake className="w-4 h-4 mr-2" />{game.drawOfferBy === myColor.toUpperCase() ? 'Draw offered' : 'Offer draw'}
                  </Button>
                  {confirmResign ? (
                    <>
                      <Button variant="destructive" onClick={() => { setConfirmResign(false); run(resign) }}>Confirm resign</Button>
                      <Button variant="ghost" onClick={() => setConfirmResign(false)}>Cancel</Button>
                    </>
                  ) : (
                    <Button variant="outline" className="text-red-400 border-red-500/50" onClick={() => setConfirmResign(true)}>
                      <Flag className="w-4 h-4 mr-2" /> Resign
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <p className="text-muted-foreground">Game in progress.</p>
            )}
            {pendingFen && <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Sending move…</p>}
            {notice && <p className="text-sm text-red-400" role="alert">{notice}</p>}
            {playing && (
              <p className="text-xs text-muted-foreground flex items-start gap-2 border-t border-border pt-3">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                Fair play: engines, books and outside help are not allowed. Leaving this tab during the game is recorded
                for the arbiter, and ChessNova's analysis tools are paused until the game ends.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-lg">Moves</CardTitle></CardHeader>
          <CardContent>
            {game.sanMoves.length === 0 ? <p className="text-sm text-muted-foreground">No moves yet — white's clock is running.</p> : (
              <ol className="grid grid-cols-[2.5rem_1fr_1fr] gap-1 text-sm font-mono max-h-80 overflow-y-auto">
                {Array.from({ length: Math.ceil(game.sanMoves.length / 2) }, (_, row) => (
                  <li key={row} className="contents">
                    <span className="text-muted-foreground">{row + 1}.</span>
                    <span>{game.sanMoves[2 * row]}</span>
                    <span>{game.sanMoves[2 * row + 1] || ''}</span>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

/** Reports when the player leaves the game tab, and detects the game being open in two tabs. */
function useFairPlay(gameId, active, setSecondTab) {
  const awaySince = useRef(null)
  useEffect(() => {
    if (!active) return undefined
    const leave = () => {
      if (awaySince.current == null) awaySince.current = Date.now()
    }
    const back = () => {
      if (awaySince.current == null) return
      const duration = Date.now() - awaySince.current
      awaySince.current = null
      if (duration >= 1000) reportFairPlayEvent(gameId, 'FOCUS_LOST', duration).catch(() => {})
    }
    const onVisibility = () => (document.hidden ? leave() : back())
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', leave)
    window.addEventListener('focus', back)

    let channel = null
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel(`chessnova-game-${gameId}`)
      channel.onmessage = (event) => {
        if (event.data === 'hello') channel.postMessage('here')
        if (event.data === 'here' || event.data === 'hello') {
          setSecondTab(true)
          reportFairPlayEvent(gameId, 'SECOND_TAB').catch(() => {})
        }
      }
      channel.postMessage('hello')
    }
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', leave)
      window.removeEventListener('focus', back)
      channel?.close()
    }
  }, [gameId, active, setSecondTab])
}
