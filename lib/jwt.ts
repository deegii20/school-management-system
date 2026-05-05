import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET!

export interface JwtPayload {
  employeeId: number
  username: string
  userType: string  // P, V, A, H, T, S
  role: string
  iat?: number
  exp?: number
}

export function signToken(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' })
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload
  } catch {
    return null
  }
}

// Map user_type code → human readable label
export const USER_TYPE_LABEL: Record<string, string> = {
  P:  'Захирал',
  V:  'Дэд захирал',
  A:  'Нягтлан бодогч',
  H:  'Хүний нөөц',
  PM: 'Бага ангийн менежер',
  HM: 'Дунд/ахлах менежер',
  T:  'Багш',
  S:  'Ажилтан',
}

// Admin types that can see all data
// P=Principal, V=VicePrincipal, A=Accountant, H=HR
export const ADMIN_TYPES = ['P', 'V', 'A', 'H', 'PM', 'HM'] as const
export type AdminType = typeof ADMIN_TYPES[number]

export function isAdmin(userType: string): boolean {
  return ADMIN_TYPES.includes(userType as AdminType)
}
