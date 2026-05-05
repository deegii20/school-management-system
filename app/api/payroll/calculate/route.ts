import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { JwtPayload } from '@/lib/jwt'

export const POST = withAuth(
  async (req: NextRequest, user: JwtPayload) => {
    let body: unknown
    try { body = await req.json() } catch {
      return NextResponse.json({ error: 'Буруу формат' }, { status: 400 })
    }

    const { month } = body as { month: string }
    if (!month) return NextResponse.json({ error: 'month шаардлагатай (YYYY-MM-01 формат)' }, { status: 400 })

    // Validate month format — must be first of month
    if (!/^\d{4}-\d{2}-01$/.test(month)) {
      return NextResponse.json(
        { error: `month формат буруу байна. Зөв формат: "2025-01-01" (сарын эхний өдөр)` },
        { status: 400 }
      )
    }

    // Create draft mid-month payments for all active employees
    const { error: draftError } = await supabaseAdmin.rpc(
      'sp_create_monthly_draft_payments',
      { p_payroll_month: month, p_created_by: user.username }
    )

    if (draftError) {
      return NextResponse.json(
        { error: `Draft үүсгэхэд алдаа: ${draftError.message}` },
        { status: 500 }
      )
    }

    // Count how many draft payments exist for this month
    const { count } = await supabaseAdmin
      .from('mid_month_payment')
      .select('*', { count: 'exact', head: true })
      .eq('payroll_month', month)

    return NextResponse.json({
      success: true,
      month,
      total: count ?? 0,
      message: `${month.slice(0, 7)} сарын ${count ?? 0} ажилтны урьдчилгаа цалин үүсгэгдлээ`,
    })
  },
  ['P', 'A'] // Only Principal and Accountant
)
