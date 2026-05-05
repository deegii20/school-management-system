'use client'
import { useEffect, useState } from 'react'
import { useApi } from '@/hooks/useApi'

interface Employee {
  employee_id: number
  first_name: string
  last_name: string
  role: string
  employed_date: string
  resigned_date: string | null
  base_salary: number
  phone_number: string | null
}

// Албан тушаалын дэс дараалал
const ROLE_ORDER = [
  'Principal', 'Vice Principal',
  'Primary Teacher', 'Middle Teacher', 'High Teacher',
  'Accountant', 'Administrative Staff', 'IT Staff',
  'Counselor', 'Lab Technician', 'Librarian', 'Security', 'Janitor',
]

const ROLE_COLOR: Record<string, { bg: string; text: string; dot: string }> = {
  'Principal':           { bg: 'bg-purple-50',  text: 'text-purple-700',  dot: 'bg-purple-400' },
  'Vice Principal':      { bg: 'bg-indigo-50',  text: 'text-indigo-700',  dot: 'bg-indigo-400' },
  'Primary Teacher':     { bg: 'bg-blue-50',    text: 'text-blue-700',    dot: 'bg-blue-400' },
  'Middle Teacher':      { bg: 'bg-cyan-50',    text: 'text-cyan-700',    dot: 'bg-cyan-400' },
  'High Teacher':        { bg: 'bg-sky-50',     text: 'text-sky-700',     dot: 'bg-sky-400' },
  'Accountant':          { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-400' },
  'Administrative Staff':{ bg: 'bg-teal-50',    text: 'text-teal-700',    dot: 'bg-teal-400' },
  'IT Staff':            { bg: 'bg-violet-50',  text: 'text-violet-700',  dot: 'bg-violet-400' },
  'Counselor':           { bg: 'bg-pink-50',    text: 'text-pink-700',    dot: 'bg-pink-400' },
  'Lab Technician':      { bg: 'bg-amber-50',   text: 'text-amber-700',   dot: 'bg-amber-400' },
  'Librarian':           { bg: 'bg-orange-50',  text: 'text-orange-700',  dot: 'bg-orange-400' },
  'Security':            { bg: 'bg-gray-50',    text: 'text-gray-700',    dot: 'bg-gray-400' },
  'Janitor':             { bg: 'bg-stone-50',   text: 'text-stone-700',   dot: 'bg-stone-400' },
}

const fmt = (n: number) => `₮${Number(n).toLocaleString()}`

export default function EmployeesPage() {
  const { apiFetch } = useApi()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [expandedRoles, setExpandedRoles] = useState<Set<string>>(new Set(ROLE_ORDER))
  const [viewMode, setViewMode] = useState<'grouped'|'table'>('grouped')

  const fetchEmployees = (q = search) => {
    setLoading(true)
    const params = new URLSearchParams()
    if (q) params.set('search', q)
    apiFetch(`/api/employees?${params}`)
      .then(d => setEmployees(d.employees ?? []))
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchEmployees() }, [])

  const toggleRole = (role: string) => {
    setExpandedRoles(prev => {
      const next = new Set(prev)
      next.has(role) ? next.delete(role) : next.add(role)
      return next
    })
  }

  const handleSearch = () => {
    setSearch(searchInput)
    fetchEmployees(searchInput)
  }

  // Бүлэглэх — ROLE_ORDER дарааллаар
  const grouped = ROLE_ORDER.reduce<Record<string, Employee[]>>((acc, role) => {
    const list = employees.filter(e => e.role === role)
    if (list.length > 0) acc[role] = list
    return acc
  }, {})
  // ROLE_ORDER-д байхгүй role-үүд
  const extraRoles = [...new Set(employees.map(e => e.role))].filter(r => !ROLE_ORDER.includes(r))
  extraRoles.forEach(r => {
    const list = employees.filter(e => e.role === r)
    if (list.length > 0) grouped[r] = list
  })

  const allRoles = [...ROLE_ORDER.filter(r => grouped[r]), ...extraRoles.filter(r => grouped[r])]

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Ажилтнууд</h1>
          <p className="text-sm text-gray-500 mt-0.5">Нийт {employees.length} ажилтан</p>
        </div>
        <div className="flex bg-gray-100 rounded-lg p-0.5">
          <button onClick={() => setViewMode('grouped')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all
              ${viewMode==='grouped' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>
            Бүлэглэсэн
          </button>
          <button onClick={() => setViewMode('table')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all
              ${viewMode==='table' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>
            Хүснэгт
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="flex gap-3 mb-5">
        <input type="text" placeholder="Нэрээр хайх..."
          value={searchInput}
          onChange={e => setSearchInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
          className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2
            focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-gray-400"/>
        <button onClick={handleSearch}
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-all">
          Хайх
        </button>
        {employees.length > 0 && (
          <button onClick={() => setExpandedRoles(new Set(allRoles))}
            className="text-xs text-gray-500 hover:text-gray-700 px-3 py-2 border border-gray-200 rounded-lg">
            Бүгдийг нээх
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_,i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 h-12 animate-pulse"/>
          ))}
        </div>

      /* ── БҮЛЭГЛЭСЭН ХАРАГДАЦ ── */
      ) : viewMode === 'grouped' ? (
        <div className="space-y-3">
          {allRoles.map(role => {
            const list = grouped[role]
            if (!list?.length) return null
            const color = ROLE_COLOR[role] ?? { bg: 'bg-gray-50', text: 'text-gray-700', dot: 'bg-gray-400' }
            const isOpen = expandedRoles.has(role)
            return (
              <div key={role} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                {/* Group header */}
                <button onClick={() => toggleRole(role)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-all text-left">
                  <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${color.dot}`}/>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${color.bg} ${color.text}`}>
                    {role}
                  </span>
                  <span className="text-xs text-gray-400">{list.length} хүн</span>
                  <svg className={`w-4 h-4 text-gray-400 ml-auto transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
                  </svg>
                </button>

                {/* Members */}
                {isOpen && (
                  <div className="border-t border-gray-100 divide-y divide-gray-50">
                    {list.map(emp => (
                      <div key={emp.employee_id}
                        className={`flex items-center gap-3 px-4 py-3 ${emp.resigned_date ? 'opacity-40' : ''}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center
                          text-xs font-semibold flex-shrink-0 ${color.bg} ${color.text}`}>
                          {emp.first_name[0]}{emp.last_name?.[0] ?? ''}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-800">
                            {emp.first_name} {emp.last_name}
                          </p>
                          <p className="text-xs text-gray-400">
                            {emp.employed_date} ээс · #{emp.employee_id}
                          </p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-sm font-medium text-gray-700">{fmt(emp.base_salary)}</p>
                          {emp.phone_number && (
                            <p className="text-xs text-gray-400">{emp.phone_number}</p>
                          )}
                        </div>
                        {emp.resigned_date && (
                          <span className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-full ml-2">
                            Гарсан
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>

      /* ── ХҮСНЭГТ ХАРАГДАЦ ── */
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Нэр</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Албан тушаал</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Ажилд орсон</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500">Үндсэн цалин</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Утас</th>
              </tr>
            </thead>
            <tbody>
              {employees.map(emp => {
                const color = ROLE_COLOR[emp.role] ?? { bg: 'bg-gray-100', text: 'text-gray-600', dot: '' }
                return (
                  <tr key={emp.employee_id}
                    className={`border-b border-gray-50 hover:bg-gray-50/50 ${emp.resigned_date ? 'opacity-50' : ''}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center
                          text-xs font-semibold flex-shrink-0 ${color.bg} ${color.text}`}>
                          {emp.first_name[0]}
                        </div>
                        <div>
                          <p className="font-medium text-gray-800">{emp.first_name} {emp.last_name}</p>
                          <p className="text-xs text-gray-400">#{emp.employee_id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${color.bg} ${color.text}`}>
                        {emp.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{emp.employed_date}</td>
                    <td className="px-4 py-3 text-right text-gray-700">{fmt(emp.base_salary)}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{emp.phone_number ?? '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
