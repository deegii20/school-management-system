import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { JwtPayload } from '@/lib/jwt'

export const GET = withAuth(
  async (req: NextRequest, _user: JwtPayload) => {
    const { searchParams } = new URL(req.url)
    const month = searchParams.get('month')
    let query = supabaseAdmin
      .from('mid_month_payment')
      .select('mid_month_payment_id, employee_id, payroll_month, advance_amount, status, payment_date, employee:employee_id(first_name, last_name, role)')
      .order('employee_id')
    if (month) query = query.eq('payroll_month', month)
    const { data, error } = await query
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ payments: data })
  },
  ['P', 'A']
)
