'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'

const NAV_ITEMS = [
  {
    href: '/dashboard',
    label: 'Нүүр',
    icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
    allowedTypes: undefined,
  },
  {
    href: '/dashboard/employees',
    label: 'Ажилтнууд',
    icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
    allowedTypes: ['P', 'V', 'H'],
  },
  {
    href: '/dashboard/schedule',
    label: 'Хичээлийн хуваарь',
    icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
    allowedTypes: ['P', 'V', 'H', 'T', 'PM', 'HM'],
  },
  {
    href: '/dashboard/schedule/manage',
    label: 'Хуваарь удирдлага',
    icon: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
    allowedTypes: ['P', 'V', 'PM', 'HM'],
  },
  {
    href: '/dashboard/leave',
    label: 'Чөлөө',
    icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
    allowedTypes: undefined,
  },
  {
    href: '/dashboard/attendance',
    label: 'Цаг бүртгэл',
    icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
    allowedTypes: undefined,
  },
  {
    href: '/dashboard/payroll',
    label: 'Цалин',
    icon: 'M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z',
    allowedTypes: undefined,
  },
  {
    href: '/dashboard/payroll/manage',
    label: 'Цалин тооцоо',
    icon: 'M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z',
    allowedTypes: ['P', 'A'],
  },
]

const USER_TYPE_LABEL: Record<string, string> = {
  P:  'Захирал',
  V:  'Дэд захирал',
  A:  'Нягтлан бодогч',
  H:  'Хүний нөөц',
  PM: 'Бага ангийн менежер',
  HM: 'Дунд/ахлах менежер',
  T:  'Багш',
  S:  'Ажилтан',
}

const USER_TYPE_COLOR: Record<string, string> = {
  P:  'bg-purple-100 text-purple-700',
  V:  'bg-indigo-100 text-indigo-700',
  A:  'bg-emerald-100 text-emerald-700',
  H:  'bg-orange-100 text-orange-700',
  PM: 'bg-cyan-100 text-cyan-700',
  HM: 'bg-teal-100 text-teal-700',
  T:  'bg-blue-100 text-blue-700',
  S:  'bg-gray-100 text-gray-700',
}

function NavGroup({ title }: { title: string }) {
  return (
    <p className="px-3 pt-3 pb-1 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
      {title}
    </p>
  )
}

function NavLink({ item, active }: { item: { href: string; label: string; icon: string }; active: boolean }) {
  return (
    <Link href={item.href}
      className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all mb-0.5
        ${active ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
      <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d={item.icon} />
      </svg>
      {item.label}
    </Link>
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!loading && !user) router.replace('/login')
  }, [user, loading, router])

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.allowedTypes || item.allowedTypes.includes(user.userType)
  )

  const isAdminUser  = ['P', 'V'].includes(user.userType)
  const isHR         = user.userType === 'H'
  const isAccountant = user.userType === 'A'
  const isTeacher    = user.userType === 'T'
  const isPM         = user.userType === 'PM'
  const isHM         = user.userType === 'HM'

  const adminNav    = visibleNav.filter(i => ['/dashboard/employees', '/dashboard/schedule'].includes(i.href))
  const hrNav       = visibleNav.filter(i => ['/dashboard/employees'].includes(i.href))
  const financeNav  = visibleNav.filter(i => ['/dashboard/payroll', '/dashboard/payroll/manage'].includes(i.href))
  const dailyNav    = visibleNav.filter(i => ['/dashboard/leave', '/dashboard/attendance'].includes(i.href))
  const teacherNav  = visibleNav.filter(i => ['/dashboard/schedule'].includes(i.href))
  const homeNav     = visibleNav.filter(i => i.href === '/dashboard')
  const payrollNav  = visibleNav.filter(i => i.href === '/dashboard/payroll')

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <aside className="w-60 flex-shrink-0 bg-white border-r border-gray-200 flex flex-col">
        {/* Logo */}
        <div className="px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/>
              </svg>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-gray-800 truncate">Сургуулийн систем</p>
              <p className="text-[10px] text-gray-400">2025-2026 он</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-2 overflow-y-auto">
          {homeNav.map(item => <NavLink key={item.href} item={item} active={pathname === item.href} />)}

          {/* P, V: Admin section */}
          {isAdminUser && adminNav.length > 0 && (
            <>
              <NavGroup title="Захиргаа" />
              {adminNav.map(item => <NavLink key={item.href} item={item} active={pathname === item.href} />)}
            </>
          )}

          {/* H: HR section */}
          {isHR && hrNav.length > 0 && (
            <>
              <NavGroup title="Хүний нөөц" />
              {hrNav.map(item => <NavLink key={item.href} item={item} active={pathname === item.href} />)}
            </>
          )}

          {/* A: Finance section */}
          {isAccountant && (
            <>
              <NavGroup title="Санхүү" />
              {financeNav.map(item => <NavLink key={item.href} item={item} active={pathname === item.href} />)}
            </>
          )}

          {/* PM: Primary Manager */}
          {user.userType === 'PM' && (
            <>
              <NavGroup title="Бага анги" />
              {visibleNav
                .filter(i => ['/dashboard/schedule', '/dashboard/schedule/manage'].includes(i.href))
                .map(item => <NavLink key={item.href} item={item} active={pathname === item.href} />)}
            </>
          )}

          {/* HM: High Manager */}
          {user.userType === 'HM' && (
            <>
              <NavGroup title="Дунд / Ахлах анги" />
              {visibleNav
                .filter(i => ['/dashboard/schedule', '/dashboard/schedule/manage'].includes(i.href))
                .map(item => <NavLink key={item.href} item={item} active={pathname === item.href} />)}
            </>
          )}

          {/* T: Regular teacher — schedule view only */}
          {isTeacher && (
            <>
              <NavGroup title="Хичээл" />
              {visibleNav
                .filter(i => i.href === '/dashboard/schedule')
                .map(item => <NavLink key={item.href} item={item} active={pathname === item.href} />)}
            </>
          )}

          <NavGroup title="Өдөр тутам" />
          {dailyNav.map(item => <NavLink key={item.href} item={item} active={pathname === item.href} />)}
          {!isAccountant && payrollNav.map(item => (
            <NavLink key={item.href} item={item} active={pathname === item.href} />
          ))}
        </nav>

        {/* User card */}
        <div className="px-4 py-3 border-t border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center
              text-white text-xs font-semibold flex-shrink-0">
              {user.firstName[0]}{user.lastName?.[0] ?? ''}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-gray-800 truncate">
                {user.firstName} {user.lastName}
              </p>
              <span className={`inline-block text-[10px] font-medium px-1.5 py-0.5 rounded mt-0.5
                ${USER_TYPE_COLOR[user.userType] ?? 'bg-gray-100 text-gray-600'}`}>
                {USER_TYPE_LABEL[user.userType] ?? user.userType}
              </span>
            </div>
            <button onClick={logout} title="Гарах"
              className="w-7 h-7 flex items-center justify-center rounded-lg
                text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all flex-shrink-0">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
              </svg>
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}
