// ============================================================
//  KONFIGURASI DASHBOARD TABLEAU
//  Isi bagian ini SETELAH dashboard di-publish ke Tableau Public.
//  Panduan lengkap ada di PANDUAN_1_TABLEAU.md (bagian Publish).
// ============================================================

// URL embed dashboard. Bentuknya:
// https://public.tableau.com/views/NamaWorkbook/NamaDashboard
// Kosongkan ('') kalau dashboard belum jadi: halaman tetap jalan, tampil placeholder.
export const TABLEAU_URL = '';

// Link biasa (halaman dashboard di Tableau Public) untuk tombol "Buka di Tableau Public".
export const TABLEAU_PUBLIC_LINK = '';

// Nama field di Tableau (harus persis sama dengan hasil ETL kalian).
export const FIELD_PERIODE = 'nama_periode';
export const FIELD_JENIS = 'jenis_wisatawan';

// Nama parameter di Tableau untuk mode "Sorot" (warna periode dipertebal, sisanya abu-abu).
// Kosongkan ('') kalau kalian tidak membuat parameter; tombol otomatis memakai mode Filter.
export const PARAM_PERIODE = 'Pilih Periode';
