'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useApi } from '@/hooks/useApi'
import Link from 'next/link'

interface Stats {
  totalEmployees: number
  totalTeachers: number
  pendingLeaves: number
  activeCourses: number
}

interface PendingLeave {
  leave_id: number
  start_date: string
  end_date: string
  type: string
  status: string
  employee: { first_name: string; last_name: string }
}

const LEAVE_COLOR: Record<string, string> = {
  'Annual Leave': 'bg-blue-50 text-blue-700',
  'Paid Sick':    'bg-amber-50 text-amber-700',
  'Unpaid Leave': 'bg-gray-100 text-gray-600',
  'Emergency':    'bg-red-50 text-red-700',
  'Maternity':    'bg-pink-50 text-pink-700',
  'Paternity':    'bg-indigo-50 text-indigo-700',
}

function StatCard({ label, value, icon, color }: {
  label: string; value: number; icon: string; color: string
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d={icon} />
        </svg>
      </div>
      <div>
        <p className="text-2xl font-semibold text-gray-900">{value}</p>
        <p className="text-xs text-gray-500 mt-0.5">{label}</p>
      </div>
    </div>
  )
}

function QuickLink({ href, label, desc, color, icon }: {
  href: string; label: string; desc: string; color: string; icon: string
}) {
  return (
    <Link href={href}
      className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-sm hover:border-gray-300 transition-all block">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${color}`}>
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d={icon} />
        </svg>
      </div>
      <p className="text-sm font-medium text-gray-800">{label}</p>
      <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
    </Link>
  )
}

// Executive (P, V) dashboard
function AdminDashboard() {
  const { apiFetch } = useApi()
  const [stats, setStats] = useState<Stats | null>(null)
  const [pendingLeaves, setPendingLeaves] = useState<PendingLeave[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiFetch('/api/dashboard/stats')
      .then((d) => { setStats(d.stats); setPendingLeaves(d.recentPendingLeaves) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <>
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 h-20 animate-pulse" />
          ))}
        </div>
      ) : stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
          <StatCard label="Нийт ажилтан" value={stats.totalEmployees}
            icon="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
            color="bg-blue-50 text-blue-600" />
          <StatCard label="Багш нар" value={stats.totalTeachers}
            icon="M12 14l9-5-9-5-9 5 9 5z"
            color="bg-indigo-50 text-indigo-600" />
          <StatCard label="Хүлээгдэж буй чөлөө" value={stats.pendingLeaves}
            icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            color="bg-amber-50 text-amber-600" />
          <StatCard label="Идэвхтэй хичээл" value={stats.activeCourses}
            icon="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
            color="bg-emerald-50 text-emerald-600" />
        </div>
      )}

      {pendingLeaves.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-800">Хүлээгдэж буй чөлөөний хүсэлтүүд</h2>
            <Link href="/dashboard/leave" className="text-xs text-blue-600 hover:underline">Бүгдийг харах →</Link>
          </div>
          <div className="space-y-2">
            {pendingLeaves.map((leave) => (
              <div key={leave.leave_id}
                className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-medium text-gray-600">
                    {leave.employee.first_name[0]}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      {leave.employee.first_name} {leave.employee.last_name}
                    </p>
                    <p className="text-xs text-gray-400">{leave.start_date} — {leave.end_date}</p>
                  </div>
                </div>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full
                  ${LEAVE_COLOR[leave.type] ?? 'bg-gray-100 text-gray-600'}`}>
                  {leave.type}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <QuickLink href="/dashboard/employees" label="Ажилтнууд" desc="Бүх ажилтны мэдээлэл"
          color="bg-blue-50 text-blue-600"
          icon="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        <QuickLink href="/dashboard/leave" label="Чөлөөний хүсэлтүүд" desc="Зөвшөөрөх / татгалзах"
          color="bg-amber-50 text-amber-600"
          icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        <QuickLink href="/dashboard/schedule" label="Хичээлийн хуваарь" desc="Анги, цагийн хуваарь"
          color="bg-purple-50 text-purple-600"
          icon="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </div>
    </>
  )
}

// HR dashboard
function HRDashboard() {
  const { apiFetch } = useApi()
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiFetch('/api/dashboard/stats')
      .then((d) => setStats(d.stats))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <>
      {!loading && stats && (
        <div className="grid grid-cols-2 gap-4 mb-7">
          <StatCard label="Нийт ажилтан" value={stats.totalEmployees}
            icon="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
            color="bg-blue-50 text-blue-600" />
          <StatCard label="Хүлээгдэж буй чөлөө" value={stats.pendingLeaves}
            icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            color="bg-amber-50 text-amber-600" />
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <QuickLink href="/dashboard/employees" label="Ажилтнууд" desc="Бүх ажилтны мэдээлэл харах"
          color="bg-blue-50 text-blue-600"
          icon="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        <QuickLink href="/dashboard/attendance" label="Цаг бүртгэл" desc="Бүх ажилтны ирц харах"
          color="bg-indigo-50 text-indigo-600"
          icon="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        <QuickLink href="/dashboard/leave" label="Чөлөөний хүсэлтүүд" desc="Хүсэлтүүд харах"
          color="bg-amber-50 text-amber-600"
          icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        <QuickLink href="/dashboard/payroll" label="Цалин мэдээлэл" desc="Ажилтны цалин харах"
          color="bg-emerald-50 text-emerald-600"
          icon="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
      </div>
    </>
  )
}

// Accountant dashboard
function AccountantDashboard() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <QuickLink href="/dashboard/payroll" label="Цалингийн мэдээлэл" desc="Бүх ажилтны цалин харах"
        color="bg-emerald-50 text-emerald-600"
        icon="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
      <QuickLink href="/dashboard/payroll/manage" label="Цалин тооцоо" desc="Сарын цалин тооцоолох"
        color="bg-blue-50 text-blue-600"
        icon="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
      <QuickLink href="/dashboard/leave" label="Чөлөөний хүсэлтүүд" desc="Хүсэлтүүд харах"
        color="bg-amber-50 text-amber-600"
        icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      <QuickLink href="/dashboard/attendance" label="Цаг бүртгэл" desc="Ажилтнуудын ирц харах"
        color="bg-indigo-50 text-indigo-600"
        icon="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </div>
  )
}

// Teacher dashboard
function TeacherDashboard() {
  const { user } = useAuth()
  // Anna1 (emp 1) = primary manager, Ganbaatar8 (emp 8) = high manager
  const isManager = user?.employeeId === 1 || user?.employeeId === 8
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <QuickLink href="/dashboard/schedule" label="Хичээлийн хуваарь" desc="Өнөөдрийн хуваарийг харах"
        color="bg-blue-50 text-blue-600"
        icon="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      {isManager && (
        <QuickLink href="/dashboard/schedule/manage" label="Хуваарь удирдлага" desc={managerLabel + ' — хичээл, багш томилох'}
          color="bg-purple-50 text-purple-600"
          icon="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      )}
      <QuickLink href="/dashboard/attendance" label="Цаг бүртгэл" desc="Ирц / явц бүртгэх"
        color="bg-indigo-50 text-indigo-600"
        icon="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      <QuickLink href="/dashboard/leave" label="Чөлөө хүсэх" desc="Шинэ чөлөөний хүсэлт"
        color="bg-amber-50 text-amber-600"
        icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      <QuickLink href="/dashboard/payroll" label="Цалин харах" desc="Миний цалингийн тооцоо"
        color="bg-emerald-50 text-emerald-600"
        icon="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
    </div>
  )
}

// Staff dashboard
function StaffDashboard() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <QuickLink href="/dashboard/attendance" label="Цаг бүртгэл" desc="Ирц / явц бүртгэх"
        color="bg-blue-50 text-blue-600"
        icon="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      <QuickLink href="/dashboard/leave" label="Чөлөө хүсэх" desc="Шинэ чөлөөний хүсэлт"
        color="bg-amber-50 text-amber-600"
        icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      <QuickLink href="/dashboard/payroll" label="Цалин харах" desc="Миний цалингийн тооцоо"
        color="bg-emerald-50 text-emerald-600"
        icon="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  if (!user) return null

  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Өглөөний мэнд' : hour < 18 ? 'Өдрийн мэнд' : 'Оройн мэнд'

  const roleLabel: Record<string, string> = {
    P: 'Захирлын самбар',
    V: 'Дэд захирлын самбар',
    A: 'Нягтлангийн самбар',
    H: 'Хүний нөөцийн самбар',
    T: 'Багшийн самбар',
    S: 'Ажилтны самбар',
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-7">
        <h1 className="text-xl font-semibold text-gray-900">
          {greeting}, {user.firstName} 👋
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {roleLabel[user.userType] ?? 'Самбар'} · {now.toLocaleDateString('mn-MN', {
            weekday: 'long', month: 'long', day: 'numeric'
          })}
        </p>
      </div>

      {(user.userType === 'P' || user.userType === 'V') && <AdminDashboard />}
      {user.userType === 'H' && <HRDashboard />}
      {user.userType === 'A' && <AccountantDashboard />}
      {user.userType === 'T' && <TeacherDashboard />}
      {user.userType === 'S' && <StaffDashboard />}
    </div>
  )
}
