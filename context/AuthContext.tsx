'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'

export interface User {
  employeeId: number
  username: string
  userType: string  // P, V, A, H, T, S
  userTypeLabel: string
  firstName: string
  lastName: string
  role: string
}

interface AuthContextType {
  user: User | null
  token: string | null
  loading: boolean
  login: (username: string, password: string) => Promise<{ error?: string }>
  logout: () => void
  isAdmin: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const saved = localStorage.getItem('auth_token')
    if (saved) {
      fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${saved}` },
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.employeeId) {
            setToken(saved)
            const savedUser = localStorage.getItem('auth_user')
            if (savedUser) setUser(JSON.parse(savedUser))
          } else {
            localStorage.removeItem('auth_token')
            localStorage.removeItem('auth_user')
          }
        })
        .catch(() => {
          localStorage.removeItem('auth_token')
          localStorage.removeItem('auth_user')
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const login = async (username: string, password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json()
      if (!res.ok) return { error: data.error ?? 'Нэвтрэхэд алдаа гарлаа' }
      setToken(data.token)
      setUser(data.user)
      localStorage.setItem('auth_token', data.token)
      localStorage.setItem('auth_user', JSON.stringify(data.user))
      return {}
    } catch {
      return { error: 'Серверт холбогдох боломжгүй байна' }
    }
  }

  const logout = () => {
    setToken(null)
    setUser(null)
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_user')
    window.location.href = '/login'
  }

  // P=Principal, V=VP, A=Accountant, H=HR — all have elevated access
  const isAdmin = ['P', 'V', 'A', 'H', 'PM', 'HM'].includes(user?.userType ?? '')

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, isAdmin }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be inside AuthProvider')
  return ctx
}
