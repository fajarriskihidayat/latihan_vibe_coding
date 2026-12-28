# Latihan Vibe Coding Backend

Fondasi project backend menggunakan **Node.js**, **TypeScript**, **ElysiaJS** (`@elysiajs/node`), **Drizzle ORM**, dan **MySQL** (`mysql2`).

## Prasyarat
- Node.js v20+ (disarankan v24+)
- MySQL server (lokal atau remote)

## Instalasi
```bash
npm install
```

## Konfigurasi Environment
Salin `.env.example` menjadi `.env`, lalu sesuaikan nilainya:
```bash
cp .env.example .env
```

Variabel yang digunakan:
- `PORT` — port server HTTP (default: `3000`)
- `DATABASE_URL` — connection string MySQL, contoh: `mysql://root:password@localhost:3306/latihan_vibe_coding`

## Menjalankan Server
- Development (watch mode):
  ```bash
  npm run dev
  ```
- Build TypeScript:
  ```bash
  npm run build
  ```
- Production:
  ```bash
  npm start
  ```

Endpoint default:
- `GET /` — status singkat server
- `GET /health` — health check server beserta pengecekan koneksi database MySQL

## Perintah Database (Drizzle Kit)
Pastikan `DATABASE_URL` di `.env` sudah mengarah ke server MySQL yang aktif:
```bash
npm run db:generate   # Generate file migrasi dari schema
npm run db:migrate    # Jalankan migrasi
npm run db:push       # Push schema langsung ke database
npm run db:studio     # Buka Drizzle Studio
```
