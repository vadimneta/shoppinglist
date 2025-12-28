'use client'

import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Mail, Lock, UserPlus } from 'lucide-react'
import Link from 'next/link'
import toast from 'react-hot-toast'

export default function SignUpPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log('═══════════════════════════════════════════════════════')
    console.log('[SIGNUP] ========== FORM SUBMITTED ==========')
    console.log('[SIGNUP] Timestamp:', new Date().toISOString())
    console.log('═══════════════════════════════════════════════════════')
    
    setError(null)
    setLoading(true)

    try {
      console.log('[SIGNUP] Step 1: Starting validation')
      console.log('[SIGNUP] Email:', email)
      console.log('[SIGNUP] Password length:', password.length)
      console.log('[SIGNUP] Confirm password length:', confirmPassword.length)
      
      // Validate passwords match
      if (password !== confirmPassword) {
        const errorMessage = 'Passwords do not match'
        console.error('[SIGNUP] ❌ VALIDATION FAILED: Passwords do not match')
        setError(errorMessage)
        toast.error(errorMessage)
        setLoading(false)
        return
      }

      // Validate password length
      if (password.length < 6) {
        const errorMessage = 'Password must be at least 6 characters'
        console.error('[SIGNUP] ❌ VALIDATION FAILED: Password too short', { passwordLength: password.length })
        setError(errorMessage)
        toast.error(errorMessage)
        setLoading(false)
        return
      }

      console.log('[SIGNUP] ✅ Step 1: Validation passed')
      console.log('[SIGNUP] Step 2: Creating Supabase client')
      console.log('[SIGNUP] Environment variables:', {
        hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
        hasSupabaseKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ? 'present' : 'missing'
      })
      
      const supabase = createClient()
      console.log('[SIGNUP] ✅ Step 2: Supabase client created')
      
      console.log('[SIGNUP] Step 3: Calling supabase.auth.signUp()')
      
      // Get the current URL for email redirect
      // In client component, window is always available
      const emailRedirectTo = typeof window !== 'undefined' 
        ? `${window.location.origin}/auth/callback`
        : process.env.NEXT_PUBLIC_SITE_URL 
          ? `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`
          : 'http://localhost:3000/auth/callback' // Fallback for development
      
      console.log('[SIGNUP] SignUp params:', { 
        email, 
        passwordLength: password.length,
        emailRedirectTo 
      })
      
      const signUpOptions: { emailRedirectTo?: string } = {}
      if (emailRedirectTo) {
        signUpOptions.emailRedirectTo = emailRedirectTo
      }
      
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: signUpOptions,
      })

      console.log('[SIGNUP] Step 4: Analyzing signUp response')
      console.log('[SIGNUP] Response has data:', !!data)
      console.log('[SIGNUP] Response has error:', !!signUpError)
      
      if (data) {
        console.log('[SIGNUP] Response data.user exists:', !!data.user)
        console.log('[SIGNUP] Response data.session exists:', !!data.session)
        if (data.user) {
          console.log('[SIGNUP] User ID:', data.user.id)
          console.log('[SIGNUP] User email:', data.user.email)
          console.log('[SIGNUP] User email_confirmed_at:', data.user.email_confirmed_at)
        }
        if (data.session) {
          console.log('[SIGNUP] ✅ Session found in response!')
          console.log('[SIGNUP] Session access_token exists:', !!data.session.access_token)
          console.log('[SIGNUP] Session user ID:', data.session.user?.id)
        } else {
          console.log('[SIGNUP] ⚠️ No session in response (email confirmation may be required)')
        }
      }

      if (signUpError) {
        console.error('[SIGNUP] ❌ SIGNUP ERROR:', signUpError)
        console.error('[SIGNUP] Error message:', signUpError.message)
        console.error('[SIGNUP] Error status:', signUpError.status)
        console.error('[SIGNUP] Error name:', signUpError.name)
        console.error('[SIGNUP] Full error object:', JSON.stringify(signUpError, null, 2))
        
        const errorMessage = signUpError.message || 'Failed to create account. Please try again.'
        setError(errorMessage)
        toast.error(errorMessage)
        setLoading(false)
        return
      }

      console.log('[SIGNUP] ✅ Step 4: SignUp call successful (no errors)')
      
      // Check if we have a session in the response (this is the key!)
      if (data?.session) {
        console.log('[SIGNUP] Step 5: Session found in response - user is logged in!')
        console.log('[SIGNUP] Session user ID:', data.session.user?.id)
        console.log('[SIGNUP] Session expires at:', data.session.expires_at)
        
        // Verify user from session
        const sessionUser = data.session.user
        if (sessionUser) {
          console.log('[SIGNUP] ✅ User authenticated:', {
            id: sessionUser.id,
            email: sessionUser.email,
            email_confirmed_at: sessionUser.email_confirmed_at
          })
          
          // Signup successful and user is logged in
          console.log('[SIGNUP] ✅✅✅ SIGNUP SUCCESSFUL - USER LOGGED IN ✅✅✅')
          toast.success('Account created successfully!')
          setLoading(false)
          
          // No redirect - stay on page for debugging
          console.log('[SIGNUP] Staying on signup page (no redirect)')
          console.log('[SIGNUP] User can check console logs and navigate manually')
          return
        }
      }
      
      // No session in response - check if user was created (email confirmation required)
      console.log('[SIGNUP] Step 5: No session in response, checking if user was created')
      if (data?.user) {
        console.log('[SIGNUP] User was created but no session')
        console.log('[SIGNUP] User ID:', data.user.id)
        console.log('[SIGNUP] Email confirmed:', !!data.user.email_confirmed_at)
        
        // Try to get session one more time (in case cookies were set)
        console.log('[SIGNUP] Attempting to get session from storage...')
        const { data: { session: existingSession }, error: sessionError } = await supabase.auth.getSession()
        
        console.log('[SIGNUP] getSession() result:', {
          hasSession: !!existingSession,
          hasError: !!sessionError,
          sessionUserId: existingSession?.user?.id,
          error: sessionError ? { message: sessionError.message, status: sessionError.status } : null
        })
        
        // IMPORTANT: Only treat session as valid if it belongs to the newly created user
        if (existingSession && existingSession.user?.id === data.user.id) {
          console.log('[SIGNUP] ✅ Session found via getSession() and belongs to new user!')
          console.log('[SIGNUP] ✅✅✅ SIGNUP SUCCESSFUL - USER LOGGED IN ✅✅✅')
          toast.success('Account created successfully!')
          setLoading(false)
          
          // No redirect - stay on page for debugging
          console.log('[SIGNUP] Staying on signup page (no redirect)')
          console.log('[SIGNUP] User can check console logs and navigate manually')
          return
        } else if (existingSession) {
          console.log('[SIGNUP] ⚠️ Session found but belongs to different user')
          console.log('[SIGNUP] New user ID:', data.user.id)
          console.log('[SIGNUP] Session user ID:', existingSession.user?.id)
          console.log('[SIGNUP] This is an old session, ignoring it')
        }
        
        // User created but email confirmation required
        console.log('[SIGNUP] ⚠️ User created but email confirmation required')
        console.log('[SIGNUP] User needs to confirm email before logging in')
        
        // Verify that profile was created in database
        console.log('[SIGNUP] Step 6: Verifying profile was created in database')
        try {
          const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .select('id, email')
            .eq('id', data.user.id)
            .single()
          
          if (profileError) {
            console.error('[SIGNUP] ❌ Error checking profile:', profileError)
            console.error('[SIGNUP] Profile check error message:', profileError.message)
            console.error('[SIGNUP] Profile check error code:', profileError.code)
            
            // Profile might not exist yet - trigger might be delayed
            console.log('[SIGNUP] ⚠️ Profile not found immediately. This might be normal if trigger is delayed.')
          } else if (profileData) {
            console.log('[SIGNUP] ✅ Profile found in database!')
            console.log('[SIGNUP] Profile ID:', profileData.id)
            console.log('[SIGNUP] Profile email:', profileData.email)
          } else {
            console.log('[SIGNUP] ⚠️ Profile data is null')
          }
        } catch (profileCheckError) {
          console.error('[SIGNUP] ❌ Exception while checking profile:', profileCheckError)
        }
        
        const errorMessage = 'Account created! Please check your email to confirm your account before signing in.'
        setError(errorMessage)
        toast.success('Account created! Please check your email to confirm.')
        setLoading(false)
        // Don't redirect - stay on page so user can see the message and console logs
        console.log('[SIGNUP] Staying on signup page to show message (no redirect)')
        return
      } else {
        console.error('[SIGNUP] ❌ No user and no session - something went wrong')
        const errorMessage = 'Account creation failed. Please try again.'
        setError(errorMessage)
        toast.error(errorMessage)
        setLoading(false)
        return
      }
    } catch (err) {
      console.error('═══════════════════════════════════════════════════════')
      console.error('[SIGNUP] ❌❌❌ UNEXPECTED ERROR ❌❌❌')
      console.error('[SIGNUP] Error type:', err instanceof Error ? 'Error' : typeof err)
      console.error('[SIGNUP] Error message:', err instanceof Error ? err.message : 'Unknown error')
      console.error('[SIGNUP] Error stack:', err instanceof Error ? err.stack : 'No stack trace')
      console.error('[SIGNUP] Full error:', err)
      console.error('═══════════════════════════════════════════════════════')
      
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
          <p className="text-gray-600 dark:text-gray-400">Create your account</p>
        </div>

        <form onSubmit={handleSignUp} className="space-y-6">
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

          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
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
              'Creating account...'
            ) : (
              <>
                <UserPlus className="w-5 h-5" />
                Sign Up
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Already have an account?{' '}
            <Link href="/auth/login" className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

