"use client"

import { useState, useRef } from "react" // Tambahkan useRef
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { createClient } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { format } from "date-fns"
import { id } from "date-fns/locale"
import { CalendarIcon, Sparkles, Loader2 } from "lucide-react" // Ikon AI
import { cn } from "@/lib/utils"
import { toast } from "sonner"

interface TransactionFormProps {
  editData?: any;
  onSuccess?: () => void;
}

export function TransactionForm({ editData, onSuccess }: TransactionFormProps) {
  const queryClient = useQueryClient()
  const supabase = createClient()
  const fileInputRef = useRef<HTMLInputElement>(null) // Ref untuk input file

  // States
  const [title, setTitle] = useState(editData?.title || "")
  const [amount, setAmount] = useState<number | "">(editData?.amount || "")
  const [displayAmount, setDisplayAmount] = useState(editData?.amount ? editData.amount.toLocaleString("id-ID") : "")
  const [type, setType] = useState(editData?.type || "expense")
  const [category, setCategory] = useState(editData?.category || "Food")
  const [date, setDate] = useState<Date>(editData?.date ? new Date(editData.date) : new Date())
  const [isScanning, setIsScanning] = useState(false) // State loading AI

  // Helper: File to Base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  // Fungsi Handle Scan Struk
  const handleScanReceipt = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsScanning(true);
      const loadingToast = toast.loading("AI sedang menganalisis struk...");

      // 1. Convert ke Base64
      const base64Data = await fileToBase64(file);
      const base64String = base64Data.split(",")[1]; // Ambil datanya saja tanpa prefix data:image/...

      // 2. Panggil API Route (Pastikan Anda sudah membuat api/ocr/route.ts)
      const response = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64String }),
      });

      // if (!response.ok) throw new Error("Gagal memproses struk");
      // Ganti bagian ini di handleScanReceipt
      if (!response.ok) {
        const errorData = await response.json(); // Ambil detail error dari server
        console.error("Detail Error API:", errorData); // Muncul di Console Browser (F12)
        throw new Error(errorData.error || "Gagal memproses struk");
      } 

      const data = await response.json();

      // 3. Isi Form secara otomatis
      setTitle(data.title || "");
      setAmount(Number(data.amount) || 0);
      setDisplayAmount(Number(data.amount).toLocaleString("id-ID"));
      setCategory(data.category || "Other");
      if (data.date) setDate(new Date(data.date));

      toast.dismiss(loadingToast);
      toast.success("Data struk berhasil diekstrak!", {
        description: "Silakan periksa kembali sebelum menyimpan.",
      });
    } catch (error) {
      console.error(error);
      toast.error("AI gagal membaca struk. Coba foto yang lebih jelas.");
    } finally {
      setIsScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = ""; // Reset input file
    }
  };

  const mutation = useMutation({
    mutationFn: async (payload: any) => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Silakan login terlebih dahulu")
      if (editData?.id) {
        await supabase.from("transactions").update(payload).eq("id", editData.id)
      } else {
        await supabase.from("transactions").insert({ ...payload, user_id: user.id })
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] })
      toast.success(editData ? "Berhasil diperbarui" : "Berhasil ditambahkan")
      if (!editData) {
        setTitle(""); setAmount(""); setDisplayAmount(""); setDate(new Date())
      }
      if (onSuccess) onSuccess()
    }
  })

  return (
    <Card className={cn(editData && "border-0 shadow-none")}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="text-lg font-bold">
          {editData ? "Edit Transaksi" : "Tambah Transaksi"}
        </CardTitle>

        {/* Button Scan AI */}
        {!editData && (
          <>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              ref={fileInputRef}
              onChange={handleScanReceipt}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 border-dashed border-primary text-primary hover:bg-primary/5"
              onClick={() => fileInputRef.current?.click()}
              disabled={isScanning}
            >
              {isScanning ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {isScanning ? "Scanning..." : "Scan Struk"}
            </Button>
          </>
        )}
      </CardHeader>

      <CardContent>
        <form onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate({ title, amount, type, category, date: format(date, "yyyy-MM-dd") })
        }} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Judul</label>
            <Input placeholder="Kopi Kenangan" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Nominal</label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-sm text-muted-foreground">Rp</span>
              <Input
                className="pl-9"
                value={displayAmount}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  const num = parseInt(val, 10) || 0;
                  setAmount(num);
                  setDisplayAmount(num.toLocaleString("id-ID"));
                }}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Tanggal</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start text-left font-normal">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {format(date, "PPP", { locale: id })}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} /></PopoverContent>
            </Popover>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Tipe</label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="expense">Pengeluaran</SelectItem>
                  <SelectItem value="income">Pemasukan</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Kategori</label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Food">Makanan</SelectItem>
                  <SelectItem value="Transport">Transport</SelectItem>
                  <SelectItem value="Bills">Tagihan</SelectItem>
                  <SelectItem value="Entertainment">Hiburan</SelectItem>
                  <SelectItem value="Salary">Gaji</SelectItem>
                  <SelectItem value="Other">Lainnya</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button className="w-full" type="submit" disabled={mutation.isPending || isScanning}>
            {mutation.isPending ? "Menyimpan..." : "Simpan Transaksi"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}