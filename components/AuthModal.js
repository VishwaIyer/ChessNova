'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase/client'
import { useChessStore } from '@/store/useChessStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Loader2 } from 'lucide-react'

export default function AuthModal({ isOpen, onClose }) {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  
  const setCurrentUser = useChessStore((state) => state.setCurrentUser)

  const handleAuth = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')

    try {
      if (isLogin) {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password
        })
        if (signInError) throw signInError
        setCurrentUser(data.user)
        onClose()
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password
        })
        if (signUpError) throw signUpError
        if (data.user && !data.session) {
          setMessage('Check your email to confirm your account!')
        } else {
          setCurrentUser(data.user)
          onClose()
        }
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-[#0d1117] border-[#30363d]">
        <DialogHeader>
          <DialogTitle className="text-[#f5f0e8] font-['Playfair_Display']">
            {isLogin ? 'Welcome Back' : 'Join Chess Academy'}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleAuth} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-[#f5f0e8]">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              required
              className="bg-[#161b22] border-[#30363d] text-[#f5f0e8] placeholder:text-[#8b949e]"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="password" className="text-[#f5f0e8]">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
              className="bg-[#161b22] border-[#30363d] text-[#f5f0e8] placeholder:text-[#8b949e]"
            />
          </div>

          {error && (
            <p className="text-red-400 text-sm">{error}</p>
          )}
          
          {message && (
            <p className="text-[#f0c040] text-sm">{message}</p>
          )}

          <Button 
            type="submit" 
            disabled={loading}
            className="w-full bg-[#f0c040] text-[#0d1117] hover:bg-[#d4a836] font-semibold"
          >
            {loading ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Please wait...</>
            ) : (
              isLogin ? 'Sign In' : 'Create Account'
            )}
          </Button>

          <p className="text-center text-[#8b949e] text-sm">
            {isLogin ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin)
                setError('')
                setMessage('')
              }}
              className="text-[#f0c040] hover:underline"
            >
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </form>
      </DialogContent>
    </Dialog>
  )
}
