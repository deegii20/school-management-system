'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useApi } from '@/hooks/useApi'

const DAYS = [
  { key: 'Mon', label: 'Даваа гараг' },
  { key: 'Tue', label: 'Мягмар гараг' },
  { key: 'Wed', label: 'Лхагва гараг' },
  { key: 'Thu', label: 'Пүрэв гараг' },
  { key: 'Fri', label: 'Баасан гараг' },
]

const ALL_PERIODS = [
  { n: 1,  time: '08:00-08:40' },
  { n: 2,  time: '08:45-09:25' },
  { n: 3,  time: '09:30-10:10' },
  { n: 4,  time: '10:15-10:55' },
  { n: 5,  time: '11:00-11:40' },
  { n: 6,  time: '11:45-12:25' },
  { n: 7,  time: '12:30-13:10' },
  { n: 8,  time: '13:15-13:55' },
  { n: 9,  time: '14:00-14:40' },
  { n: 10, time: '14:45-15:25' },
  { n: 11, time: '15:30-16:10' },
]

// Зургийн маягийн өнгө — анги бүлгээр
const CELL_COLORS = [
  'bg-blue-100 text-blue-900',
  'bg-yellow-100 text-yellow-900',
  'bg-green-100 text-green-900',
  'bg-pink-100 text-pink-900',
  'bg-purple-100 text-purple-900',
  'bg-orange-100 text-orange-900',
  'bg-teal-100 text-teal-900',
  'bg-red-100 text-red-900',
  'bg-indigo-100 text-indigo-900',
  'bg-cyan-100 text-cyan-900',
  'bg-lime-100 text-lime-900',
  'bg-rose-100 text-rose-900',
]

const GRADE_HEADER_COLOR: Record<string, string> = {
  Primary: 'bg-blue-500 text-white',
  Middle:  'bg-emerald-500 text-white',
  High:    'bg-purple-500 text-white',
}

interface Schedule {
  course_schedule_id: number
  course: { course_name: string; required_hours: number }
  class: { class_name: string; grade_group: string }
  semester: { semester_name: string; start_date: string; end_date: string }
  time_slot: { day_of_week: string; start_time: string; end_time: string; period_number: number }
  employee?: { first_name: string; last_name: string }
}

// Багшийн нэрийг товчлох: "Oyuntsetseg Lkhagva" → "О.Лхагва"
function shortName(first: string, last: string): string {
  return `${first[0]}.${last}`
}

// Хичээлийн нэрийг богиносгох: "Mathematics — Grade 1" → "Математик"
function shortCourse(name: string): string {
  const map: Record<string, string> = {
    'Mathematics': 'Математик',
    'English Language': 'Англи хэл',
    'Natural Science': 'Байгалийн ухаан',
    'History': 'Түүх, НУ',
    'Physics': 'Физик',
    'Chemistry': 'Хими, биологи',
    'Biology': 'Биологи',
    'Geography': 'Газарзүй',
    'Social Studies': 'МХБУЗ',
    'Art': 'Дүрслэх урлаг',
    'Music': 'Хөгжим',
    'PE': 'Биеийн тамир',
  }
  for (const [eng, mn] of Object.entries(map)) {
    if (name.includes(eng)) return mn
  }
  return name.replace(/ — Grade \d+/, '').substring(0, 12)
}

export default function SchedulePage() {
  const { user } = useAuth()
  const { apiFetch } = useApi()
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [loading, setLoading] = useState(true)
  const [semesterName, setSemesterName] = useState('')
  const [activeDay, setActiveDay] = useState(() => {
    const d = new Date().getDay()
    const map: Record<number, string> = { 1:'Mon',2:'Tue',3:'Wed',4:'Thu',5:'Fri' }
    return map[d] ?? 'Mon'
  })

  const isAdmin = ['P','V','A','H','PM','HM'].includes(user?.userType ?? '')
  const isTeacher = user?.userType === 'I'

  useEffect(() => {
    apiFetch('/api/schedule')
      .then(d => {
        setSchedules(d.schedules ?? [])
        if (d.schedules?.[0]?.semester?.semester_name)
          setSemesterName(d.schedules[0].semester.semester_name)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const dayData = schedules.filter(s => s.time_slot.day_of_week === activeDay)

  // Анги жагсаалт — тухайн өдрийн, grade_group дарааллаар
  const classOrder = ['Primary', 'Middle', 'High']
  const classes = [...new Map(dayData.map(s => [s.class.class_name, s.class])).values()]
    .sort((a, b) => {
      const oi = classOrder.indexOf(a.grade_group) - classOrder.indexOf(b.grade_group)
      if (oi !== 0) return oi
      return a.class_name.localeCompare(b.class_name)
    })

  // Ашиглагдсан period-үүд
  const usedPeriods = ALL_PERIODS.filter(p => dayData.some(s => s.time_slot.period_number === p.n))

  // cell key: className__period
  const cellMap: Record<string, Schedule> = {}
  dayData.forEach(s => { cellMap[`${s.class.class_name}__${s.time_slot.period_number}`] = s })

  // Анги бүрт өнгө олгох
  const classColorMap: Record<string, string> = {}
  classes.forEach((cl, i) => { classColorMap[cl.class_name] = CELL_COLORS[i % CELL_COLORS.length] })

  return (
    <div className="p-4 max-w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Хичээлийн хуваарь</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {semesterName || '2025-2026'} · {schedules.length} хичээл
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-500">
          {['Primary','Middle','High'].map(g => (
            <span key={g} className="flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-sm ${
                g==='Primary'?'bg-blue-500':g==='Middle'?'bg-emerald-500':'bg-purple-500'}`}/>
              {g==='Primary'?'1-5р анги':g==='Middle'?'6-8р анги':'9-12р анги'}
            </span>
          ))}
        </div>
      </div>

      {/* Өдрийн tab */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-4">
        {DAYS.map(day => {
          const cnt = schedules.filter(s => s.time_slot.day_of_week === day.key).length
          const isToday = new Date().getDay() === DAYS.indexOf(day) + 1
          return (
            <button key={day.key} onClick={() => setActiveDay(day.key)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all relative
                ${activeDay===day.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
              {day.label.replace(' гараг','')}
              {isToday && <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-blue-500 rounded-full"/>}
              {cnt > 0 && (
                <span className={`ml-1 text-[10px] px-1.5 py-0.5 rounded-full
                  ${activeDay===day.key?'bg-blue-100 text-blue-700':'bg-gray-200 text-gray-500'}`}>
                  {cnt}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border p-10 text-center text-sm text-gray-400">Уншиж байна...</div>
      ) : dayData.length === 0 ? (
        <div className="bg-white rounded-xl border p-10 text-center text-sm text-gray-400">Энэ өдөр хичээл байхгүй</div>
      ) : (
        /* ── ХҮСНЭГТ: Y=Анги, X=Цаг (зургийн маягаар) ── */
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto shadow-sm">
          {/* Гарчиг мөр */}
          <div className="bg-gray-50 border-b border-gray-200 px-3 py-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-600">
              {DAYS.find(d=>d.key===activeDay)?.label} — {semesterName}
            </span>
            <span className="text-xs text-gray-400">{dayData.length} хичээл · {classes.length} анги</span>
          </div>

          <table className="border-collapse w-full text-xs" style={{ minWidth: `${usedPeriods.length * 100 + 80}px` }}>
            <thead>
              {/* Grade group header */}
              <tr>
                <th className="border border-gray-200 bg-gray-100 px-2 py-1.5 text-center font-semibold text-gray-600 w-16 text-[10px]">
                  №<br/>Анги
                </th>
                {usedPeriods.map(p => (
                  <th key={p.n}
                    className="border border-gray-200 bg-gray-800 text-white px-1 py-1.5 text-center min-w-[90px]">
                    <div className="font-bold text-xs">{p.n}</div>
                    <div className="text-[9px] opacity-70 mt-0.5">{p.time}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {classes.map((cl, idx) => {
                const cellColor = classColorMap[cl.class_name]
                const headerColor = GRADE_HEADER_COLOR[cl.grade_group] ?? 'bg-gray-200 text-gray-700'
                return (
                  <tr key={cl.class_name} className={idx % 2 === 0 ? '' : 'bg-gray-50/30'}>
                    {/* Анги нүд */}
                    <td className={`border border-gray-200 px-2 py-2 text-center font-bold ${headerColor}`}>
                      <div className="text-xs leading-tight">
                        {cl.class_name.replace('Grade ','').replace('-A','')}
                      </div>
                      <div className="text-[9px] font-normal opacity-80">{cl.class_name.replace('Grade ','')}</div>
                    </td>
                    {/* Хичээлийн нүд */}
                    {usedPeriods.map(p => {
                      const cell = cellMap[`${cl.class_name}__${p.n}`]
                      if (!cell) return (
                        <td key={p.n} className="border border-gray-100 bg-gray-50/50 text-center">
                          <span className="text-gray-300 text-[10px]">—</span>
                        </td>
                      )
                      return (
                        <td key={p.n} className={`border border-gray-200 px-1.5 py-1 align-top`}>
                          <div className={`rounded px-1.5 py-1 ${cellColor} h-full`}>
                            <div className="font-semibold text-[11px] leading-tight">
                              {shortCourse(cell.course.course_name)}
                            </div>
                            {cell.employee && (
                              <div className="text-[10px] opacity-70 mt-0.5 leading-tight">
                                {shortName(cell.employee.first_name, cell.employee.last_name)}
                              </div>
                            )}
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 7 хоногийн нийт */}
      {!loading && schedules.length > 0 && (
        <div className="mt-4 bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">7 хоногийн хуваарь</p>
          <div className="grid grid-cols-5 gap-2">
            {DAYS.map(day => {
              const cnt = schedules.filter(s => s.time_slot.day_of_week === day.key).length
              return (
                <div key={day.key} onClick={() => setActiveDay(day.key)}
                  className={`cursor-pointer rounded-lg p-3 text-center transition-all
                    ${activeDay===day.key ? 'bg-blue-50 border border-blue-200' : 'bg-gray-50 hover:bg-gray-100'}`}>
                  <p className="text-xs font-medium text-gray-600">{day.label.replace(' гараг','')}</p>
                  <p className="text-xl font-bold text-gray-900 mt-1">{cnt}</p>
                  <p className="text-[10px] text-gray-400">хичээл</p>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
