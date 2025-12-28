'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Mail, Lock, LogIn } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    console.log('[LOGIN] 🔄 LoginPage component mounted')
    console.log('[LOGIN] Environment check:', {
      hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      hasSupabaseKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    })
  }, [])

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (!email.trim() || !password) {
      const errorMessage = 'Please fill in all fields'
      setError(errorMessage)
      toast.error(errorMessage)
      return
    }
    
    console.log('[LOGIN] 🚀 Form submitted')
    console.log('[LOGIN] Email:', email.trim())
    console.log('[LOGIN] Password length:', password.length)
    
    setError(null)
    setLoading(true)

    try {
      console.log('[LOGIN] Step 1: Creating Supabase client')
      const supabase = createClient()
      console.log('[LOGIN] Step 2: Supabase client created', {
        url: process.env.NEXT_PUBLIC_SUPABASE_URL ? 'present' : 'missing',
        key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'present' : 'missing'
      })
      
      console.log('[LOGIN] Step 3: Calling signInWithPassword...')
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      console.log('[LOGIN] Step 4: signInWithPassword completed')
      console.log('[LOGIN] Has data:', !!data)
      console.log('[LOGIN] Has error:', !!signInError)
      console.log('[LOGIN] Has session:', !!data?.session)

      if (signInError) {
        console.error('[LOGIN] ❌ SignIn Error:', signInError)
        console.error('[LOGIN] Error message:', signInError.message)
        console.error('[LOGIN] Error status:', signInError.status)
        setError(signInError.message)
        toast.error(signInError.message)
        setLoading(false)
        return
      }

      if (!data?.session) {
        console.error('[LOGIN] ❌ No session in response')
        const errorMessage = 'Session not established. Please try again.'
        setError(errorMessage)
        toast.error(errorMessage)
        setLoading(false)
        return
      }

      console.log('[LOGIN] ✅ Step 5: Session received')
      console.log('[LOGIN] User ID:', data.session.user?.id)
      console.log('[LOGIN] User email:', data.session.user?.email)
      console.log('[LOGIN] Access token exists:', !!data.session.access_token)
      
      // TEMPORARILY COMMENTED OUT: Verify session is stored
      // const { data: { session: storedSession } } = await supabase.auth.getSession()
      // console.log('[LOGIN] Step 6: Stored session check:', !!storedSession)
      // 
      // if (!storedSession) {
      //   console.warn('[LOGIN] ⚠️ Session not stored yet, waiting...')
      //   await new Promise(resolve => setTimeout(resolve, 300))
      //   const { data: { session: retrySession } } = await supabase.auth.getSession()
      //   console.log('[LOGIN] Step 6b: Retry session check:', !!retrySession)
      // } else {
      //   console.log('[LOGIN] ✅ Session stored successfully')
      // }
      
      toast.success('Successfully signed in!')
      
      // Wait a bit to ensure cookies are persisted
      await new Promise(resolve => setTimeout(resolve, 300))
      
      console.log('[LOGIN] Step 7: Redirecting to /dashboard')
      console.log('[LOGIN] Using router.push (no page refresh)')
      //router.push('/dashboard')
      window.location.assign('/dashboard')
    } catch (err) {
      console.error('[LOGIN] ❌❌❌ EXCEPTION:', err)
      console.error('[LOGIN] Exception type:', typeof err)
      console.error('[LOGIN] Exception string:', String(err))
      if (err instanceof Error) {
        console.error('[LOGIN] Exception stack:', err.stack)
      }
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred'
      setError(errorMessage)
      toast.error(errorMessage)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 px-4">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Shopping List
          </h1>
          <p className="text-gray-600 dark:text-gray-400">Sign in to your account</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-700 dark:text-white outline-none transition"
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-700 dark:text-white outline-none transition"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              'Signing in...'
            ) : (
              <>
                <LogIn className="w-5 h-5" />
                Sign In
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Don't have an account?{' '}
            <Link href="/auth/signup" className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

