import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { JwtPayload, isAdmin } from '@/lib/jwt'

export const GET = withAuth(async (req: NextRequest, user: JwtPayload) => {
  const { searchParams } = new URL(req.url)
  const semesterId = searchParams.get('semester_id')
  const employeeId = searchParams.get('employee_id')

  let query = supabaseAdmin
    .from('course_schedule')
    .select(`
      course_schedule_id, status,
      course:course_id(course_name, required_hours, hourly_cost),
      class:class_id(class_name, grade_group, classroom_number),
      semester:semester_id(semester_name, start_date, end_date, grade_group),
      time_slot:time_slot_id(day_of_week, start_time, end_time, period_number, slot_type),
      employee:employee_id(first_name, last_name, role)
    `)
    .eq('status', 'Active')
    .order('time_slot_id')

  // Teachers only see their own schedule
  if (!isAdmin(user.userType)) {
    query = query.eq('employee_id', user.employeeId)
  } else if (employeeId) {
    query = query.eq('employee_id', parseInt(employeeId))
  }

  if (semesterId) {
    query = query.eq('semester_id', parseInt(semesterId))
  }

  const { data, error } = await query

  if (error) {
    return NextResponse.json({ error: 'Хуваарь татахад алдаа гарлаа' }, { status: 500 })
  }

  return NextResponse.json({ schedules: data ?? [] })
})
