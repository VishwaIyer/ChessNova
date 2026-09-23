import { useChessStore } from '@/store/useChessStore'

/** The live tournament game in progress, if any; engine tools stay locked while it is set. */
export function useActiveLiveGame() {
  return useChessStore((s) => s.activeGame)
}
