'use client'
import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useApi } from '@/hooks/useApi'

interface TimeRecord {
  time_record_id: number
  date: string
  check_in_time: string | null
  check_out_time: string | null
  status: string
  recorded_normal_ot: number
  recorded_weekend_ot: number
  recorded_holiday_ot: number
  approved_normal_ot: number
  approved_weekend_ot: number
  approved_holiday_ot: number
  approved_status: string | null
  employee?: { first_name: string; last_name: string; role: string }
}

const STATUS_COLOR: Record<string, string> = {
  Present: 'bg-emerald-50 text-emerald-700',
  Absent:  'bg-red-50 text-red-600',
  Leave:   'bg-amber-50 text-amber-700',
  Holiday: 'bg-blue-50 text-blue-600',
}

const OT_STATUS_COLOR: Record<string, string> = {
  Approved: 'text-emerald-600',
  Rejected: 'text-red-500',
  Pending:  'text-amber-600',
}

function OTBadge({ label, recorded, approved, status }: {
  label: string; recorded: number; approved: number; status: string | null
}) {
  if (recorded === 0 && approved === 0) return null
  return (
    <div className="flex items-center gap-1.5 text-xs">
      <span className="text-gray-400">{label}:</span>
      <span className="font-medium text-gray-700">{Number(recorded).toFixed(1)}ц</span>
      {approved > 0 && approved !== recorded && (
        <span className={`font-medium ${OT_STATUS_COLOR[status ?? ''] ?? 'text-gray-500'}`}>
          → {Number(approved).toFixed(1)}ц
        </span>
      )}
      {status && (
        <span className={`text-[10px] font-medium ${OT_STATUS_COLOR[status] ?? 'text-gray-400'}`}>
          ({status === 'Approved' ? '✓' : status === 'Rejected' ? '✗' : '…'})
        </span>
      )}
    </div>
  )
}

export default function AttendancePage() {
  const { user, isAdmin } = useAuth()
  const { apiFetch } = useApi()
  const [records, setRecords] = useState<TimeRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [actionMsg, setActionMsg] = useState('')
  const [actionError, setActionError] = useState('')
  const [acting, setActing] = useState(false)

  const fetchRecords = useCallback(() => {
    setLoading(true)
    apiFetch('/api/attendance')
      .then((d) => setRecords(d.records ?? []))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [apiFetch])

  useEffect(() => { fetchRecords() }, [fetchRecords])

  const handleAction = async (action: 'checkin' | 'checkout') => {
    setActing(true)
    setActionMsg('')
    setActionError('')
    try {
      const res = await apiFetch('/api/attendance', {
        method: 'POST',
        body: JSON.stringify({ action }),
      })
      setActionMsg(res.message ?? (action === 'checkin' ? 'Ирц бүртгэгдлээ ✓' : 'Явц бүртгэгдлээ ✓'))
      fetchRecords()
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Алдаа гарлаа')
    } finally {
      setActing(false)
    }
  }

  const today = new Date().toISOString().split('T')[0]
  const todayRecord = records.find((r) => r.date === today)

  const hasNormalOT  = records.some(r => Number(r.recorded_normal_ot)  > 0)
  const hasWeekendOT = records.some(r => Number(r.recorded_weekend_ot) > 0)
  const hasHolidayOT = records.some(r => Number(r.recorded_holiday_ot) > 0)

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Цаг бүртгэл</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {isAdmin ? 'Бүх ажилтны цаг бүртгэл' : 'Миний ирц болон түүх'}
        </p>
      </div>

      {/* Check-in/out card — employees only */}
      {!isAdmin && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-semibold text-gray-800">Өнөөдөр</p>
              <p className="text-xs text-gray-400">
                {new Date().toLocaleDateString('mn-MN', { weekday: 'long', month: 'long', day: 'numeric' })}
              </p>
            </div>
            {todayRecord && (
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full
                ${STATUS_COLOR[todayRecord.status] ?? 'bg-gray-100 text-gray-600'}`}>
                {todayRecord.status}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-400 mb-1">Ирсэн цаг</p>
              <p className="text-lg font-semibold text-gray-800">
                {todayRecord?.check_in_time?.slice(0, 5) ?? '—'}
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-400 mb-1">Явсан цаг</p>
              <p className="text-lg font-semibold text-gray-800">
                {todayRecord?.check_out_time?.slice(0, 5) ?? '—'}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => handleAction('checkin')}
              disabled={acting || !!todayRecord?.check_in_time}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed
                text-white text-sm font-medium py-2.5 rounded-lg transition-all">
              {acting ? 'Хүлээнэ үү...' : 'Ирц бүртгэх'}
            </button>
            <button
              onClick={() => handleAction('checkout')}
              disabled={acting || !todayRecord?.check_in_time || !!todayRecord?.check_out_time}
              className="flex-1 bg-gray-800 hover:bg-gray-900 disabled:opacity-50 disabled:cursor-not-allowed
                text-white text-sm font-medium py-2.5 rounded-lg transition-all">
              {acting ? 'Хүлээнэ үү...' : 'Явц бүртгэх'}
            </button>
          </div>

          {actionMsg && (
            <p className="text-xs text-center mt-3 text-emerald-600 font-medium">{actionMsg}</p>
          )}
          {actionError && (
            <p className="text-xs text-center mt-3 text-red-600">{actionError}</p>
          )}
        </div>
      )}

      {/* History table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-700">Сүүлийн бүртгэлүүд</p>
          {(hasNormalOT || hasWeekendOT || hasHolidayOT) && (
            <div className="flex items-center gap-3 text-[10px] text-gray-400">
              {hasNormalOT  && <span>🔵 Хэвийн ИЦ</span>}
              {hasWeekendOT && <span>🟠 Амралтын ИЦ</span>}
              {hasHolidayOT && <span>🔴 Баярын ИЦ</span>}
            </div>
          )}
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-gray-400">Уншиж байна...</div>
        ) : records.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-400">Цаг бүртгэл байхгүй байна</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                {isAdmin && <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Ажилтан</th>}
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Огноо</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Ирсэн</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Явсан</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Төлөв</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Илүү цаг</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => {
                const hasOT = Number(r.recorded_normal_ot) > 0 ||
                              Number(r.recorded_weekend_ot) > 0 ||
                              Number(r.recorded_holiday_ot) > 0
                return (
                  <tr key={r.time_record_id} className="border-b border-gray-50 hover:bg-gray-50/50">
                    {isAdmin && (
                      <td className="px-4 py-3 text-gray-700 font-medium">
                        {r.employee ? `${r.employee.first_name} ${r.employee.last_name}` : '—'}
                        {r.employee && <span className="block text-[10px] text-gray-400">{r.employee.role}</span>}
                      </td>
                    )}
                    <td className="px-4 py-3 font-medium text-gray-700">{r.date}</td>
                    <td className="px-4 py-3 text-gray-600">{r.check_in_time?.slice(0, 5) ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{r.check_out_time?.slice(0, 5) ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full
                        ${STATUS_COLOR[r.status] ?? 'bg-gray-100 text-gray-600'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {hasOT ? (
                        <div className="space-y-0.5">
                          <OTBadge label="Хэвийн"   recorded={Number(r.recorded_normal_ot)}
                            approved={Number(r.approved_normal_ot)}  status={r.approved_status} />
                          <OTBadge label="Амралт"   recorded={Number(r.recorded_weekend_ot)}
                            approved={Number(r.approved_weekend_ot)} status={r.approved_status} />
                          <OTBadge label="Баяр"     recorded={Number(r.recorded_holiday_ot)}
                            approved={Number(r.approved_holiday_ot)} status={r.approved_status} />
                        </div>
                      ) : (
                        <span className="text-gray-300 text-xs">—</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
