# Pembelajaran: NestJS Config & Drizzle ORM

## 1. Integrasi `@nestjs/config`

Kita telah beralih dari menggunakan `dotenv` manual ke menggunakan `@nestjs/config` yang merupakan standar NestJS.

- **Service Terpusat**: Dibuat `AppConfigService` di `src/common/config/app-config.service.ts`. Service ini memusatkan semua pengambilan environment variable dan menyediakan fallback value, sehingga memastikan aplikasi tidak crash saat var tidak diset jika memiliki default.
- **Global Module**: Dibuat `AppConfigModule` dan di-set sebagai `@Global()` agar service ini dapat diinjeksi di mana saja dalam aplikasi NestJS tanpa perlu import module berulang-ulang.

## 2. Struktur Drizzle Schema yang Maintainable

Untuk mempermudah pemeliharaan saat database semakin besar, kita menggunakan pendekatan **Pemisahan File Schema**:

- **Berdasarkan Domain**: Schema dipisah per-entitas atau per-domain, contohnya `auth.schema.ts` untuk tabel `users` dan `currency.schema.ts` untuk tabel `currencies`. Ini diletakkan di `src/db/schema/`.
- **Export Index (`index.ts`)**: Kita meng-export semuanya dari satu file `src/db/schema/index.ts`. Ini adalah teknik Barrel Export.
- **Drizzle Config Integration**: Di `drizzle.config.ts`, properti `schema` kita arahkan langsung ke `./src/db/schema/index.ts`. Drizzle-kit akan secara otomatis membaca semua schema yang diekspor dari file tersebut.

## 3. Inisialisasi Drizzle ORM di NestJS

- **Drizzle Provider (`drizzle.provider.ts`)**: Menggunakan `useFactory` untuk membuat instance database secara async. Ia menggunakan `AppConfigService` untuk mendapatkan koneksi string dan mengimpor semua schema secara kolektif.
- **Drizzle Service (`drizzle.service.ts`)**: Dibuat sebagai wrapper agar injeksi database di module lain lebih rapi dan type-safe. Kamu cukup inject `DrizzleService` untuk mendapatkan akses ke `this.drizzle.db`.

## 4. Path Aliasing (Symbol `@`)

Agar bisa menggunakan import yang bersih seperti `import { ... } from '@/common/...'`, kita perlu mengatur `paths` di `tsconfig.json`.

- **Konfigurasi**: Menambahkan `"paths": { "@/*": ["src/*"] }` di bawah `compilerOptions`.
- **Keuntungan**: Tidak perlu lagi menggunakan relative paths yang panjang (`../../`) dan mempermudah refactoring folder.

## 5. Library & Tooling Tambahan

Telah ditambahkan beberapa library standar untuk mendukung pengembangan fitur:

- **Validasi & Transformasi**: `class-validator` dan `class-transformer` untuk validasi DTO, serta `zod` sebagai alternatif skema validasi yang powerful.
- **Infrastructure**: `ioredis` untuk manajemen session/cache lewat Redis, serta `@nestjs/schedule` untuk menjalankan task-task terjadwal (cron jobs).
- **Network**: `axios` dan `@nestjs/axios` untuk keperluan fetching data dari external API.

## 6. Integrasi Infrastructure di AppModule

Sesuai dengan visi `Aurex`, kita telah mengaktifkan seluruh pondasi infrastructure di `AppModule`:

- **Rate Limiting**: Terpasang `ThrottlerModule` (limit: 100 request/menit).
- **Scheduler**: Terpasang `ScheduleModule` untuk cron jobs.
- **Health Checks**: Terpasang `TerminusModule`. Endpoint `/health` dibuat di `AppController` dengan mengombinasikan _Memory Check_, _Custom Drizzle Database Check_, dan _Redis Connection Check_ (di `AppService`).

## 7. Provider Abstraction

Dibuat `BaseProvider` sebagai abstraction layer. Dari situ kita turunkan provider spesifik:

- `CoingeckoProvider`: Untuk crypto dan rates terkait.
- `ExchangeRateProvider`: Untuk fiat currency.
- Semuanya diekspor via Global `ProvidersModule`.

## 8. Troubleshooting Migrasi

- **Drizzle Config & Env**: Pastikan `import 'dotenv/config'` ada di baris paling atas `drizzle.config.ts`. Tanpa ini, `drizzle-kit` tidak akan membaca variabel dari `.env` dan akan menggunakan default value (seperti `localhost` atau `db`), yang menyebabkan koneksi gagal.
- **Push vs Migrate**:
  - Gunakan `pnpm run db:push` untuk sinkronisasi schema langsung ke database tanpa file migrasi (cocok untuk development cepat).
  - Gunakan `pnpm run db:generate` terlebih dahulu untuk membuat file migrasi di folder `drizzle/`, baru kemudian jalankan `pnpm run db:migrate`.

## 9. Perbaikan Type Error `cron`

- **Issue**: Muncul error `TS2688: Cannot find type definition file for 'cron'`.
- **Penyebab**: Paket `@types/cron` versi terbaru hanyalah sebuah _stub_ (kosong) karena paket `cron` asli sudah menyertakan definisinya sendiri. Menginstal `@types/cron` justru membuat TypeScript bingung mencari file yang tidak ada.
- **Solusi**: Hapus paket `@types/cron` dengan `pnpm remove @types/cron`.

## 10. Manajemen Koneksi Redis

- **Issue**: Muncul log merah `Unhandled error event: AggregateError [ECONNREFUSED]` jika Redis belum nyala.
- **Penyebab**: `ioredis` memancarkan event `error` jika gagal konek. Jika tidak didengarkan (_listened_), Node.js akan menganggapnya sebagai unhandled exception.
- **Solusi**:
  - Menggunakan properti `onClientCreated` di konfigurasi `RedisModule` untuk memasang listener `client.on('error', ...)`.
  - Menambahkan `retryStrategy` agar aplikasi terus mencoba konek kembali tanpa crash jika Redis sempat mati sebentar.

## 11. Pengaturan Global Bootstrap (`main.ts`)

- **Global Validation**: Mengaktifkan `ValidationPipe` dengan `whitelist: true` dan `transform: true`. Ini memastikan input API selalu bersih dan otomatis berubah menjadi tipe data yang sesuai di DTO (misal string "100" jadi number 100).
- **Versioning**: Mengaktifkan URI Versioning (default `v1`). Ini adalah best practice agar API kita _future-proof_ dan tidak merusak sistem client jika ada perubahan besar di masa depan.

## 12. Optimalisasi Schema Market (Finansial)

Untuk menangani data pasar yang volumenya besar, kita menggunakan arsitektur 3 lapis:

- **`assets`**: Menyimpan data statis (Nama, Simbol, Max Supply). Sangat irit storage.
- **`asset_snapshots`**: Tabel histori (time-series). Hanya menyimpan data yang bergerak cepat (Price, OHLC, Volume). Ini didesain agar "slim" (kurus) supaya jutaan baris data tidak memakan tempat berlebih.
- **`asset_current_data`**: Tabel helper yang menyimpan status TERBARU dari sebuah aset. API akan lebih sering membaca dari sini untuk kecepatan maksimal tanpa perlu melakukan agregasi berat ke tabel history.

## 13. Strategi PostgreSQL Partitioning

- **Konsep**: Membagi satu tabel besar secara fisik menjadi beberapa "laci" (partisi) berdasarkan kolom tertentu (dalam hal ini `asset_type`).
- **Keuntungan**: Query ke data Crypto tidak perlu menggeledah data Fiat, sehingga performa tetap konsisten meskipun total data mencapai ratusan juta baris.
- **Implementasi**: Didefinisikan dengan _Composite Primary Key_ `(id, asset_type)` sebagai syarat mutlak PostgreSQL Partitioning.

## 14. BigInt Safety & Precision (JS vs Postgres)

- **Problem**: JavaScript memiliki limit `Number.MAX_SAFE_INTEGER` ($2^{53} - 1$). Sedangkan PostgreSQL `BigInt` bisa menampung hingga $2^{63} - 1$. Jika ID tabel snapshot mencapai puluhan juta, ada risiko kehilangan presisi jika menggunakan tipe `number` biasa di JS.
- **Solusi**: Selalu gunakan `mode: 'bigint'` pada definisi kolom `bigint` di Drizzle. Ini akan mengembalikan tipe data `BigInt` asli JavaScript (contoh: `100n`), memastikan ID tetap akurat berapapun besarnya.

## 15. Time-Series Granularity & Retention

Market data bukan sekadar CRUD biasa, melainkan masalah **Time-Series**. Kita memisahkan snapshot berdasarkan granularity:

- **`asset_snapshots_1m`**: Data mentah per menit. Digunakan untuk charting jangka pendek. Memiliki kebijakan retensi ketat (misal: data dihapus setelah 7 hari).
- **`asset_snapshots_1h`**: Agregasi data per jam. Digunakan untuk charting jangka menengah. Retensi lebih lama (misal: 1 tahun).
- **`asset_snapshots_1d`**: Data harian. Disimpan permanen untuk analisis histori jangka panjang.
  Pemisahan ini mencegah tabel tunggal menjadi terlalu besar dan mempercepat query grafik secara signifikan.

## 16. Machine-to-Machine (M2M) Authentication

Aurex adalah **Centralized Infrastructure Service**, bukan web app biasa. Maka dari itu, kita tidak menggunakan sistem User/Session, melainkan **API Clients**:

- **API Key & Secret**: Setiap aplikasi klien mendapatkan sepasang kunci.
- **HMAC Signature**: (Planned) Untuk keamanan tinggi, setiap request divalidasi menggunakan signature hasil hash payload + secret. Ini memastikan data tidak dimanipulasi saat transmisi.
- **M2M Ready**: Arsitektur ini siap digunakan oleh REST, WebSocket, hingga gRPC secara konsisten.

## 17. BullMQ: Robust Background Worker

Menggunakan `@nestjs/schedule` saja untuk task berat seperti narik data market adalah risiko besar. Kita beralih ke **BullMQ + Redis**:

- **Reliability**: Jika API eksternal (Coingecko) down, job tidak akan hilang. BullMQ akan melakukan **Exponential Backoff Retry**.
- **Concurrency**: Worker berjalan di background tanpa menghambat thread utama aplikasi.
- **Visibility**: Kita bisa memonitor status setiap job (sukses, gagal, delay) melalui Redis.

## 18. Multi-Row Snapshot Strategy

Untuk mendukung sinkronisasi banyak mata uang sekaligus (USD, IDR, EUR), kita menggunakan strategi **Multi-Row**:

- **Satu Aset, Banyak Baris**: Satu koin (BTC) pada waktu yang sama akan memiliki 3 baris di DB jika ditarik dalam 3 mata uang.
- **Data Integrity**: Mempermudah analisis histori per mata uang spesifik menggunakan query SQL standar tanpa perlu memparsing JSONB yang berat.
- **Scale Ready**: Struktur ini sangat cocok dengan partitioning PostgreSQL yang sudah kita siapkan.

## 19. Dinamisasi Provider (Pro vs Demo API)

Provider market data sering memiliki endpoint berbeda untuk user berbayar. Kita mengimplementasikan deteksi otomatis:

- **Endpoint Switching**: Jika `COINGECKO_API_KEY` ada, provider otomatis pindah ke `pro-api.coingecko.com`.
- **Header Selection**: Menggunakan header `x-cg-pro-api-key` atau `x-cg-demo-api-key` secara dinamis berdasarkan jenis token yang dimiliki.

## 20. Keamanan Aset: Proteksi `.env`

Dalam pengembangan berbasis AI Agent, keamanan token di `.env` adalah harga mati:

- **Rule**: AI dilarang keras membaca isi file `.env` asli.
- **Reference**: Gunakan `.env.example` sebagai satu-satunya referensi struktur variabel yang dibutuhkan.
- **Risk Mitigation**: Menghindari kebocoran token sensitif ke dalam context window AI atau logs.

## 21. Strategi Agregasi Data (Roll-up) & Hemat Storage

Market data bertumbuh secara eksponensial (misal: 3 crypto x 3 fiat = 4.7 juta baris per tahun). Agar database tidak melambat dan meledak, Aurex didesain menggunakan sistem **Roll-up Aggregation** di level database menggunakan Drizzle `sql`:

- **Data 1 Menit (`m1`)**: Disimpan selama 7 hari untuk keperluan grafik super detail jangka pendek. Setelah 7 hari, data ini dihapus.
- **Data 1 Jam (`1h`)**: Setiap jam (menit ke-5), BullMQ worker memanggil query PostgreSQL `AVG()` untuk menghitung rata-rata dari 60 baris data `m1` dan menyimpannya ke tabel `1h`. Data ini disimpan hingga 1 tahun.
- **Data 1 Hari (`1d`)**: Setiap hari (jam 00:10), sistem menghitung rata-rata dari 24 baris data `1h` ke tabel `1d`. Data ini disimpan permanen untuk histori jangka panjang.
- **Pembersihan Rutin**: Job `cleanup-old-data` berjalan setiap jam 01:00 pagi saat server sedang sepi untuk menghapus data kadaluarsa.

## 22. Mekanisme Partitioning Secara Praktikal

Database partitioning memecah satu tabel `asset_snapshots_1m` menjadi beberapa "laci" fisik berdasarkan `asset_type` (CRYPTO, FIAT, dll):

- **Isolasi Beban**: Saat insert data Crypto, PostgreSQL hanya akan menulis ke partisi `asset_snapshots_1m_crypto`. Data Fiat tidak akan terganggu.
- **Kecepatan Eksekusi**: Query charting Bitcoin (Crypto) tidak perlu melakukan _table scan_ ke jutaan baris data saham (Stock) atau komoditas (Commodity).
- **Maintenance Aman**: Proses penghapusan data lama (Retention Policy) pada satu partisi jauh lebih cepat daripada menghapus dari satu tabel raksasa.

## 23. Optimasi High-Frequency Data: Bulk Insert & Upsert

Dalam mengelola data pasar yang masuk setiap menit, efisiensi database adalah kunci. Kita bermigrasi dari teknik looping (`for...of`) ke teknik **Bulk Operations**:

- **Optimasi Performa (Bulk Operations)**:
  - Migrasi dari perulangan sinkron (`for...of await`) ke **Bulk Insert & Upsert** menggunakan satu perintah database.
  - Hasil: Peningkatan kecepatan sinkronisasi sebesar **2x - 4x lipat**.
  - Implementasi `onConflictDoUpdate` dengan `sql`excluded` untuk efisiensi upsert data pasar terkini.
- **High-Availability Fallback (Fiat Sync)**:
  - Implementasi mekanisme "Plan A & Plan B" pada `FiatSyncHandler`. Jika provider utama (ExchangeRate-API) gagal, sistem otomatis beralih ke provider cadangan (Frankfurter) untuk menjaga ketersediaan data.
- **Storage Optimization (Base USD Strategy)**:
  - Memilih untuk menyimpan data Fiat hanya dalam basis **USD** daripada menyimpan semua kombinasi cross-rate.
  - Manfaat: Mengurangi volume data secara eksponensial (dari $N \times M$ baris menjadi hanya $N$ baris). Konversi silang (misal: JPY/IDR) dilakukan secara dinamis di layer aplikasi/API.
- **Database Reset Workflow**:
  - Pembuatan script `db:reset` yang melakukan `DROP SCHEMA public CASCADE` diikuti dengan `push` dan `seed`. Ini jauh lebih reliabel di lingkungan development daripada sekadar menjalankan migrasi biasa setelah perubahan skema yang drastis.

## 24. Arsitektur Modular: Handler Pattern di NestJS

Agar `Processor` tidak menjadi "God Object" yang terlalu panjang dan sulit di-maintain, kita memecah logika ke dalam folder `handlers`:

- **Processor**: Hanya bertugas sebagai "Traffic Controller" (menerima job dari queue dan mendistribusikannya).
- **Handlers**: Berisi logika bisnis spesifik (misal: `CryptoSyncHandler`, `MarketMaintenanceHandler`).
- **Service**: Berfokus pada penjadwalan (`@Cron`) dan fungsi pembantu seperti logging.
- **Benefit**: Kode lebih mudah dibaca, di-unit test, dan dikembangkan secara paralel tanpa risiko konflik yang besar.
