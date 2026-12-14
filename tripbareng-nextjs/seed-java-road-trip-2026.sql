-- Jalankan script ini di SQL Editor Supabase untuk mengisi data Java Road Trip 2026
do $$
declare
  v_trip_id uuid;
begin
  insert into trips (slug, title, start_date, end_date, members)
  values (
    'java-road-trip-2026',
    'Java Road Trip 2026',
    '2026-12-24',
    '2027-01-01',
    '["Kenny", "Harry", "Rendy", "Nesya"]'::jsonb
  )
  on conflict (slug) do update set title = excluded.title
  returning id into v_trip_id;

  -- Itinerary (25 Aktivitas)
  insert into itinerary (trip_id, day, time, title, location, category, est) values
  (v_trip_id, 1, '12:00', 'Jemput Ci Nesya di Kantor & Makan Siang', 'Cengkareng - Pangeran Jayakarta', 'Transport', 0),
  (v_trip_id, 1, '14:00', 'OTW Griya Katarina Ambarawa (±7 jam) & Check-in', 'Griya Katarina Ambarawa', 'Akomodasi', 1848000),
  (v_trip_id, 2, '06:00', 'Sarapan & Checkout Griya Katarina Ambarawa', 'Griya Katarina Ambarawa', 'Kuliner', 0),
  (v_trip_id, 2, '10:00', 'Early Check-in Hotel Wahid Bandungan', 'Hotel Wahid Bandungan', 'Akomodasi', 3750000),
  (v_trip_id, 2, '10:30', 'Eksplor Stasiun & Kereta Api Wisata Ambarawa-Tuntang', 'Stasiun KA Ambarawa', 'Wisata', 1057500),
  (v_trip_id, 2, '14:00', 'Makan Siang (Kahyangan Terrace/Tungkubumi/Pawon Roso) & Pesta Durian', 'Bandungan / Rumah Pak Amin Ungaran', 'Kuliner', 0),
  (v_trip_id, 3, '07:00', 'Sarapan di Hotel Wahid Bandungan & Checkout', 'Hotel Wahid Bandungan', 'Kuliner', 0),
  (v_trip_id, 3, '12:00', 'OTW Ibarbo Park Sleman & Makan Siang (Lares/Artomoro/Tengkleng Gajah)', 'Sleman, Yogyakarta', 'Wisata', 0),
  (v_trip_id, 3, '17:00', 'Check-in Villa Princessa Kaliurang & Kuliner Malam Jogja', 'Villa Princessa Kaliurang', 'Akomodasi', 7672171),
  (v_trip_id, 4, '07:00', 'Sarapan (Kedai Mba Pesta / Ayom Jogja / Pagi Padi Mentari)', 'Yogyakarta', 'Kuliner', 0),
  (v_trip_id, 4, '10:00', 'Jeep Lava Tour Merapi (±3 jam)', 'Kawasan Merapi', 'Wisata', 0),
  (v_trip_id, 4, '13:30', 'Eksplor KVille Jogja & Wisata Malam Obelix Village', 'KVille & Obelix Village', 'Wisata', 0),
  (v_trip_id, 5, '07:00', 'Sarapan (Kopi Klotok/Kopi Bukan Luwak/Pengilon) & Checkout Villa', 'Kaliurang / Jogja', 'Kuliner', 0),
  (v_trip_id, 5, '10:00', 'Sarsa Creative Space, Treebakehouse, Wahyu Austin & Beli Batik', 'Batik Enom / Beringharjo / Malioboro', 'Wisata', 0),
  (v_trip_id, 5, '15:00', 'OTW Gunung Kidul (±2 jam), On The Rock Jogja & Check-in Villa Drini Hills', 'Villa Drini Hills', 'Akomodasi', 4787781),
  (v_trip_id, 6, '07:00', 'Sarapan di Villa Drini Hills', 'Villa Drini Hills', 'Kuliner', 0),
  (v_trip_id, 6, '09:00', 'Main di Pantai Drini & Gesing Wonderland', 'Pantai Drini, Gunung Kidul', 'Wisata', 4000000),
  (v_trip_id, 6, '17:00', 'Eksplor Wisata Malam Gunung Kidul & Bermalam di Villa Drini Hills', 'Gunung Kidul', 'Kuliner', 0),
  (v_trip_id, 7, '07:00', 'Sarapan di Villa Drini Hills & Checkout', 'Villa Drini Hills', 'Kuliner', 0),
  (v_trip_id, 7, '11:00', 'Makan Siang Paleo Stone Age, Taman Sari & Chocolate Monggo Museum', 'Kota Yogyakarta', 'Wisata', 0),
  (v_trip_id, 7, '18:00', 'Check-in Watumpang Guest House Borobudur & Makan Malam', 'Watumpang Guest House Borobudur', 'Akomodasi', 2350000),
  (v_trip_id, 8, '07:00', 'Sarapan di Watumpang Guest House Borobudur', 'Borobudur, Magelang', 'Kuliner', 0),
  (v_trip_id, 8, '09:00', 'Wisata Candi Borobudur & VW Tour Magelang', 'Candi Borobudur, Magelang', 'Wisata', 0),
  (v_trip_id, 8, '16:00', 'OTW ke arah Telomoyo (±1,5 jam) & Check-in Homestay', 'Homestay Telomoyo', 'Akomodasi', 0),
  (v_trip_id, 9, '05:00', 'Sunrise Triangle Skyview / Awang-awang Telomoyo & Sarapan Flow Skyland', 'Telomoyo', 'Wisata', 0);

  -- Setoran Deposit (CashBook 03 Dec 2026)
  insert into deposits (trip_id, sender, recipient, amount, note, date_label) values
  (v_trip_id, 'Harry', 'Nesya', 5000000, 'Kas keluarga Harry (Harry, Vania, Cessa, Cleven)', '03 Des'),
  (v_trip_id, 'Rendy', 'Nesya', 5000000, 'Kas keluarga Rendy (Rendy, Vonny, Claire, Cliff)', '03 Des'),
  (v_trip_id, 'Kenny', 'Nesya', 5000000, 'Kas keluarga Kenny (Kenny, Evi, Quistis, Quest)', '03 Des');

  -- Pengeluaran CashBook (Total 25.465.452)
  insert into expenses (trip_id, title, amount, payer, type, participants, shares, date_label) values
  (v_trip_id, 'Full payment hotel griya katarina tgl 24/12', 1848000, 'Nesya', 'equal', '["Kenny","Harry","Rendy","Nesya"]'::jsonb, '{"Kenny":462000,"Harry":462000,"Rendy":462000,"Nesya":462000}'::jsonb, '05 Des'),
  (v_trip_id, 'Dp beli tiket ka wisata', 1057500, 'Nesya', 'equal', '["Kenny","Harry","Rendy","Nesya"]'::jsonb, '{"Kenny":264375,"Harry":264375,"Rendy":264375,"Nesya":264375}'::jsonb, '06 Des'),
  (v_trip_id, 'Full payment wahid hotel 25/12', 3750000, 'Nesya', 'equal', '["Kenny","Harry","Rendy","Nesya"]'::jsonb, '{"Kenny":937500,"Harry":937500,"Rendy":937500,"Nesya":937500}'::jsonb, '06 Des'),
  (v_trip_id, 'Full payment villa princessa kaliurang tgl 26-28', 7672171, 'Nesya', 'equal', '["Kenny","Harry","Rendy","Nesya"]'::jsonb, '{"Kenny":1918042.75,"Harry":1918042.75,"Rendy":1918042.75,"Nesya":1918042.75}'::jsonb, '06 Des'),
  (v_trip_id, 'Full payment villa drini hills 28/12', 4787781, 'Nesya', 'equal', '["Kenny","Harry","Rendy","Nesya"]'::jsonb, '{"Kenny":1196945.25,"Harry":1196945.25,"Rendy":1196945.25,"Nesya":1196945.25}'::jsonb, '06 Des'),
  (v_trip_id, 'Full payment villa drini 29/12', 4000000, 'Nesya', 'equal', '["Kenny","Harry","Rendy","Nesya"]'::jsonb, '{"Kenny":1000000,"Harry":1000000,"Rendy":1000000,"Nesya":1000000}'::jsonb, '12 Des'),
  (v_trip_id, 'Full payment watumpang hotel 30/12', 2350000, 'Nesya', 'equal', '["Kenny","Harry","Rendy","Nesya"]'::jsonb, '{"Kenny":587500,"Harry":587500,"Rendy":587500,"Nesya":587500}'::jsonb, '12 Des');
end $$;
