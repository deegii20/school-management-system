import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { JwtPayload } from '@/lib/jwt'

// Primary manager employee IDs — Anna1 = emp 1
// High manager employee IDs   — Ganbaatar8 = emp 8
const PRIMARY_MANAGER_ID = 1
const HIGH_MANAGER_ID    = 8

function getGradeGroups(user: JwtPayload): string[] {
  if (['P','V','H'].includes(user.userType)) return ['Primary','Middle','High']
  if (user.userType === 'T') {
    if (user.employeeId === PRIMARY_MANAGER_ID) return ['Primary']
    if (user.employeeId === HIGH_MANAGER_ID)    return ['Middle','High']
  }
  return []
}

export const GET = withAuth(async (req: NextRequest, user: JwtPayload) => {
  const { searchParams } = new URL(req.url)
  const semesterId  = searchParams.get('semester_id')
  const gradeGroups = getGradeGroups(user)

  if (gradeGroups.length === 0) {
    return NextResponse.json({ error: 'Эрх хүрэхгүй байна' }, { status: 403 })
  }

  const [
    { data: semesters },
    { data: classes },
    { data: courses },
    { data: teachers },
    { data: timeSlots },
    { data: subjects },
    { data: schedules },
  ] = await Promise.all([
    supabaseAdmin
      .from('semester')
      .select('semester_id, semester_name, grade_group, start_date, end_date')
      .in('grade_group', gradeGroups)
      .gte('end_date', new Date().toISOString().split('T')[0])
      .order('start_date'),

    supabaseAdmin
      .from('classes')
      .select('class_id, class_name, grade_group, academic_year')
      .in('grade_group', gradeGroups)
      .order('class_name'),

    supabaseAdmin
      .from('course')
      .select('course_id, course_name, required_hours, hourly_cost, subject:subject_id(subject_id, subject_name, subject_code)')
      .order('course_name'),

    // Teachers filtered by grade group
    gradeGroups.includes('Primary') && !gradeGroups.includes('Middle')
      ? supabaseAdmin.from('employee').select('employee_id, first_name, last_name, role')
          .eq('role', 'Primary Teacher').is('resigned_date', null).order('first_name')
      : gradeGroups.includes('Middle') || gradeGroups.includes('High')
        ? supabaseAdmin.from('employee').select('employee_id, first_name, last_name, role')
            .in('role', ['Middle Teacher','High Teacher']).is('resigned_date', null).order('first_name')
        : supabaseAdmin.from('employee').select('employee_id, first_name, last_name, role')
            .in('role', ['Primary Teacher','Middle Teacher','High Teacher'])
            .is('resigned_date', null).order('first_name'),

    supabaseAdmin
      .from('time_slot')
      .select('time_slot_id, period_number, start_time, end_time, day_of_week, slot_type')
      .eq('slot_type', 'Teaching')
      .order('day_of_week').order('period_number'),

    supabaseAdmin
      .from('subject')
      .select('subject_id, subject_name, subject_code')
      .order('subject_name'),

    semesterId
      ? supabaseAdmin
          .from('course_schedule')
          .select(`
            course_schedule_id, status, employee_id,
            course:course_id(course_id, course_name, hourly_cost),
            class:class_id(class_id, class_name, grade_group),
            time_slot:time_slot_id(time_slot_id, day_of_week, period_number, start_time, end_time),
            employee:employee_id(employee_id, first_name, last_name)
          `)
          .eq('semester_id', parseInt(semesterId))
          .in('status', ['Active','Substituted'])
          .order('time_slot_id')
      : { data: [] },
  ])

  return NextResponse.json({
    semesters: semesters ?? [],
    classes:   classes   ?? [],
    courses:   courses   ?? [],
    teachers:  teachers  ?? [],
    timeSlots: timeSlots ?? [],
    subjects:  subjects  ?? [],
    schedules: schedules ?? [],
    gradeGroups,
  })
}, ['P', 'V', 'H', 'T'])

export const POST = withAuth(async (req: NextRequest, user: JwtPayload) => {
  const gradeGroups = getGradeGroups(user)
  if (gradeGroups.length === 0) return NextResponse.json({ error: 'Эрх хүрэхгүй байна' }, { status: 403 })

  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Буруу формат' }, { status: 400 })
  }

  const { course_id, class_id, semester_id, employee_id, time_slot_id } =
    body as { course_id:number; class_id:number; semester_id:number; employee_id:number; time_slot_id:number }

  if (!course_id || !class_id || !semester_id || !employee_id || !time_slot_id) {
    return NextResponse.json({ error: 'Бүх талбарыг бөглөнө үү' }, { status: 400 })
  }

  // Verify the class belongs to this manager's grade group
  const { data: cls } = await supabaseAdmin
    .from('classes').select('grade_group').eq('class_id', class_id).single()
  if (cls && !gradeGroups.includes(cls.grade_group)) {
    return NextResponse.json({ error: 'Энэ ангид хандах эрх байхгүй' }, { status: 403 })
  }

  // Check conflicts
  const { data: classConflict } = await supabaseAdmin
    .from('course_schedule').select('course_schedule_id')
    .eq('class_id', class_id).eq('time_slot_id', time_slot_id)
    .eq('semester_id', semester_id).eq('status', 'Active').maybeSingle()
  if (classConflict) return NextResponse.json({ error: 'Энэ анги уг цагт өөр хичээлтэй байна' }, { status: 409 })

  const { data: teacherConflict } = await supabaseAdmin
    .from('course_schedule').select('course_schedule_id')
    .eq('employee_id', employee_id).eq('time_slot_id', time_slot_id)
    .eq('semester_id', semester_id).eq('status', 'Active').maybeSingle()
  if (teacherConflict) return NextResponse.json({ error: 'Энэ багш уг цагт өөр ангид хичээллэж байна' }, { status: 409 })

  const { data, error } = await supabaseAdmin
    .from('course_schedule')
    .insert({ course_id, class_id, semester_id, employee_id, time_slot_id, status: 'Active' })
    .select().single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ schedule: data }, { status: 201 })
}, ['P', 'V', 'H', 'T'])

export const PATCH = withAuth(async (req: NextRequest, _user: JwtPayload) => {
  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Буруу формат' }, { status: 400 })
  }
  const { course_schedule_id, employee_id, status } =
    body as { course_schedule_id:number; employee_id?:number; status?:string }

  if (!course_schedule_id) return NextResponse.json({ error: 'course_schedule_id шаардлагатай' }, { status: 400 })

  const updates: Record<string, unknown> = {}
  if (employee_id !== undefined) updates.employee_id = employee_id
  if (status !== undefined)      updates.status      = status

  const { data, error } = await supabaseAdmin
    .from('course_schedule').update(updates).eq('course_schedule_id', course_schedule_id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ schedule: data })
}, ['P', 'V', 'H', 'T'])

export const DELETE = withAuth(async (req: NextRequest, _user: JwtPayload) => {
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id шаардлагатай' }, { status: 400 })
  const { error } = await supabaseAdmin
    .from('course_schedule').update({ status: 'Cancelled' }).eq('course_schedule_id', parseInt(id))
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}, ['P', 'V', 'H', 'T'])
