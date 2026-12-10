# Deploy staging TennisSpecs di Amazon Lightsail

Panduan ini memakai satu VPS Ubuntu 24.04 LTS di Jakarta, Next.js sebagai service, PostgreSQL di localhost, dan Caddy untuk HTTPS serta akses review. Aplikasi, database, dan media berada di satu VPS selama tahap staging. Gunakan data simulasi untuk review pertama. Bagian pemindahan konten dipakai jika versi laptop sudah berisi konten yang diperlukan di server.

## 1. Siapkan VPS dan domain

1. Di Lightsail, buat instance Linux/Unix **OS Only → Ubuntu 24.04 LTS** di Jakarta (`ap-southeast-3`). Aktifkan region itu di akun AWS jika belum tersedia.
2. Paket IPv4 **2 GB RAM** tercantum **US$12/bulan**. Untuk build Next.js di mesin yang juga menjalankan database, **4 GB** tercantum **US$24/bulan** dan memberi ruang RAM lebih besar. Biaya tersebut untuk instance. Periksa tarif penyimpanan cadangan dan transfer tambahan di konsol.
3. Pasang static IPv4 dan arahkan record DNS `A` subdomain review ke alamat tersebut. Contoh di bawah memakai `preview.example.com`.
4. Buka `80/tcp` dan `443/tcp`. Batasi `22/tcp` ke IP yang digunakan untuk SSH. Port aplikasi `3000` dan database `5432` cukup memakai localhost. Periksa aturan IPv4 dan IPv6 jika keduanya aktif.

[Region Lightsail](https://docs.aws.amazon.com/lightsail/latest/userguide/understanding-regions-and-availability-zones-in-amazon-lightsail.html) · [Harga](https://aws.amazon.com/lightsail/pricing/) · [Static IP](https://docs.aws.amazon.com/lightsail/latest/userguide/lightsail-create-static-ip.html) · [Firewall](https://docs.aws.amazon.com/lightsail/latest/userguide/understanding-firewall-and-port-mappings-in-amazon-lightsail.html)

## 2. Siapkan paket dan folder di VPS

Jalankan lewat SSH. Pasang Node.js **24 LTS** untuk arsitektur Linux VPS sehingga `/usr/local/bin/node` dan `/usr/local/bin/npm` tersedia untuk semua pengguna. Pasang **Caddy 2.8 atau lebih baru** dari repositori stabil Caddy untuk Ubuntu. Periksa `node --version`, `command -v npm`, dan `caddy version`. Jika Node dipasang di lokasi lain, sesuaikan path di perintah dan service di bawah. [Unduhan Node.js](https://nodejs.org/en/download) · [Paket resmi Caddy](https://caddyserver.com/docs/install#debian-ubuntu-raspbian)

```sh
sudo apt update
sudo apt install git postgresql postgresql-client
sudo systemctl enable --now postgresql
sudo useradd --system --user-group --home-dir /srv/tennisspecs --shell /usr/sbin/nologin tennisspecs
sudo install -d -o tennisspecs -g tennisspecs -m 0750 \
  /srv/tennisspecs /srv/tennisspecs/data/media /srv/tennisspecs/data/clips
sudo install -d -o root -g root -m 0700 /etc/tennisspecs
sudo -u tennisspecs -H git clone --branch main \
  https://github.com/fiqoanugrah/TennisSpecs.git /srv/tennisspecs/app
sudo -u tennisspecs -H /usr/local/bin/npm --prefix /srv/tennisspecs/app ci --include=dev
```

Kalau repo privat, pasang deploy key SSH dengan akses baca untuk akun Linux `tennisspecs`, lalu gunakan URL Git SSH. Direktori `/srv/tennisspecs/data` menyimpan media di luar checkout. [Deploy key GitHub](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys#deploy-keys)

## 3. Buat database dan kredensial

Pastikan PostgreSQL mendengarkan di loopback dengan `sudo -u postgres psql -Atc 'SHOW listen_addresses;'`. Masuk menggunakan `sudo -u postgres psql`. Jalankan pada instalasi staging baru. Gunakan kata sandi berbeda untuk kedua role. Kata sandi heksadesimal dari `openssl rand -hex 24` bisa langsung dipakai dalam URL.

```sql
CREATE ROLE tennisspecs_migrate LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
\password tennisspecs_migrate
CREATE ROLE tennisspecs_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
\password tennisspecs_app

CREATE DATABASE tennisspecs_staging OWNER tennisspecs_migrate;
REVOKE CONNECT ON DATABASE tennisspecs_staging FROM PUBLIC;
GRANT CONNECT ON DATABASE tennisspecs_staging TO tennisspecs_app;

\connect tennisspecs_staging
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO tennisspecs_migrate;
GRANT USAGE ON SCHEMA public TO tennisspecs_app;
\quit
```

Buat kedua file di bawah menggunakan `sudoedit`, pemilik `root:root`, dengan mode `0600`. Ganti nilai contoh dengan rahasia staging.

`/etc/tennisspecs/migrate.env`

```dotenv
DATABASE_URL=postgresql://tennisspecs_migrate:GANTI_PASSWORD_MIGRASI@127.0.0.1:5432/tennisspecs_staging
```

`/etc/tennisspecs/app.env`

```dotenv
NODE_ENV=production
DATABASE_URL=postgresql://tennisspecs_app:GANTI_PASSWORD_APLIKASI@127.0.0.1:5432/tennisspecs_staging
TENNISSPECS_ADMIN_PASSWORD=GANTI_PASSWORD_ADMIN_STAGING
TENNISSPECS_ADMIN_LOCAL_HTTP=0
TENNISSPECS_INDEXABLE=0
TENNISSPECS_MEDIA_DIR=/srv/tennisspecs/data/media
TENNISSPECS_CLIP_DIR=/srv/tennisspecs/data/clips
```

```sh
sudo chown root:root /etc/tennisspecs/migrate.env /etc/tennisspecs/app.env
sudo chmod 0600 /etc/tennisspecs/migrate.env /etc/tennisspecs/app.env
```

### Jika membawa konten dari laptop

Lakukan sebelum migrasi pertama pada database staging yang baru dibuat. Jeda edit dan unggahan selama ekspor dan penyalinan media. Di laptop, gunakan host, port, user, dan nama database yang dipakai server preview. Contoh berikut memakai port standar `55438`. Jika preview review memakai database hasil pemulihan, pakai port `55439`. `pg_dump` meminta password secara interaktif.

```sh
umask 077
pg_dump -h 127.0.0.1 -p 55438 -U tennisspecs -d tennisspecs \
  --format=custom --exclude-table-data='public."AdminSession"' --file=tennisspecs.dump
```

Kirim arsip dan isi `work/media` serta `work/clips` yang ada lewat SSH. Simpan arsip di direktori privat dan salin isi media ke direktori server yang tercantum di `app.env`. Pertahankan nama file dan berikan akses baca/tulis ke akun Linux `tennisspecs`. Di VPS, pulihkan data menggunakan role migrasi.

```sh
pg_restore --exit-on-error --single-transaction --no-owner --no-acl \
  -h 127.0.0.1 -p 5432 -U tennisspecs_migrate -d tennisspecs_staging tennisspecs.dump
```

Arsip ini membawa riwayat Prisma `_prisma_migrations`. Jalankan bagian berikutnya untuk menerapkan migrasi yang masih tertunda. [pg_dump](https://www.postgresql.org/docs/current/app-pgdump.html) · [pg_restore](https://www.postgresql.org/docs/current/app-pgrestore.html)

### Jalankan migrasi di server

Gunakan perintah ini baik untuk database kosong maupun setelah restore. Systemd memuat file environment yang dilindungi, lalu menjalankan perintah dengan akun Linux non-root.

```sh
sudo systemd-run --wait --pipe --collect \
  -p User=tennisspecs -p WorkingDirectory=/srv/tennisspecs/app \
  -p EnvironmentFile=/etc/tennisspecs/migrate.env \
  --setenv=PATH=/usr/local/bin:/usr/bin:/bin /usr/local/bin/npm run db:migrate
```

Untuk **demo dari database kosong**, ulangi perintah dengan `db:seed` sebagai ganti `db:migrate`. Untuk database hasil restore, langsung lanjut ke pemberian akses runtime. [Prisma 7 untuk staging](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/development-and-production)

Jalankan sekali setelah migrasi awal dan ulangi setelah migrasi yang menambah tabel. Jalankan sebagai administrator PostgreSQL melalui `sudo -u postgres psql -d tennisspecs_staging`.

```sql
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO tennisspecs_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO tennisspecs_app;
REVOKE ALL ON TABLE public."_prisma_migrations" FROM tennisspecs_app;
REVOKE UPDATE, DELETE ON TABLE public."PublicationEvent" FROM tennisspecs_app;
```

## 4. Build dan jalankan aplikasi

Build di Linux. Build pertama mengunduh model pose yang dipakai oleh halaman analisis forehand.

```sh
sudo -u tennisspecs -H env TENNISSPECS_INDEXABLE=0 \
  /usr/local/bin/npm --prefix /srv/tennisspecs/app run build
```

Simpan unit berikut sebagai `/etc/systemd/system/tennisspecs.service`.

```ini
[Unit]
Description=TennisSpecs staging
After=network.target postgresql.service
Wants=postgresql.service

[Service]
User=tennisspecs
Group=tennisspecs
WorkingDirectory=/srv/tennisspecs/app
EnvironmentFile=/etc/tennisspecs/app.env
Environment=PATH=/usr/local/bin:/usr/bin:/bin
ExecStart=/usr/local/bin/node /srv/tennisspecs/app/node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3000
Restart=on-failure
RestartSec=3
UMask=0027

[Install]
WantedBy=multi-user.target
```

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now tennisspecs
curl -fsS http://127.0.0.1:3000/api/health
```

## 5. Aktifkan HTTPS dan akses review

Jalankan `caddy hash-password` untuk membuat hash password review. Gunakan password review yang berbeda dari password admin TennisSpecs. Edit `/etc/caddy/Caddyfile`.

```caddyfile
preview.example.com {
    basic_auth {
        reviewer GANTI_DENGAN_HASH_CADDY
    }
    reverse_proxy 127.0.0.1:3000
}
```

```sh
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl enable --now caddy
sudo systemctl reload caddy
```

Caddy memerlukan record DNS yang mengarah ke VPS dan akses melalui firewall untuk menerbitkan sertifikat. Bagikan akses preview hanya kepada reviewer. Login aplikasi tetap diperlukan untuk `/admin`. [Caddy HTTPS](https://caddyserver.com/docs/automatic-https) · [Autentikasi Caddy](https://caddyserver.com/docs/caddyfile/directives/basic_auth)

## 6. Cek hasil, backup, dan update

- [ ] Buka subdomain lewat HTTPS. Pastikan browser meminta password review dan header `X-Robots-Tag` memuat `noindex`.
- [ ] Buka beranda, direktori pemain, profil, perbandingan raket, dan halaman forehand.
- [ ] Login admin, unggah foto dan klip uji yang berizin, cek preview serta pemutaran, dan cek log melalui `sudo journalctl -u tennisspecs -n 80 --no-pager`.
- [ ] Simpan `pg_dump -Fc` dan salinan `/srv/tennisspecs/data` di luar VPS. Uji restore ke database terpisah dan cek bahwa foto serta klip masih terhubung setelah pemulihan.

Untuk update, siapkan backup database dan media, tarik commit terbaru dengan `git pull --ff-only` sebagai akun deploy, instal dependensi dan build, jalankan migrasi serta perbarui grants, lalu restart service dan ulangi cek. Jadwalkan jeda singkat jika build memakai direktori checkout yang sedang dilayani. Saat masa review berakhir, amankan backup dan periksa biaya instance, snapshot, serta static IP. [Tagihan Lightsail](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-frequently-asked-questions-faq-billing-and-account-management.html)
