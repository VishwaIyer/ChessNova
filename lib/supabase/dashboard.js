// Supabase helper functions for Student Dashboard
import { supabase } from '@/lib/supabase/client'

export async function getStudentProfile(userId) {
  const { data, error } = await supabase
    .from('student_profiles')
    .select('*')
    .eq('user_id', userId)
    .single()
  
  if (error) throw error
  return data
}

export async function getRatingHistory(studentId, days = 30) {
  
  const startDate = new Date()
  startDate.setDate(startDate.getDate() - days)
  
  const { data, error } = await supabase
    .from('rating_history')
    .select('rating, recorded_at')
    .eq('student_id', studentId)
    .gte('recorded_at', startDate.toISOString())
    .order('recorded_at', { ascending: true })
  
  if (error) throw error
  return data || []
}

export async function getPuzzleAccuracy(studentId) {
  
  const { data, error } = await supabase
    .from('puzzle_accuracy')
    .select('id, theme, correct_count, total_count, updated_at')
    .eq('student_id', studentId)
    .limit(100)
  
  if (error) throw error
  return data || []
}

export async function getRecentGames(studentId, limit = 10) {
  
  const { data, error } = await supabase
    .from('games')
    .select('*')
    .eq('student_id', studentId)
    .order('played_at', { ascending: false })
    .limit(limit)
  
  if (error) throw error
  return data || []
}

export async function getCoachNotes(studentId) {
  
  const { data, error } = await supabase
    .from('coach_notes')
    .select('*, coach:coach_id(email)')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })
  
  if (error) throw error
  return data || []
}

export async function getStudentAchievements(studentId) {
  
  const { data, error } = await supabase
    .from('student_achievements')
    .select('*, achievement:achievement_id(*)')
    .eq('student_id', studentId)
    .order('earned_at', { ascending: false })
  
  if (error) throw error
  return data || []
}

export async function getAllAchievements() {
  
  const { data, error } = await supabase
    .from('achievements')
    .select('id, badge_name, badge_icon, badge_description')
    .order('badge_name')
    .limit(100)
  
  if (error) throw error
  return data || []
}
