'use client'
import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useApi } from '@/hooks/useApi'
import { useRouter } from 'next/navigation'

const DAYS = ['Mon','Tue','Wed','Thu','Fri']
const DAY_MN: Record<string,string> = {
  Mon:'Даваа', Tue:'Мягмар', Wed:'Лхагва', Thu:'Пүрэв', Fri:'Баасан'
}
const PRIMARY_MANAGER_ID = 1
const HIGH_MANAGER_ID    = 8

interface Semester { semester_id:number; semester_name:string; grade_group:string }
interface Class    { class_id:number; class_name:string; grade_group:string }
interface Subject  { subject_id:number; subject_name:string; subject_code:string }
interface Course   { course_id:number; course_name:string; required_hours:number; hourly_cost:number; subject:{subject_id:number;subject_name:string;subject_code:string} }
interface Teacher  { employee_id:number; first_name:string; last_name:string; role:string }
interface TimeSlot { time_slot_id:number; period_number:number; start_time:string; end_time:string; day_of_week:string }
interface Schedule {
  course_schedule_id:number; status:string; employee_id:number|null
  course:{course_id:number;course_name:string;hourly_cost:number}
  class:{class_id:number;class_name:string;grade_group:string}
  time_slot:{time_slot_id:number;day_of_week:string;period_number:number;start_time:string;end_time:string}
  employee:{employee_id:number;first_name:string;last_name:string}|null
}

const GRADE_COLOR: Record<string,string> = {
  Primary:'bg-blue-500 text-white',
  Middle:'bg-emerald-500 text-white',
  High:'bg-purple-500 text-white',
}

export default function ScheduleManagePage() {
  const { user } = useAuth()
  const { apiFetch } = useApi()
  const router = useRouter()

  const [tab, setTab] = useState<'schedule'|'courses'>('schedule')

  // Schedule data
  const [semesters,  setSemesters]  = useState<Semester[]>([])
  const [classes,    setClasses]    = useState<Class[]>([])
  const [courses,    setCourses]    = useState<Course[]>([])
  const [subjects,   setSubjects]   = useState<Subject[]>([])
  const [teachers,   setTeachers]   = useState<Teacher[]>([])
  const [timeSlots,  setTimeSlots]  = useState<TimeSlot[]>([])
  const [schedules,  setSchedules]  = useState<Schedule[]>([])
  const [gradeGroups, setGradeGroups] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [saving,  setSaving]  = useState(false)
  const [msg,     setMsg]     = useState('')
  const [err,     setErr]     = useState('')

  const [selectedSemester, setSelectedSemester] = useState<number|null>(null)
  const [activeClass,      setActiveClass]      = useState<number|null>(null)
  const [showSchedForm,    setShowSchedForm]    = useState(false)

  const isManager = user?.employeeId === PRIMARY_MANAGER_ID || user?.employeeId === HIGH_MANAGER_ID
  const isPrimary  = user?.employeeId === PRIMARY_MANAGER_ID

  // Schedule form
  const [sf, setSf] = useState({ course_id:'', class_id:'', time_slot_id:'', employee_id:'' })

  // Course form
  const [showCourseForm, setShowCourseForm] = useState(false)
  const [cf, setCf] = useState({ course_name:'', subject_id:'', required_hours:'', hourly_cost:'' })
  const [editCourse, setEditCourse] = useState<Course|null>(null)

  useEffect(() => {
    if (user && !['P','V','H','T'].includes(user.userType)) router.replace('/dashboard')
    if (user?.userType === 'T' && !isManager) router.replace('/dashboard')
  }, [user, router, isManager])

  const fetchSchedule = useCallback(async (semId?: number) => {
    setLoading(true)
    try {
      const params = semId ? `?semester_id=${semId}` : ''
      const d = await apiFetch(`/api/schedule/manage${params}`)
      setSemesters(d.semesters)
      setClasses(d.classes)
      setCourses(d.courses)
      setSubjects(d.subjects ?? [])
      setTeachers(d.teachers)
      setTimeSlots(d.timeSlots)
      setSchedules(d.schedules)
      setGradeGroups(d.gradeGroups ?? [])
      if (!semId && d.semesters.length > 0) {
        setSelectedSemester(d.semesters[0].semester_id)
      }
    } catch(e) { console.error(e) }
    finally { setLoading(false) }
  }, [apiFetch])

  useEffect(() => { fetchSchedule() }, [fetchSchedule])
  useEffect(() => { if (selectedSemester) fetchSchedule(selectedSemester) }, [selectedSemester])

  const flash = (m: string, isErr = false) => {
    if (isErr) { setErr(m); setMsg('') } else { setMsg(m); setErr('') }
    setTimeout(() => { setMsg(''); setErr('') }, 4000)
  }

  // ── Schedule actions ────────────────────────────────────────────
  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true)
    try {
      await apiFetch('/api/schedule/manage', {
        method: 'POST',
        body: JSON.stringify({
          course_id: parseInt(sf.course_id), class_id: parseInt(sf.class_id),
          semester_id: selectedSemester, employee_id: parseInt(sf.employee_id),
          time_slot_id: parseInt(sf.time_slot_id),
        }),
      })
      flash('Хуваарь амжилттай үүсгэгдлээ ✓')
      setShowSchedForm(false)
      setSf({ course_id:'', class_id:'', time_slot_id:'', employee_id:'' })
      if (selectedSemester) fetchSchedule(selectedSemester)
    } catch(e: unknown) { flash(e instanceof Error ? e.message : 'Алдаа', true) }
    finally { setSaving(false) }
  }

  const handleCancelSchedule = async (id: number) => {
    if (!confirm('Энэ хуваарийг цуцлах уу?')) return
    try {
      await apiFetch(`/api/schedule/manage?id=${id}`, { method: 'DELETE' })
      flash('Хуваарь цуцлагдлаа')
      if (selectedSemester) fetchSchedule(selectedSemester)
    } catch(e: unknown) { flash(e instanceof Error ? e.message : 'Алдаа', true) }
  }

  const handleChangeTeacher = async (schedId: number, teacherId: number) => {
    try {
      await apiFetch('/api/schedule/manage', {
        method: 'PATCH',
        body: JSON.stringify({ course_schedule_id: schedId, employee_id: teacherId }),
      })
      flash('Багш өөрчлөгдлөө ✓')
      if (selectedSemester) fetchSchedule(selectedSemester)
    } catch(e: unknown) { flash(e instanceof Error ? e.message : 'Алдаа', true) }
  }

  // ── Course actions ───────────────────────────────────────────────
  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true)
    try {
      if (editCourse) {
        await apiFetch('/api/courses', {
          method: 'PATCH',
          body: JSON.stringify({
            course_id: editCourse.course_id,
            course_name: cf.course_name,
            subject_id: parseInt(cf.subject_id),
            required_hours: parseFloat(cf.required_hours),
            hourly_cost: parseFloat(cf.hourly_cost),
          }),
        })
        flash('Хичээл амжилттай засагдлаа ✓')
      } else {
        await apiFetch('/api/courses', {
          method: 'POST',
          body: JSON.stringify({
            course_name: cf.course_name,
            subject_id: parseInt(cf.subject_id),
            required_hours: parseFloat(cf.required_hours),
            hourly_cost: parseFloat(cf.hourly_cost),
          }),
        })
        flash('Хичээл амжилттай үүсгэгдлээ ✓')
      }
      setShowCourseForm(false)
      setCf({ course_name:'', subject_id:'', required_hours:'', hourly_cost:'' })
      setEditCourse(null)
      fetchSchedule(selectedSemester ?? undefined)
    } catch(e: unknown) { flash(e instanceof Error ? e.message : 'Алдаа', true) }
    finally { setSaving(false) }
  }

  const startEditCourse = (c: Course) => {
    setEditCourse(c)
    setCf({
      course_name: c.course_name,
      subject_id: String(c.subject.subject_id),
      required_hours: String(c.required_hours),
      hourly_cost: String(c.hourly_cost),
    })
    setShowCourseForm(true)
    setTab('courses')
  }

  // ── Grid builder ─────────────────────────────────────────────────
  const buildGrid = (classId: number) => {
    const grid: Record<string, Record<number, Schedule>> = {}
    DAYS.forEach(d => { grid[d] = {} })
    schedules.filter(s => s.class.class_id === classId)
      .forEach(s => { grid[s.time_slot.day_of_week][s.time_slot.period_number] = s })
    return grid
  }

  const usedPeriods = [...new Set(
    schedules.map(s => s.time_slot.period_number)
  )].sort((a,b) => a-b)

  const periodTime = (n: number) => timeSlots.find(t => t.period_number === n)
  const filteredClasses = activeClass ? classes.filter(c => c.class_id === activeClass) : classes

  const managerLabel = isPrimary
    ? 'Бага ангийн менежер'
    : 'Дунд & Ахлах ангийн менежер'

  if (loading && !semesters.length) return (
    <div className="p-6 flex items-center justify-center min-h-[400px]">
      <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"/>
    </div>
  )

  return (
    <div className="p-6 max-w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Хичээлийн хуваарь удирдлага</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {managerLabel} · {gradeGroups.join(', ')} анги
          </p>
        </div>
        <div className="flex gap-2">
          {tab === 'schedule' && (
            <button onClick={() => { setShowSchedForm(!showSchedForm); setErr('') }}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white
                text-sm font-medium px-4 py-2 rounded-lg transition-all">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/>
              </svg>
              Хуваарь нэмэх
            </button>
          )}
          {tab === 'courses' && (
            <button onClick={() => { setShowCourseForm(!showCourseForm); setEditCourse(null);
              setCf({ course_name:'', subject_id:'', required_hours:'', hourly_cost:'' }); setErr('') }}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white
                text-sm font-medium px-4 py-2 rounded-lg transition-all">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/>
              </svg>
              Хичээл нэмэх
            </button>
          )}
        </div>
      </div>

      {/* Tab switcher */}
      <div className="flex bg-gray-100 rounded-xl p-1 mb-5 w-fit">
        <button onClick={() => setTab('schedule')}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition-all
            ${tab==='schedule' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
          📅 Хуваарь
        </button>
        <button onClick={() => setTab('courses')}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition-all
            ${tab==='courses' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
          📚 Хичээлүүд ({courses.length})
        </button>
      </div>

      {/* Flash messages */}
      {msg && <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-4 py-3 rounded-lg">{msg}</div>}
      {err && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{err}</div>}

      {/* ══════════════ SCHEDULE TAB ══════════════ */}
      {tab === 'schedule' && (
        <>
          {/* Semester selector */}
          <div className="flex flex-wrap gap-2 mb-4">
            {semesters.map(s => (
              <button key={s.semester_id}
                onClick={() => { setSelectedSemester(s.semester_id); setActiveClass(null) }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all border
                  ${selectedSemester===s.semester_id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'}`}>
                {s.semester_name}
                <span className={`ml-2 text-[10px] px-1.5 py-0.5 rounded-full
                  ${selectedSemester===s.semester_id ? 'bg-blue-500' : (GRADE_COLOR[s.grade_group] ?? 'bg-gray-100') + ' opacity-80'}`}>
                  {s.grade_group}
                </span>
              </button>
            ))}
          </div>

          {/* Add schedule form */}
          {showSchedForm && (
            <div className="bg-white rounded-xl border border-gray-200 p-5 mb-5">
              <h2 className="text-sm font-semibold text-gray-800 mb-4">Шинэ хуваарь нэмэх</h2>
              <form onSubmit={handleCreateSchedule}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label:'Анги', key:'class_id', options:classes.map(c=>({v:c.class_id,l:`${c.class_name} (${c.grade_group})`})) },
                  { label:'Хичээл', key:'course_id', options:courses.map(c=>({v:c.course_id,l:c.course_name})) },
                  { label:'Багш', key:'employee_id', options:teachers.map(t=>({v:t.employee_id,l:`${t.first_name} ${t.last_name}`})) },
                ].map(({label,key,options}) => (
                  <div key={key}>
                    <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
                    <select required value={(sf as Record<string,string>)[key]}
                      onChange={e => setSf({...sf, [key]: e.target.value})}
                      className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                      <option value="">— Сонгох —</option>
                      {options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                    </select>
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Цагийн хуваарь</label>
                  <select required value={sf.time_slot_id}
                    onChange={e => setSf({...sf, time_slot_id: e.target.value})}
                    className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">— Цаг сонгох —</option>
                    {DAYS.map(day => (
                      <optgroup key={day} label={DAY_MN[day]}>
                        {timeSlots.filter(t => t.day_of_week === day).map(t => (
                          <option key={t.time_slot_id} value={t.time_slot_id}>
                            {t.period_number}-р цаг ({t.start_time.slice(0,5)}–{t.end_time.slice(0,5)})
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2 lg:col-span-4 flex gap-3">
                  <button type="submit" disabled={saving}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2 rounded-lg transition-all disabled:opacity-60">
                    {saving ? 'Хадгалж байна...' : 'Нэмэх'}
                  </button>
                  <button type="button" onClick={() => setShowSchedForm(false)}
                    className="text-sm text-gray-500 hover:text-gray-700 px-3 py-2">Болих</button>
                </div>
              </form>
            </div>
          )}

          {/* Class filter tabs */}
          <div className="flex flex-wrap gap-2 mb-4">
            <button onClick={() => setActiveClass(null)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                ${!activeClass ? 'bg-gray-900 text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
              Бүх анги ({schedules.length})
            </button>
            {classes.map(c => {
              const cnt = schedules.filter(s => s.class.class_id === c.class_id).length
              return (
                <button key={c.class_id} onClick={() => setActiveClass(c.class_id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                    ${activeClass===c.class_id ? 'bg-gray-900 text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
                  {c.class_name} <span className="opacity-50">({cnt})</span>
                </button>
              )
            })}
          </div>

          {/* Timetable grids */}
          {loading ? (
            <div className="bg-white rounded-xl border p-10 text-center text-sm text-gray-400">Уншиж байна...</div>
          ) : schedules.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
              <p className="text-sm text-gray-500">Хуваарь байхгүй байна</p>
              <p className="text-xs text-gray-400 mt-1">"Хуваарь нэмэх" дарж эхлүүлнэ үү</p>
            </div>
          ) : (
            <div className="space-y-5">
              {filteredClasses.map(cls => {
                const grid = buildGrid(cls.class_id)
                const clsScheds = schedules.filter(s => s.class.class_id === cls.class_id)
                if (!clsScheds.length && activeClass) return null
                return (
                  <div key={cls.class_id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <div className={`px-4 py-3 flex items-center justify-between ${GRADE_COLOR[cls.grade_group] ?? 'bg-gray-100 text-gray-800'}`}>
                      <span className="font-semibold">{cls.class_name}</span>
                      <span className="text-xs opacity-80">{clsScheds.length} хичээл</span>
                    </div>
                    {!clsScheds.length ? (
                      <div className="p-6 text-center text-sm text-gray-400">Хуваарь байхгүй</div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs border-collapse" style={{minWidth:'580px'}}>
                          <thead>
                            <tr className="bg-gray-50 border-b border-gray-200">
                              <th className="px-3 py-2 text-left font-medium text-gray-500 w-20">Цаг</th>
                              {DAYS.map(d => (
                                <th key={d} className="px-3 py-2 text-center font-medium text-gray-600">{DAY_MN[d]}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {usedPeriods.map(period => {
                              const pt = periodTime(period)
                              return (
                                <tr key={period} className="border-b border-gray-100 hover:bg-gray-50/40">
                                  <td className="px-3 py-2 text-center bg-gray-50">
                                    <div className="font-bold text-gray-700 text-[11px]">{period}-р цаг</div>
                                    {pt && <div className="text-[9px] text-gray-400">{pt.start_time.slice(0,5)}</div>}
                                  </td>
                                  {DAYS.map(day => {
                                    const cell = grid[day]?.[period]
                                    if (!cell) return <td key={day} className="px-2 py-2 text-center"><span className="text-gray-200">—</span></td>
                                    return (
                                      <td key={day} className="px-1.5 py-1.5 align-top">
                                        <div className="bg-blue-50 border border-blue-100 rounded-lg p-2">
                                          <div className="font-semibold text-blue-900 text-[11px] leading-tight mb-1.5">
                                            {cell.course.course_name.replace(/ — Grade \d+/,'').substring(0,18)}
                                          </div>
                                          <select value={cell.employee_id ?? ''}
                                            onChange={e => handleChangeTeacher(cell.course_schedule_id, parseInt(e.target.value))}
                                            className="w-full text-[10px] border border-blue-200 rounded px-1 py-0.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-400">
                                            <option value="">— Багш —</option>
                                            {teachers.map(t => (
                                              <option key={t.employee_id} value={t.employee_id}>
                                                {t.first_name[0]}.{t.last_name}
                                              </option>
                                            ))}
                                          </select>
                                          <button onClick={() => handleCancelSchedule(cell.course_schedule_id)}
                                            className="mt-1 text-[9px] text-red-400 hover:text-red-600 w-full text-right">
                                            Цуцлах ×
                                          </button>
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
                  </div>
                )
              })}
            </div>
          )}

          {/* Stats */}
          {schedules.length > 0 && (
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label:'Нийт хуваарь',   value:schedules.length,                                          color:'text-gray-900' },
                { label:'Багштай',         value:schedules.filter(s=>s.employee_id).length,                color:'text-emerald-600' },
                { label:'Багшгүй',         value:schedules.filter(s=>!s.employee_id).length,               color:'text-amber-600' },
                { label:'Оролцсон багш',   value:new Set(schedules.filter(s=>s.employee_id).map(s=>s.employee_id)).size, color:'text-blue-600' },
              ].map(s => (
                <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4 text-center">
                  <p className={`text-2xl font-semibold ${s.color}`}>{s.value}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ══════════════ COURSES TAB ══════════════ */}
      {tab === 'courses' && (
        <>
          {/* Create/Edit course form */}
          {showCourseForm && (
            <div className="bg-white rounded-xl border border-gray-200 p-5 mb-5">
              <h2 className="text-sm font-semibold text-gray-800 mb-4">
                {editCourse ? 'Хичээл засах' : 'Шинэ хичээл нэмэх'}
              </h2>
              <form onSubmit={handleSaveCourse} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Хичээлийн нэр <span className="text-red-400">*</span></label>
                  <input required type="text" value={cf.course_name}
                    onChange={e => setCf({...cf, course_name:e.target.value})}
                    placeholder="Жишээ: Mathematics — Grade 6"
                    className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"/>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Хичээлийн чиглэл <span className="text-red-400">*</span></label>
                  <select required value={cf.subject_id}
                    onChange={e => setCf({...cf, subject_id:e.target.value})}
                    className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">— Чиглэл сонгох —</option>
                    {subjects.filter(s => s.subject_code !== 'LUNCH').map(s => (
                      <option key={s.subject_id} value={s.subject_id}>
                        [{s.subject_code}] {s.subject_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Нийт шаардлагатай цаг <span className="text-red-400">*</span></label>
                  <input required type="number" min="1" step="0.5" value={cf.required_hours}
                    onChange={e => setCf({...cf, required_hours:e.target.value})}
                    placeholder="Жишээ: 64"
                    className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"/>
                  <p className="text-[10px] text-gray-400 mt-0.5">Сemesters дуусахад нийт хичээллэх цаг</p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Цагийн тариф (₮) <span className="text-red-400">*</span></label>
                  <input required type="number" min="0" step="100" value={cf.hourly_cost}
                    onChange={e => setCf({...cf, hourly_cost:e.target.value})}
                    placeholder="Жишээ: 15000"
                    className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"/>
                  <p className="text-[10px] text-gray-400 mt-0.5">Нэг цагт олгох нэмэгдэл — цалин тооцоонд ашиглагдана</p>
                </div>
                <div className="sm:col-span-2 flex gap-3">
                  <button type="submit" disabled={saving}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium px-5 py-2 rounded-lg disabled:opacity-60 transition-all">
                    {saving ? 'Хадгалж байна...' : editCourse ? 'Засах' : 'Нэмэх'}
                  </button>
                  <button type="button" onClick={() => { setShowCourseForm(false); setEditCourse(null) }}
                    className="text-sm text-gray-500 hover:text-gray-700 px-3 py-2">Болих</button>
                </div>
              </form>
            </div>
          )}

          {/* Courses table */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-700">Бүх хичээлүүд</p>
              <p className="text-xs text-gray-400">{courses.length} хичээл</p>
            </div>
            {courses.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-400">Хичээл байхгүй байна</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Хичээлийн нэр</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Чиглэл</th>
                    <th className="text-right px-4 py-3 text-xs font-medium text-gray-500">Нийт цаг</th>
                    <th className="text-right px-4 py-3 text-xs font-medium text-gray-500">Цагийн тариф</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Үйлдэл</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map(c => (
                    <tr key={c.course_id} className="border-b border-gray-50 hover:bg-gray-50/50">
                      <td className="px-4 py-3 font-medium text-gray-800">{c.course_name}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                          [{c.subject.subject_code}] {c.subject.subject_name}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-gray-600">{c.required_hours}ц</td>
                      <td className="px-4 py-3 text-right text-gray-600">₮{Number(c.hourly_cost).toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => startEditCourse(c)}
                          className="text-xs text-blue-600 hover:text-blue-800 font-medium transition-colors">
                          Засах
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  )
}
