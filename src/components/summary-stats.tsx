"use client"

import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowUpCircle, ArrowDownCircle, Wallet } from "lucide-react"

interface SummaryProps {
  month: string;
  setMonth: (v: string) => void;
  year: string;
  setYear: (v: string) => void;
}

export function SummaryStats({ month, setMonth, year, setYear }: SummaryProps) {
  const supabase = createClient()
  const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]
  const years = Array.from({ length: 5 }, (_, i) => (new Date().getFullYear() - i).toString())

  const { data: transactions } = useQuery({
    queryKey: ["transactions"],
    queryFn: async () => {
      const { data } = await supabase.from("transactions").select("*")
      return data || []
    },
  })

  const totals = useMemo(() => {
    if (!transactions) return { income: 0, expense: 0, balance: 0 }
    const filtered = transactions.filter((t) => {
      const d = new Date(t.date)
      return d.getMonth().toString() === month && d.getFullYear().toString() === year
    })
    return filtered.reduce((acc, t) => {
      if (t.type === "income") acc.income += t.amount
      else acc.expense += t.amount
      acc.balance = acc.income - acc.expense
      return acc
    }, { income: 0, expense: 0, balance: 0 })
  }, [transactions, month, year])

  const formatIDR = (val: number) => new Intl.NumberFormat("id-ID", { 
    style: "currency", 
    currency: "IDR", 
    minimumFractionDigits: 0 
  }).format(val)

  return (
    <Card className="h-full bg-white border shadow-sm overflow-hidden flex flex-col relative">
      {/* Dekorasi Ikon (Transparan & Aman dari Overflow) */}
      <div className="absolute right-[-10px] bottom-[-10px] opacity-[0.03] pointer-events-none">
        <Wallet size={180} />
      </div>

      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-6 relative z-10 border-b bg-slate-50/50">
        <CardTitle className="text-xs font-bold text-slate-500 uppercase tracking-widest">
          Ringkasan Finansial
        </CardTitle>
        
        {/* Filter Container */}
        <div className="flex items-center gap-1 bg-white p-1 rounded-md border shadow-sm">
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="w-[105px] h-7 border-none bg-transparent text-[11px] font-medium focus:ring-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map((m, i) => (
                <SelectItem key={i} value={i.toString()}>{m}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="w-[1px] h-3 bg-slate-200" />
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="w-[75px] h-7 border-none bg-transparent text-[11px] font-medium focus:ring-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((y) => (
                <SelectItem key={y} value={y}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent className="pt-8 relative z-10 flex-1 flex flex-col justify-center gap-8">
        {/* Saldo Utama */}
        <div className="text-center md:text-left">
          <p className="text-slate-500 text-xs font-medium mb-2 uppercase tracking-tight">Sisa Saldo Bulan Ini</p>
          <h2 className="text-4xl md:text-5xl font-black tracking-tighter text-slate-900 break-words">
            {formatIDR(totals.balance)}
          </h2>
        </div>

        {/* Divider */}
        <div className="h-[1px] w-full bg-slate-100" />

        {/* Grid Pemasukan & Pengeluaran */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-green-50/50 border border-green-100/50 space-y-1">
            <div className="flex items-center gap-1.5 text-green-600 text-[10px] font-bold uppercase tracking-wider">
              <ArrowUpCircle className="h-3.5 w-3.5" /> Pemasukan
            </div>
            <p className="text-lg md:text-xl font-bold text-green-700">{formatIDR(totals.income)}</p>
          </div>
          
          <div className="p-4 rounded-xl bg-red-50/50 border border-red-100/50 space-y-1">
            <div className="flex items-center gap-1.5 text-red-600 text-[10px] font-bold uppercase tracking-wider">
              <ArrowDownCircle className="h-3.5 w-3.5" /> Pengeluaran
            </div>
            <p className="text-lg md:text-xl font-bold text-red-700">{formatIDR(totals.expense)}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}