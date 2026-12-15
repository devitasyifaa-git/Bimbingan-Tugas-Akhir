# Sistem Penjadwalan Bimbingan Tugas Akhir

## SIM-BTA CeLOE Cloud

Aplikasi berbasis web untuk membantu proses pengajuan, pemantauan, dan
pengelolaan jadwal bimbingan Tugas Akhir antara mahasiswa dan dosen
pembimbing. Proyek ini dikembangkan sebagai studi kasus **Topik 7: Cloud
Computing** dengan penerapan Docker, Docker Compose, Nginx Load
Balancer, Grafana k6, dan Jenkins CI/CD.

Repository: https://github.com/devitasyifaa-git/Bimbingan-Tugas-Akhir

------------------------------------------------------------------------

## 1. Identitas Kelompok

    No. Nama Anggota            NIM
  ----- ----------------------- --------------
      1 Ichsan Ahmad Wibowo     101012500071
      2 Devita Syifa Azzahraa   101012580011
      3 Dikri Nugraha           101012580013
      4 Dzaky Ahmad             101012580027

**Topik studi kasus:** Implementasi Cloud Computing pada Sistem
Penjadwalan Bimbingan Tugas Akhir berbasis web.

## 2. Deskripsi Proyek

SIM-BTA CeLOE Cloud merupakan aplikasi web untuk mengelola proses
bimbingan Tugas Akhir. Sistem menyediakan antarmuka untuk dua peran
pengguna, yaitu mahasiswa dan dosen.

Mahasiswa dapat mengajukan jadwal bimbingan dengan mengisi identitas,
dosen pembimbing, bab atau topik konsultasi, tanggal dan waktu usulan,
serta tautan dokumen draf. Dosen dapat melihat daftar pengajuan,
memberikan status persetujuan atau revisi, menambahkan catatan, dan
menghapus pengajuan.

Aplikasi menggunakan arsitektur terpisah antara frontend dan backend:

-   **Frontend:** HTML, CSS, dan Vanilla JavaScript.
-   **Backend:** Python Flask REST API.
-   **Database:** SQLite.
-   **Web server dan load balancer:** Nginx.
-   **Containerization dan orchestration:** Docker dan Docker Compose.
-   **Load testing:** Grafana k6.
-   **CI/CD:** Jenkins Pipeline yang terhubung dengan GitHub.

## 3. Fitur Utama

### 3.1 Fitur Mahasiswa

-   Mengisi pengajuan jadwal bimbingan.
-   Memasukkan nama mahasiswa dan NIM.
-   Memilih atau mengisi dosen pembimbing.
-   Menentukan bab atau topik konsultasi.
-   Menentukan tanggal dan waktu usulan bimbingan.
-   Menambahkan tautan dokumen draf.
-   Melihat status pengajuan dan catatan dosen.
-   Mencari dan memfilter daftar pengajuan.

### 3.2 Fitur Dosen

-   Melihat daftar pengajuan bimbingan mahasiswa.
-   Mencari dan memfilter pengajuan.
-   Menyetujui pengajuan dengan status `Approved`.
-   Meminta revisi dengan status `Revision`.
-   Menambahkan catatan atau feedback.
-   Menghapus pengajuan dengan konfirmasi.

### 3.3 Fitur Sistem dan Infrastruktur

-   Dashboard ringkasan jumlah pengajuan berdasarkan status.
-   Pemeriksaan kondisi backend melalui endpoint `/health`.
-   Menampilkan identitas container backend melalui `container_id` dan
    header `X-Handled-By`.
-   Mode API Live melalui Nginx dan mode Mock Data untuk simulasi
    frontend.
-   Distribusi request ke beberapa replika backend menggunakan Nginx
    Round Robin.
-   Penyimpanan data menggunakan Docker named volume.
-   Pengujian beban menggunakan Grafana k6.
-   Otomatisasi pemeriksaan dan deployment menggunakan Jenkins Pipeline.

### 3.4 Catatan Login dan Hak Akses

Halaman login menyediakan pilihan peran Mahasiswa dan Dosen. Pada
implementasi saat ini, validasi login dilakukan di sisi frontend
menggunakan JavaScript dan data sesi disimpan di `sessionStorage`. Kata
sandi demo harus sama dengan NIM atau NIP/Kode Dosen yang dimasukkan.

**Login ini merupakan simulasi antarmuka, bukan autentikasi server yang
aman.** Backend saat ini belum menyediakan endpoint autentikasi atau
verifikasi akun. Karena itu, mekanisme ini tidak boleh digunakan untuk
melindungi data atau akun pada lingkungan produksi.

## 4. Teknologi yang Digunakan

  Teknologi            Fungsi
  -------------------- ----------------------------------------------
  HTML5                Struktur halaman frontend
  CSS3                 Tampilan dan responsivitas antarmuka
  Vanilla JavaScript   Interaksi frontend dan komunikasi API
  Python 3.9           Bahasa pemrograman backend
  Flask                REST API backend
  SQLite               Penyimpanan data pengajuan bimbingan
  Docker               Membungkus aplikasi dalam container
  Docker Compose       Mengelola service, network, dan volume
  Nginx 1.28 Alpine    Web server, reverse proxy, dan load balancer
  Grafana k6           Pengujian beban dan pengukuran performa
  Jenkins              Otomatisasi pipeline CI/CD
  Git dan GitHub       Version control dan kolaborasi kode

## 5. Arsitektur Sistem

### 5.1 Diagram Arsitektur Aplikasi, Network, dan Volume

Diagram berikut menunjukkan alur request, jaringan Docker, replika
backend, dan penyimpanan data.

``` mermaid
flowchart TB
    USER["Pengguna<br/>Browser"] -->|"HTTP :8080"| NGINX["Nginx 1.28 Alpine<br/>Port container :80"]

    NGINX -->|"Menyajikan file statis"| FRONTEND["Frontend<br/>HTML, CSS, JavaScript<br/>Bind mount read-only"]
    NGINX -->|"/health dan /appointments*"| POOL["Nginx Upstream<br/>Round Robin"]

    subgraph NETWORK["Docker Bridge Network: app-net"]
        POOL --> B1["Backend Replica 1<br/>Flask :5000"]
        POOL --> B2["Backend Replica 2<br/>Flask :5000"]
        POOL --> B3["Backend Replica 3<br/>Flask :5000"]

        B1 --> DB[("Named Volume<br/>advisory-schedule-data<br/>/data/appointments.db")]
        B2 --> DB
        B3 --> DB
    end

    GITHUB["GitHub Repository"] -->|"Push / Webhook"| JENKINS["Jenkins Pipeline"]
    JENKINS -->|"Checkout, validasi,<br/>build dan deploy"| DOCKER["Docker Compose"]
    DOCKER -.-> NGINX
    DOCKER -.-> B1
    DOCKER -.-> B2
    DOCKER -.-> B3
```

**Keterangan arsitektur:**

1.  Pengguna mengakses aplikasi melalui browser pada port `8080`.
2.  Nginx menerima request pada port container `80`.
3.  Nginx menyajikan file frontend dari direktori `frontend`.
4.  Request API diteruskan ke backend melalui upstream `backend_pool`.
5.  Nginx menggunakan metode Round Robin untuk mendistribusikan request
    ke backend yang tersedia.
6.  Backend Flask berjalan pada port internal `5000`.
7.  Seluruh replika backend menggunakan named volume
    `advisory-schedule-data` untuk mengakses database SQLite yang sama.
8.  Jenkins menjalankan pipeline untuk mengambil kode dari GitHub,
    memeriksa integritas proyek, membangun image, menjalankan service,
    dan memeriksa health endpoint.

Jumlah replika backend dapat diubah tanpa mengubah jumlah service Nginx.

### 5.2 Konfigurasi Network dan Port

  -----------------------------------------------------------------------
  Komponen                Konfigurasi             Keterangan
  ----------------------- ----------------------- -----------------------
  Docker network          `app-net`               Bridge network untuk
                                                  komunikasi
                                                  antarkontainer

  Frontend/Nginx          Host `8080` → Container Port akses aplikasi
                          `80`                    dari browser

  Backend Flask           Container `5000`        Port internal yang
                                                  diekspos ke network
                                                  Docker

  Backend upstream        `backend:5000`          Alamat service backend
                                                  pada konfigurasi Nginx

  Nginx resolver          `127.0.0.11`            DNS internal Docker
                                                  untuk resolusi service

  Load balancing          Round Robin             Distribusi request ke
                                                  replika backend
  -----------------------------------------------------------------------

Port backend tidak dipublikasikan langsung ke host. Akses API dilakukan
melalui Nginx.

### 5.3 Konfigurasi Volume

  --------------------------------------------------------------------------
  Nama Volume                Mount Path di Container Kegunaan
  -------------------------- ----------------------- -----------------------
  `advisory-schedule-data`   `/data` pada backend    Menyimpan database
                                                     SQLite

  --------------------------------------------------------------------------

Lokasi database di dalam container:

``` text
/data/appointments.db
```

Volume menggunakan tipe **Docker named volume**, sehingga data tetap
tersedia ketika container dihentikan, dihapus, atau dibuat ulang. Data
akan ikut terhapus jika volume dihapus secara eksplisit.

Frontend dan file konfigurasi Nginx dipasang sebagai bind mount
read-only:

  Sumber pada Host   Tujuan di Container       Mode
  ------------------ ------------------------- -----------
  `./frontend`       `/usr/share/nginx/html`   Read-only
  `./nginx.conf`     `/etc/nginx/nginx.conf`   Read-only

## 6. Struktur Direktori Proyek

``` text
Bimbingan-Tugas-Akhir/
│
├── backend/
│   ├── app.py                 # Flask REST API
│   ├── database.py            # Operasi dan inisialisasi SQLite
│   ├── Dockerfile             # Konfigurasi image backend
│   └── requirements.txt       # Dependensi Python
│
├── frontend/
│   ├── index.html             # Halaman login
│   ├── dashboard.html         # Dashboard ringkasan
│   ├── mahasiswa.html         # Portal mahasiswa
│   ├── dosen.html             # Portal dosen
│   ├── script.js              # Logika frontend dan API
│   └── style.css              # Styling antarmuka
│
├── tests/
│   └── stress_test.js         # Skrip load testing Grafana k6
│
├── Jenkinsfile                # Definisi pipeline CI/CD
├── docker-compose.yml          # Service, network, dan volume
├── docker-compose.local-backup.yml # Salinan konfigurasi lokal
├── nginx.conf                  # Reverse proxy dan load balancing
├── .gitignore                  # File yang dikecualikan dari Git
└── README.md                   # Dokumentasi proyek
```

## 7. Daftar Endpoint API

Base URL lokal:

``` text
http://localhost:8080
```

Seluruh endpoint backend diakses melalui Nginx.

  ---------------------------------------------------------------------------------------------
                No. Method        Endpoint                        Fungsi        Respons Normal
  ----------------- ------------- ------------------------------- ------------- ---------------
                  1 GET           `/health`                       Memeriksa     `200 OK`
                                                                  kondisi       
                                                                  backend       

                  2 GET           `/appointments`                 Mengambil     `200 OK`
                                                                  seluruh       
                                                                  pengajuan     
                                                                  bimbingan     

                  3 POST          `/appointments`                 Membuat       `201 Created`
                                                                  pengajuan     
                                                                  bimbingan     
                                                                  baru          

                  4 PUT           `/appointments/{id}/feedback`   Memperbarui   `200 OK`
                                                                  status dan    
                                                                  feedback      
                                                                  dosen         

                  5 DELETE        `/appointments/{id}`            Menghapus     `200 OK`
                                                                  pengajuan     
                                                                  berdasarkan   
                                                                  ID            
  ---------------------------------------------------------------------------------------------

### 7.1 GET `/health`

Memeriksa apakah backend dapat merespons request.

Contoh:

``` powershell
curl.exe -i http://localhost:8080/health
```

Contoh respons:

``` json
{
  "status": "ok",
  "container_id": "ID_CONTAINER"
}
```

### 7.2 GET `/appointments`

Mengambil seluruh data pengajuan bimbingan.

Contoh:

``` powershell
curl.exe -i http://localhost:8080/appointments
```

Struktur respons:

``` json
{
  "data": [],
  "container_id": "ID_CONTAINER"
}
```

### 7.3 POST `/appointments`

Membuat pengajuan jadwal bimbingan baru.

Contoh:

``` powershell
curl.exe -X POST http://localhost:8080/appointments `
  -H "Content-Type: application/json" `
  -d '{
    "student_name": "Nama Mahasiswa",
    "nim": "101012500001",
    "lecturer_name": "Nama Dosen",
    "chapter": "Bab 1 - Pendahuluan",
    "scheduled_at": "2026-12-20T09:00:00",
    "draft_url": "https://docs.google.com/document/d/contoh"
  }'
```

Field yang wajib dikirim:

  -----------------------------------------------------------------------
  Field                   Tipe                    Keterangan
  ----------------------- ----------------------- -----------------------
  `student_name`          String                  Nama mahasiswa

  `nim`                   String                  NIM mahasiswa

  `lecturer_name`         String                  Nama dosen pembimbing

  `chapter`               String                  Bab atau topik
                                                  konsultasi

  `scheduled_at`          String                  Tanggal dan waktu
                                                  dengan format ISO 8601

  `draft_url`             String                  Tautan dokumen dengan
                                                  protokol HTTP atau
                                                  HTTPS
  -----------------------------------------------------------------------

Pengajuan baru memperoleh status awal `Pending`.

### 7.4 PUT `/appointments/{id}/feedback`

Memperbarui status dan catatan dosen untuk pengajuan tertentu.

Contoh:

``` powershell
curl.exe -X PUT http://localhost:8080/appointments/1/feedback `
  -H "Content-Type: application/json" `
  -d '{
    "status": "Approved",
    "feedback": "Jadwal bimbingan disetujui."
  }'
```

Nilai status yang diterima backend:

-   `Approved`
-   `Revision`

Backend mengembalikan `400 Bad Request` jika status tidak sesuai dan
`404 Not Found` jika ID pengajuan tidak ditemukan.

**Catatan implementasi:** Frontend saat ini menampilkan pilihan status
`Pending` pada formulir feedback dan menyediakan input perubahan jadwal.
Namun, backend hanya menerima `Approved` atau `Revision` dan hanya
menyimpan `status` serta `feedback`. Field `scheduled_at` yang dikirim
dari formulir feedback belum diproses oleh backend.

### 7.5 DELETE `/appointments/{id}`

Menghapus pengajuan bimbingan berdasarkan ID.

Contoh:

``` powershell
curl.exe -X DELETE http://localhost:8080/appointments/1
```

Backend mengembalikan `404 Not Found` jika data dengan ID tersebut tidak
ditemukan.

### 7.6 Identitas Container pada Respons

Respons endpoint backend menyertakan:

-   `container_id` pada payload JSON.
-   `X-Handled-By` pada HTTP response header.

Informasi tersebut digunakan untuk memeriksa replika backend yang
menangani request.

## 8. Instalasi dan Menjalankan Aplikasi Secara Lokal

### 8.1 Persyaratan

Pastikan perangkat telah memiliki:

-   Git.
-   Docker Desktop.
-   Docker Compose.
-   Docker Desktop berjalan dengan backend WSL 2 pada Windows.

Python tidak harus dipasang secara terpisah untuk menjalankan aplikasi
melalui Docker karena dependensi backend dipasang saat image dibangun.

### 8.2 Clone Repository

Buka PowerShell atau terminal VS Code.

``` powershell
git clone https://github.com/devitasyifaa-git/Bimbingan-Tugas-Akhir.git
```

Masuk ke direktori proyek:

``` powershell
cd Bimbingan-Tugas-Akhir
```

### 8.3 Validasi Konfigurasi Docker Compose

``` powershell
docker compose config --quiet
```

Jika konfigurasi valid, perintah selesai tanpa pesan error dan exit code
bernilai `0`.

Periksa exit code:

``` powershell
$LASTEXITCODE
```

### 8.4 Build dan Jalankan Aplikasi

``` powershell
docker compose up -d --build
```

Perintah tersebut membangun image backend dan menjalankan service
backend serta Nginx.

Periksa status container:

``` powershell
docker compose ps
```

### 8.5 Akses Website

Buka browser dan akses:

``` text
http://localhost:8080
```

Halaman awal aplikasi adalah halaman login SIM-BTA CeLOE Cloud.

### 8.6 Uji Endpoint

Periksa health backend:

``` powershell
Invoke-RestMethod http://localhost:8080/health
```

Periksa daftar pengajuan:

``` powershell
Invoke-RestMethod http://localhost:8080/appointments
```

### 8.7 Melihat Log Container

Log seluruh service:

``` powershell
docker compose logs
```

Log backend:

``` powershell
docker compose logs -f backend
```

Log Nginx:

``` powershell
docker compose logs -f nginx
```

### 8.8 Menghentikan Aplikasi

``` powershell
docker compose down
```

Perintah tersebut menghentikan dan menghapus container serta network
proyek, tetapi tetap mempertahankan named volume database.

Untuk menghapus container sekaligus volume dan seluruh data database:

``` powershell
docker compose down -v
```

**Peringatan:** Perintah `docker compose down -v` menghapus volume
`advisory-schedule-data`. Seluruh data pengajuan yang tersimpan di
volume tersebut akan hilang.

## 9. Pengujian Nginx Load Balancer

Nginx menggunakan upstream `backend_pool` dengan metode Round Robin.
Jumlah replika backend dapat diatur menggunakan opsi `--scale`.

### 9.1 Pengujian Satu Replika

Aktifkan satu backend:

``` powershell
docker compose up -d --scale backend=1
```

Periksa container:

``` powershell
docker compose ps
```

Pastikan hanya satu container backend yang aktif.

### 9.2 Pengujian Tiga Replika

Aktifkan tiga backend:

``` powershell
docker compose up -d --scale backend=3
```

Periksa container:

``` powershell
docker compose ps
```

Pastikan terdapat tiga container backend dan satu container Nginx.

### 9.3 Verifikasi Distribusi Round Robin

Jalankan beberapa request health check:

``` powershell
1..12 | ForEach-Object {
    (Invoke-RestMethod http://localhost:8080/health).container_id
}
```

Pada pengujian proyek ini, tiga ID container backend muncul bergantian.
Hal tersebut menunjukkan bahwa Nginx mendistribusikan request ke ketiga
replika.

## 10. Pengujian Beban Menggunakan Grafana k6

### 10.1 Tujuan Pengujian

Grafana k6 digunakan untuk mengukur performa aplikasi ketika menerima
request secara bersamaan. Pengujian membandingkan dua konfigurasi:

1.  Satu replika backend.
2.  Tiga replika backend.

Kedua skenario menggunakan skrip, endpoint, dan konfigurasi beban yang
sama agar hasil dapat dibandingkan.

### 10.2 Konfigurasi Beban

Skrip pengujian berada di:

``` text
tests/stress_test.js
```

Konfigurasi tahapan beban:

        Tahap          Durasi   Target Virtual Users
  ----------- --------------- ----------------------
            1        20 detik                 10 VUs
            2        30 detik                 10 VUs
            3        20 detik                 25 VUs
            4        30 detik                 25 VUs
            5        20 detik                 50 VUs
            6        30 detik                 50 VUs
            7        15 detik                  0 VUs
    **Total**   **165 detik**    **Maksimum 50 VUs**

Setiap iterasi menjalankan dua request:

-   `GET /health`
-   `GET /appointments`

Skrip juga memeriksa status HTTP, status health, keberadaan
`container_id`, dan header `X-Handled-By`. Jeda antariterasi setiap
Virtual User adalah satu detik.

### 10.3 Threshold Pengujian

  Metrik                Threshold
  --------------------- -----------------
  HTTP request failed   Di bawah 1%
  p95 response time     Di bawah 300 ms
  Checks                Di atas 99%

Pengujian dinyatakan memenuhi threshold jika seluruh ketentuan tersebut
tercapai.

### 10.4 Perintah Pengujian Satu Replika

Aktifkan satu replika:

``` powershell
docker compose up -d --scale backend=1
```

Jalankan Grafana k6:

``` powershell
docker run --rm `
  -e BASE_URL=http://host.docker.internal:8080 `
  --mount "type=bind,source=$($PWD.Path)\tests,target=/scripts,readonly" `
  grafana/k6 run /scripts/stress_test.js 2>&1 |
  Tee-Object -FilePath .\hasil-k6-1-replika.txt
```

### 10.5 Perintah Pengujian Tiga Replika

Aktifkan tiga replika:

``` powershell
docker compose up -d --scale backend=3
```

Jalankan Grafana k6 dengan skrip dan beban yang sama:

``` powershell
docker run --rm `
  -e BASE_URL=http://host.docker.internal:8080 `
  --mount "type=bind,source=$($PWD.Path)\tests,target=/scripts,readonly" `
  grafana/k6 run /scripts/stress_test.js 2>&1 |
  Tee-Object -FilePath .\hasil-k6-3-replika.txt
```

Alamat `host.docker.internal` digunakan agar container k6 dapat
mengakses port `8080` yang dipublikasikan oleh Docker Desktop pada host.

### 10.6 Hasil Benchmark

Pengujian dilakukan pada 15 Desember 2026 menggunakan konfigurasi beban yang sama, yaitu maksimum 50 Virtual Users dengan durasi tahapan 165 detik.

**Tabel 10. Hasil Perbandingan Benchmark Grafana k6**

| Parameter | 1 Replika | 3 Replika |
|---|---:|---:|
| Total HTTP Requests | 8.114 | 8.136 |
| Requests per Second (RPS) | 49,04 | 49,11 |
| Average Response Time | 9,24 ms | 7,95 ms |
| Median Response Time | 8,12 ms | 5,49 ms |
| p90 Response Time | 15 ms | 12,39 ms |
| p95 Response Time | 17,9 ms | 20,65 ms |
| p99 Response Time | 26,95 ms | 43,6 ms |
| Maximum Response Time | 189,54 ms | 138,83 ms |
| HTTP Request Failed | 0% | 0% |
| Checks Passed | 100% | 100% |
| Total Iterations | 4.057 | 4.068 |
| Maximum VUs | 50 | 50 |

**Status Threshold Pengujian**

| Threshold | Target | 1 Replika | 3 Replika |
|---|---:|---:|---:|
| p95 Response Time | <300 ms | 17,9 ms | 20,65 ms |
| HTTP Request Failed | <1% | 0% | 0% |
| Checks Passed | >99% | 100% | 100% |
| Hasil Pengujian | Semua terpenuhi | Lulus | Lulus |

**Analisis Hasil Benchmark**

Berdasarkan hasil pengujian:

1. Kedua konfigurasi memenuhi seluruh threshold yang ditentukan.
2. Average response time turun dari 9,24 ms menjadi 7,95 ms pada skenario tiga replika. Penurunan ini sekitar 13,96%.
3. Throughput meningkat dari 49,04 RPS menjadi 49,11 RPS. Perubahannya sekitar 0,14%, sehingga peningkatan throughput belum signifikan.
4. p95 response time meningkat dari 17,9 ms menjadi 20,65 ms. Artinya, penambahan replika tidak memperbaiki seluruh ukuran latency.
5. Maximum response time turun dari 189,54 ms menjadi 138,83 ms.
6. Kedua skenario tidak menghasilkan HTTP request failure dan seluruh checks berhasil.

**Kesimpulan Benchmark**

Konfigurasi tiga replika menunjukkan rata-rata waktu respons yang lebih rendah dan maximum response time yang lebih kecil. Namun, throughput hampir tidak berubah dan p95 latency sedikit meningkat. Hasil ini menunjukkan bahwa load balancing dan distribusi request berjalan, tetapi belum cukup untuk menyimpulkan peningkatan kapasitas maksimum sistem secara signifikan.

**Batasan Pengujian**

Skrip k6 saat ini hanya menjalankan request GET `/health` dan GET `/appointments`. Pengujian belum mencakup operasi tulis seperti POST, PUT, dan DELETE, serta belum mengukur kapasitas maksimum sistem pada tingkat beban yang lebih tinggi.

### 10.7 Analisis Hasil Benchmark

Berdasarkan hasil pengujian:

1.  Kedua konfigurasi memenuhi seluruh threshold yang ditentukan.
2.  Average response time turun dari 9,24 ms menjadi 7,95 ms pada
    skenario tiga replika. Penurunan ini sekitar 13,96%.
3.  Throughput meningkat dari 49,04 RPS menjadi 49,11 RPS. Perubahannya
    sekitar 0,14%, sehingga peningkatan throughput belum signifikan.
4.  p95 response time meningkat dari 17,9 ms menjadi 20,65 ms. Dengan
    demikian, penambahan replika tidak memperbaiki seluruh ukuran
    latency.
5.  Maximum response time turun dari 189,54 ms menjadi 138,83 ms.
6.  Kedua skenario tidak menghasilkan HTTP request failure dan seluruh
    checks berhasil.

**Kesimpulan benchmark:** Konfigurasi tiga replika menunjukkan rata-rata
waktu respons yang lebih rendah dan maximum response time yang lebih
kecil. Namun, throughput hampir tidak berubah dan p95 latency sedikit
meningkat. Berdasarkan beban uji maksimum 50 VUs, hasil ini membuktikan
bahwa load balancing dan distribusi request berjalan, tetapi belum cukup
untuk menyimpulkan peningkatan kapasitas maksimum sistem secara
signifikan.

**Batasan pengujian:** Skrip k6 saat ini hanya menjalankan request
`GET /health` dan `GET /appointments`. Pengujian belum mencakup operasi
tulis seperti `POST`, `PUT`, dan `DELETE`, serta belum mengukur
kapasitas maksimum sistem pada tingkat beban yang lebih tinggi.

## 11. Pengujian Persistensi Data Menggunakan Docker Named Volume

### 11.1 Tujuan Pengujian

Pengujian ini bertujuan membuktikan bahwa data pengajuan bimbingan tetap
tersimpan ketika seluruh container backend dihapus dan dibuat kembali.
Database SQLite disimpan pada Docker named volume
`advisory-schedule-data`, bukan hanya pada filesystem container.

### 11.2 Konfigurasi Penyimpanan

Konfigurasi backend pada Docker Compose menggunakan:

``` yaml
environment:
  DB_PATH: /data/appointments.db
volumes:
  - advisory-schedule-data:/data
```

Named volume yang digunakan:

``` text
advisory-schedule-data
```

Lokasi database di dalam container:

``` text
/data/appointments.db
```

### 11.3 Skenario Pengujian

Pengujian dilakukan menggunakan satu data pengajuan bimbingan yang sudah
tersimpan pada aplikasi.

1.  Buat satu pengajuan bimbingan melalui halaman mahasiswa.
2.  Ambil data melalui endpoint `GET /appointments` dan simpan jumlah
    serta isi JSON sebagai kondisi sebelum penghapusan.
3.  Hapus seluruh container backend menggunakan
    `docker compose rm -sf backend`.
4.  Periksa bahwa named volume `advisory-schedule-data` masih tersedia
    menggunakan `docker volume inspect`.
5.  Buat kembali tiga replika backend menggunakan
    `docker compose up -d --scale backend=3`.
6.  Pastikan ketiga backend dan Nginx kembali berjalan.
7.  Ambil kembali data melalui endpoint `GET /appointments`.
8.  Bandingkan jumlah dan isi JSON sebelum serta sesudah penghapusan
    container.

### 11.4 Perintah Pengujian

**A. Simpan kondisi data sebelum penghapusan**

``` powershell
$before = Invoke-RestMethod http://localhost:8080/appointments
$beforeCount = @($before.data).Count
$beforeJson = ConvertTo-Json -InputObject $before.data -Depth 20 -Compress

Write-Host "Data sebelum penghapusan: $beforeCount"
```

**B. Hapus seluruh container backend**

``` powershell
docker compose rm -sf backend
```

Perintah tersebut menghentikan dan menghapus container backend tanpa
menghapus named volume.

**C. Periksa named volume**

``` powershell
docker volume inspect advisory-schedule-data
```

**D. Buat kembali tiga replika backend**

``` powershell
docker compose up -d --scale backend=3
docker compose ps
```

**E. Ambil dan bandingkan data setelah penghapusan**

Jalankan pada sesi PowerShell yang sama agar variabel `$beforeCount` dan
`$beforeJson` tetap tersedia.

``` powershell
Start-Sleep -Seconds 5

$after = Invoke-RestMethod http://localhost:8080/appointments
$afterCount = @($after.data).Count
$afterJson = ConvertTo-Json -InputObject $after.data -Depth 20 -Compress

Write-Host "Data sebelum: $beforeCount"
Write-Host "Data sesudah: $afterCount"

if ($beforeCount -gt 0 -and $beforeJson -eq $afterJson) {
    Write-Host "BERHASIL: DATA TETAP TERSIMPAN!"
} else {
    Write-Host "PERIKSA: DATA BERUBAH ATAU HILANG!"
}
```

### 11.5 Hasil Pengujian Persistensi

Pengujian aktual dilakukan dengan satu data pengajuan bimbingan yang
tersimpan sebelum container backend dihapus.

  Parameter                               Hasil
  --------------------------------------- ----------------
  Jumlah data sebelum penghapusan         1 data
  Jumlah container backend yang dihapus   3 container
  Named volume setelah penghapusan        Tetap tersedia
  Jumlah backend setelah dibuat ulang     3 container
  Jumlah data setelah dibuat ulang        1 data
  Perbandingan isi JSON                   Identik
  Hasil pengujian                         Berhasil

Output verifikasi:

``` text
Data sebelum: 1
Data sesudah: 1
BERHASIL: DATA TETAP TERSIMPAN!
```

### 11.6 Analisis Hasil Persistensi

Hasil pengujian menunjukkan bahwa data pengajuan bimbingan tetap
tersedia setelah seluruh container backend dihapus dan dibuat kembali.
Jumlah data sebelum dan sesudah pengujian tetap satu data. Perbandingan
JSON juga menunjukkan bahwa isi data tidak berubah.

Hasil ini membuktikan bahwa database SQLite tersimpan pada Docker named
volume `advisory-schedule-data`, sehingga siklus hidup container backend
tidak menghapus data yang tersimpan di volume.

**Catatan:** Pengujian ini menghapus container backend menggunakan
`docker compose rm -sf backend`, bukan menghapus named volume. Perintah
`docker compose down -v` tidak digunakan karena akan menghapus volume
dan data di dalamnya.

## 12. Implementasi CI/CD Menggunakan Jenkins

Proyek menyediakan `Jenkinsfile` pada direktori utama untuk
mengotomatisasi proses pemeriksaan dan deployment aplikasi.

### 12.1 Alur Pipeline

``` mermaid
flowchart TD
    A["Developer melakukan push ke GitHub"] --> B["GitHub Webhook"]
    B --> C["Jenkins Pipeline"]
    C --> D["Checkout SCM"]
    D --> E["Syntax & Integrity Test"]
    E --> F["Build Docker Image"]
    F --> G["Deploy dengan Docker Compose<br/>2 backend replicas"]
    G --> H["Health Check /health"]
    H --> I["Pipeline Success"]
    E --> J["Pipeline Failure"]
    F --> J
    G --> J
    H --> J
```

### 12.2 Tahapan Pipeline

  -----------------------------------------------------------------------
  Tahap                   Proses                  Tujuan
  ----------------------- ----------------------- -----------------------
  Checkout SCM            Mengambil source code   Memastikan pipeline
                          dari GitHub             menggunakan kode
                                                  terbaru

  Syntax & Integrity Test Memeriksa file wajib    Memastikan struktur dan
                          dan sintaks Python      konfigurasi dasar valid

  Build & Scale Deploy    Build image dan         Menjalankan versi
                          menjalankan Docker      aplikasi terbaru
                          Compose dengan dua      
                          backend                 

  Health Check            Memanggil endpoint      Memastikan backend
  Verification            `/health`               merespons
  -----------------------------------------------------------------------

Pipeline menggunakan `python -m compileall -q backend`,
`docker compose config --quiet`, `docker info`, dan `curl.exe` untuk
pemeriksaan.

### 12.3 Persyaratan Jenkins Agent

Berdasarkan perintah pada `Jenkinsfile`, agent Jenkins yang menjalankan
pipeline perlu menyediakan:

-   Git.
-   Python.
-   Docker CLI dan Docker Engine/Docker Desktop yang aktif.
-   Docker Compose.
-   Windows command shell karena pipeline menggunakan langkah `bat`.
-   Akses jaringan ke GitHub dan repository proyek.

Trigger `githubPush()` memerlukan konfigurasi integrasi GitHub dan
webhook yang sesuai pada Jenkins.

**Catatan:** Pipeline saat ini melakukan pemeriksaan sintaks dan
integritas, build/deploy dengan dua replika backend, serta health check.
Pipeline belum menjalankan rangkaian benchmark k6 secara otomatis.

## 13. Catatan Teknis dan Batasan Sistem

1.  **Autentikasi:** Login saat ini hanya simulasi frontend. Belum ada
    autentikasi dan otorisasi pada backend.
2.  **Database:** Aplikasi menggunakan SQLite dengan satu named volume
    yang dipakai bersama oleh replika backend. SQLite cocok untuk
    demonstrasi proyek, tetapi memiliki keterbatasan untuk beban tulis
    konkuren yang tinggi.
3.  **Load testing:** Benchmark yang tercantum hanya menguji endpoint
    GET. Hasil tidak mewakili performa operasi tulis.
4.  **Pengujian replika:** Perbandingan satu dan tiga replika dilakukan
    pada satu lingkungan Docker Desktop yang sama. Hasil dapat berubah
    pada perangkat dan konfigurasi sumber daya yang berbeda.
5.  **Jadwal feedback:** Backend saat ini menyimpan status dan feedback
    pada endpoint PUT. Perubahan jadwal melalui field `scheduled_at`
    pada formulir feedback belum diproses backend.
6.  **Status feedback:** Backend menerima status `Approved` dan
    `Revision` untuk endpoint feedback.
7.  **Persistensi:** Pengujian persistensi membuktikan data bertahan
    setelah container backend dihapus dan dibuat ulang selama named
    volume tidak dihapus.

## 14. Pemeliharaan dan Perintah Docker

  Kebutuhan                       Perintah
  ------------------------------- ------------------------------------------
  Melihat container aktif         `docker compose ps`
  Melihat seluruh log             `docker compose logs`
  Melihat log backend             `docker compose logs -f backend`
  Melihat log Nginx               `docker compose logs -f nginx`
  Menjalankan aplikasi            `docker compose up -d`
  Build ulang aplikasi            `docker compose up -d --build`
  Menjalankan satu backend        `docker compose up -d --scale backend=1`
  Menjalankan tiga backend        `docker compose up -d --scale backend=3`
  Menghentikan aplikasi           `docker compose down`
  Menghapus aplikasi dan volume   `docker compose down -v`

## 15. Penutup

SIM-BTA CeLOE Cloud menerapkan konsep Cloud Computing melalui
containerization, orkestrasi service, jaringan Docker, penyimpanan data
persisten, dan load balancing. Pengujian Grafana k6 digunakan untuk
membandingkan performa satu dan tiga replika backend. Pengujian named
volume membuktikan bahwa data tetap tersedia setelah container backend
dihapus dan dibuat kembali. Jenkins Pipeline melengkapi proyek dengan
proses pemeriksaan, build, deployment, dan health check secara otomatis.

Proyek ini menjadi implementasi pembelajaran integrasi aplikasi web
dengan teknologi cloud dan DevOps dalam studi kasus penjadwalan
bimbingan Tugas Akhir.

------------------------------------------------------------------------

**Repository:**
https://github.com/devitasyifaa-git/Bimbingan-Tugas-Akhir\
**Dokumentasi:** README.md
