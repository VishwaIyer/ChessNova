// Supabase helper functions for Tournaments
import { supabase } from '@/lib/supabase/client'

export async function getTournaments(status = null) {
  
  
  let query = supabase
    .from('tournaments')
    .select('id, name, format, status, start_date, rounds, current_round, registrations:tournament_registrations(count)')
  
  if (status) {
    query = query.eq('status', status)
  }
  
  const { data, error } = await query
    .order('start_date', { ascending: false })
    .limit(50)
  
  if (error) throw error
  return data || []
}

export async function getTournamentDetails(tournamentId) {
  
  
  const { data, error } = await supabase
    .from('tournaments')
    .select('*')
    .eq('id', tournamentId)
    .single()
  
  if (error) throw error
  return data
}

export async function registerForTournament(tournamentId, studentId) {
  
  
  const { error } = await supabase
    .from('tournament_registrations')
    .insert({
      tournament_id: tournamentId,
      student_id: studentId
    })
  
  if (error) throw error
}

export async function withdrawFromTournament(tournamentId, studentId) {
  
  
  const { error } = await supabase
    .from('tournament_registrations')
    .delete()
    .eq('tournament_id', tournamentId)
    .eq('student_id', studentId)
  
  if (error) throw error
}

export async function isStudentRegistered(tournamentId, studentId) {
  
  
  const { data, error } = await supabase
    .from('tournament_registrations')
    .select('id')
    .eq('tournament_id', tournamentId)
    .eq('student_id', studentId)
    .single()
  
  return !!data
}

export async function getTournamentPairings(tournamentId, round = null) {
  
  
  let query = supabase
    .from('tournament_pairings')
    .select(`
      *,
      white:white_player_id(id, user_id),
      black:black_player_id(id, user_id)
    `)
    .eq('tournament_id', tournamentId)
  
  if (round !== null) {
    query = query.eq('round', round)
  }
  
  const { data, error } = await query.order('board_number')
  
  if (error) throw error
  return data || []
}

export async function getTournamentStandings(tournamentId) {
  
  
  const { data, error } = await supabase
    .from('tournament_standings')
    .select('id, student_id, points, buchholz_score, games_played, student:student_id(id, user_id)')
    .eq('tournament_id', tournamentId)
    .order('points', { ascending: false })
    .order('buchholz_score', { ascending: false })
    .limit(100)
  
  if (error) throw error
  return data || []
}

export async function updatePairingResult(pairingId, result) {
  
  
  const { error } = await supabase
    .from('tournament_pairings')
    .update({ result })
    .eq('id', pairingId)
  
  if (error) throw error
}

// Basic Swiss pairing algorithm
export async function generateSwissPairings(tournamentId, round) {
  
  
  // Get current standings
  const standings = await getTournamentStandings(tournamentId)
  
  // Sort by points (desc), then by Buchholz (desc)
  const sortedPlayers = standings.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points
    return b.buchholz_score - a.buchholz_score
  })
  
  // Simple pairing: pair adjacent players in standings
  const pairings = []
  for (let i = 0; i < sortedPlayers.length - 1; i += 2) {
    pairings.push({
      tournament_id: tournamentId,
      round,
      board_number: Math.floor(i / 2) + 1,
      white_player_id: sortedPlayers[i].student_id,
      black_player_id: sortedPlayers[i + 1].student_id
    })
  }
  
  // Insert pairings
  const { error } = await supabase
    .from('tournament_pairings')
    .insert(pairings)
  
  if (error) throw error
  return pairings
}

// Round Robin pairing generator
export async function generateRoundRobinPairings(tournamentId, players) {
  
  const n = players.length
  const rounds = n % 2 === 0 ? n - 1 : n
  
  const allPairings = []
  
  for (let round = 1; round <= rounds; round++) {
    const roundPairings = []
    
    for (let i = 0; i < Math.floor(n / 2); i++) {
      const white = players[i]
      const black = players[n - 1 - i]
      
      if (white && black) {
        roundPairings.push({
          tournament_id: tournamentId,
          round,
          board_number: i + 1,
          white_player_id: round % 2 === 0 ? black.student_id : white.student_id,
          black_player_id: round % 2 === 0 ? white.student_id : black.student_id
        })
      }
    }
    
    allPairings.push(...roundPairings)
    
    // Rotate players (keep first player fixed)
    if (n > 2) {
      players.splice(1, 0, players.pop())
    }
  }
  
  // Insert all pairings
  const { error } = await supabase
    .from('tournament_pairings')
    .insert(allPairings)
  
  if (error) throw error
  return allPairings
}
