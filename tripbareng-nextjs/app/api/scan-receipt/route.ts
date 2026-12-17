import { NextResponse } from 'next/server';

const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];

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

    const payload = JSON.stringify({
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
    });

    let lastStatus = 500;
    let lastError = '';

    for (const model of GEMINI_MODELS) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
        }
      );

      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        const parsed = JSON.parse(text);
        return NextResponse.json(parsed);
      }

      lastStatus = res.status;
      lastError = await res.text();
      if (res.status !== 404) break;
    }

    return NextResponse.json(
      { error: `Gemini API error: ${lastStatus}`, details: lastError },
      { status: 502 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memproses struk';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
