import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { JwtPayload, isAdmin } from '@/lib/jwt'

export const GET = withAuth(async (req: NextRequest, user: JwtPayload) => {
  const { searchParams } = new URL(req.url)
  const month = searchParams.get('month')       // e.g. "2025-05-01"
  const employeeId = searchParams.get('employee_id')
  const status = searchParams.get('status')

  let query = supabaseAdmin
    .from('payroll_calculation')
    .select(`
      payroll_id, employee_id, payroll_month, payment_date, payroll_status,
      base_salary:employee_id(base_salary),
      gross_salary, net_salary, income_tax_deduction, social_insurance_deduction,
      bonus_allowance, skill_allowance, seniority_allowance,
      normal_ot_allowance, weekend_ot_allowance, holiday_ot_allowance,
      total_allowance, other_deduction_total,
      employee:employee_id(first_name, last_name, role)
    `)
    .order('payroll_month', { ascending: false })

  if (!isAdmin(user.userType)) {
    query = query.eq('employee_id', user.employeeId)
  } else if (employeeId) {
    query = query.eq('employee_id', parseInt(employeeId))
  }

  if (month) query = query.eq('payroll_month', month)
  if (status) query = query.eq('payroll_status', status)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: 'Цалингийн мэдээлэл татахад алдаа гарлаа' }, { status: 500 })

  return NextResponse.json({ payrolls: data })
})
