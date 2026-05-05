import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { JwtPayload } from '@/lib/jwt'

export const GET = withAuth(
  async (_req: NextRequest, _user: JwtPayload) => {
    const [
      { count: totalEmployees },
      { count: totalTeachers },
      { count: pendingLeaves },
      { count: totalCourses },
      { data: roleStats },
      { data: recentLeaves },
    ] = await Promise.all([
      supabaseAdmin.from('employee').select('*', { count: 'exact', head: true }).is('resigned_date', null),
      supabaseAdmin.from('teacher').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('leave').select('*', { count: 'exact', head: true }).eq('status', 'Pending'),
      supabaseAdmin.from('course_schedule').select('*', { count: 'exact', head: true }).eq('status', 'Active'),
      supabaseAdmin.from('employee').select('role').is('resigned_date', null),
      supabaseAdmin.from('leave')
        .select('leave_id, start_date, end_date, type, status, employee:employee_id(first_name, last_name)')
        .eq('status', 'Pending')
        .order('start_date', { ascending: false })
        .limit(5),
    ])

    const roleCounts: Record<string, number> = {}
    roleStats?.forEach(({ role }) => {
      roleCounts[role] = (roleCounts[role] ?? 0) + 1
    })

    return NextResponse.json({
      stats: {
        totalEmployees: totalEmployees ?? 0,
        totalTeachers: totalTeachers ?? 0,
        pendingLeaves: pendingLeaves ?? 0,
        activeCourses: totalCourses ?? 0,
      },
      roleCounts,
      recentPendingLeaves: recentLeaves ?? [],
    })
  },
  ['P', 'V', 'A', 'H'] // Allow H (HR) to see stats too
)
