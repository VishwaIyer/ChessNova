import api from '@/lib/api'

// The signed-in student's own data. The server works out who "me" is from the sign-in token.

export async function getDashboard() {
  return (await api.get('/me/dashboard')).data
}

export async function getMyAssignments() {
  return (await api.get('/me/assignments')).data
}

export async function completeAssignmentItem(itemId) {
  await api.post(`/me/assignments/items/${itemId}/complete`)
}

/** area: OPENINGS | MIDDLEGAME | ENDGAME */
export async function getProgress(area) {
  return (await api.get(`/me/progress/${area}`)).data.data
}

export async function saveProgress(area, data) {
  return (await api.put(`/me/progress/${area}`, data)).data.data
}

/** The live game the student is playing right now, or null. */
export async function getActiveGame() {
  const response = await api.get('/me/games/active')
  return response.status === 204 ? null : response.data
}

export async function getRecentGames(limit = 20) {
  return (await api.get('/me/games', { params: { limit } })).data
}
