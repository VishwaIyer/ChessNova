import api from '@/lib/api'

// Classes, recordings and chat for the student's own batch.

export async function getClasses() {
  return (await api.get('/classes')).data
}

export async function getRecordings() {
  return (await api.get('/classes/recordings')).data
}

/** Admins pass a batch; students always get their own. */
export async function getChatMessages({ batch, before, limit = 50 } = {}) {
  return (await api.get('/chat/messages', { params: { batch, before, limit } })).data
}

export async function sendChatMessage(body, batch) {
  return (await api.post('/chat/messages', { body, batch })).data
}
