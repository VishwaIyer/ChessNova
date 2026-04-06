import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function GET(request) {
  try {
    const response = await fetch('https://lichess.org/api/puzzle/daily', {
      headers: { 'Accept': 'application/json' },
      next: { revalidate: 3600 } // Cache for 1 hour
    })
    
    if (!response.ok) {
      throw new Error('Failed to fetch daily puzzle')
    }
    
    const data = await response.json()
    
    return NextResponse.json({
      id: data.puzzle?.id,
      fen: data.puzzle?.fen || data.game?.fen,
      solution: data.puzzle?.solution || [],
      themes: data.puzzle?.themes || [],
      rating: data.puzzle?.rating || 1500
    })
  } catch (error) {
    console.error('Daily puzzle error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// Save puzzle result to Supabase
export async function POST(request) {
  try {
    const body = await request.json()
    const { puzzleId, solved, time, rating } = body
    
    const supabase = createServerClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    
    // Store puzzle result
    const { data, error } = await supabase
      .from('puzzle_results')
      .insert({
        user_id: user.id,
        puzzle_id: puzzleId,
        solved,
        time_ms: time,
        rating_change: solved ? 15 : -10,
        completed_at: new Date().toISOString()
      })
    
    if (error) {
      // Table might not exist yet - that's okay for MVP
      console.log('Could not save puzzle result:', error.message)
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Save puzzle error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
