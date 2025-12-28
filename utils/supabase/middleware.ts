import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  console.log('--- MIDDLEWARE CHECK ---');
  console.log('Path:', request.nextUrl.pathname);
  console.log('All Cookies:', request.cookies.getAll().map(c => c.name));
  
  const pathname = request.nextUrl.pathname
  console.log('[MIDDLEWARE] Checking path:', pathname)

  let response = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          // Manual loop to get all cookies from request
          const cookies: { name: string; value: string }[] = []
          request.cookies.getAll().forEach((cookie) => {
            cookies.push({ name: cookie.name, value: cookie.value })
          })
          return cookies
        },
        setAll(cookiesToSet: { name: string; value: string; options?: any }[]) {
          // Manual loop to set cookies one by one, avoiding setAll batch operations
          cookiesToSet.forEach(({ name, value, options }) => {
            try {
              if (name) {
                response.cookies.set(name, value, options)
              }
            } catch (error) {
              console.error('[MIDDLEWARE] Error setting cookie:', name, error)
            }
          })
        },
      },
    }
  )

  const { data: { user }, error } = await supabase.auth.getUser();
  console.log('User found:', !!user);
  if (error) console.log('Auth Error:', error.message);

  // Allow /auth/callback to proceed (for email confirmation)
  const isCallbackRoute = pathname === '/auth/callback'

  // If user exists and path starts with /auth (but not callback), redirect to /dashboard
  if (user && pathname.startsWith('/auth') && !isCallbackRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    const redirectResponse = NextResponse.redirect(url)
    // Manual loop to preserve cookies from the response
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value)
    })
    return redirectResponse
  }

  // If user is null and path starts with /dashboard, redirect to /auth/login
  if (!user && pathname.startsWith('/dashboard')) {
    console.log('[MIDDLEWARE] REDIRECTING TO LOGIN DUE TO NO USER')
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    const redirectResponse = NextResponse.redirect(url)
    // Manual loop to preserve cookies from the response
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value)
    })
    return redirectResponse
  }

  return response
}
