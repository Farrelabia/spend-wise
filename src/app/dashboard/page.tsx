"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase"
import { TransactionForm } from "@/components/transaction-form"
import { TransactionList } from "@/components/transaction-list"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { SummaryStats } from "@/components/summary-stats"
import { TransactionChart } from "@/components/transaction-chart"
import { LogOut, LayoutDashboard } from "lucide-react"

export default function DashboardPage() {
  const supabase = createClient()
  const router = useRouter()

  // State Global Filter (diangkat ke sini agar Summary & Chart tersinkronisasi)
  const [month, setMonth] = useState(new Date().getMonth().toString())
  const [year, setYear] = useState(new Date().getFullYear().toString())

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push("/")
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8 overflow-x-hidden">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header Minimalis */}
        <header className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="bg-slate-900 p-2 rounded-lg">
              <LayoutDashboard className="text-white h-5 w-5 md:h-6 md:w-6" />
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">SpendWise</h1>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleLogout} 
            className="text-muted-foreground hover:text-red-600 transition-colors"
          >
            <LogOut className="mr-2 h-4 w-4" /> 
            <span className="hidden sm:inline">Logout</span>
          </Button>
        </header>

        {/* Top Section: Summary (Kiri - 7) & Chart (Kanan - 5) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7">
            {/* Filter ada di dalam komponen ini sesuai revisi sebelumnya */}
            <SummaryStats 
              month={month} setMonth={setMonth} 
              year={year} setYear={setYear} 
            />
          </div>
          <div className="lg:col-span-5">
            <TransactionChart 
              selectedMonth={month} 
              selectedYear={year} 
            />
          </div>
        </div>

        {/* Bottom Section: Form & List */}
        <div className="grid grid-cols-1 lg:grid-cols-[350px_1fr] gap-8">
          <aside className="h-fit">
            <TransactionForm />
          </aside>
          <section className="overflow-hidden"> {/* Pengaman tambahan untuk tabel */}
            <TransactionList />
          </section>
        </div>
      </div>
    </main>
  )
}