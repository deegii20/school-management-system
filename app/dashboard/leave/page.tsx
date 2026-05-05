'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useApi } from '@/hooks/useApi'

const LEAVE_TYPES = ['Annual Leave','Unpaid Leave','Paid Sick','Unpaid Sick','Maternity','Paternity','Emergency']

const STATUS_COLOR: Record<string, string> = {
  Pending:  'bg-amber-50 text-amber-700 border-amber-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
}

interface Leave {
  leave_id: number
  start_date: string
  end_date: string
  type: string
  status: string
  reason: string
  employee?: { first_name: string; last_name: string }
}

export default function LeavePage() {
  const { isAdmin } = useAuth()
  const { apiFetch } = useApi()
  const [leaves, setLeaves] = useState<Leave[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [form, setForm] = useState({
    start_date: '', end_date: '', type: 'Annual Leave', reason: ''
  })

  const fetchLeaves = () => {
    setLoading(true)
    apiFetch('/api/leave')
      .then((d) => setLeaves(d.leaves))
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchLeaves() }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setSuccess(''); setSubmitting(true)
    try {
      await apiFetch('/api/leave', {
        method: 'POST',
        body: JSON.stringify(form),
      })
      setSuccess('Чөлөөний хүсэлт амжилттай илгээгдлээ')
      setShowForm(false)
      setForm({ start_date: '', end_date: '', type: 'Annual Leave', reason: '' })
      fetchLeaves()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Алдаа гарлаа')
    } finally {
      setSubmitting(false)
    }
  }

  const handleApprove = async (leaveId: number, status: 'Approved' | 'Rejected') => {
    try {
      await apiFetch(`/api/leave/${leaveId}/approve`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      fetchLeaves()
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Алдаа гарлаа')
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Чөлөө</h1>
          <p className="text-sm text-gray-500 mt-0.5">{isAdmin ? 'Бүх хүсэлтүүд' : 'Миний чөлөөний хүсэлтүүд'}</p>
        </div>
        {!isAdmin && (
          <button onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white
              text-sm font-medium px-4 py-2 rounded-lg transition-all">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/>
            </svg>
            Хүсэлт гаргах
          </button>
        )}
      </div>

      {success && (
        <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-4 py-3 rounded-lg">
          {success}
        </div>
      )}

      {/* New leave form */}
      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-5">
          <h2 className="text-sm font-semibold text-gray-800 mb-4">Шинэ чөлөөний хүсэлт</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Эхлэх огноо</label>
              <input type="date" required value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"/>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Дуусах огноо</label>
              <input type="date" required value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"/>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Чөлөөний төрөл</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                {LEAVE_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Шалтгаан (заавал биш)</label>
              <input type="text" value={form.reason} placeholder="Товч тайлбар..."
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"/>
            </div>
            {error && <p className="sm:col-span-2 text-xs text-red-600">{error}</p>}
            <div className="sm:col-span-2 flex gap-3">
              <button type="submit" disabled={submitting}
                className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2 rounded-lg transition-all disabled:opacity-60">
                {submitting ? 'Илгээж байна...' : 'Илгээх'}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="text-sm text-gray-500 hover:text-gray-700 px-3 py-2">
                Болих
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Leave list */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-400">Уншиж байна...</div>
        ) : leaves.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-400">Чөлөөний бүртгэл байхгүй байна</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                {isAdmin && <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Ажилтан</th>}
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Огноо</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Төрөл</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Төлөв</th>
                {isAdmin && <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Үйлдэл</th>}
              </tr>
            </thead>
            <tbody>
              {leaves.map((leave) => (
                <tr key={leave.leave_id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  {isAdmin && (
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {(leave.employee as { first_name: string; last_name: string } | undefined)?.first_name} {(leave.employee as { first_name: string; last_name: string } | undefined)?.last_name}
                    </td>
                  )}
                  <td className="px-4 py-3 text-gray-600">
                    {leave.start_date} <span className="text-gray-400">→</span> {leave.end_date}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{leave.type}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border
                      ${STATUS_COLOR[leave.status] ?? 'bg-gray-50 text-gray-600 border-gray-200'}`}>
                      {leave.status}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      {leave.status === 'Pending' && (
                        <div className="flex gap-2">
                          <button onClick={() => handleApprove(leave.leave_id, 'Approved')}
                            className="text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700
                              px-2.5 py-1 rounded-lg transition-all font-medium">
                            Зөвшөөрөх
                          </button>
                          <button onClick={() => handleApprove(leave.leave_id, 'Rejected')}
                            className="text-xs bg-red-50 hover:bg-red-100 text-red-700
                              px-2.5 py-1 rounded-lg transition-all font-medium">
                            Татгалзах
                          </button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
