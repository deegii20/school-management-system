import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { withAuth } from '@/lib/middleware/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { JwtPayload, isAdmin } from '@/lib/jwt'

const leaveSchema = z.object({
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD формат шаардлагатай'),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD формат шаардлагатай'),
  type: z.enum(['Annual Leave', 'Unpaid Leave', 'Paid Sick', 'Unpaid Sick', 'Maternity', 'Paternity', 'Emergency']),
  reason: z.string().optional(),
})

export const GET = withAuth(async (req: NextRequest, user: JwtPayload) => {
  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const employeeId = searchParams.get('employee_id')

  let query = supabaseAdmin
    .from('leave')
    .select(`
      leave_id, employee_id, start_date, end_date, status, type, reason,
      approved_by, approved_at,
      employee:employee_id(first_name, last_name)
    `)
    .order('start_date', { ascending: false })

  if (!isAdmin(user.userType)) {
    query = query.eq('employee_id', user.employeeId)
  } else if (employeeId) {
    query = query.eq('employee_id', parseInt(employeeId))
  }

  if (status) query = query.eq('status', status)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: 'Мэдээлэл татахад алдаа гарлаа' }, { status: 500 })

  return NextResponse.json({ leaves: data })
})

export const POST = withAuth(async (req: NextRequest, user: JwtPayload) => {
  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Буруу формат' }, { status: 400 })
  }

  const parsed = leaveSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 })
  }

  const { start_date, end_date, type, reason } = parsed.data

  if (new Date(start_date) > new Date(end_date)) {
    return NextResponse.json({ error: 'Эхлэх огноо дуусах огнооноос хожуу байна' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('leave')
    .insert({
      employee_id: user.employeeId,
      start_date,
      end_date,
      type,
      reason: reason ?? null,
      status: 'Pending',
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: 'Чөлөөний хүсэлт үүсгэхэд алдаа гарлаа' }, { status: 500 })

  return NextResponse.json({ leave: data }, { status: 201 })
})
