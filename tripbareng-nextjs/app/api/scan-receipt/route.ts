import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY belum diatur di Environment Variables.' },
        { status: 500 }
      );
    }

    const { imageBase64, mimeType } = await req.json();
    if (!imageBase64) {
      return NextResponse.json({ error: 'Gambar struk tidak ditemukan.' }, { status: 400 });
    }

    const prompt = `Baca foto struk belanja/restoran ini dan ekstrak menjadi JSON murni tanpa teks tambahan.
Format JSON wajib:
{
  "merchant": "Nama restoran atau toko",
  "taxPct": 10,
  "servicePct": 5,
  "items": [
    { "name": "Nama menu/item", "qty": 1, "price": 50000 }
  ]
}
Aturan:
- "price" adalah harga SATUAN dalam angka (Rupiah, tanpa titik/koma).
- Jika pajak atau service tidak tertulis di struk, isi 0.
- Jika tertulis nominal pajak/service dalam Rupiah, hitung perkiraan persentasenya terhadap subtotal.`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: mimeType || 'image/jpeg',
                    data: imageBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { error: `Gemini API error: ${res.status}`, details: errText },
        { status: 502 }
      );
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(text);
    return NextResponse.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memproses struk';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
