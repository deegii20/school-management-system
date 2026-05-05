'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'

// Primary Manager = Anna Lkhagva (Anna1), High Manager = Ganbaatar Johnson (Ganbaatar8)
const DEMO_ACCOUNTS = [
  {
    group: 'Удирдлага',
    dot: 'bg-purple-500',
    items: [
      { username: 'Munkhjargal21', label: 'Munkhjargal Enkhbold', role: 'Захирал',     type: 'P' },
      { username: 'Bayarjargal22', label: 'Bayarjargal Brown',    role: 'Дэд захирал', type: 'V' },
    ],
  },
  {
    group: 'Нягтлан',
    dot: 'bg-emerald-500',
    items: [
      { username: 'Tserenpuntsag23', label: 'Tserenpuntsag Johnson', role: 'Нягтлан', type: 'A' },
    ],
  },
  {
    group: 'Хүний нөөц',
    dot: 'bg-orange-500',
    items: [
      { username: 'Enkhjargal53', label: 'Enkhjargal Gantulga', role: 'HR', type: 'H' },
      { username: 'Zolzaya25',    label: 'Zolzaya Byamba',      role: 'HR', type: 'H' },
    ],
  },
  {
    group: 'Менежерүүд (Багш)',
    dot: 'bg-cyan-500',
    items: [
      { username: 'Anna1',      label: 'Anna Lkhagva',     role: 'Primary Manager (Primary Teacher)', type: 'T' },
      { username: 'Ganbaatar8', label: 'Ganbaatar Johnson', role: 'High Manager (Middle Teacher)',     type: 'T' },
    ],
  },
  {
    group: 'Багш нар',
    dot: 'bg-blue-500',
    items: [
      { username: 'Mary15',       label: 'Mary Lkhagva',        role: 'High Teacher',    type: 'T' },
      { username: 'Tserenpuntsag3', label: 'Tserenpuntsag Dorj', role: 'Primary Teacher', type: 'T' },
    ],
  },
  {
    group: 'Ажилтнууд',
    dot: 'bg-gray-400',
    items: [
      { username: 'Ariunaa28', label: 'Ariunaa Jadamba', role: 'IT Staff',   type: 'S' },
      { username: 'Nomin33',   label: 'Nomin Gantogs',   role: 'Counselor', type: 'S' },
    ],
  },
]

const TYPE_COLOR: Record<string, string> = {
  P: 'bg-purple-50 text-purple-700 border-purple-200',
  V: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  A: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  H: 'bg-orange-50 text-orange-700 border-orange-200',
  T: 'bg-blue-50 text-blue-700 border-blue-200',
  S: 'bg-gray-50 text-gray-600 border-gray-200',
}

export default function LoginPage() {
  const { login, user, loading } = useAuth()
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showDemo, setShowDemo] = useState(false)

  useEffect(() => {
    if (!loading && user) router.replace('/dashboard')
  }, [user, loading, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    const result = await login(username.trim(), password)
    if (result.error) { setError(result.error); setSubmitting(false) }
    else router.replace('/dashboard')
  }

  const fillDemo = (uname: string) => {
    setUsername(uname); setPassword(uname); setError('')
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50 px-4 py-8">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-blue-600 rounded-2xl mb-3 shadow-lg">
            <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z"/>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/>
            </svg>
          </div>
          <h1 className="text-2xl font-semibold text-gray-900">Сургуулийн систем</h1>
          <p className="text-sm text-gray-500 mt-1">2025-2026 хичээлийн жил</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 mb-3">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">Нэвтрэх нэр</label>
              <input type="text" value={username} onChange={e => setUsername(e.target.value)}
                placeholder="Жишээ: Munkhjargal21" required autoFocus autoComplete="username"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm
                  focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-gray-300"/>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">Нууц үг</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="••••••••" required autoComplete="current-password"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm
                  focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-gray-300"/>
              <p className="text-[11px] text-gray-400 mt-1">Анхны нууц үг = нэвтрэх нэртэй адил</p>
            </div>
            {error && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2.5 rounded-xl">
                <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd"/>
                </svg>
                {error}
              </div>
            )}
            <button type="submit" disabled={submitting}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-xl text-sm
                transition-all disabled:opacity-60 flex items-center justify-center gap-2">
              {submitting ? (
                <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>Нэвтэрч байна...</>
              ) : 'Нэвтрэх'}
            </button>
          </form>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <button onClick={() => setShowDemo(!showDemo)}
            className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-all">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>
              </svg>
              <span className="text-sm font-medium text-gray-600">Нэвтрэх мэдээлэл харах</span>
              <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                {DEMO_ACCOUNTS.reduce((s, g) => s + g.items.length, 0)} бүртгэл
              </span>
            </div>
            <svg className={`w-4 h-4 text-gray-400 transition-transform ${showDemo ? 'rotate-180' : ''}`}
              fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
            </svg>
          </button>
          {showDemo && (
            <div className="border-t border-gray-100 px-4 py-3 space-y-4 max-h-80 overflow-y-auto">
              {DEMO_ACCOUNTS.map(group => (
                <div key={group.group}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`w-2 h-2 rounded-full ${group.dot}`}/>
                    <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">{group.group}</span>
                  </div>
                  <div className="space-y-1.5 pl-4">
                    {group.items.map(acc => (
                      <button key={acc.username} onClick={() => fillDemo(acc.username)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border
                          text-xs text-left transition-all hover:shadow-sm
                          ${TYPE_COLOR[acc.type] ?? 'bg-gray-50 border-gray-200 text-gray-600'}
                          ${username === acc.username ? 'ring-2 ring-blue-400 ring-offset-1' : ''}`}>
                        <div className="min-w-0">
                          <span className="font-semibold block truncate">{acc.label}</span>
                          <span className="opacity-60">{acc.role} · {acc.username}</span>
                        </div>
                        {username === acc.username
                          ? <span className="text-[10px] bg-blue-500 text-white px-1.5 py-0.5 rounded-full ml-2 flex-shrink-0">✓</span>
                          : <span className="text-[10px] opacity-40 ml-2 flex-shrink-0">→</span>}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <p className="text-[10px] text-gray-400 text-center pb-1">Товч дарахад нэвтрэх нэр, нууц үг автоматаар бөглөгдөнө</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
