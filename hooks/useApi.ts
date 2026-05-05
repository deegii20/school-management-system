import { useAuth } from '@/context/AuthContext'
import { useCallback } from 'react'

export function useApi() {
  const { token, logout } = useAuth()

  const apiFetch = useCallback(
    async (path: string, options: RequestInit = {}) => {
      const res = await fetch(path, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(options.headers ?? {}),
        },
      })

      if (res.status === 401) {
        logout()
        throw new Error('Нэвтрэх шаардлагатай')
      }

      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Алдаа гарлаа')
      return data
    },
    [token, logout]
  )

  return { apiFetch }
}
