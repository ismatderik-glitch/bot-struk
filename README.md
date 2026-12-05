# Bot Telegram Pembuat Struk

Kirim `/struk 3 10000` ke bot, bot membalas file PDF struk bergaya pom bensin
dengan nama usaha Anda sendiri. Setiap struk memuat catatan "Bukan bukti
pembelian resmi SPBU".

## Pasang di Vercel
1. Buat bot lewat @BotFather (`/newbot`), simpan token.
2. Upload folder ini ke GitHub, lalu Import ke Vercel (atau `vercel` dari CLI).
3. Di Vercel > Settings > Environment Variables, isi:
   - `BOT_TOKEN`        token dari BotFather
   - `WEBHOOK_SECRET`   teks acak bebas (huruf/angka/_/-)
   - `ALLOWED_CHAT_IDS` chat ID yang boleh memakai bot, pisah koma (opsional tapi disarankan)
   - `NAMA_USAHA`, `ALAMAT`, `TELP`, `FOOTER`  data pada struk
4. Deploy ulang, lalu daftarkan webhook (ganti nilai dalam <>):
   `https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<proyek>.vercel.app/api/telegram&secret_token=<WEBHOOK_SECRET>`
5. Kirim `/start` ke bot. Jika belum diizinkan, bot menampilkan chat ID Anda;
   masukkan ke `ALLOWED_CHAT_IDS` lalu deploy ulang.

## Perintah
- `/struk <liter> <harga>`  contoh `/struk 3 10000`
- `/struk 3 | 10000 | Bensin A | 2 | B 1234 XY`  (liter | harga | produk | pompa | no. kendaraan)
- `/bantuan`

Jangan menaruh token di kode atau repo publik; pakai Environment Variables.
