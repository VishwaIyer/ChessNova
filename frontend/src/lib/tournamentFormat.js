import { toLocalInput } from '@/lib/dates'

export const timeControl = (t) => `${Math.round(t.baseTimeSeconds / 60)}+${t.incrementSeconds}`
export const formatLabel = (f) => (f === 'ROUND_ROBIN' ? 'Round robin' : 'Swiss')
export const statusLabel = { UPCOMING: 'Upcoming', ONGOING: 'In progress', COMPLETED: 'Finished' }
export const batchShort = { ROAD_TO_FIDE_RATED: 'FIDE Rated', ROAD_TO_TITLED: 'Titled' }

export const emptyTournament = () => ({
  name: '', description: '', format: 'SWISS', totalRounds: 5, baseMinutes: 10, incrementSeconds: 5, startsAt: '', rated: true,
})

/** API tournament -> admin form fields. */
export function toForm(t) {
  return {
    name: t.name, description: t.description || '', format: t.format, totalRounds: t.totalRounds,
    baseMinutes: t.baseTimeSeconds / 60, incrementSeconds: t.incrementSeconds, startsAt: toLocalInput(t.startsAt), rated: t.rated,
  }
}
