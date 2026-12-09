# PANDUAN LENGKAP: dari ETL sampai Website Online (dengan penjelasan)

Urutan kerja, cocok dengan flow dosen (P13 skema, P14 ETL, P15 dashboard + website, P16 kumpul dan presentasi):

| Tahap | Alat | Hasil |
|---|---|---|
| 1. ETL | Tableau Prep Builder | 6 file CSV (4 dimensi + 2 fakta) |
| 2. Visualisasi dan dashboard | Tableau | 5 sheet + 1 dashboard interaktif, di-publish ke Tableau Public |
| 3. Website | VS Code | Website yang menampilkan dashboard |
| 4. GitHub | Git + GitHub Pages | Kerja bareng dan website online |
| 5. Laporan | Word | Bab Pendahuluan sampai Penutup |

Penulisan: **tebal** = tombol/menu yang diklik. `kode` = diketik persis. Baris **Kenapa:** = alasan langkah itu, bisa langsung dipakai sebagai bahan penjelasan di laporan dan saat presentasi.

---

# Istilah yang dipakai (baca sekali)

| Istilah | Artinya |
|---|---|
| Data warehouse | Gudang data yang menyatukan data dari sumber berbeda dan dirancang untuk analisis, bukan untuk transaksi harian. |
| ETL | Extract (ambil data), Transform (bersihkan dan bentuk ulang), Load (simpan ke tabel tujuan). |
| Dimensi | Tabel "pelengkap konteks": siapa, di mana, kapan, jenis apa. Di proyek ini: wilayah, waktu, jenis wisatawan, periode. |
| Fakta | Tabel yang menyimpan angka yang diukur. Di proyek ini: jumlah pengunjung dan total wisatawan. |
| Grain | Tingkat detail satu baris fakta. Contoh: satu baris = satu wilayah, satu tahun, satu jenis wisatawan. |
| Key (kunci) | Nomor penghubung antara tabel fakta dan dimensi (PK di dimensi, FK di fakta). |
| Skema bintang | Satu/beberapa tabel fakta di tengah, dikelilingi tabel dimensi. Disebut bintang karena bentuknya. |
| Relationship (Tableau) | Penghubung antar tabel di Tableau yang dihitung per grafik, berbeda dengan join yang menggabungkan fisik. |
| Dashboard | Satu halaman berisi beberapa grafik yang saling terhubung. |
| Embed | Menyisipkan dashboard Tableau ke dalam halaman website lewat kode. |

---

# TAHAP 1. ETL di Tableau Prep Builder

Lu sudah mengerjakan ini (ada di laporan). Bagian ini menjelaskan alasan tiap langkah dan menambahkan langkah ekspor.

**Kenapa ETL perlu:** data mentah biasanya memuat kolom tidak berguna, sel kosong, dan penulisan tidak seragam ("Kab. Bogor" vs "KABUPATEN BOGOR"). Kalau langsung divisualisasikan, grafik salah atau terpecah. ETL membuat data bersih dan berstruktur bintang sebelum dianalisis.

## 1.1 Ambil data mentah (Extract)
1. Buka **Tableau Prep Builder**.
2. Panel kiri **Connections**, klik ikon **+** > **Microsoft Excel**.
3. Pilih `pengunjung_objek_wisata_jabar_2014-2024.xlsx` > **Open**.
4. Di daftar **Tables**, seret sheet **Data** ke tengah kanvas.

**Kenapa:** hanya sheet Data yang berisi angka. Sheet "Sumber" cuma catatan asal data, jadi tidak diproses.

## 1.2 Clean Step dan nilai kosong
1. Klik **+** di kanan kotak Data > **Clean Step**. Klik 2x namanya, ganti `Clean Data`.
2. Lihat kolom `kode_kabupaten_kota` dan `tahun`. Kalau ada batang **null**, ada baris kosong.
3. **Periksa dulu penyebabnya.** Klik batang `null`, lihat barisnya di tabel bawah.
   - Kosong karena sel Excel di-merge: **...** pada kolom > **Fill Down**.
   - Baris sampah: klik batang `null` > **Exclude**.
   - Memang Kab. Bogor 2014 (seperti di laporan lu): lanjut langkah 4 dan tulis alasannya.
4. Cara IFNULL di laporan lu: **...** pada kolom > **Create Calculated Field > Custom Calculation**.
   - `wilayah_key` = `IFNULL([kode_kabupaten_kota], 3201)`
   - `tahun_clean` = `IFNULL([tahun], 2014)`
   - Klik **Apply and Close**, lalu hapus kolom asli (**...** > **Remove**).
5. Cek kolom baru: tidak ada batang null.

**Kenapa:** nilai null membuat baris tidak punya key, sehingga tidak bisa dihubungkan ke dimensi (baris "hilang" saat dihubungkan). Bahayanya: `IFNULL` mengisi dengan nilai tetap, jadi kalau baris kosong itu sebenarnya wilayah/tahun lain, angka Kab. Bogor 2014 menggelembung. Karena itu penyebab null diperiksa dulu, dan pilihan yang dipakai harus disebut di laporan.

## 1.3 Buang kolom dan rapikan teks (Transform)
1. **...** > **Remove** pada `id`, `F2`, `satuan`.
2. Untuk `nama_kabupaten_kota`, `jenis_wisatawan`, `nama_provinsi`: **...** > **Clean > Trim Spaces**, lalu **...** > **Clean > Make Uppercase**.
3. Cek jumlah nilai unik di atas kolom: kabupaten/kota 27, jenis wisatawan 2, provinsi 1.

**Kenapa:**
- `id` hanya nomor urut baris sumber, tidak dipakai analisis.
- `F2` isinya kode provinsi 32 saja, sedangkan namanya sudah ada di `nama_provinsi`.
- `satuan` isinya selalu ORANG, jadi tidak membawa informasi.
- Spasi di ujung teks membuat "BOGOR" dan "BOGOR " dianggap dua nilai berbeda. Huruf kapital seragam mencegah hal yang sama. Hitungan 27/2/1 membuktikan teks sudah konsisten.

## 1.4 Field turunan (**...** > Create Calculated Field > Custom Calculation)
| Nama field | Rumus | Kenapa |
|---|---|---|
| `tipe_wilayah` | `IF LEFT([nama_kabupaten_kota],4) = "KOTA" THEN "Kota" ELSE "Kabupaten" END` | Memisahkan kota dan kabupaten untuk analisis, tanpa kolom baru di sumber. |
| `waktu_key` | `[tahun_clean]` | Tahun sudah unik dan berurutan, jadi aman dipakai sebagai kunci dimensi waktu. |
| `jenis_wisatawan_key` | `IF [jenis_wisatawan] = "MANCANEGARA" THEN 1 ELSE 2 END` | Kunci angka lebih ringan dan standar dibanding teks di tabel fakta. |
| `periode_key` | `IF [tahun_clean] <= 2019 THEN 1 ELSEIF [tahun_clean] <= 2021 THEN 2 ELSE 3 END` | Mengelompokkan tahun ke Pra-Pandemi, Pandemi, Pemulihan. |
| `nama_periode` | `IF [periode_key] = 1 THEN "Pra-Pandemi" ELSEIF [periode_key] = 2 THEN "Pandemi" ELSE "Pemulihan" END` | Label yang terbaca manusia untuk filter dan warna. |

## 1.5 Filter pengaman
Toolbar Clean Step > **Filter Values... > Calculation**:
```
[jumlah_pengunjung] >= 0 AND [tahun_clean] >= 2014 AND [tahun_clean] <= 2024 AND [nama_provinsi] = "JAWA BARAT"
```
**Apply and Close**.

**Kenapa:** menjaga agar baris di luar cakupan proyek (angka negatif, tahun di luar 2014–2024, provinsi lain) tidak masuk ke warehouse.

## 1.6 Bentuk 4 dimensi dan 2 fakta (Load, tahap pembentukan tabel)
Dari `Clean Data`, klik **+ > Aggregate**, seret field ke **Grouped Fields**:

| Output | Isi | Hasil | Kenapa |
|---|---|---|---|
| `Dim_Wilayah` | wilayah_key, kode_kabupaten_kota, nama_kabupaten_kota, tipe_wilayah, nama_provinsi | 27 baris | Mengelompokkan menghilangkan duplikat: satu wilayah satu baris. |
| `Dim_Waktu` | waktu_key, tahun_clean (rename `tahun`) | 11 baris | 2014 sampai 2024 = 11 tahun. |
| `Dim_Jenis_Wisatawan` | jenis_wisatawan_key, jenis_wisatawan | 2 baris | Mancanegara dan Nusantara. |
| `Dim_Periode` | Clean Step: **Duplicate Field** `tahun_clean`; Aggregate: Grouped = periode_key, nama_periode; Aggregated = MIN dan MAX tahun; Clean Step: rename `tahun_awal`, `tahun_akhir` | 3 baris | Satu baris per periode, dengan rentang tahunnya. |
| `Fact_Jumlah_Pengunjung` | **+ > Clean Step**, sisakan 4 key + jumlah_pengunjung | 565 baris | Fakta detail (grain 1): 1 baris = 1 wilayah, 1 tahun, 1 jenis wisatawan. |
| `Fact_Total_Wisatawan` | **+ > Aggregate**: Grouped = wilayah_key, Aggregated = SUM(jumlah_pengunjung); Clean Step: rename jadi `total_wisatawan` | 27 baris | Fakta ringkas (grain 2): 1 baris = 1 wilayah. Nama hasil agregasi tidak bisa diubah di Aggregate, makanya perlu Clean Step. |

**Kenapa dua fakta:** menjawab pertanyaan berbeda. Grain 1 untuk tren, periode, jenis wisatawan. Grain 2 untuk peringkat total wilayah. Itu yang memenuhi syarat minimal 2 grain.

## 1.7 Ekspor
1. Dari tiap hasil akhir klik **+ > Output**.
2. Panel bawah: **Save to: File**, **Output type: Comma-Separated Value (.csv)**.
3. **Browse**, simpan di folder `data/` dengan nama persis: `dim_wilayah.csv`, `dim_waktu.csv`, `dim_jenis_wisatawan.csv`, `dim_periode.csv`, `fact_jumlah_pengunjung.csv`, `fact_total_wisatawan.csv`.
4. Klik **Run Flow** (segitiga di atas). Tunggu sampai centang hijau.
5. Buka tiap CSV, cocokkan jumlah barisnya dengan tabel 1.6.

**Kenapa CSV:** Tableau Public membaca CSV dengan mudah dan CSV bisa dibuka di Excel untuk dicek. **Kenapa dicek jumlah baris:** itu bukti ETL benar (27, 11, 2, 3, 565, 27).

---

# TAHAP 2. Visualisasi dan dashboard di Tableau

## 2.1 Hubungkan data
1. Buka **Tableau Public** (gratis). **Connect > Text file** > pilih `fact_jumlah_pengunjung.csv`.
2. Di canvas **Data Source**, seret ke canvas satu per satu: `dim_wilayah`, `dim_waktu`, `dim_jenis_wisatawan`, `dim_periode`, `fact_total_wisatawan`.
3. Klik tiap garis relationship dan cocokkan:
   - fact_jumlah_pengunjung.wilayah_key = dim_wilayah.wilayah_key
   - fact_jumlah_pengunjung.waktu_key = dim_waktu.waktu_key
   - fact_jumlah_pengunjung.jenis_wisatawan_key = dim_jenis_wisatawan.jenis_wisatawan_key
   - fact_jumlah_pengunjung.periode_key = dim_periode.periode_key
   - fact_total_wisatawan.wilayah_key = dim_wilayah.wilayah_key
4. Kalau salah: klik garis lalu hapus, seret ulang dan pilih kolom yang tepat.
5. Klik **Sheet 1** (kiri bawah).

**Kenapa relationship, bukan join:** `fact_total_wisatawan` adalah total per wilayah, sedangkan `fact_jumlah_pengunjung` punya banyak baris per wilayah. Kalau di-join, total ikut berulang per baris sehingga angkanya berlipat. Relationship membuat Tableau menghitung tiap tabel pada tingkat detailnya sendiri.

## 2.2 Siapkan field (sekali saja)
**Parameter:** panah kecil di panel Data > **Create Parameter**. Name `Pilih Periode`, Data type **String**, Allowable values **List**, isi `Semua`, `Pra-Pandemi`, `Pandemi`, `Pemulihan`, Current value `Semua` > **OK**. Klik kanan parameter > **Show Parameter**.

**Calculated field** (klik kanan area kosong panel Data > **Create Calculated Field**):
- `Periode Sorot`:
```
IF [Pilih Periode] = "Semua" OR [nama_periode] = [Pilih Periode]
THEN [nama_periode] ELSE "Lainnya" END
```
- `Rata-rata per Tahun`:
```
SUM([jumlah_pengunjung]) / COUNTD([tahun])
```

**Warna periode:** Pra-Pandemi `#2A7F8E`, Pandemi `#C0562F`, Pemulihan `#5B8A4A`, Lainnya `#D9D9D9`. Cara: seret `Periode Sorot` ke **Color** (panel Marks) > klik **Color** > **Edit Colors** > pilih nilai > klik kotak warna > **More Colors** > isi hex > **OK**.

**Kenapa:**
- **Parameter** adalah pilihan yang bisa diubah pengguna (atau tombol website). Dia sendiri tidak mengubah apa-apa sampai dipakai di rumus.
- **Periode Sorot** memakai parameter itu: kalau periode cocok dengan pilihan, nama periode dipertahankan (berwarna); kalau tidak, diganti "Lainnya" (abu-abu). Itulah efek "warna ditonjolkan" yang lu minta.
- **Rata-rata per Tahun** dibuat karena panjang periode berbeda: Pra-Pandemi 6 tahun, Pandemi 2 tahun, Pemulihan 3 tahun. Total Pandemi pasti kecil hanya karena periodenya pendek. Rata-rata per tahun membuat perbandingan adil.
- **Warna sama dengan website:** supaya tombol di website dan grafik terlihat satu kesatuan.

## 2.3 Lima grafik
Ganti nama sheet: klik kanan tab bawah > **Rename**.

**Sheet 1 `Tren Kunjungan per Tahun`** (grafik waktu, wajib; grain 1)
1. `tahun` (dim_waktu) ke **Columns**. Klik kanan pill > **Discrete**.
2. `jumlah_pengunjung` ke **Rows** (jadi SUM).
3. Marks > **Bar**. `Periode Sorot` ke **Color**.
4. Tambahan: seret `jumlah_pengunjung` lagi ke Rows, ubah Marks kedua jadi **Line**, klik kanan sumbu kanan > **Dual Axis**, lalu klik kanan sumbu > **Synchronize Axis**.
5. Klik 2x judul sheet: "Tren Jumlah Pengunjung 2014–2024".

**Kenapa:** batang berwarna per periode menunjukkan perubahan antar periode dalam satu pandangan, dan garis menunjukkan arah tren. Sumbu waktu wajib ada menurut ketentuan dosen. **Discrete** dipakai supaya tiap tahun jadi satu batang terpisah, bukan sumbu kontinu.

**Sheet 2 `Top 10 Wilayah`** (grain 1)
1. `nama_kabupaten_kota` ke **Rows**, `jumlah_pengunjung` ke **Columns**.
2. Klik kanan `nama_kabupaten_kota` di Rows > **Filter... > Top > By field**: Top **10** by Sum of jumlah_pengunjung > **OK**.
3. Ikon **Sort Descending**.
4. `Periode Sorot` ke **Color**.

**Kenapa:** 27 wilayah terlalu banyak untuk dibaca sekaligus; Top 10 fokus pada yang paling berpengaruh. Batang horizontal dipakai karena nama wilayah panjang. Warna periode menunjukkan kontribusi tiap periode pada tiap wilayah.

**Sheet 3 `Komposisi Jenis Wisatawan`** (grain 1)
1. `nama_periode` ke **Columns**, `jumlah_pengunjung` ke **Rows**.
2. `jenis_wisatawan` ke **Color**: NUSANTARA `#0A3F49`, MANCANEGARA `#B8893B`.
3. Klik kanan pill SUM di Rows > **Quick Table Calculation > Percent of Total**; klik kanan lagi > **Compute Using > Table (Down)**. Kalau tiap batang belum 100%, coba **Pane (Down)**.
4. Urutkan: Pra-Pandemi, Pandemi, Pemulihan (seret label di header).

**Kenapa:** yang dibandingkan adalah proporsi nusantara vs mancanegara, bukan jumlah, jadi 100% stacked bar paling tepat. Dua warna netral dipakai agar tidak bentrok dengan warna periode.

**Sheet 4 `Rata-rata per Tahun per Periode`** (grain 1)
1. `nama_periode` ke **Columns**, `Rata-rata per Tahun` ke **Rows**.
2. `Periode Sorot` ke **Color**, `Rata-rata per Tahun` ke **Label**.

**Kenapa:** menjawab "apakah pemulihan sudah melewati level sebelum pandemi" dengan perbandingan adil per tahun.

**Sheet 5 `Total Wisatawan per Wilayah`** (grain 2, dari fact_total_wisatawan)
1. `nama_kabupaten_kota` ke **Rows**, `total_wisatawan` ke **Columns**.
2. **Sort Descending**, warna tunggal `#0F5E6B`.

**Kenapa:** ini grafik grain 2 (total per wilayah), jadi laporan memenuhi minimal 2 grain. Satu warna karena grafik ini tidak membedakan periode. Kalau angkanya berlipat, cek lagi bahwa garis antar tabel adalah relationship, bukan join.

## 2.4 Rakit dashboard
1. Klik ikon **New Dashboard** (tab kotak plus di bawah). Rename `Dashboard Wisatawan`.
2. Kiri bawah **Size**: **Automatic**.
3. Seret sheet ke kanvas: Tren (atas, lebar penuh), lalu Komposisi + Top 10, lalu Rata-rata + Total Wilayah. Seret objek **Text** untuk judul.
4. Tampilkan parameter: klik panah kecil pada salah satu sheet > **Parameters > Pilih Periode**.
5. Klik sebuah sheet > ikon **corong (Use as Filter)**.
6. **Dashboard > Actions > Add Action > Highlight**: Source dan Target = semua sheet, Run on **Hover**, **Selected Fields > nama_periode**.
7. Rapikan **Tooltip** di tiap sheet (Marks > Tooltip).

**Kenapa:**
- **Automatic** membuat dashboard menyesuaikan lebar saat ditempel di website.
- **Use as Filter** membuat klik di satu grafik memfilter grafik lain; ini interaksi bawaan Tableau.
- **Highlight on Hover** menonjolkan data periode yang sama di semua grafik saat kursor lewat.
- Semua sheet harus ada di dashboard, karena website mengirim filter ke sheet yang ada di dalamnya.

## 2.5 Publish
1. Buat akun gratis di public.tableau.com.
2. **File** (atau **Server**) > **Save to Tableau Public As...** > login > nama `KunjunganWisataJabar` > **Save**.
3. Browser membuka halaman viz. Klik **Share** (kanan bawah), salin **Link**.
4. URL embed bentuknya `https://public.tableau.com/views/KunjunganWisataJabar/DashboardWisatawan` (nama workbook / nama dashboard tanpa spasi, sesuai link yang muncul).

**Kenapa Tableau Public:** gratis, bisa di-embed ke website mana pun. Konsekuensinya data jadi publik, aman karena sumbernya data terbuka.

---

# TAHAP 3. Website (VS Code)

## 3.1 Alat
1. Install **VS Code** (code.visualstudio.com), **Git** (git-scm.com), dan buat akun **GitHub**.
2. VS Code: ikon **Extensions** (Ctrl+Shift+X) > install **Live Server** (Ritwick Dey). Opsional: **Live Share**.
3. **Terminal > New Terminal**:
```bash
git config --global user.name "Nama Lu"
git config --global user.email "email@github.lu"
```

**Kenapa Live Server:** file JavaScript yang dipakai website berjenis module, dan browser hanya menjalankannya lewat server (bukan `file://`). Live Server juga me-refresh halaman otomatis tiap file disimpan.

## 3.2 Siapkan proyek
1. Ekstrak `website-kel13.zip`. VS Code: **File > Open Folder...** > pilih folder `website`.
2. Taruh logo di `assets/logo-pcr.png` (hapus `PUT_LOGO_HERE.txt`).
3. Klik kanan `index.html` > **Open with Live Server**. Browser membuka `127.0.0.1:5500`. Cek header, tab, dropdown, footer.

Struktur:
```
website/
├─ index.html       Dashboard (halaman utama)
├─ tentang.html     Tentang proyek, skema DW, proses ETL
├─ css/style.css    Gaya (warna, font, tata letak)
├─ js/config.js     <-- URL Tableau diisi di sini
├─ js/dashboard.js  Tombol yang mengendalikan Tableau
└─ assets/logo-pcr.png
```

## 3.3 Cara kerja website (untuk dipahami dan dijelaskan)
- **Bootstrap 5** (dimuat dari internet) mengurus tata letak responsif: kolom `row/col`, navbar yang menjadi tombol menu di HP, dan akordeon di halaman Tentang.
- **`style.css`** berisi warna dan font di bagian atas (`:root`). Warna periode (`--pra`, `--pandemi`, `--pemulihan`) sama dengan warna di Tableau. Font Playfair Display untuk judul brand dan Inter untuk teks.
- **`dashboard.js`** menyimpan pilihan pengguna (periode, jenis wisatawan, mode) dalam satu objek `state`. Setiap kali tombol diklik, fungsi `apply()` melakukan dua hal: mengubah tampilan website (warna banner, teks periode, status) dan mengirim perintah ke Tableau.
- **Perintah ke Tableau** memakai Embedding API:
  - mode sorot memanggil `changeParameterValueAsync` untuk mengubah parameter `Pilih Periode`,
  - mode filter memanggil `applyFilterAsync` pada field `nama_periode`,
  - tab jenis wisatawan memfilter field `jenis_wisatawan` (nilainya `NUSANTARA` / `MANCANEGARA` karena di ETL sudah di-uppercase).
- **`config.js`** hanya berisi alamat dashboard dan nama field/parameter. Kalau URL kosong, halaman menampilkan placeholder dan tombol tetap bekerja untuk tampilan website saja.

## 3.4 Sambungkan Tableau
1. Buka `js/config.js`, isi:
```js
export const TABLEAU_URL = 'https://public.tableau.com/views/KunjunganWisataJabar/DashboardWisatawan';
export const TABLEAU_PUBLIC_LINK = '(link halaman Tableau Public lu)';
```
2. Simpan (Ctrl+S). Dashboard muncul menggantikan placeholder.
3. Uji: klik tab **Nusantara**, ganti dropdown ke **Pandemi**, nyalakan/matikan **Mode sorot**.
   - Sorot nyala: periode terpilih berwarna, sisanya abu-abu.
   - Sorot mati: hanya data periode itu yang tampil.

## 3.5 Isi yang masih kosong
- `tentang.html`: sumber data (cari tulisan "lengkapi nama dan tautan sumber").
- `index.html`: kartu **Temuan utama** diisi dengan hasil analisis asli.

## 3.6 Masalah umum
| Masalah | Penyebab | Solusi |
|---|---|---|
| Dashboard tidak muncul | URL salah / viz disembunyikan | Buka URL di tab baru; cek `config.js` |
| Tombol tidak mengubah grafik | Nama parameter/field beda | Samakan dengan `config.js`; F12 > Console |
| Filter jenis tidak jalan | Nilai huruf kecil/besar | Harus `NUSANTARA` / `MANCANEGARA` |
| Halaman tidak berubah | Dibuka dengan double-click | Pakai Live Server |
| Font/ikon hilang | Internet mati | Bootstrap dan font dimuat dari internet |

---

# TAHAP 4. GitHub (kerja berdua) dan online

**Kenapa GitHub:** semua perubahan tercatat, dua orang bisa mengerjakan file berbeda, dan hasil akhirnya bisa langsung online gratis lewat GitHub Pages.

## 4.1 Buat repo (satu orang)
1. github.com > **+ > New repository**. Name `dw-wisata-jabar`, **Public**, jangan centang README > **Create repository**.
2. Terminal VS Code di folder website:
```bash
git init
git add .
git commit -m "Website dasar"
git branch -M main
git remote add origin https://github.com/USERNAME/dw-wisata-jabar.git
git push -u origin main
```
3. Repo > **Settings > Collaborators > Add people**: username partner. Partner klik **Accept** di email.

Arti perintah: `init` membuat repo lokal, `add` menandai file, `commit` menyimpan satu versi, `push` mengirim ke GitHub.

## 4.2 Partner mengambil proyek
```bash
git clone https://github.com/USERNAME/dw-wisata-jabar.git
cd dw-wisata-jabar
code .
```

## 4.3 Rutinitas harian
```bash
git pull
git add .
git commit -m "Pesan singkat"
git push
```
Atau lewat VS Code: ikon **Source Control** > ketik pesan > **Commit** > **Sync Changes**.

**Kenapa `pull` dulu:** supaya lu mulai dari versi terbaru dan konflik berkurang. Saran pembagian: orang A mengedit `tentang.html` dan `css/`; orang B mengedit `index.html` dan `js/`. Kalau terjadi konflik, VS Code menampilkan **Accept Current / Incoming / Both**; pilih, simpan, commit lagi.

## 4.4 Online gratis
1. Repo > **Settings > Pages**.
2. **Source: Deploy from a branch**, branch **main**, folder **/ (root)** > **Save**.
3. Tunggu 1–2 menit. Alamat: `https://USERNAME.github.io/dw-wisata-jabar/`.
4. Tiap `git push` otomatis memperbarui website.

---

# TAHAP 5. Laporan

| Bab | Isi |
|---|---|
| I Pendahuluan | Sudah dibuat (dokumen Bab I). |
| II Perancangan DW | 4 step Kimball + skema bintang. Ganti "Fakta Penjualan" jadi "Fakta Kunjungan Wisatawan". |
| III ETL | Langkah Tahap 1 + screenshot + alasan tiap langkah (kolom Kenapa) + ekspor CSV + alasan penanganan null. |
| IV Grafik Tableau | Screenshot 5 sheet. Tabel: nama grafik, tipe, grain (1/2), field, alasan dipilih. Tandai grafik tren waktu. |
| V Visualisasi dan Analisa | Screenshot dashboard 4 kondisi (Semua, Pra-Pandemi, Pandemi, Pemulihan), tiap gambar 3–4 kalimat temuan. Hitung rata-rata per tahun tiap periode dan persentase penurunan/pemulihan dari angka di dashboard. |
| VI Website | Screenshot index, tentang, footer, link GitHub Pages, dan penjelasan cara kerja (Bagian 3.3). |
| VII Penutup | Kesimpulan dan saran. |

## Checklist akhir
- [ ] 6 CSV jumlah barisnya benar (27, 11, 2, 3, 565, 27)
- [ ] 5 sheet, ada tren waktu, ada 2 grain
- [ ] Dashboard published, tombol website berfungsi
- [ ] Logo PCR, judul, "Kelompok 13" di header
- [ ] Anggota kelompok di footer
- [ ] Menu informasi (Tentang, Skema DW, Proses ETL) terisi
- [ ] Link GitHub Pages bisa dibuka dari HP
- [ ] Laporan sesuai ketentuan dosen
