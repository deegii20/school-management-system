'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useApi } from '@/hooks/useApi'

interface Payroll {
  payroll_id: number
  employee_id: number
  payroll_month: string
  payment_date: string
  payroll_status: string
  hourly_rate_used: number
  worked_hours: number
  total_course_hours: number
  bonus_allowance: number
  skill_allowance: number
  seniority_allowance: number
  normal_ot_allowance: number
  weekend_ot_allowance: number
  holiday_ot_allowance: number
  teaching_hours_allowance: number
  total_allowance: number
  gross_salary: number
  social_insurance_deduction: number
  income_tax_exemption: number
  income_tax_deduction: number
  other_deduction_total: number
  net_salary_carried_forward: number
  net_salary: number
  created_by: string
  approved_by: string
  employee?: { first_name: string; last_name: string; role: string }
}

const fmt = (n: number | null | undefined) =>
  n != null && n !== 0 ? `₮${Number(n).toLocaleString()}` : '—'
const fmtH = (n: number | null | undefined) =>
  n != null && n !== 0 ? `${Number(n).toFixed(1)}ц` : '—'

const STATUS_COLOR: Record<string, string> = {
  Draft:      'bg-gray-100 text-gray-600',
  Approved:   'bg-blue-50 text-blue-700',
  Paid:       'bg-emerald-50 text-emerald-700',
  Processing: 'bg-amber-50 text-amber-700',
  Cancelled:  'bg-red-50 text-red-600',
}

function Row({ label, value, highlight, indent }: {
  label: string; value: string; highlight?: boolean; indent?: boolean
}) {
  return (
    <div className={`flex justify-between items-center py-1.5 ${
      indent ? 'pl-4' : ''} ${highlight ? 'border-t border-gray-200 mt-1 pt-2.5' : ''}`}>
      <span className={`text-sm ${highlight ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>{label}</span>
      <span className={`text-sm font-medium ${highlight ? 'text-gray-900' : 'text-gray-700'}`}>{value}</span>
    </div>
  )
}

function Section({ title, children, color }: { title: string; children: React.ReactNode; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wider ${color}`}>{title}</div>
      <div className="px-4 pb-3 pt-1">{children}</div>
    </div>
  )
}

export default function PayrollPage() {
  const { user, isAdmin } = useAuth()
  const { apiFetch } = useApi()
  const [payrolls, setPayrolls] = useState<Payroll[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Payroll | null>(null)

  useEffect(() => {
    apiFetch('/api/payroll')
      .then(d => { setPayrolls(d.payrolls ?? []); if (d.payrolls?.[0]) setSelected(d.payrolls[0]) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-5">
        <h1 className="text-xl font-semibold text-gray-900">Цалин</h1>
        <p className="text-sm text-gray-500 mt-0.5">Цалингийн дэлгэрэнгүй мэдээлэл</p>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border p-10 text-center text-sm text-gray-400">Уншиж байна...</div>
      ) : payrolls.length === 0 ? (
        <div className="bg-white rounded-xl border p-10 text-center">
          <p className="text-sm text-gray-500">Цалингийн бүртгэл байхгүй байна</p>
          <p className="text-xs text-gray-400 mt-1">Нягтлан цалин тооцоо хийсний дараа харагдана</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Зүүн — жагсаалт */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
                <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Цалингийн жагсаалт</p>
              </div>
              <div className="divide-y divide-gray-50 max-h-[70vh] overflow-y-auto">
                {payrolls.map(p => (
                  <button key={p.payroll_id} onClick={() => setSelected(p)}
                    className={`w-full text-left px-4 py-3 transition-all hover:bg-gray-50
                      ${selected?.payroll_id === p.payroll_id ? 'bg-blue-50 border-l-2 border-blue-500' : ''}`}>
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-800">
                        {p.employee ? `${p.employee.first_name} ${p.employee.last_name}` : `#${p.employee_id}`}
                      </p>
                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full
                        ${STATUS_COLOR[p.payroll_status] ?? 'bg-gray-100 text-gray-600'}`}>
                        {p.payroll_status}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(p.payroll_month).toLocaleDateString('mn-MN', { year:'numeric', month:'long' })}
                    </p>
                    <p className="text-sm font-semibold text-emerald-600 mt-0.5">
                      {fmt(p.net_salary)}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Баруун — дэлгэрэнгүй */}
          {selected && (
            <div className="lg:col-span-2 space-y-3">

              {/* Толгой мэдээлэл */}
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-gray-900">
                      {selected.employee ? `${selected.employee.first_name} ${selected.employee.last_name}` : `Ажилтан #${selected.employee_id}`}
                    </h2>
                    <p className="text-sm text-gray-500">{selected.employee?.role}</p>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full
                      ${STATUS_COLOR[selected.payroll_status] ?? 'bg-gray-100'}`}>
                      {selected.payroll_status}
                    </span>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(selected.payroll_month).toLocaleDateString('mn-MN', { year:'numeric', month:'long' })}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 mt-4">
                  <div className="bg-emerald-50 rounded-lg p-3 text-center">
                    <p className="text-xs text-emerald-600 mb-1">Цэвэр цалин</p>
                    <p className="text-lg font-bold text-emerald-700">{fmt(selected.net_salary)}</p>
                  </div>
                  <div className="bg-blue-50 rounded-lg p-3 text-center">
                    <p className="text-xs text-blue-600 mb-1">Нийт цалин</p>
                    <p className="text-lg font-bold text-blue-700">{fmt(selected.gross_salary)}</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                    <p className="text-xs text-gray-500 mb-1">Цагийн тариф</p>
                    <p className="text-lg font-bold text-gray-700">{fmt(selected.hourly_rate_used)}</p>
                  </div>
                </div>
              </div>

              {/* Цагийн мэдээлэл */}
              <Section title="⏱ Цагийн мэдээлэл" color="bg-gray-50 text-gray-700">
                <Row label="Ажилласан нийт цаг" value={fmtH(selected.worked_hours)} />
                <Row label="Хичээлийн нийт цаг" value={fmtH(selected.total_course_hours)} />
              </Section>

              {/* Нэмэгдлүүд */}
              <Section title="➕ Нэмэгдлүүд" color="bg-emerald-50 text-emerald-800">
                <Row label="Хичээлийн цагийн нэмэгдэл" value={fmt(selected.teaching_hours_allowance)} indent />
                <Row label="Урамшуулал (bonus)" value={fmt(selected.bonus_allowance)} indent />
                <Row label="Ур чадварын нэмэгдэл" value={fmt(selected.skill_allowance)} indent />
                <Row label="Ажилласан жилийн нэмэгдэл" value={fmt(selected.seniority_allowance)} indent />
                <Row label="Хэвийн илүү цагийн нэмэгдэл" value={fmt(selected.normal_ot_allowance)} indent />
                <Row label="Амралтын өдрийн илүү цаг" value={fmt(selected.weekend_ot_allowance)} indent />
                <Row label="Баяр ёслолын илүү цаг" value={fmt(selected.holiday_ot_allowance)} indent />
                <Row label="Нийт нэмэгдэл" value={fmt(selected.total_allowance)} highlight />
              </Section>

              {/* Цалингийн тооцоо */}
              <Section title="💰 Цалингийн тооцоо" color="bg-blue-50 text-blue-800">
                <Row label="Нийт цалин (gross)" value={fmt(selected.gross_salary)} highlight />
              </Section>

              {/* Суутгалууд */}
              <Section title="➖ Суутгалууд" color="bg-red-50 text-red-800">
                <Row label="НДШ суутгал" value={fmt(selected.social_insurance_deduction)} indent />
                <Row label="ААНОАТ чөлөөлөлт" value={fmt(selected.income_tax_exemption)} indent />
                <Row label="ААНОАТ (10%)" value={fmt(selected.income_tax_deduction)} indent />
                <Row label="Бусад суутгал" value={fmt(selected.other_deduction_total)} indent />
                {selected.net_salary_carried_forward !== 0 && (
                  <Row label="Шилжүүлсэн дүн" value={fmt(selected.net_salary_carried_forward)} indent />
                )}
              </Section>

              {/* Цэвэр цалин */}
              <div className="bg-emerald-600 rounded-xl p-4 text-white">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-emerald-100 text-sm">Цэвэр цалин</p>
                    <p className="text-xs text-emerald-200 mt-0.5">
                      Олгох огноо: {selected.payment_date}
                    </p>
                  </div>
                  <p className="text-2xl font-bold">{fmt(selected.net_salary)}</p>
                </div>
              </div>

              {/* Баталгаажуулалт */}
              <div className="bg-white rounded-xl border border-gray-200 p-4 text-xs text-gray-500 space-y-1">
                {selected.created_by && <p>Үүсгэсэн: <span className="text-gray-700">{selected.created_by}</span></p>}
                {selected.approved_by && <p>Батласан: <span className="text-gray-700">{selected.approved_by}</span></p>}
              </div>

            </div>
          )}
        </div>
      )}
    </div>
  )
}
