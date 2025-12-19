"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useRouter } from "next/navigation"

export function AuthForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [isRegister, setIsRegister] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  
  const router = useRouter()
  const supabase = createClient()

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null) // Reset pesan setiap kali submit

    const { error } = isRegister 
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setMessage({ type: 'error', text: error.message })
    } else {
      // Reset form setelah berhasil
      setEmail("")
      setPassword("")

      if (isRegister) {
        setMessage({ type: 'success', text: "Pendaftaran berhasil! Silakan login." })
        setIsRegister(false) // Pindahkan ke mode login otomatis
      } else {
        router.push("/dashboard")
      }
    }
    setLoading(false)
  }

  return (
    <Card className="w-[350px]">
      <CardHeader>
        <CardTitle>{isRegister ? "Buat Akun" : "Masuk"}</CardTitle>
        <CardDescription>Masukkan email Anda untuk lanjut ke SpendWise.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleAuth} className="space-y-4">
          {/* Menampilkan pesan tanpa alert */}
          {message && (
            <div className={`p-3 text-sm rounded-md ${
              message.type === 'error' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'
            }`}>
              {message.text}
            </div>
          )}

          <Input 
            type="email" placeholder="Email" 
            value={email} onChange={(e) => setEmail(e.target.value)} required 
          />
          <Input 
            type="password" placeholder="Password" 
            value={password} onChange={(e) => setPassword(e.target.value)} required 
          />
          <Button className="w-full" type="submit" disabled={loading}>
            {loading ? "Memproses..." : isRegister ? "Daftar" : "Login"}
          </Button>
          <p 
            className="text-sm text-center cursor-pointer hover:underline text-slate-600"
            onClick={() => {
              setIsRegister(!isRegister)
              setMessage(null) // Reset pesan saat pindah mode
            }}
          >
            {isRegister ? "Sudah punya akun? Login" : "Belum punya akun? Daftar"}
          </p>
        </form>
      </CardContent>
    </Card>
  )
}