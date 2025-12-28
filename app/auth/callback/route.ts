import { createClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'
import { type NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const next = requestUrl.searchParams.get('next') ?? '/dashboard'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error) {
      // Email confirmed successfully - redirect to dashboard
      return NextResponse.redirect(new URL(next, request.url))
    } else {
      console.error('[CALLBACK] Error exchanging code for session:', error)
      // Redirect to login with error message
      return NextResponse.redirect(new URL(`/auth/login?error=${encodeURIComponent(error.message)}`, request.url))
    }
  }

  // No code parameter - redirect to login
  return NextResponse.redirect(new URL('/auth/login', request.url))
}

