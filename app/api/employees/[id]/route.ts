import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { JwtPayload, isAdmin } from '@/lib/jwt'

export const GET = withAuth(async (_req: NextRequest, user: JwtPayload, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params
  const employeeId = parseInt(id)

  if (isNaN(employeeId)) {
    return NextResponse.json({ error: 'Буруу ID' }, { status: 400 })
  }

  // Non-admin can only see themselves
  if (!isAdmin(user.userType) && user.employeeId !== employeeId) {
    return NextResponse.json({ error: 'Эрх байхгүй' }, { status: 403 })
  }

  const { data, error } = await supabaseAdmin
    .from('employee')
    .select(`
      employee_id, first_name, last_name, birthdate, ssn, bank_number,
      phone_number, employed_date, resigned_date, base_salary, hourly_rate,
      bonus_multiplier, skill_multiplier, role
    `)
    .eq('employee_id', employeeId)
    .single()

  if (error || !data) {
    return NextResponse.json({ error: 'Ажилтан олдсонгүй' }, { status: 404 })
  }

  return NextResponse.json({ employee: data })
})
