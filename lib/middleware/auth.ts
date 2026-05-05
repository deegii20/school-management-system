import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, JwtPayload } from '@/lib/jwt'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RouteHandler = (req: NextRequest, user: JwtPayload, context?: any) => Promise<NextResponse>

export function withAuth(handler: RouteHandler, allowedTypes?: string[]) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return async (req: NextRequest, context?: any): Promise<NextResponse> => {
    const authHeader = req.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Нэвтрэх шаардлагатай' }, { status: 401 })
    }

    const token = authHeader.slice(7)
    const user = verifyToken(token)

    if (!user) {
      return NextResponse.json({ error: 'Токен хүчингүй эсвэл хугацаа дууссан' }, { status: 401 })
    }

    if (allowedTypes && !allowedTypes.includes(user.userType)) {
      return NextResponse.json({ error: 'Энэ үйлдэл хийх эрх байхгүй' }, { status: 403 })
    }

    return handler(req, user, context)
  }
}
