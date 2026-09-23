import { Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
/** Fair play: shown instead of any engine-based tool while the student is playing a live game. */
export function EngineLocked({ game }) {
  return (
    <div className="max-w-lg mx-auto text-center py-16">
      <ShieldCheck className="w-12 h-12 mx-auto text-primary mb-4" />
      <h2 className="text-2xl font-bold mb-2">Analysis tools are paused</h2>
      <p className="text-muted-foreground mb-6">
        You have a live tournament game in progress. The computer engine is switched off until it finishes so
        every game is fair.
      </p>
      <Link to={`/games/${game.id}`} className="inline-block rounded bg-primary text-primary-foreground px-4 py-2 font-semibold">
        Back to your game
      </Link>
    </div>
  )
}
