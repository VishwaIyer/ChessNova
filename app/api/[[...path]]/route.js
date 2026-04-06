import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

// Health check endpoint
export async function GET(request) {
  const { pathname } = new URL(request.url)
  const path = pathname.replace('/api', '') || '/'

  if (path === '/' || path === '/health') {
    return NextResponse.json({
      status: 'ok',
      message: 'Chess Academy API',
      timestamp: new Date().toISOString()
    })
  }

  // Get current user (server-side)
  if (path === '/user') {
    try {
      const supabase = createServerClient()
      const { data: { user }, error } = await supabase.auth.getUser()
      
      if (error || !user) {
        return NextResponse.json({ user: null }, { status: 200 })
      }

      return NextResponse.json({ user })
    } catch (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
  }

  return NextResponse.json({ error: 'Not found' }, { status: 404 })
}

export async function POST(request) {
  const { pathname } = new URL(request.url)
  const path = pathname.replace('/api', '') || '/'

  // Placeholder for future endpoints
  return NextResponse.json({ error: 'Not found' }, { status: 404 })
}
