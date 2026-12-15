# Sistem Penjadwalan Bimbingan Tugas Akhir
### Antarmuka Pengguna (Frontend — Dikerjakan oleh Dzaky Ahmad)
Dibangun menggunakan **HTML5, CSS3, dan Vanilla JavaScript (`fetch()`)** tanpa framework berat, dirancang dengan tema sistem informasi akademik yang responsif untuk perangkat desktop maupun seluler.

- **`frontend/index.html` (Dashboard Ringkasan):** Menampilkan kartu statistik status pengajuan (`Total`, `Pending`, `Approved`, `Revision`), filter status, dan tabel ringkasan jadwal terbaru.
- **`frontend/mahasiswa.html` (Portal Mahasiswa):** Menyediakan formulir pengajuan jadwal bimbingan baru (`POST /appointments`) dengan validasi input sisi klien serta daftar pantauan status dan catatan revisi dosen (`GET /appointments`).
- **`frontend/dosen.html` (Portal Dosen):** Menyediakan antrean pengajuan bimbingan dilengkapi modal tindak lanjut untuk persetujuan jadwal (`Approved`), permintaan revisi (`Revision`), penyesuaian waktu (`scheduled_at`) melalui `PUT /appointments/{id}/feedback`, serta penghapusan data dengan dialog konfirmasi (`DELETE /appointments/{id}`).
- **Observabilitas Load Balancing:** Topbar secara otomatis memantau status endpoint `GET /health` dan menampilkan identitas replika kontainer penangan dari header HTTP `X-Handled-By` maupun payload JSON `container_id`.