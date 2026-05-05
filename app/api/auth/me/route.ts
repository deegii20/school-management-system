import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware/auth'
import { JwtPayload, USER_TYPE_LABEL } from '@/lib/jwt'

export const GET = withAuth(async (_req: NextRequest, user: JwtPayload) => {
  return NextResponse.json({
    employeeId: user.employeeId,
    username: user.username,
    userType: user.userType,
    userTypeLabel: USER_TYPE_LABEL[user.userType] ?? user.userType,
    role: user.role,
  })
})
