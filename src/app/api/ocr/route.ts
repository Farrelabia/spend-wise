import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.NEXT_PUBLIC_GEMINI_API_KEY || "");

export async function POST(req: Request) {
  try {
    const { imageBase64 } = await req.json();

    if (!imageBase64) {
      return NextResponse.json({ error: "Gambar tidak ditemukan" }, { status: 400 });
    }

    // Menggunakan model 1.5-flash yang cepat untuk OCR
    // const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `
  Analisis gambar struk belanja ini. Kamu adalah asisten keuangan pribadi yang cerdas.
  
  Tugasmu adalah mengekstrak data dan membuat judul transaksi yang mendeskripsikan KEGIATANNYA, bukan hanya nama tempatnya.
  
  Contoh cara pembuatan judul:
  - Jika struk dari Pertamina/SPBU -> "Isi Bensin di Pertamina"
  - Jika struk dari Solaria/Restoran -> "Makan di Solaria"
  - Jika struk dari Indomaret/Alfamart -> "Belanja di Indomaret"
  - Jika struk dari Bioskop -> "Nonton Film di Cinema XXI"
  - Jika struk dari Toko Kopi -> "Ngopi di [Nama Toko]"

  Kembalikan HANYA dalam format JSON mentah:
  {
    "title": "Judul kegiatan yang deskriptif",
    "amount": [Angka total belanja tanpa titik/koma],
    "category": "[Pilih satu: Food, Transport, Bills, Entertainment, Salary, Other]",
    "date": "YYYY-MM-DD"
  }

  Ketentuan:
  1. Category untuk Pertamina harus "Transport".
  2. Category untuk Solaria/Kafe harus "Food".
  3. Jika tanggal tidak ditemukan di struk, gunakan tanggal hari ini: ${new Date().toISOString().split('T')[0]}.
`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: imageBase64,
          mimeType: "image/jpeg",
        },
      },
    ]);

    const response = await result.response;
    let text = response.text();

    // PENTING: Bersihkan format Markdown (seperti ```json ... ```) jika Gemini memberikannya
    const cleanJsonString = text.replace(/```json|```/g, "").trim();
    
    const parsedData = JSON.parse(cleanJsonString);

    return NextResponse.json(parsedData);
  } catch (error: any) {
    console.error("OCR Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}