import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return document.cookie.split('; ').map(cookie => {
            const [name, ...rest] = cookie.split('=')
            const value = rest.join('=')
            return { name: name.trim(), value: value ? decodeURIComponent(value) : '' }
          }).filter(cookie => cookie.name)
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            if (!name) return
            
            let cookieString = `${name}=${encodeURIComponent(value || '')}; path=${options?.path || '/'}; SameSite=${options?.sameSite || 'lax'}`
            
            if (options?.maxAge) {
              cookieString += `; max-age=${options.maxAge}`
            }
            if (options?.expires) {
              cookieString += `; expires=${options.expires.toUTCString()}`
            }
            if (options?.domain) {
              cookieString += `; domain=${options.domain}`
            }
            if (options?.secure) {
              cookieString += '; Secure'
            }
            
            document.cookie = cookieString
          })
        },
      },
    }
  )
}

