import { NextResponse } from 'next/server'

export async function GET(request, { params }) {
  const gameId = params.gameId
  
  if (!gameId || gameId.length !== 8) {
    return NextResponse.json({ error: 'Invalid game ID' }, { status: 400 })
  }
  
  try {
    // Fetch game from Lichess API
    const response = await fetch(`https://lichess.org/game/export/${gameId}?pgnInJson=true`, {
      headers: {
        'Accept': 'application/json'
      }
    })
    
    if (!response.ok) {
      throw new Error(`Lichess API error: ${response.status}`)
    }
    
    const data = await response.json()
    
    return NextResponse.json({
      id: data.id,
      pgn: data.pgn,
      players: data.players,
      opening: data.opening,
      winner: data.winner,
      status: data.status
    })
  } catch (error) {
    console.error('Lichess import error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
