"use client"

import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts"

const COLORS = ["#6366f1", "#ec4899", "#f59e0b", "#10b981", "#3b82f6", "#f43f5e"];

export function TransactionChart({ selectedMonth, selectedYear }: { selectedMonth: string, selectedYear: string }) {
  const supabase = createClient()

  const { data: transactions } = useQuery({
    queryKey: ["transactions"],
    queryFn: async () => {
      const { data } = await supabase.from("transactions").select("*")
      return data || []
    }
  })

  const chartData = useMemo(() => {
    if (!transactions) return []
    const filtered = transactions.filter(t => {
      const d = new Date(t.date)
      return d.getMonth().toString() === selectedMonth && d.getFullYear().toString() === selectedYear && t.type === 'expense'
    })
    const categoryTotals: Record<string, number> = {}
    filtered.forEach(t => { categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount })
    return Object.keys(categoryTotals).map(cat => ({ name: cat, value: categoryTotals[cat] }))
  }, [transactions, selectedMonth, selectedYear])

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Distribusi Pengeluaran</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%" cy="50%"
                  innerRadius={60} outerRadius={100}
                  paddingAngle={5} dataKey="value"
                >
                  {chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="none" />)}
                </Pie>
                <Tooltip formatter={(val: number | undefined) => `Rp ${val?.toLocaleString() ?? 0}`} />
                <Legend iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground border-2 border-dashed rounded-lg">
              Tidak ada data.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}