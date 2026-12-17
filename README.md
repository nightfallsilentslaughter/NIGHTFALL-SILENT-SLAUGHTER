# Nightfall Silent Slaughter (NSS) — Fullstack Web Control Center

Website fullstack berbasis **Next.js (Vercel) + Supabase Only + Roblox Open Cloud** untuk memantau dan mengontrol map **Nightfall Silent Slaughter** (`PlaceId: 97182179856110`, `UniverseId: 10779327435`, `GroupId: 1101887130`) secara real-time.

## Fitur Utama
- **Bento Grid Landing Page (Publik):** Tema ganda resmi NSS (*Solid Matte Charcoal* Dark Mode & *Soft Pearl Alabaster* Light Mode), live server pulse, live Club Auto-DJ, interactive 5-Tier Role Gate showcase, dan Global Leaderboard non-staff.
- **Login with Roblox (OAuth 2.0 + PKCE) + 3-Layer Role Gate:** Hanya akun terdaftar di map sebagai **Developer (5), Founder (4), Moderator (3), Admin (2), atau Guard (1)** yang diizinkan masuk ke `/dashboard`.
- **Kontrol Map Real-Time (< 2 detik):** Global Announcement, Warn, Jail/Unjail, Freeze/Unfreeze, Fly, Avatar Size, Kick, Official Ban/Unban (Open Cloud User Restrictions v2), Fake Donate visual, Remote DJ Skip/Replay/Play, Soft Server Restart, serta manajemen Staff, VIP/VVIP, 20 Animasi Title, Custom Music, dan Custom Dance.
- **Saweria Webhook Terintegrasi:** Endpoint `/api/webhooks/saweria?token=<SAWERIA_SECRET_TOKEN>` mencatat donasi ke Supabase sekaligus menyiarkan notifikasi real-time ke topik `NSS_SaweriaDonate`.

## Environment Variables (Vercel)
Lihat `.env.example` untuk daftar lengkap variabel yang dibutuhkan di **Vercel → Project Settings → Environment Variables**.
