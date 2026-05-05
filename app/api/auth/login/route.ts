import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { signToken, USER_TYPE_LABEL } from '@/lib/jwt'

const loginSchema = z.object({
  username: z.string().min(1, 'Нэвтрэх нэр оруулна уу'),
  password: z.string().min(1, 'Нууц үг оруулна уу'),
})

export async function POST(req: NextRequest) {
  // 1. Validate input
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Буруу хүсэлтийн формат' }, { status: 400 })
  }

  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0].message },
      { status: 400 }
    )
  }

  const { username, password } = parsed.data

  // 2. Call DB authentication_function — returns user_type or 'E' on failure
  const { data, error } = await supabaseAdmin.rpc('authentication_function', {
    p_username: username,
    p_password: password,
  })

  if (error) {
    console.error('Auth function error:', error)
    return NextResponse.json({ error: 'Серверийн алдаа' }, { status: 500 })
  }

  const userType: string = data
  if (userType === 'E') {
    return NextResponse.json(
      { error: 'Нэвтрэх нэр эсвэл нууц үг буруу байна' },
      { status: 401 }
    )
  }

  // 3. Fetch employee details for JWT payload
  const { data: loginRow, error: loginError } = await supabaseAdmin
    .from('login')
    .select('employee_id, user_type, username')
    .eq('username', username)
    .single()

  if (loginError || !loginRow) {
    return NextResponse.json({ error: 'Хэрэглэгчийн мэдээлэл олдсонгүй' }, { status: 500 })
  }

  const { data: emp, error: empError } = await supabaseAdmin
    .from('employee')
    .select('first_name, last_name, role')
    .eq('employee_id', loginRow.employee_id)
    .single()

  if (empError || !emp) {
    return NextResponse.json({ error: 'Ажилтны мэдээлэл олдсонгүй' }, { status: 500 })
  }

  // 4. Sign JWT
  const token = signToken({
    employeeId: loginRow.employee_id,
    username: loginRow.username,
    userType: loginRow.user_type,
    role: emp.role,
  })

  return NextResponse.json({
    token,
    user: {
      employeeId: loginRow.employee_id,
      username: loginRow.username,
      userType: loginRow.user_type,
      userTypeLabel: USER_TYPE_LABEL[loginRow.user_type] ?? loginRow.user_type,
      firstName: emp.first_name,
      lastName: emp.last_name,
      role: emp.role,
    },
  })
}
