import api from '@/lib/api'

// Everything under /admin. The server rejects these for anyone who is not an admin.

export const BATCHES = [
  { value: 'ROAD_TO_FIDE_RATED', label: 'Road to FIDE Rated Player' },
  { value: 'ROAD_TO_TITLED', label: 'Road to Titled Player' },
]
export const batchLabel = (value) => BATCHES.find((b) => b.value === value)?.label ?? value

const data = (promise) => promise.then((r) => r.data)

export const admin = {
  // Students and notes
  listStudents: (params) => data(api.get('/admin/students', { params })),
  createStudent: (body) => data(api.post('/admin/students', body)),
  updateStudent: (id, body) => data(api.patch(`/admin/students/${id}`, body)),
  resetStudentPassword: (id) => data(api.post(`/admin/students/${id}/reset-password`)),
  listNotes: (id) => data(api.get(`/admin/students/${id}/notes`)),
  addNote: (id, content) => data(api.post(`/admin/students/${id}/notes`, { content })),
  deleteNote: (noteId) => api.delete(`/admin/students/notes/${noteId}`),

  // Staff
  listAdmins: () => data(api.get('/admin/users')),
  createAdmin: (body) => data(api.post('/admin/users', body)),
  setAdminActive: (id, active) => data(api.patch(`/admin/users/${id}`, { active })),
  resetAdminPassword: (id) => data(api.post(`/admin/users/${id}/reset-password`)),

  // Classes and recordings
  listClasses: () => data(api.get('/admin/classes')),
  saveClass: (id, body) => data(id ? api.put(`/admin/classes/${id}`, body) : api.post('/admin/classes', body)),
  deleteClass: (id) => api.delete(`/admin/classes/${id}`),
  listRecordings: () => data(api.get('/admin/recordings')),
  saveRecording: (id, body) =>
    data(id ? api.put(`/admin/recordings/${id}`, body) : api.post('/admin/recordings', body)),
  deleteRecording: (id) => api.delete(`/admin/recordings/${id}`),

  // Assignments
  listAssignments: () => data(api.get('/admin/assignments')),
  createAssignment: (body) => data(api.post('/admin/assignments', body)),
  deleteAssignment: (id) => api.delete(`/admin/assignments/${id}`),
  assignmentProgress: (id) => data(api.get(`/admin/assignments/${id}/progress`)),

  // Puzzle bank
  searchPuzzles: (params) => data(api.get('/admin/puzzles', { params })),
  createPuzzle: (body) => data(api.post('/admin/puzzles', body)),
  deletePuzzle: (id) => api.delete(`/admin/puzzles/${id}`),
  importPuzzleCsv: (file) => {
    const form = new FormData()
    form.append('file', file)
    return data(api.post('/admin/puzzles/import/csv', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000,
    }))
  },
  importLichessPuzzles: (ids) => data(api.post('/admin/puzzles/import/lichess', { ids }, { timeout: 120000 })),

  // Tournaments
  createTournament: (body) => data(api.post('/admin/tournaments', body)),
  updateTournament: (id, body) => data(api.put(`/admin/tournaments/${id}`, body)),
  deleteTournament: (id) => api.delete(`/admin/tournaments/${id}`),
  startTournament: (id) => data(api.post(`/admin/tournaments/${id}/start`)),
  nextRound: (id) => data(api.post(`/admin/tournaments/${id}/next-round`)),
  setPairingResult: (pairingId, result) => api.put(`/admin/pairings/${pairingId}/result`, { result }),

  // Live games and fair play
  listGames: (status = 'FINISHED', limit = 50) => data(api.get('/admin/games', { params: { status, limit } })),
  fairPlayReport: (id) => data(api.get(`/admin/games/${id}/fair-play`)),
  saveReview: (id, body) => data(api.post(`/admin/games/${id}/fair-play-reviews`, body)),
  adjudicate: (id, result) => data(api.post(`/admin/games/${id}/adjudicate`, { result })),

  // Chat moderation
  deleteChatMessage: (id) => api.delete(`/admin/chat/messages/${id}`),
}
