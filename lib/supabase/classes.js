// Supabase helper functions for Class Hub
import { supabase } from '@/lib/supabase/client'

export async function getUpcomingClasses(limit = 10) {
  
  const now = new Date().toISOString()
  
  const { data, error } = await supabase
    .from('class_schedule')
    .select('*')
    .gte('scheduled_at', now)
    .order('scheduled_at', { ascending: true })
    .limit(limit)
  
  if (error) throw error
  return data || []
}

export async function getAllClassSessions() {
  
  
  const { data, error } = await supabase
    .from('class_schedule')
    .select('id, title, scheduled_at, zoom_link, duration_minutes')
    .order('scheduled_at', { ascending: true })
    .limit(100)
  
  if (error) throw error
  return data || []
}

export async function getClassRecordings() {
  
  
  const { data, error } = await supabase
    .from('class_recordings')
    .select('id, title, video_url, thumbnail_url, duration, recorded_at')
    .order('recorded_at', { ascending: false })
    .limit(50)
  
  if (error) throw error
  return data || []
}

export async function getHomework(studentId) {
  
  
  const { data, error } = await supabase
    .from('homework')
    .select(`
      *,
      submission:homework_submissions(
        student_id,
        completed_at
      )
    `)
    .order('due_date', { ascending: true })
  
  if (error) throw error
  
  // Filter submissions for current student
  return (data || []).map(hw => ({
    ...hw,
    isCompleted: hw.submission?.some(s => s.student_id === studentId && s.completed_at)
  }))
}

export async function markHomeworkComplete(homeworkId, studentId) {
  
  
  const { error } = await supabase
    .from('homework_submissions')
    .upsert({
      homework_id: homeworkId,
      student_id: studentId,
      completed_at: new Date().toISOString()
    })
  
  if (error) throw error
}

export async function getChatMessages(limit = 100) {
  
  
  const { data, error } = await supabase
    .from('chat_messages')
    .select('id, student_id, student_name, message, sent_at')
    .order('sent_at', { ascending: true })
    .limit(limit)
  
  if (error) throw error
  return data || []
}

export async function sendChatMessage(studentId, studentName, message) {
  
  
  const { error } = await supabase
    .from('chat_messages')
    .insert({
      student_id: studentId,
      student_name: studentName,
      message
    })
  
  if (error) throw error
}

export function subscribeToChatMessages(callback) {
  
  
  const channel = supabase
    .channel('chat_messages')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages'
      },
      callback
    )
    .subscribe()
  
  return channel
}
