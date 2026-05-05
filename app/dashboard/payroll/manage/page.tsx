'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import { useApi } from '@/hooks/useApi'

interface MidMonthPayment {
  mid_month_payment_id: number
  employee_id: number
  payroll_month: string
  advance_amount: number
  status: string
  employee: { first_name: string; last_name: string; role: string }
}

const STATUS_COLOR: Record<string, string> = {
  Draft:      'bg-gray-100 text-gray-600',
  Approved:   'bg-blue-50 text-blue-700',
  Paid:       'bg-emerald-50 text-emerald-700',
  Cancelled:  'bg-red-50 text-red-600',
}

const fmt = (n: number) => `₮${Number(n).toLocaleString()}`

export default function PayrollManagePage() {
  const { user } = useAuth()
  const router = useRouter()
  const { apiFetch } = useApi()
  const [payments, setPayments] = useState<MidMonthPayment[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
  })
  const [running, setRunning] = useState(false)
  const [msg, setMsg] = useState('')

  // Зөвхөн P, A эрхтэй хүн л орж болно
  useEffect(() => {
    if (user && !['P', 'A'].includes(user.userType)) router.replace('/dashboard')
  }, [user, router])

  const fetchPayments = () => {
    setLoading(true)
    apiFetch(`/api/payroll/midmonth?month=${selectedMonth}`)
      .then((d) => setPayments(d.payments ?? []))
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchPayments() }, [selectedMonth])

  const runMonthlyPayroll = async () => {
    setRunning(true); setMsg('')
    try {
      await apiFetch('/api/payroll/calculate', {
        method: 'POST',
        body: JSON.stringify({ month: selectedMonth }),
      })
      setMsg(`${selectedMonth.slice(0, 7)} сарын цалин тооцоо амжилттай хийгдлээ`)
      fetchPayments()
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : 'Алдаа гарлаа')
    } finally {
      setRunning(false)
    }
  }

  // Сар сонгох options
  const monthOptions = Array.from({ length: 12 }, (_, i) => {
    const d = new Date()
    d.setMonth(d.getMonth() - i)
    const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
    const label = d.toLocaleDateString('mn-MN', { year: 'numeric', month: 'long' })
    return { val, label }
  })

  const totalGross = payments.reduce((s, p) => s + Number(p.advance_amount), 0)

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Цалин тооцоо</h1>
        <p className="text-sm text-gray-500 mt-0.5">Сарын урьдчилгаа цалин удирдлага</p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <select value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="text-sm border border-gray-200 rounded-lg px-3 py-2
            focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-700">
          {monthOptions.map((m) => (
            <option key={m.val} value={m.val}>{m.label}</option>
          ))}
        </select>

        <button onClick={runMonthlyPayroll} disabled={running}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700
            disabled:opacity-60 text-white text-sm font-medium px-4 py-2 rounded-lg transition-all">
          {running ? (
            <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Тооцоолж байна...</>
          ) : (
            <><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"/>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>Цалин тооцоолох</>
          )}
        </button>

        {payments.length > 0 && (
          <div className="ml-auto text-sm text-gray-600">
            Нийт урьдчилгаа: <span className="font-semibold text-gray-900">{fmt(totalGross)}</span>
          </div>
        )}
      </div>

      {msg && (
        <div className={`mb-4 px-4 py-3 rounded-lg text-sm ${
          msg.includes('амжилттай') ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {msg}
        </div>
      )}

      {/* Summary cards */}
      {payments.length > 0 && (
        <div className="grid grid-cols-3 gap-4 mb-5">
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <p className="text-2xl font-semibold text-gray-900">{payments.length}</p>
            <p className="text-xs text-gray-500 mt-0.5">Нийт ажилтан</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <p className="text-2xl font-semibold text-emerald-600">
              {payments.filter(p => p.status === 'Paid').length}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">Олгосон</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <p className="text-2xl font-semibold text-amber-600">
              {payments.filter(p => p.status === 'Approved' || p.status === 'Draft').length}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">Хүлээгдэж буй</p>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-400">Уншиж байна...</div>
        ) : payments.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-gray-500">Энэ сарын цалингийн бүртгэл байхгүй байна</p>
            <p className="text-xs text-gray-400 mt-1">Цалин тооцоолох товч дарж үүсгэнэ үү</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Ажилтан</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Албан тушаал</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500">Урьдчилгаа</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Төлөв</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.mid_month_payment_id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center
                        text-xs font-semibold text-emerald-700">
                        {p.employee.first_name[0]}
                      </div>
                      <span className="font-medium text-gray-800">
                        {p.employee.first_name} {p.employee.last_name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{p.employee.role}</td>
                  <td className="px-4 py-3 text-right font-medium text-gray-800">
                    {fmt(p.advance_amount)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full
                      ${STATUS_COLOR[p.status] ?? 'bg-gray-100 text-gray-600'}`}>
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50 border-t border-gray-200">
                <td colSpan={2} className="px-4 py-3 text-xs font-medium text-gray-500">Нийт</td>
                <td className="px-4 py-3 text-right font-semibold text-gray-900">{fmt(totalGross)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        )}
      </div>
    </div>
  )
}
