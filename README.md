# AI Yordamchi — Veb-platforma (`@AiYordamci_bot`)

To‘liq uch tilli (**O‘zbek Lotin**, **Русский**, **English**), Light/Dark rejimli, SEO optimallashtirilgan va xavfsiz Node.js API backendiga ega **AI Yordamchi** SaaS veb-platformasi.

## Ishga tushirish

Tizim hech qanday tashqi npm kutubxonalaridan foydalanmaydi (faqat Node.js 20+ ichki modullari).

```bash
cd /home/antigravity/ai-yordamchi
npm start
```

Server manzili: `http://localhost:4173`

## Admin paneli autentifikatsiyasini sozlash

Xavfsizlik talabiga ko‘ra, kod ichida standart login yoki parol mavjud emas. Admin panelini faollashtirish uchun:

```bash
# 1. Kuchli parol uchun tuzlangan scrypt hash yarating:
npm run hash-password -- "sizning-kuchli-parolingiz"

# 2. Server muhit o‘zgaruvchilarini sozlang:
export ADMIN_USERNAME="admin"
export ADMIN_PASSWORD_HASH="scrypt:..."
export SESSION_SECRET="$(openssl rand -hex 32)"
export COOKIE_SECURE="true" # HTTPS ishlab chiqarish muhitida

# 3. Serverni ishga tushiring:
npm start
```

## API nuqtalari

- `GET /api/health` — Server va autentifikatsiya holati
- `GET /api/config` — Ommaviy tariflar, aloqa ma’lumotlari va video generatsiyasi holat bayrog‘i
- `GET /api/news` — E’lon qilingan va vaqti kelgan rejalashtirilgan yangiliklar
- `GET /api/news/:slug` — Alohida yangilik va oldingi/keyingi havolalar
- `POST /api/contact` — Validatsiyalangan va rate-limit bilan himoyalangan murojaat formasi
- `GET /api/auth/me`, `POST /api/auth/login`, `POST /api/auth/logout` — Server sessiyasi
- `GET/POST/PUT/DELETE /api/admin/news` — Himoyalangan yangiliklar CRUD (3 til, rasm yuklash, qoralama/rejalashtirish/muhim)
- `PUT /api/admin/config` — Himoyalangan tariflar, aloqa ma’lumotlari va video holatini yangilash
- `GET /api/admin/inquiries` — Murojaatlarni ko‘rish

## Sinov skriptlari

```bash
npm run check:i18n
```
