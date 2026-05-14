# Manual Operations & SQL

Dokumen ini berisi instruksi manual untuk operasi database yang tidak bisa atau sulit dilakukan melalui Drizzle Schema secara otomatis.

## 1. Arsitektur Table Partitioning

Kita sudah menerapkan **PostgreSQL Declarative Partitioning** pada tabel snapshot di file migrasi `0000_sturdy_jack_murdock.sql`.

Tabel yang dipartisi adalah:

- `asset_snapshots_1m`
- `asset_snapshots_1h`
- `asset_snapshots_1d`

**Catatan**: Jika kamu menambah `asset_type` baru di masa depan (misal: 'REAL_ESTATE'), kamu harus membuat tabel partisinya secara manual:

```sql
CREATE TABLE asset_snapshots_1m_real_estate PARTITION OF asset_snapshots_1m FOR VALUES IN ('REAL_ESTATE');
```

## 2. Kebijakan Retensi Data (Retention Policy)

Untuk menjaga agar database tetap ringan dan kencang, gunakan kebijakan penghapusan otomatis berikut.

### A. Data Mentah (1 Menit) - Simpan 7 Hari

Hapus data yang sudah lebih dari seminggu karena sudah diwakili oleh data per-jam/hari.

```sql
DELETE FROM asset_snapshots_1m WHERE fetched_at < NOW() - INTERVAL '7 days';
```

### B. Data Per Jam (1 Jam) - Simpan 1 Tahun

Cocok untuk melihat tren jangka menengah tanpa membebani storage.

```sql
DELETE FROM asset_snapshots_1h WHERE fetched_at < NOW() - INTERVAL '1 year';
```

### C. Data Harian (1 Hari) - Simpan Selamanya

Data ini sangat ringan (hanya 1 baris per aset per hari), jadi aman disimpan permanen.

### D. Logs Sistem - Simpan 30 Hari

Hapus log sinkronisasi lama agar tabel log tidak membengkak.

```sql
DELETE FROM sync_logs WHERE created_at < NOW() - INTERVAL '30 days';
```

## 3. Optimasi & Maintenance

Jika performa mulai menurun setelah penghapusan massal (vacuum), jalankan perintah ini:

```sql
VACUUM ANALYZE asset_snapshots_1m;
REINDEX TABLE asset_snapshots_1m;
```
