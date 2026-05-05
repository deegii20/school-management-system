import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { withAuth } from '@/lib/middleware/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { JwtPayload } from '@/lib/jwt'

const approveSchema = z.object({
  status: z.enum(['Approved', 'Rejected']),
})

export const PATCH = withAuth(
  async (req: NextRequest, user: JwtPayload, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params
    const leaveId = parseInt(id)
    if (isNaN(leaveId)) {
      return NextResponse.json({ error: 'Буруу leave ID' }, { status: 400 })
    }

    let body: unknown
    try { body = await req.json() } catch {
      return NextResponse.json({ error: 'Буруу формат' }, { status: 400 })
    }

    const parsed = approveSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 })
    }

    // Params passed alphabetically by Supabase RPC: p_approved_by, p_leave_id, p_status
    const { error } = await supabaseAdmin.rpc('sp_approve_leave', {
      p_approved_by: user.username,
      p_leave_id:    leaveId,
      p_status:      parsed.data.status,
    })

    if (error) {
      if (error.message?.includes('Only Principal')) {
        return NextResponse.json(
          { error: 'Зөвхөн Захирал эсвэл Дэд захирал чөлөө зөвшөөрөх эрхтэй' },
          { status: 403 }
        )
      }
      if (error.message?.includes('not found or not Pending')) {
        return NextResponse.json(
          { error: 'Чөлөөний хүсэлт олдсонгүй эсвэл аль хэдийн шийдвэрлэгдсэн байна' },
          { status: 404 }
        )
      }
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  },
  ['P', 'V']
)
