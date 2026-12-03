# Portal Ibu Bapa SM Arab (JAIM) Al-Asyraf

Laman web untuk ibu bapa: pengumuman, jadual aktiviti, akademik, HEM, kokurikulum, koperasi, PIBG dan maklumat hubungan.
Ibu bapa **tidak perlu log masuk**. Semua kandungan dikemas kini melalui **portal admin** (`admin.html`).

- **Laman awam:** `index.html` (GitHub Pages)
- **Portal admin:** `admin.html`
- **Pelayan & data:** Google Apps Script + Google Sheet + folder Google Drive (`apps-script/Code.gs`)

## Peranan admin

| Peranan | Boleh buat |
|---|---|
| **Admin App** | Mengubah semua halaman (teks, gambar, bahagian), pengumuman, jadual aktiviti, tetapan laman, menu dan pautan media sosial. Mencipta, mengubah dan membuang pengguna admin: menentukan siapa menjadi Admin App, dan mencipta ID (e-mel) serta kata laluan untuk Admin PIBG. Melihat log aktiviti. |
| **Admin PIBG** | Mengubah **halaman PIBG sahaja** (semua teks dan gambar: AJK, yuran, aktiviti, galeri, dokumen), pengumuman kategori PIBG dan aktiviti PIBG dalam jadual. |

Perlindungan yang ada:
- Kata laluan disimpan sebagai hash bergaram (SHA-256 berulang), bukan teks biasa.
- Kata laluan sementara wajib ditukar semasa log masuk pertama.
- Log masuk dikunci 15 minit selepas 5 cubaan gagal.
- Sesi tamat selepas 6 jam tanpa aktiviti. Sesi lama ditamatkan apabila kata laluan ditetapkan semula atau akaun dinyahaktifkan.
- Sekurang-kurangnya seorang Admin App aktif mesti sentiasa wujud. Admin tidak boleh menurunkan peranan atau membuang akaun sendiri.

## Pemasangan (sekali sahaja)

### 1. Pelayan Apps Script
1. Buka https://script.google.com dan pilih **New project**. Namakan projek itu, contohnya *Portal Ibu Bapa SMASRA*.
2. Padam kandungan `Code.gs`, kemudian tampal isi fail `apps-script/Code.gs` daripada repo ini.
3. Pada baris atas fail, isi e-mel Admin App pertama:
   ```js
   var ADMIN_PERTAMA = { emel: "nama@contoh.com", nama: "Nama Admin" };
   ```
4. Pilih fungsi **`pasang`**, tekan **Run**, dan benarkan akses (Sheets & Drive).
   - Fungsi ini mencipta Google Sheet data dan folder Drive untuk gambar.
   - Buka **Execution log** untuk melihat **kata laluan sementara** Admin App.
5. Tekan **Deploy → New deployment**, pilih jenis **Web app**, dan tetapkan:
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
6. Salin **URL Web app** (berakhir dengan `/exec`).

> Jika `Code.gs` dikemas kini kemudian: **Deploy → Manage deployments → Edit → Version: New version → Deploy**. URL kekal sama.

### 2. Sambungkan laman
Buka `config.js` dan tampal URL tadi:
```js
window.PORTAL = { API: "https://script.google.com/macros/s/XXXX/exec" };
```

### 3. GitHub Pages
Repo → **Settings → Pages** → *Source*: **Deploy from a branch**, *Branch*: **main** / **(root)** → **Save**.
Laman akan tersedia di `https://<nama-akaun>.github.io/portal-ibubapa/`, dan portal admin di `.../admin.html`.

### 4. Log masuk pertama
Buka `admin.html`, log masuk dengan e-mel Admin App dan kata laluan sementara, kemudian tetapkan kata laluan baharu.
Seterusnya pergi ke **Pengguna admin** untuk mencipta akaun Admin PIBG atau Admin App lain.

## Cara menggunakan portal admin

- **Halaman:** setiap halaman ada bahagian *hero* (tajuk, warna tema, gambar) dan senarai **bahagian kandungan**.
  - Bahagian boleh ditambah, disusun naik/turun dan dibuang.
  - Jenis bahagian: teks, kad/jubin, senarai baris, dokumen/fail, orang (AJK/guru), galeri gambar, garis masa aktiviti, sorotan (karusel), gambar besar, kotak hubungan, pengumuman automatik, dan kalendar automatik.
  - Gambar dan PDF boleh dimuat naik terus. Gambar dikecilkan secara automatik.
- **Halaman baharu:** di menu *Halaman → Halaman baharu*. Halaman itu ditambah ke menu secara automatik.
- **Tetapan laman & menu:**
  - Nama, logo dan maklumat hubungan sekolah.
  - Pautan media sosial (ikon di bar atas).
  - Pautan ke sistem koperasi dan sistem semak keputusan. Dalam halaman, gunakan `@koperasi` atau `@keputusan` sebagai pautan.
  - Susunan dan submenu.
- **Pautan dalam medan "Pautan":**
  - `https://...` untuk laman luar.
  - `#/pibg` untuk halaman portal.
  - `#yuran` untuk bahagian dalam halaman yang sama (gunakan ID bahagian).
- **Semakan keputusan (No. KP):** bahagian jenis *Semakan keputusan* membaca markah terus daripada modul Markah app-smasra.
  - URL pelayan Markah diisi dalam *Tetapan laman → Pautan sistem lain* (sudah diisi secara lalai).
  - Hanya ujian yang ditanda **Terbit** dalam *Markah → Tetapan → Ujian* dipaparkan kepada ibu bapa.
  - Pelayan Markah perlu ada fail `MarkahCore.gs` dan tindakan `semakKeputusan` (lihat `Code-Markah.gs`).
- **Pengumuman:** status *Draf* atau *Disiarkan*. Pengumuman yang disiarkan dengan tarikh akan datang hanya muncul pada tarikh tersebut. Pilihan *Sematkan* meletakkannya di atas.

## Nota

- Jika tiada `API` dalam `config.js`, laman berjalan dalam **mod demo** dengan kandungan contoh.
- Kandungan lalai terdapat dalam `assets/lalai.js`. Ia digunakan sehingga admin menyimpan halaman berkenaan buat kali pertama.
- Gambar yang dimuat naik dikongsi sebagai "Anyone with the link" dalam folder Drive projek.
  - Jika akaun Google Workspace sekolah menyekat perkongsian awam, gambar mungkin tidak dipaparkan kepada ibu bapa. Portal admin akan memberi amaran.
  - Dalam keadaan itu, gunakan akaun Google yang membenarkan perkongsian awam untuk projek Apps Script ini.

## Struktur fail

```
index.html            laman awam
admin.html            portal admin
config.js             URL pelayan Apps Script
assets/portal.css|js  gaya & logik laman awam
assets/admin.css|js   gaya & logik portal admin
assets/lalai.js       kandungan lalai
assets/img/           gambar lalai
apps-script/Code.gs   pelayan (tampal ke Apps Script)
```
