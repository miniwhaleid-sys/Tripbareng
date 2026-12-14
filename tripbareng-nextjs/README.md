# TripBareng (Next.js + Supabase + Gemini AI)

## Cara Deploy ke Vercel:
1. Jalankan `seed-java-road-trip-2026.sql` di **SQL Editor** Supabase untuk mengisi data awal Java Road Trip 2026.
2. Buat repository baru di GitHub, lalu upload semua isi folder ini ke repository tersebut.
3. Buka **Vercel** -> **Add New Project** -> Import repository GitHub tersebut.
4. Di bagian **Environment Variables**, tambahkan 3 variabel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `GEMINI_API_KEY`
5. Klik **Deploy**!
