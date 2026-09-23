import api from '@/lib/api'

// Tournaments (open to every batch) and the live games played in them.

export async function getTournaments() {
  return (await api.get('/tournaments')).data
}

export async function getTournament(id) {
  return (await api.get(`/tournaments/${id}`)).data
}

export async function register(id) {
  await api.post(`/tournaments/${id}/registration`)
}

export async function withdraw(id) {
  await api.delete(`/tournaments/${id}/registration`)
}

export async function getGame(id) {
  return (await api.get(`/games/${id}`)).data
}

/** ply = number of moves the client has seen, so the server can detect an out-of-date board. */
export async function playMove(id, uci, ply) {
  return (await api.post(`/games/${id}/moves`, { uci, ply })).data
}

export async function resign(id) {
  return (await api.post(`/games/${id}/resign`)).data
}

export async function offerOrAcceptDraw(id) {
  return (await api.post(`/games/${id}/draw`)).data
}

export async function declineDraw(id) {
  return (await api.delete(`/games/${id}/draw`)).data
}

export async function reportFairPlayEvent(id, type, durationMs) {
  await api.post(`/games/${id}/fair-play-events`, { type, durationMs })
}
