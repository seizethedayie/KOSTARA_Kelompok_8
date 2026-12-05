# KOSTARA

**KOSTARA — Tempat yang Nyaman untuk Pulang**

KOSTARA merupakan aplikasi berbasis web yang dikembangkan untuk membantu pelanggan mencari informasi kos dan mengajukan booking secara online. Aplikasi ini menyediakan fitur pengelolaan data kos dan pengajuan booking yang dapat dikelola oleh admin.

## Fitur Aplikasi

### Pelanggan
- Registrasi akun dan login.
- Melihat katalog kos yang tersedia.
- Melihat informasi dan detail kos.
- Mengajukan booking kos.
- Melihat status pengajuan booking.
- Membatalkan pengajuan booking yang masih berstatus pending.

### Admin
- Login ke dashboard admin.
- Melihat ringkasan data aplikasi.
- Menambahkan, mengubah, dan menghapus data kos.
- Mengelola data pelanggan.
- Melihat pengajuan booking.
- Menyetujui atau menolak pengajuan booking.

## Teknologi yang Digunakan

- **HTML** — Struktur halaman web.
- **CSS** — Tampilan dan desain antarmuka.
- **JavaScript** — Interaksi pada halaman web.
- **Node.js** — Runtime JavaScript pada sisi server.
- **Express.js** — Framework untuk backend dan API.
- **MySQL** — Sistem manajemen basis data.
- **JWT** — Autentikasi pengguna.
- **Bcrypt** — Hashing password.
- **Multer** — Pengelolaan upload foto kos.
- **Laragon** — Lingkungan pengembangan lokal.

## Struktur Folder

```text
KOSTARA/
├── database/
│   └── db_kostara.sql
├── src/
│   ├── config/
│   │   └── db.js
│   ├── routes/
│   │   └── routes.js
│   ├── app.js
│   └── server.js
├── uploads/
│   └── properties/
├── index.html
├── package.json
├── package-lock.json
├── .env
└── .gitignore
```

## Persyaratan

Sebelum menjalankan aplikasi, pastikan perangkat telah memiliki:

- Node.js dan npm.
- MySQL atau Laragon.
- Visual Studio Code atau editor kode lainnya.

## Cara Menjalankan Project

### 1. Clone Repository

```bash
git clone URL_REPOSITORY_GITHUB
```

Masuk ke folder project:

```bash
cd KOSTARA
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Konfigurasi Environment

Buat file `.env` pada folder utama project.

Contoh konfigurasi:

```env
PORT=3000

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=db_kostara

JWT_SECRET=ganti_dengan_kunci_rahasia_acak_minimal_32_karakter

ADMIN_EMAIL=admin@kostara.id
ADMIN_PASSWORD=ganti_password_admin
```

Sesuaikan konfigurasi database dengan pengaturan MySQL pada komputer masing-masing.

### 4. Siapkan Database

1. Jalankan MySQL melalui Laragon.
2. Buka HeidiSQL atau phpMyAdmin.
3. Buat database dengan nama `db_kostara` jika belum tersedia.
4. Import file `database/db_kostara.sql`.
5. Pastikan tabel database berhasil dibuat.

### 5. Jalankan Aplikasi

Jalankan perintah berikut pada terminal:

```bash
npm run dev
```

Jika server berhasil dijalankan, buka browser dan akses:

```text
http://localhost:3000
```

## Database

KOSTARA menggunakan database MySQL dengan tabel utama:

- `users` — Menyimpan data akun pelanggan dan admin.
- `properties` — Menyimpan informasi kos.
- `bookings` — Menyimpan data pengajuan booking pelanggan.

Relasi antartabel digunakan untuk menghubungkan data pelanggan, kos, dan booking.

## Catatan

- File `.env` berisi konfigurasi pribadi dan tidak boleh diunggah ke repository publik.
- Jangan menggunakan password admin bawaan untuk penggunaan sebenarnya.
- Pastikan database sudah dibuat dan dikonfigurasi sebelum menjalankan aplikasi.
- Folder `uploads/properties` digunakan untuk menyimpan foto kos yang diunggah.

## Pengembang

Project ini dikembangkan sebagai bagian dari tugas perkuliahan pada Program Studi Teknik Informatika, Fakultas Teknik, Universitas Tadulako.