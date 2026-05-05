import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { JwtPayload, isAdmin } from '@/lib/jwt'

export const GET = withAuth(async (req: NextRequest, user: JwtPayload) => {
  const { searchParams } = new URL(req.url)
  const dateFrom   = searchParams.get('from')
  const dateTo     = searchParams.get('to')
  const employeeId = searchParams.get('employee_id')

  let query = supabaseAdmin
    .from('time_record')
    .select(`
      time_record_id, date, check_in_time, check_out_time, status,
      recorded_normal_ot, recorded_weekend_ot, recorded_holiday_ot,
      approved_normal_ot, approved_weekend_ot, approved_holiday_ot,
      approved_status, ot_rejection_reason,
      employee:employee_id(first_name, last_name, role)
    `)
    .order('date', { ascending: false })

  if (!isAdmin(user.userType)) {
    query = query.eq('employee_id', user.employeeId)
  } else if (employeeId) {
    query = query.eq('employee_id', parseInt(employeeId))
  }

  if (dateFrom) query = query.gte('date', dateFrom)
  if (dateTo)   query = query.lte('date', dateTo)

  const { data, error } = await query.limit(200)
  if (error) {
    console.error('Attendance GET error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ records: data ?? [] })
})

export const POST = withAuth(async (req: NextRequest, user: JwtPayload) => {
  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Буруу формат' }, { status: 400 })
  }

  const { action } = body as { action: 'checkin' | 'checkout' }

  if (action === 'checkin') {
    const { error } = await supabaseAdmin.rpc('sp_check_in', {
      p_employee_id: user.employeeId,
    })
    if (error) {
      // Already checked in is not really an error
      if (error.message?.includes('already')) {
        return NextResponse.json({ success: true, message: 'Өнөөдөр аль хэдийн ирц бүртгэгдсэн байна' })
      }
      console.error('sp_check_in error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    return NextResponse.json({ success: true, message: 'Ирц амжилттай бүртгэгдлээ ✓' })
  }

  if (action === 'checkout') {
    const { error } = await supabaseAdmin.rpc('sp_check_out', {
      p_employee_id: user.employeeId,
    })
    if (error) {
      if (error.message?.includes('already checked out')) {
        return NextResponse.json({ success: true, message: 'Өнөөдөр аль хэдийн явц бүртгэгдсэн байна' })
      }
      if (error.message?.includes('no check-in') || error.message?.includes('Check in first')) {
        return NextResponse.json({ error: 'Эхлээд ирц бүртгэнэ үү' }, { status: 400 })
      }
      console.error('sp_check_out error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    return NextResponse.json({ success: true, message: 'Явц амжилттай бүртгэгдлээ ✓' })
  }

  return NextResponse.json({ error: 'action: checkin эсвэл checkout байх ёстой' }, { status: 400 })
})
