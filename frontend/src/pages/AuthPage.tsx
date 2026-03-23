import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { FlaskConical, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi } from '@/services/api'
import { useAuthStore } from '@/stores/authStore'
import { LoadingSpinner } from '@/components/ui'

export function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [showPass, setShowPass] = useState(false)
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const { register, handleSubmit, formState: { isSubmitting } } = useForm()

  const onSubmit = async (data: any) => {
    try {
      const res = mode === 'login'
        ? await authApi.login({ username: data.username, password: data.password })
        : await authApi.register({ username: data.username, email: data.email, password: data.password })
      setAuth(res.access_token, { username: res.username, email: res.email })
      toast.success(mode === 'login' ? 'Welcome back!' : 'Account created!')
      navigate('/')
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Authentication failed')
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-dark-900 grid-bg">
      <div className="w-full max-w-md animate-slide-up">
        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary-700">
            <FlaskConical size={26} className="text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-gradient">BiochemCalc</h1>
          <p className="mt-1 text-sm text-primary-600">Scientific Calculator Platform</p>
        </div>

        {/* Card */}
        <div className="card">
          {/* Mode toggle */}
          <div className="mb-6 flex rounded-lg border border-dark-600 p-1">
            {(['login', 'register'] as const).map(m => (
              <button key={m} onClick={() => setMode(m)}
                className={`flex-1 rounded-md py-2 text-sm font-semibold transition-all ${mode === m ? 'bg-primary-700 text-white' : 'text-primary-600 hover:text-primary-400'}`}>
                {m === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="label">Username</label>
              <input {...register('username', { required: true })} className="input-field" placeholder="biochemist42" autoComplete="username" />
            </div>
            {mode === 'register' && (
              <div>
                <label className="label">Email</label>
                <input {...register('email', { required: true })} type="email" className="input-field" placeholder="you@lab.edu" />
              </div>
            )}
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  {...register('password', { required: true, minLength: 8 })}
                  type={showPass ? 'text' : 'password'}
                  className="input-field pr-10"
                  placeholder={mode === 'register' ? 'At least 8 characters' : '••••••••'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
                <button type="button" onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-primary-700 hover:text-primary-500">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={isSubmitting} className="btn-primary w-full justify-center py-3">
              {isSubmitting ? <LoadingSpinner size={18} /> : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-xs text-primary-700">
              {mode === 'login' ? "Don't have an account?" : 'Already registered?'}{' '}
              <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')} className="text-primary-500 hover:text-primary-400 font-semibold">
                {mode === 'login' ? 'Register' : 'Sign In'}
              </button>
            </p>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-primary-800">
          Authentication is optional — all calculators work without an account
        </p>

        <div className="mt-4 text-center">
          <button onClick={() => navigate('/')} className="text-xs text-primary-700 hover:text-primary-500 transition-colors">
            ← Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  )
}
