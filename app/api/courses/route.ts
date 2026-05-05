import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { JwtPayload } from '@/lib/jwt'

// GET: all courses with subject info
export const GET = withAuth(async (_req: NextRequest, _user: JwtPayload) => {
  const { data, error } = await supabaseAdmin
    .from('course')
    .select('course_id, course_name, required_hours, hourly_cost, subject:subject_id(subject_id, subject_name, subject_code)')
    .order('course_name')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ courses: data ?? [] })
}, ['P', 'V', 'H', 'T'])

// POST: create a new course
export const POST = withAuth(async (req: NextRequest, _user: JwtPayload) => {
  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Буруу формат' }, { status: 400 })
  }

  const { course_name, subject_id, required_hours, hourly_cost } =
    body as { course_name: string; subject_id: number; required_hours: number; hourly_cost: number }

  if (!course_name?.trim()) return NextResponse.json({ error: 'Хичээлийн нэр оруулна уу' }, { status: 400 })
  if (!subject_id)          return NextResponse.json({ error: 'Хичээлийн чиглэл сонгоно уу' }, { status: 400 })
  if (!required_hours || required_hours <= 0) return NextResponse.json({ error: 'Нийт цаг 0-ээс их байх ёстой' }, { status: 400 })
  if (!hourly_cost || hourly_cost < 0) return NextResponse.json({ error: 'Цагийн тариф буруу байна' }, { status: 400 })

  const { data, error } = await supabaseAdmin
    .from('course')
    .insert({ course_name: course_name.trim(), subject_id, required_hours, hourly_cost })
    .select('course_id, course_name, required_hours, hourly_cost, subject:subject_id(subject_id, subject_name, subject_code)')
    .single()

  if (error) {
    console.error('Course create error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ course: data }, { status: 201 })
}, ['P', 'V', 'H', 'T'])

// PATCH: update a course
export const PATCH = withAuth(async (req: NextRequest, _user: JwtPayload) => {
  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Буруу формат' }, { status: 400 })
  }
  const { course_id, course_name, subject_id, required_hours, hourly_cost } =
    body as { course_id: number; course_name?: string; subject_id?: number; required_hours?: number; hourly_cost?: number }

  if (!course_id) return NextResponse.json({ error: 'course_id шаардлагатай' }, { status: 400 })

  const updates: Record<string, unknown> = {}
  if (course_name)     updates.course_name    = course_name.trim()
  if (subject_id)      updates.subject_id     = subject_id
  if (required_hours)  updates.required_hours = required_hours
  if (hourly_cost !== undefined) updates.hourly_cost = hourly_cost

  const { data, error } = await supabaseAdmin
    .from('course')
    .update(updates)
    .eq('course_id', course_id)
    .select('course_id, course_name, required_hours, hourly_cost, subject:subject_id(subject_id, subject_name, subject_code)')
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ course: data })
}, ['P', 'V', 'H', 'T'])
