import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { JwtPayload, isAdmin } from '@/lib/jwt'

export const GET = withAuth(async (req: NextRequest, user: JwtPayload) => {
  const { searchParams } = new URL(req.url)
  const roleFilter = searchParams.get('role')
  const search = searchParams.get('search')

  let query = supabaseAdmin
    .from('employee')
    .select('employee_id, first_name, last_name, role, employed_date, resigned_date, base_salary, phone_number')
    .order('first_name')

  // Non-admin users can only see their own record
  if (!isAdmin(user.userType)) {
    query = query.eq('employee_id', user.employeeId)
  } else {
    // Admin filters
    if (roleFilter) query = query.eq('role', roleFilter)
    if (search) query = query.or(`first_name.ilike.%${search}%,last_name.ilike.%${search}%`)
  }

  const { data, error } = await query

  if (error) {
    console.error('Employee fetch error:', error)
    return NextResponse.json({ error: 'Мэдээлэл татахад алдаа гарлаа' }, { status: 500 })
  }

  return NextResponse.json({ employees: data, total: data?.length ?? 0 })
})
