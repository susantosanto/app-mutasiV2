# Aplikasi Pengajuan Mutasi Siswa

[![Google Apps Script](https://img.shields.io/badge/Google%20Apps%20Script-V8-blue.svg)](https://developers.google.com/apps-script)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Aplikasi web-based untuk mengelola pengajuan mutasi siswa di SD Negeri Pasirhalang. Dibangun menggunakan Google Apps Script dengan integrasi Google Sheets dan Google Drive untuk penyimpanan data dan dokumen.

## 📋 Fitur Utama

### 🎓 Pengelolaan Data Siswa

- Database siswa terintegrasi dengan Google Sheets
- Pencarian siswa berdasarkan kelas
- Validasi data otomatis

### 📝 Pengajuan Mutasi

- Form pengajuan mutasi online
- Validasi duplikasi pengajuan
- Peringatan untuk siswa yang sudah mengajukan sebelumnya
- Penyimpanan data ke spreadsheet otomatis

### 📄 Generasi Dokumen

- Pembuatan Surat Keterangan Mutasi (SK Mutasi) otomatis
- Template Google Docs yang dapat dikustomisasi
- Penyimpanan PDF ke Google Drive

### 🎨 Antarmuka Modern

- Desain responsif dengan tema gelap
- Animasi dan efek visual yang menarik
- Modal untuk feedback pengguna
- UI/UX yang user-friendly

### 📊 Manajemen Data

- Highlighting siswa yang telah mengajukan mutasi
- Pembuatan sheet per kelas otomatis
- Summary statistik kelas
- Tracking pengajuan duplikasi

## 🛠️ Teknologi yang Digunakan

- **Backend**: Google Apps Script (JavaScript ES6+)
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Database**: Google Sheets
- **Storage**: Google Drive
- **Deployment**: Google Apps Script Web App

## 📁 Struktur Proyek

```
app-mutasiV2/
├── Code.js                 # Kode utama aplikasi (backend)
├── Form.html.html          # Template form pengajuan (frontend)
├── appsscript.json         # Konfigurasi Apps Script
├── .clasp.json            # Konfigurasi CLASP
└── README.md              # Dokumentasi proyek
```

## 🚀 Instalasi dan Setup

### Prasyarat

- Akun Google dengan akses ke Google Apps Script
- Google Sheets untuk database
- Google Drive untuk penyimpanan dokumen
- [CLASP](https://github.com/google/clasp) untuk development lokal (opsional)

### Langkah Setup

1. **Clone atau Download Proyek**

   ```bash
   git clone <repository-url>
   cd app-mutasiV2
   ```

2. **Konfigurasi Spreadsheet ID**

   - Buka file `Code.js`
   - Ganti `SPREADSHEET_ID` dengan ID spreadsheet Google Sheets Anda

   ```javascript
   const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE';
   ```

3. **Setup Template Google Docs**

   - Buat template Google Docs untuk SK Mutasi
   - Ganti `TEMPLATE_DOC_ID` dengan ID dokumen template Anda

   ```javascript
   const TEMPLATE_DOC_ID = 'YOUR_TEMPLATE_DOC_ID_HERE';
   ```

4. **Konfigurasi Folder PDF**

   - Buat folder di Google Drive untuk menyimpan PDF
   - Ganti `FOLDER_PDF_ID` dengan ID folder tersebut

   ```javascript
   const FOLDER_PDF_ID = 'YOUR_FOLDER_ID_HERE';
   ```

5. **Deploy ke Apps Script**
   ```bash
   clasp push
   clasp deploy
   ```

## 📊 Struktur Database

### Sheet DatabaseSiswa

| Kolom | Tipe   | Deskripsi                  |
| ----- | ------ | -------------------------- |
| NISN  | String | Nomor Induk Siswa Nasional |
| Nama  | String | Nama lengkap siswa         |
| Kelas | String | Kelas siswa                |

### Sheet DataMutasi

| Kolom          | Tipe     | Deskripsi             |
| -------------- | -------- | --------------------- |
| Waktu          | DateTime | Timestamp pengajuan   |
| NISN           | String   | NISN siswa            |
| Nama           | String   | Nama siswa            |
| Kelas          | String   | Kelas siswa           |
| JK             | String   | Jenis kelamin (L/P)   |
| Wali           | String   | Nama orang tua/wali   |
| Alamat         | String   | Alamat siswa          |
| Alasan         | String   | Alasan mutasi         |
| Sekolah Tujuan | String   | Nama sekolah tujuan   |
| Alamat Tujuan  | String   | Alamat sekolah tujuan |

## 🎯 Cara Penggunaan

1. **Akses Aplikasi**

   - Deploy sebagai Web App melalui Apps Script Editor
   - Bagikan URL web app ke pengguna

2. **Pengajuan Mutasi**

   - Pilih kelas siswa
   - Pilih nama siswa dari dropdown
   - Isi data pengajuan mutasi
   - Klik "AJUKAN MUTASI & CETAK SK MUTASI"

3. **Manajemen Data**
   - Gunakan menu "Mutasi Tools" di spreadsheet untuk:
     - Membuat sheet per kelas
     - Refresh highlighting siswa
     - Menghapus sheet kelas

## 🔧 Konfigurasi

### Environment Variables

```javascript
const SPREADSHEET_ID = '1w8ojwW9AItkhdghTkjOXXa0ha-_Jo6MXb4OD3K-ju-Q'; // ID Spreadsheet utama
const TEMPLATE_DOC_ID = '1KHn9V88GL-ISplH3cOnfJtNVuBQ8v75CLu62IBERhrM'; // ID Template Docs
const FOLDER_PDF_ID = '1c9K3gkVo281YnJ5aF2rowV8ZfBhcsP4m'; // ID Folder PDF
```

### Custom Menu

Aplikasi menambahkan menu "Mutasi Tools" ke spreadsheet dengan fitur:

- Create Class Sheets
- Delete Class Sheets
- Refresh Student Highlighting

## 🐛 Troubleshooting

### Masalah Umum

**PDF tidak ter-generate:**

- Periksa ID template Google Docs
- Pastikan template memiliki placeholder yang benar
- Cek permission akses ke Google Drive

**Data tidak tersimpan:**

- Verifikasi ID spreadsheet
- Pastikan sheet "DataMutasi" ada
- Cek permission akses ke Google Sheets

**Form tidak loading:**

- Pastikan web app di-deploy dengan benar
- Cek setting "Execute as" dan "Who has access"

## 🤝 Kontribusi

1. Fork proyek
2. Buat branch fitur baru (`git checkout -b feature/AmazingFeature`)
3. Commit perubahan (`git commit -m 'Add some AmazingFeature'`)
4. Push ke branch (`git push origin feature/AmazingFeature`)
5. Buat Pull Request

## 📝 Lisensi

Distributed under the MIT License. See `LICENSE` for more information.

## 👨‍💻 Developer

**Susanto**

- Email: [your-email@example.com]
- LinkedIn: [your-linkedin]
- GitHub: [your-github]

## 🙏 Acknowledgments

- Google Apps Script Documentation
- Google Workspace Developer Community
- SD Negeri Pasirhalang

---

**Catatan**: Pastikan semua ID (spreadsheet, template, folder) sudah dikonfigurasi dengan benar sebelum deployment. Aplikasi ini dirancang khusus untuk kebutuhan administrasi sekolah dan dapat dikustomisasi sesuai kebutuhan spesifik.
