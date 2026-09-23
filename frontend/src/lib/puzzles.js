import api from '@/lib/api'

export async function getNextPuzzle(theme) {
  return (await api.get('/puzzles/next', { params: theme ? { theme } : {} })).data
}

export async function getPuzzle(id) {
  return (await api.get(`/puzzles/${id}`)).data
}

/** moves = only the student's own moves; the server checks them against the solution. */
export async function submitAttempt(id, { moves, timeMs, assignmentItemId }) {
  return (await api.post(`/puzzles/${id}/attempts`, { moves, timeMs, assignmentItemId })).data
}
