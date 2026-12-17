# AUDIT PARSIAL — Toko APK

> Status: **AUDIT PARSIAL**. Kode dinilai pada snapshot tetap, bukan pada branch yang dapat berubah. Laporan ini menggantikan status audit sebelumnya dan memisahkan masalah yang masih berlaku dari masalah yang sudah diperbaiki.

## 1. Metadata audit

| Atribut | Nilai |
|---|---|
| Repository | [mbadrudin170-jpg/toko-apk](https://github.com/mbadrudin170-jpg/toko-apk) |
| Branch | main |
| Commit kode yang diaudit | [6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4](https://github.com/mbadrudin170-jpg/toko-apk/commit/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4) |
| Tanggal audit | 17 Desember 2026 |
| Framework | Expo SDK 58, React Native 0.88.2, React 19.3.0 |
| Bahasa dan state | TypeScript 6, Zustand 5 |
| Backend | Supabase JS 2.120.0, PostgreSQL, Supabase Storage |
| Node.js | 22, sesuai .nvmrc |
| Laporan sebelumnya | AUDIT PARSIAL; diverifikasi ulang terhadap commit terbaru |

**Ringkasan risiko:** ditemukan lima masalah P1, delapan P2, dan tiga P3. Lima P1 berkaitan dengan keamanan otorisasi data dan integritas unggahan APK/foto. RLS yang terlalu luas menjadi pemblokir sebelum aplikasi digunakan untuk beberapa akun yang tidak saling percaya atau dipublikasikan. README sendiri menyatakan bahwa policy saat ini dibuat untuk pemakaian pribadi dan belum membatasi baris berdasarkan pemilik.

## 2. Cakupan dan metode pemeriksaan

Snapshot tree commit yang diperiksa berisi 131 entri dan tidak terpotong oleh GitHub API. Kategori yang ditelusuri meliputi:

- Layar Expo Router, komponen aplikasi, model dummy, helper, repository, dan store Zustand.
- Skema SQL Supabase, kebijakan Row Level Security, dan penggunaan Storage.
- Manifest dependency, lockfile npm, konfigurasi Expo/Babel/TypeScript/ESLint, plugin config, patch native, skrip proyek, dan workflow GitHub Actions.
- Riwayat commit sejak snapshot audit terdahulu, termasuk 10 commit baru yang mengubah formulir APK, login, repository, store, dan tes.
- Kecocokan tes layar terkait dengan implementasi saat ini.

Metode: pembacaan file pada commit tetap, penelusuran alur layar → store → repository → database/Storage, pemeriksaan policy SQL, perbandingan manifest dan lockfile, serta pencocokan test dengan implementasi terbaru. Tidak ada perubahan source code aplikasi.

### File utama yang diperiksa

- [src/app/form-apk.tsx](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/form-apk.tsx) — upload APK/logo/foto, simpan data, dan hapus koleksi.
- [src/app/login.tsx](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/login.tsx) — login Google/email, pendaftaran, dan pembuatan profil.
- [src/app/ubah-profil.tsx](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/ubah-profil.tsx) — pemilihan dan penyimpanan gambar profil.
- [src/app/detail-apk.tsx](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/detail-apk.tsx) — unduhan APK dan modal koleksi.
- [src/app/_layout.tsx](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/_layout.tsx) — pemuatan awal store.
- [src/store/pengguna-store.ts](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/store/pengguna-store.ts), [src/store/koleksi-store.ts](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/store/koleksi-store.ts), dan [src/store/ulasan-store.ts](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/store/ulasan-store.ts).
- [src/repo/baris-supabase.ts](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/repo/baris-supabase.ts), [src/repo/apk-repo.ts](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/repo/apk-repo.ts), dan repository pengguna/koleksi/ulasan.
- [supabase/schema.sql](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/supabase/schema.sql), [supabase/pengguna.sql](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/supabase/pengguna.sql), [package.json](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/package.json), dan [package-lock.json](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/package-lock.json).

## 3. Temuan prioritas P1

### P1-1 — RLS memeriksa status login, bukan kepemilikan baris

**Lokasi:**
- [supabase/schema.sql:191-278](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/supabase/schema.sql#L191-L278)
- [supabase/schema.sql:100-189](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/supabase/schema.sql#L100-L189)
- [README.md:57-68](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/README.md#L57-L68)

**Masalah dan bukti:** policy INSERT, UPDATE, dan DELETE untuk tabel pengguna, apk, koleksi, dan ulasan hanya memakai kondisi auth.uid() is not null. Policy Storage pada bucket apk-berkas, logo-apk, dan koleksi-foto juga memberi hak tulis kepada siapa pun yang mempunyai sesi. Tidak ada pencocokan pemilik baris dengan auth.uid(). Sebagai contoh, policy UPDATE APK hanya menguji bahwa pemanggil terautentikasi, bukan bahwa id_penambah milik pemanggil.

**Dampak:** akun A yang sudah login dapat mencoba mengubah atau menghapus profil, APK, koleksi, dan ulasan milik akun B dengan mengirim ID baris ke API. Akun A juga dapat mengubah atau menghapus objek Storage akun B. Anon/publishable key bukan rahasia dan tidak dapat menjadi batas otorisasi. README telah mengakui bahwa policy sekarang dibuat untuk aplikasi pribadi; masalah ini menjadi pemblokir sebelum aplikasi digunakan oleh beberapa akun yang tidak saling percaya atau dipublikasikan.

**Tindakan penerapan:** ganti seluruh policy tulis lama dengan policy berdasarkan pemilik. SQL berikut mempertahankan pembacaan publik, mengikat profil ke auth.uid(), APK ke id_penambah, koleksi ke APK induk, dan ulasan ke id_pengguna. Untuk mendukung unggahan APK/logo yang dilakukan sebelum row APK dibuat pada alur tambah saat ini, path objek APK dan logo juga harus memuat UUID pengguna pada folder pertama. Policy di bawah tetap mendukung objek APK/logo lama yang berada di root selama row APK lama masih memiliki id_penambah yang benar.

**Kode solusi lengkap — pengganti policy tulis tabel dan Storage di schema.sql:**

~~~sql
-- Hapus policy tulis lama. Policy permissive lama harus dihapus karena
-- beberapa policy permissive pada operasi yang sama digabung dengan OR.

-- Hapus juga policy versi perbaikan agar blok ini aman dijalankan ulang.
drop policy if exists "pengguna hanya ditulis pemilik" on public.pengguna;
drop policy if exists "pengguna hanya diubah pemilik" on public.pengguna;
drop policy if exists "pengguna hanya dihapus pemilik" on public.pengguna;

drop policy if exists "apk hanya ditulis pemilik" on public.apk;
drop policy if exists "apk hanya diubah pemilik" on public.apk;
drop policy if exists "apk hanya dihapus pemilik" on public.apk;

drop policy if exists "koleksi hanya ditulis pemilik apk" on public.koleksi;
drop policy if exists "koleksi hanya diubah pemilik apk" on public.koleksi;
drop policy if exists "koleksi hanya dihapus pemilik apk" on public.koleksi;

drop policy if exists "ulasan hanya ditulis pemilik" on public.ulasan;
drop policy if exists "ulasan hanya diubah pemilik" on public.ulasan;
drop policy if exists "ulasan hanya dihapus pemilik" on public.ulasan;

drop policy if exists "berkas apk hanya diunggah pemilik" on storage.objects;
drop policy if exists "berkas apk hanya diubah pemilik" on storage.objects;
drop policy if exists "berkas apk hanya dihapus pemilik" on storage.objects;

drop policy if exists "logo apk hanya diunggah pemilik" on storage.objects;
drop policy if exists "logo apk hanya diubah pemilik" on storage.objects;
drop policy if exists "logo apk hanya dihapus pemilik" on storage.objects;

drop policy if exists "foto koleksi hanya diunggah pemilik" on storage.objects;
drop policy if exists "foto koleksi hanya diubah pemilik" on storage.objects;
drop policy if exists "foto koleksi hanya dihapus pemilik" on storage.objects;

drop policy if exists "pengguna hanya diubah pengguna masuk" on public.pengguna;
drop policy if exists "pengguna hanya ditulis pengguna masuk" on public.pengguna;
drop policy if exists "pengguna hanya dihapus pengguna masuk" on public.pengguna;

drop policy if exists "apk hanya ditulis pengguna masuk" on public.apk;
drop policy if exists "apk hanya diubah pengguna masuk" on public.apk;
drop policy if exists "apk hanya dihapus pengguna masuk" on public.apk;

drop policy if exists "koleksi hanya ditulis pengguna masuk" on public.koleksi;
drop policy if exists "koleksi hanya diubah pengguna masuk" on public.koleksi;
drop policy if exists "koleksi hanya dihapus pengguna masuk" on public.koleksi;

drop policy if exists "ulasan hanya ditulis pengguna masuk" on public.ulasan;
drop policy if exists "ulasan hanya diubah pengguna masuk" on public.ulasan;
drop policy if exists "ulasan hanya dihapus pengguna masuk" on public.ulasan;

-- Profil hanya dapat dikelola oleh pemilik UUID.
create policy "pengguna hanya ditulis pemilik"
  on public.pengguna for insert
  with check (id = auth.uid());

create policy "pengguna hanya diubah pemilik"
  on public.pengguna for update
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "pengguna hanya dihapus pemilik"
  on public.pengguna for delete
  using (id = auth.uid());

-- APK dimiliki oleh akun yang tersimpan pada id_penambah.
create policy "apk hanya ditulis pemilik"
  on public.apk for insert
  with check (id_penambah = auth.uid());

create policy "apk hanya diubah pemilik"
  on public.apk for update
  using (id_penambah = auth.uid())
  with check (id_penambah = auth.uid());

create policy "apk hanya dihapus pemilik"
  on public.apk for delete
  using (id_penambah = auth.uid());

-- Koleksi mengikuti kepemilikan APK induknya.
create policy "koleksi hanya ditulis pemilik apk"
  on public.koleksi for insert
  with check (
    exists (
      select 1
      from public.apk as induk
      where induk.id = id_apk
        and induk.id_penambah = auth.uid()
    )
  );

create policy "koleksi hanya diubah pemilik apk"
  on public.koleksi for update
  using (
    exists (
      select 1
      from public.apk as induk
      where induk.id = id_apk
        and induk.id_penambah = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.apk as induk
      where induk.id = id_apk
        and induk.id_penambah = auth.uid()
    )
  );

create policy "koleksi hanya dihapus pemilik apk"
  on public.koleksi for delete
  using (
    exists (
      select 1
      from public.apk as induk
      where induk.id = id_apk
        and induk.id_penambah = auth.uid()
    )
  );

-- Ulasan hanya dapat dikelola pemiliknya.
create policy "ulasan hanya ditulis pemilik"
  on public.ulasan for insert
  with check (id_pengguna = auth.uid());

create policy "ulasan hanya diubah pemilik"
  on public.ulasan for update
  using (id_pengguna = auth.uid())
  with check (id_pengguna = auth.uid());

create policy "ulasan hanya dihapus pemilik"
  on public.ulasan for delete
  using (id_pengguna = auth.uid());

-- Path baru APK/logo: <uuid-pengguna>/<uuid-apk>.<ekstensi>.
-- Path lama di root tetap dapat dikelola pemilik berdasarkan row APK.
drop policy if exists "berkas apk hanya diunggah pengguna masuk" on storage.objects;
drop policy if exists "berkas apk hanya diubah pengguna masuk" on storage.objects;
drop policy if exists "berkas apk hanya dihapus pengguna masuk" on storage.objects;

create policy "berkas apk hanya diunggah pemilik"
  on storage.objects for insert
  with check (
    bucket_id = 'apk-berkas'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.apk as induk
        where induk.id::text = split_part(name, '.', 1)
          and induk.id_penambah = auth.uid()
      )
    )
  );

create policy "berkas apk hanya diubah pemilik"
  on storage.objects for update
  using (
    bucket_id = 'apk-berkas'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.apk as induk
        where induk.id::text = split_part(name, '.', 1)
          and induk.id_penambah = auth.uid()
      )
    )
  )
  with check (
    bucket_id = 'apk-berkas'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.apk as induk
        where induk.id::text = split_part(name, '.', 1)
          and induk.id_penambah = auth.uid()
      )
    )
  );

create policy "berkas apk hanya dihapus pemilik"
  on storage.objects for delete
  using (
    bucket_id = 'apk-berkas'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.apk as induk
        where induk.id::text = split_part(name, '.', 1)
          and induk.id_penambah = auth.uid()
      )
    )
  );

drop policy if exists "logo apk hanya diunggah pengguna masuk" on storage.objects;
drop policy if exists "logo apk hanya diubah pengguna masuk" on storage.objects;
drop policy if exists "logo apk hanya dihapus pengguna masuk" on storage.objects;

create policy "logo apk hanya diunggah pemilik"
  on storage.objects for insert
  with check (
    bucket_id = 'logo-apk'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.apk as induk
        where induk.id::text = split_part(name, '.', 1)
          and induk.id_penambah = auth.uid()
      )
    )
  );

create policy "logo apk hanya diubah pemilik"
  on storage.objects for update
  using (
    bucket_id = 'logo-apk'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.apk as induk
        where induk.id::text = split_part(name, '.', 1)
          and induk.id_penambah = auth.uid()
      )
    )
  )
  with check (
    bucket_id = 'logo-apk'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.apk as induk
        where induk.id::text = split_part(name, '.', 1)
          and induk.id_penambah = auth.uid()
      )
    )
  );

create policy "logo apk hanya dihapus pemilik"
  on storage.objects for delete
  using (
    bucket_id = 'logo-apk'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.apk as induk
        where induk.id::text = split_part(name, '.', 1)
          and induk.id_penambah = auth.uid()
      )
    )
  );

-- Path foto koleksi: <uuid-apk>/<uuid-koleksi>.<ekstensi>.
drop policy if exists "foto koleksi hanya diunggah pengguna masuk" on storage.objects;
drop policy if exists "foto koleksi hanya diubah pengguna masuk" on storage.objects;
drop policy if exists "foto koleksi hanya dihapus pengguna masuk" on storage.objects;

create policy "foto koleksi hanya diunggah pemilik"
  on storage.objects for insert
  with check (
    bucket_id = 'koleksi-foto'
    and exists (
      select 1
      from public.apk as induk
      where induk.id::text = (storage.foldername(name))[1]
        and induk.id_penambah = auth.uid()
    )
  );

create policy "foto koleksi hanya diubah pemilik"
  on storage.objects for update
  using (
    bucket_id = 'koleksi-foto'
    and exists (
      select 1
      from public.apk as induk
      where induk.id::text = (storage.foldername(name))[1]
        and induk.id_penambah = auth.uid()
    )
  )
  with check (
    bucket_id = 'koleksi-foto'
    and exists (
      select 1
      from public.apk as induk
      where induk.id::text = (storage.foldername(name))[1]
        and induk.id_penambah = auth.uid()
    )
  );

create policy "foto koleksi hanya dihapus pemilik"
  on storage.objects for delete
  using (
    bucket_id = 'koleksi-foto'
    and exists (
      select 1
      from public.apk as induk
      where induk.id::text = (storage.foldername(name))[1]
        and induk.id_penambah = auth.uid()
    )
  );
~~~

**Penyesuaian kode wajib bersamaan dengan policy Storage:** path APK dan logo perlu memuat UUID pengguna pada folder pertama, karena saat alur tambah APK berjalan row APK belum dibuat. Bentuk path barunya:

~~~ts
const idPenggunaStorage = sesiStorage.data.session.user.id;
const jalurBerkas =
  idPenggunaStorage + '/' + idApkTujuan + '.apk';
~~~

Untuk logo gunakan bentuk yang sama dengan ekstensi gambar. Fungsi pembentuk URL publik dan penghapusan objek harus memakai path lengkap yang sama. Foto koleksi tetap menggunakan folder pertama ID APK karena row APK sudah disimpan sebelum koleksi foto ditambahkan. Jangan aktifkan policy di atas sebelum penyesuaian path dan migrasi objek lama diuji bersama-sama.

**Catatan data lama:** pastikan setiap row APK lama mempunyai id_penambah yang cocok dengan UUID auth pengguna. Baris dengan id_penambah NULL akan kehilangan izin tulis sampai pemilik datanya dimigrasikan. Kolom boleh_tambah_apk juga perlu perlindungan admin tersendiri bila dipakai sebagai otorisasi; jangan membiarkan pengguna menaikkan izin dirinya sendiri hanya melalui update profil.

**Verifikasi:** jalankan pada proyek uji. Gunakan dua akun berbeda. Akun A harus gagal mengubah/menghapus row dan objek Storage akun B; akun B harus tetap dapat mengelola data miliknya. Uji juga tambah APK baru untuk memastikan path Storage baru berhasil meskipun row APK belum ada.

### P1-2 — Upload APK memakai anon key sebagai Bearer token dan tidak mengirim apikey

**Lokasi:** [src/app/form-apk.tsx:322-370](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/form-apk.tsx#L322-L370), khususnya [baris 347-355](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/form-apk.tsx#L347-L355).

**Masalah dan bukti:** fungsi upload APK mengirim Authorization: Bearer dengan kunci anon, bukan access token sesi. Berbeda dari upload logo dan foto koleksi, fungsi ini tidak mengambil sesi. Header apikey juga tidak dikirim pada request REST Storage ini. Policy Storage mensyaratkan auth.uid() tidak null.

**Dampak:** unggahan berkas APK dapat ditolak karena request tidak membawa identitas pengguna yang masuk. Ini menghambat jalur utama upload APK.

**Kode solusi lengkap — tambahkan helper ini di dalam FormApk sebelum fungsi upload:**

~~~ts
const ambilKonteksUnggahStorage = async (
  tipeKonten: string
): Promise<{
  idPengguna: string;
  headers: Record<string, string>;
}> => {
  if (klienSupabase === null) {
    throw new Error('Supabase belum dikonfigurasi.');
  }

  const hasilSesi = await klienSupabase.auth.getSession();
  if (hasilSesi.error !== null) {
    const pesanKesalahan = ambilPesanKesalahan(hasilSesi.error);
    log.error({ pesanKesalahan, operasi: 'ambilKonteksUnggahStorage' });
    throw new Error('Sesi pengguna tidak dapat diperiksa.');
  }

  const sesi = hasilSesi.data.session;
  const tokenAkses = sesi?.access_token;
  const idPengguna = sesi?.user.id;

  if (
    tokenAkses === undefined ||
    tokenAkses.length === 0 ||
    idPengguna === undefined
  ) {
    throw new Error('Silakan masuk kembali sebelum mengunggah berkas.');
  }

  return {
    idPengguna,
    headers: {
      apikey: kunciAnonSupabase,
      Authorization: 'Bearer ' + tokenAkses,
      'Content-Type': tipeKonten,
      'x-upsert': 'true',
    },
  };
};
~~~

**Ganti bagian upload pada ambilUrlApk dengan pola berikut** agar request juga memakai folder milik pengguna:

~~~ts
const konteksStorage = await ambilKonteksUnggahStorage(
  'application/vnd.android.package-archive'
);
const jalurBerkas =
  konteksStorage.idPengguna + '/' + idApkTujuan + '.apk';
const urlUnggah =
  urlSupabase + '/storage/v1/object/apk-berkas/' + jalurBerkas;

const hasilUnggah = await berkasFile.upload(urlUnggah, {
  httpMethod: 'POST',
  uploadType: UploadType.BINARY_CONTENT,
  mimeType: 'application/vnd.android.package-archive',
  headers: konteksStorage.headers,
});
~~~

Pada ambilUrlLogo, ambil konteks dengan MIME file aktual, bentuk path menjadi UUID pengguna + slash + ID APK + ekstensi, lalu gunakan headers dari konteks tersebut. Untuk foto koleksi, gunakan ambilKonteksUnggahStorage(tipeMime) dan headers yang dikembalikan; path koleksi tetap ID APK/ID koleksi.

Contoh pemetaan MIME logo yang saat ini selalu dikirim sebagai PNG walaupun ekstensi dapat berupa JPG:

~~~ts
const tipeMimeLogo =
  ekstensi === 'jpg' || ekstensi === 'jpeg'
    ? 'image/jpeg'
    : ekstensi === 'webp'
      ? 'image/webp'
      : 'image/png';
~~~

**Verifikasi:** mock auth.getSession untuk token tersedia, sesi null, dan error. Pastikan unggahan ketiga bucket membawa apikey dan access token, serta URL publik menyertakan path lengkap yang sama dengan objek di Storage.

### P1-3 — Penggantian APK menghapus objek yang baru saja diunggah

**Lokasi:** [src/app/form-apk.tsx:632-639](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/form-apk.tsx#L632-L639), sebelum update database pada [baris 640-655](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/form-apk.tsx#L640-L655).

**Masalah dan bukti:** upload APK memakai nama objek tetap dan x-upsert true. Setelah ambilUrlApk selesai, tanganiSimpanUbahApk memanggil hapusBerkasDariSupabase untuk nama objek yang sama sebelum memperbarui row database.

**Dampak:** saat pengguna mengganti APK lokal, upload mengganti objek pada path tetap lalu kode menghapus objek tersebut. Database kemudian berpotensi menyimpan URL yang objeknya sudah tidak ada.

**Tindakan penerapan:** hapus seluruh blok berikut. Tidak perlu menggantinya karena upload x-upsert sudah mengganti isi objek pada path yang digunakan.

~~~ts
if (
  modeSumber === 'file' &&
  berkasApkTerpilih.length > 0 &&
  apkDiubah?.urlApk !== undefined &&
  apkDiubah.urlApk.length > 0
) {
  await hapusBerkasDariSupabase('apk-berkas', idApk + '.apk');
}
~~~

Setelah migrasi path P1-2, objek APK lama pada path lama sebaiknya dibersihkan setelah update database berhasil dan hanya bila path lama berbeda dari path baru. Jangan menghapus objek sebelum repository mengonfirmasi update.

**Verifikasi:** mock File.upload dan storage.remove. Saat mengganti APK, pastikan objek baru tidak dihapus dan URL database menunjuk ke path upload yang baru.

### P1-4 — Nama objek foto koleksi memakai indeks yang selalu dimulai dari nol

**Lokasi:** [src/app/form-apk.tsx:476-518](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/form-apk.tsx#L476-L518) dan [src/app/form-apk.tsx:572-596](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/form-apk.tsx#L572-L596).

**Masalah dan bukti:** objek foto memakai path id-apk/indeks. Fungsi simpanKoleksiFoto selalu mengulang foto baru dari indeks 0 dan mengunggah dengan x-upsert true. Saat pengguna menambah foto pada edit berikutnya, file baru dapat menimpa foto lama pada path yang sama, sedangkan row koleksi lama tetap menunjuk URL itu.

**Dampak:** dua record dapat menunjuk objek Storage yang sama. Foto lama dapat berubah tanpa update row database, dan penghapusan salah satu record dapat merusak tampilan record lain.

**Tindakan penerapan:** buat UUID koleksi sebelum upload dan gunakan UUID tersebut sebagai nama objek.

**Ganti fungsi ambilUrlKoleksiFoto dengan:**

~~~ts
const ambilUrlKoleksiFoto = async (
  idApkTujuan: string,
  gambar: string,
  idKoleksiTujuan: string
): Promise<string> => {
  if (gambar.startsWith('http://') || gambar.startsWith('https://')) {
    return gambar;
  }

  if (klienSupabase === null) {
    throw new Error('Supabase belum dikonfigurasi.');
  }

  const berkasFile = new File(gambar);
  const ekstensi = (gambar.split('.').pop() ?? 'jpg').toLowerCase();
  const tipeMime = ekstensi === 'png' ? 'image/png' : 'image/jpeg';
  const jalurFoto = idApkTujuan + '/' + idKoleksiTujuan + '.' + ekstensi;
  const urlUnggah =
    urlSupabase + '/storage/v1/object/koleksi-foto/' + jalurFoto;
  const konteksStorage = await ambilKonteksUnggahStorage(tipeMime);

  const hasilUnggah = await berkasFile.upload(urlUnggah, {
    httpMethod: 'POST',
    uploadType: UploadType.BINARY_CONTENT,
    mimeType: tipeMime,
    headers: konteksStorage.headers,
  });

  if (hasilUnggah.status >= 400) {
    const pesanKesalahan =
      hasilUnggah.body || 'Unggahan foto koleksi gagal.';
    log.error({ idApkTujuan, idKoleksiTujuan, pesanKesalahan });
    throw new Error('Unggahan foto koleksi gagal.');
  }

  const hasilUrl = klienSupabase.storage
    .from('koleksi-foto')
    .getPublicUrl(jalurFoto);
  const alamatPublik = hasilUrl.data.publicUrl;

  if (!alamatPublik) {
    throw new Error('Gagal mendapatkan URL publik foto koleksi.');
  }

  log.debug({ idApkTujuan, idKoleksiTujuan, jalurFoto, alamatPublik });
  return alamatPublik;
};
~~~

**Ganti fungsi simpanKoleksiFoto dengan:**

~~~ts
const simpanKoleksiFoto = async (
  idApkTujuan: string,
  nomorAwal: number
): Promise<void> => {
  let jumlahFotoTerupload = 0;

  for (const gambar of daftarFoto) {
    const idKoleksiBaru = Crypto.randomUUID();
    const urlFoto = await ambilUrlKoleksiFoto(
      idApkTujuan,
      gambar,
      idKoleksiBaru
    );
    const nomor = nomorAwal + jumlahFotoTerupload;

    log.debug({
      idApkTujuan,
      nomor,
      idKoleksi: idKoleksiBaru,
      urlFoto,
    });

    await tambahKoleksi({
      gambar: urlFoto,
      id: idKoleksiBaru,
      idApk: idApkTujuan,
      nomor,
    });

    jumlahFotoTerupload += 1;
  }

  log.debug({ idApkTujuan, jumlahFotoTerupload });
};
~~~

**Verifikasi:** tambahkan foto pada dua sesi edit berbeda. Path hasil upload harus unik, URL kedua record tidak sama, dan menghapus satu foto tidak mengubah foto lain.

### P1-5 — Foto lama dihapus dari Storage sebelum pengguna menyimpan perubahan

**Lokasi:** [src/app/form-apk.tsx:552-570](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/form-apk.tsx#L552-L570) dan [src/app/form-apk.tsx:656-692](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/form-apk.tsx#L656-L692).

**Masalah dan bukti:** ketika tombol Hapus ditekan, tanganiHapusFotoLama langsung menghapus objek dari Storage. Penghapusan row koleksi database baru dilakukan saat tombol Simpan ditekan.

**Dampak:** jika pengguna membatalkan form atau penyimpanan database gagal, row koleksi masih menunjuk gambar yang sudah dihapus.

**Ganti tanganiHapusFotoLama dengan fungsi state-only berikut:**

~~~ts
const tanganiHapusFotoLama = (idKoleksi: string): void => {
  const daftarFotoLamaBaru = daftarFotoLama.filter(
    (item) => item.id !== idKoleksi
  );
  const daftarIdDihapusBaru = idKoleksiYangDihapus.includes(idKoleksi)
    ? idKoleksiYangDihapus
    : [...idKoleksiYangDihapus, idKoleksi];

  setDaftarFotoLamaOverride(daftarFotoLamaBaru);
  setIdKoleksiYangDihapus(daftarIdDihapusBaru);
};
~~~

Setelah P2-2 diterapkan, setter yang digunakan memang setDaftarFotoLamaOverride.

**Dalam tanganiSimpanUbahApk, ganti bagian loop penghapusan dan simpan foto dengan urutan berikut:**

~~~ts
const koleksiDihapus = koleksiAsliApk.filter((item) =>
  idKoleksiDihapus.includes(item.id)
);

for (const item of koleksiDihapus) {
  await hapusKoleksi(item.id);
}

const koleksiTetap = koleksiAsliApk.filter(
  (item) => !idKoleksiDihapus.includes(item.id)
);
const nomorKoleksiTerakhirTetap = koleksiTetap.reduce(
  (terbesar, item) => Math.max(terbesar, item.nomor),
  0
);

await simpanKoleksiFoto(idApk, nomorKoleksiTerakhirTetap + 1);

for (const item of koleksiDihapus) {
  await hapusBerkasDariUrlPublik(item.gambar, 'koleksi-foto');
}
~~~

Kode tersebut menggantikan loop hapus koleksi dan pemanggilan simpanKoleksiFoto yang ada. Penghapusan Storage menjadi langkah terakhir. Jika Storage remove gagal setelah row database berhasil dihapus, catat objek yatim untuk pembersihan; jangan menganggap row database masih utuh.

**Verifikasi:** hapus foto di form lalu batalkan; objek Storage dan row database harus tetap ada. Ulangi lalu simpan; row database harus dihapus sebelum objek Storage dibersihkan.

## 4. Temuan prioritas P2

### P2-1 — Logo lama dihapus sebelum update metadata APK berhasil

**Lokasi:** [src/app/form-apk.tsx:428-453](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/form-apk.tsx#L428-L453) dan [src/app/form-apk.tsx:640-655](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/form-apk.tsx#L640-L655).

**Masalah dan bukti:** ambilUrlLogo mengunggah logo baru lalu menghapus objek lama jika path berbeda. Update kolom logo di database baru dilakukan setelah fungsi tersebut selesai. Jika update database gagal, row tetap menunjuk logo lama yang sudah dihapus.

**Dampak:** logo hilang walaupun simpan metadata gagal.

**Tindakan penerapan:** hapus blok penghapusan logo lama dari ambilUrlLogo. Setelah ubahApk berhasil, bandingkan path lama dan baru, lalu hapus objek lama.

**Hapus blok lama di ambilUrlLogo, kemudian tambahkan setelah await ubahApk berhasil di tanganiSimpanUbahApk:**

~~~ts
const logoLama = apkDiubah?.logo;
if (logoLama !== undefined && logoLama.length > 0) {
  const jalurLogoLama = ekstrakJalurDariUrlPublik(logoLama);
  const jalurLogoBaru = ekstrakJalurDariUrlPublik(urlLogoResolusi);
  const logoLamaBerbeda =
    jalurLogoLama !== null &&
    jalurLogoBaru !== null &&
    jalurLogoLama !== jalurLogoBaru;

  log.debug({
    operasi: 'bersihkanLogoLamaSetelahUpdate',
    idApk,
    logoLamaBerbeda,
  });

  if (logoLamaBerbeda) {
    await hapusBerkasDariUrlPublik(logoLama, 'logo-apk');
  }
}
~~~

**Verifikasi:** mock repository ubahApk gagal dan sukses. Pada kasus gagal, logo lama tetap ada. Pada kasus sukses dengan path baru, logo lama dibersihkan. Path yang sama tidak boleh dihapus.

### P2-2 — Form edit dapat memakai daftar koleksi kosong sebelum pemuatan selesai

**Lokasi:** [src/app/_layout.tsx:43-51](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/_layout.tsx#L43-L51), [src/app/form-apk.tsx:54-57](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/form-apk.tsx#L54-L57), dan [src/app/form-apk.tsx:79-115](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/form-apk.tsx#L79-L115).

**Masalah dan bukti:** root layout memulai muatKoleksi secara async tanpa menunggu sebelum layar ditampilkan. Form menginisialisasi daftarFotoLama satu kali dari koleksiAsliApk melalui useState. Jika form dibuka sebelum muatKoleksi selesai, state foto lama tetap kosong meskipun store kemudian terisi. Saat simpan, kode membandingkan state kosong dengan data koleksi terbaru dan berpotensi menghapus semua row koleksi lama.

**Dampak:** metadata APK dapat tersimpan tetapi daftar foto lama ikut terhapus.

**Tambahkan selector status koleksi dalam FormApk:**

~~~ts
const sudahDimuatKoleksi = useKoleksiStore(
  (state) => state.sudahDimuatKoleksi
);
~~~

**Ganti state daftar foto lama dan deklarasi turunannya:**

~~~ts
const [daftarFotoLamaOverride, setDaftarFotoLamaOverride] =
  useState<KoleksiDummy[] | null>(null);
const daftarFotoLama = daftarFotoLamaOverride ?? koleksiAsliApk;
~~~

Setiap tempat yang sebelumnya memanggil setDaftarFotoLama harus memakai setDaftarFotoLamaOverride.

**Tambahkan kondisi siap sebelum deklarasi bisaSimpan:**

~~~ts
const koleksiSiapDisimpan = !modeUbahApk || sudahDimuatKoleksi;
const bisaSimpan =
  koleksiSiapDisimpan &&
  bolehTambahApk &&
  applicationIdBaru.length > 0 &&
  namaBaru.length > 0 &&
  subnamaBaru.length > 0 &&
  logoDipilih &&
  ukuranValid &&
  !sedangMengambilUkuran &&
  sumberValid;
~~~

Jika pemuatan koleksi gagal, layar perlu menyediakan percobaan ulang melalui muatKoleksi. Jangan mengubah keadaan gagal menjadi daftar kosong yang dianggap sah.

**Verifikasi:** buka form edit ketika request koleksi ditunda. Foto lama harus muncul setelah request selesai dan tombol simpan baru aktif setelah pemuatan sukses. Saat request gagal, simpan harus ditahan.

### P2-3 — Pendaftaran memeriksa user, tetapi tidak memastikan session tersedia

**Lokasi:** [src/app/login.tsx:112-140](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/login.tsx#L112-L140).

**Masalah dan bukti:** signUp dapat mengembalikan user tetapi session null saat konfirmasi email diaktifkan. Kode hanya menguji hasil.data.user?.id, lalu langsung membuat profil. Komentar kode mengenali sesi yang belum ada, tetapi pemeriksaan aktual hanya menguji ID.

**Dampak:** penambahan profil dilakukan tanpa sesi aktif. Policy INSERT pengguna mensyaratkan auth.uid() tidak null.

**Ganti bagian setelah pemanggilan signUp/signIn sampai pemanggilan tanganiMasuk dengan:**

~~~ts
const adaGalat = hasil.error !== null;
const idPenggunaSupabase = hasil.data.user?.id;
const punyaIdPengguna = idPenggunaSupabase !== undefined;
const punyaSesiSupabase = hasil.data.session !== null;

log.info({
  adaGalat,
  punyaIdPengguna,
  punyaSesiSupabase,
  modeDaftarSupabase,
});

if (adaGalat) {
  const pesanKesalahan = ambilPesanKesalahan(hasil.error);
  log.error({ pesanKesalahan, modeDaftarSupabase });
  tampilkanGagal(pesanKesalahan);
  return;
}

if (!punyaIdPengguna || !punyaSesiSupabase) {
  log.info({ modeDaftarSupabase, punyaIdPengguna, punyaSesiSupabase });
  tampilkanGagal(
    'Pendaftaran berhasil. Cek email untuk konfirmasi, lalu masuk lagi.'
  );
  return;
}

await buatAtauAmbilProfilLokal(
  idPenggunaSupabase,
  null,
  null,
  emailRapi
);
tanganiMasuk(idPenggunaSupabase);
~~~

**Verifikasi:** mock signUp dengan user terisi dan session null. Pastikan tambahPengguna, masuk, dan router.replace tidak dipanggil. Tambahkan kasus session valid yang tetap dapat masuk.

### P2-4 — Profil login dapat dibuat ganda karena membaca daftar pengguna yang belum selesai dimuat

**Lokasi:** [src/app/login.tsx:43-44](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/login.tsx#L43-L44), [src/app/login.tsx:64-90](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/login.tsx#L64-L90), dan [src/app/_layout.tsx:43-51](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/_layout.tsx#L43-L51).

**Masalah dan bukti:** helper buatAtauAmbilProfilLokal membaca daftarPengguna dari selector hasil render. Pemuatan daftar pengguna berlangsung async di root layout. Login dapat selesai lebih dahulu sehingga helper mengira profil belum ada dan mencoba insert. Store sudah memiliki penanda sudahDimuatPengguna serta aksi ambilSemuaPengguna.

**Dampak:** constraint primary key dapat menolak insert profil yang sebenarnya sudah ada dan menyebabkan login gagal.

**Ganti buatAtauAmbilProfilLokal dengan:**

~~~ts
const buatAtauAmbilProfilLokal = async (
  idProfil: string,
  namaMentah: string | null,
  gambarMentah: string | null,
  emailMentah: string
): Promise<void> => {
  const keadaanAwal = usePenggunaStore.getState();

  if (!keadaanAwal.sudahDimuatPengguna) {
    await keadaanAwal.ambilSemuaPengguna();
  }

  const daftarPenggunaTerbaru = usePenggunaStore.getState().daftarPengguna;
  const profilAda = daftarPenggunaTerbaru.some(
    (item) => item.id === idProfil
  );
  const namaRapi = namaMentah?.trim() ?? '';
  const emailRapiProfil = emailMentah.trim();
  const namaProfil =
    namaRapi.length > 0
      ? namaRapi
      : emailRapiProfil.length > 0
        ? emailRapiProfil
        : 'Pengguna';
  const gambarRapi = gambarMentah?.trim() ?? '';
  const punyaGambarProfil = gambarRapi.length > 0;

  log.info({ idProfil, profilAda, namaProfil, punyaGambarProfil });

  if (!profilAda) {
    await tambahPengguna({
      id: idProfil,
      nama: namaProfil,
      gambar: punyaGambarProfil ? gambarRapi : undefined,
      bolehTambahApk: true,
    });
  }
};
~~~

ambilSemuaPengguna melempar error repository sehingga kegagalan pemuatan tidak disamarkan menjadi profil yang tidak ada. Catch pada handler login akan menampilkan galat dan tidak mengubah sesi lokal.

**Verifikasi:** buat mock pemuatan pengguna lambat dengan profil yang sudah ada. Selesaikan login sebelum muat awal root selesai; pastikan tidak ada insert duplikat.

### P2-5 — Gambar profil hanya menyimpan URI lokal dan penghapusan gambar tidak mengirim NULL

**Lokasi:** [src/app/ubah-profil.tsx:38-55](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/ubah-profil.tsx#L38-L55), [src/app/ubah-profil.tsx:65-90](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/ubah-profil.tsx#L65-L90), dan [src/repo/pengguna-repo.ts:100-125](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/repo/pengguna-repo.ts#L100-L125).

**Masalah dan bukti:** ImagePicker menyimpan URI file lokal ke state gambar, kemudian nilai itu diteruskan ke kolom database. URI lokal tidak dapat diakses perangkat pengguna lain. Ketika gambar dikosongkan, layar mengirim undefined; repository melewati field undefined sehingga kolom lama tidak berubah.

**Dampak:** foto profil dapat gagal dimuat pada perangkat lain. Tombol hapus hanya menghapus preview form, bukan gambar tersimpan di database.

**Tindakan penerapan:** unggah gambar ke bucket Storage profil dengan path yang diikat ke auth.uid(), simpan URL publik, dan izinkan perubahan kolom gambar menjadi null. Tabel database sudah menerima gambar null tetapi kontrak model/store belum menyediakannya.

**Status kode solusi:** belum dapat diberikan sebagai satu patch siap terapkan tanpa menetapkan kontrak bucket dan policy foto profil. Repository saat ini belum memiliki bucket foto profil. Perbaikan lengkap memerlukan SQL bucket/policy, helper upload dengan token sesi, perubahan tipe perubahan pengguna agar gambar menerima string atau null, serta penghapusan objek lama sesudah update profil sukses. Jangan menyimpan URI file:// sebagai URL profil bersama.

**Verifikasi:** login pada dua perangkat, unggah foto di perangkat pertama, pastikan perangkat kedua dapat menampilkan URL foto, kemudian hapus foto dan pastikan kolom menjadi NULL serta objek lama dibersihkan setelah update sukses.

### P2-6 — Persiapan unduhan dilakukan sebelum blok try/finally

**Lokasi:** [src/app/detail-apk.tsx:416-495](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/detail-apk.tsx#L416-L495).

**Masalah dan bukti:** state mengunduh diset true. Pembuatan File, pemeriksaan exists, penghapusan file sebelumnya, dan createDownloadTask dilakukan sebelum try dimulai pada baris 450. Jika persiapan melempar error, finally tidak dijalankan.

**Dampak:** indikator unduhan dapat tertinggal aktif dan pengguna tidak dapat memulai unduhan lagi.

**Ganti fungsi unduh dengan:**

~~~ts
const berkasUnduhanRef = useRef<DownloadTask | null>(null);

const unduh = useCallback(async () => {
  const alamatBerkas = apk?.urlApk ?? '';
  const punyaAlamatBerkas = alamatBerkas.length > 0;

  log.info({ mengunduh, persenUnduhan, punyaAlamatBerkas });

  if (!punyaAlamatBerkas || apk === undefined) {
    return;
  }

  const idApk = apk.id;
  const namaUnduhan = idApk + '.apk';

  setPersenUnduhan(0);
  setMengunduh(true);

  try {
    const berkasTujuan = new File(Paths.document, namaUnduhan);
    const berkasSudahAda = berkasTujuan.exists;
    const sudahAdaBerkas = berkasSudahAda === true;

    log.info({ idApk, sudahAdaBerkas });

    if (sudahAdaBerkas) {
      berkasTujuan.delete();
    }

    const tugasUnduh = File.createDownloadTask(
      alamatBerkas,
      berkasTujuan,
      {
        onProgress: (kemajuan) => {
          const totalBaik = kemajuan.bytesWritten;
          const totalHarapan = kemajuan.totalBytes;
          const persenHitung =
            totalHarapan > 0
              ? Math.round(
                  (totalBaik / totalHarapan) * persenMaksimum
                )
              : 0;
          const persenBaru = jepitAngka(
            persenHitung,
            0,
            persenMaksimum
          );

          log.info({ idApk, totalBaik, totalHarapan, persenBaru });
          setPersenUnduhan(persenBaru);
        },
      }
    );

    berkasUnduhanRef.current = tugasUnduh;

    const berkasHasil = await tugasUnduh.downloadAsync();
    const berhasilUnduh = berkasHasil !== null;

    log.info({ idApk, berhasilUnduh });

    if (!berhasilUnduh) {
      log.error({
        idApk,
        alasan: 'unduhan tidak menghasilkan berkas',
      });
      return;
    }

    setPersenUnduhan(persenMaksimum);

    const alamatBerkasLokal: string = berkasTujuan.uri;
    log.info({
      idApk,
      alamatBerkasLokal,
      keterangan: 'berkas APK tersimpan di file lokal',
    });

    const alamatUntukPemasang =
      await getContentUriAsync(alamatBerkasLokal);

    log.info({
      idApk,
      punyaAlamatUntukPemasang: alamatUntukPemasang.length > 0,
    });

    const intentHasil = await IntentLauncher.startActivityAsync(
      aksiLihatAndroid,
      {
        data: alamatUntukPemasang,
        flags: flagBacaUri | flagTugasBaru,
        type: tipeMimeApk,
      }
    );

    const kodeHasil = intentHasil.resultCode;
    log.info({ idApk, kodeHasil });

    if (kodeHasil !== kodeHasilBerhasil) {
      log.error({
        idApk,
        kodeHasil,
        alasan: 'pemasangan APK dibatalkan atau gagal diselesaikan',
      });
    }
  } catch (e) {
    const pesanKesalahan = ambilPesanKesalahan(e);
    log.error({ idApk, pesanKesalahan });
  } finally {
    berkasUnduhanRef.current = null;
    setMengunduh(false);
  }
}, [apk, mengunduh, persenUnduhan]);
~~~

**Verifikasi:** mock constructor File, akses exists, delete, createDownloadTask, downloadAsync, dan getContentUriAsync agar masing-masing dapat melempar. Setiap kegagalan harus mengembalikan state mengunduh menjadi false.

### P2-7 — Hasil pengambilan ukuran URL lama dapat menimpa input URL terbaru

**Lokasi:** [src/app/form-apk.tsx:231-261](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/form-apk.tsx#L231-L261).

**Masalah dan bukti:** ambilUkuranDariTautan membandingkan alamat permintaan setelah await. Namun tanganiGantiUrl tidak membatalkan identitas permintaan lama. Hasil URL lama masih dapat selesai setelah pengguna mengubah kolom.

**Dampak:** ukuran APK yang disimpan dapat berasal dari URL sebelumnya.

**Ganti tanganiGantiUrl dengan:**

~~~ts
const tanganiGantiUrl = (teks: string): void => {
  setUrlApkTeks(teks);

  if (teks.trim() !== urlApkBaru) {
    permintaanUkuranRef.current = null;
    setSedangMengambilUkuran(false);
    setUkuranAngka(0);
    setUkuranTidakDiketahui(true);
  }
};
~~~

**Verifikasi:** mulai request URL A, ubah input menjadi URL B sebelum request A selesai, lalu selesaikan A. Ukuran harus tetap kosong sampai hasil B tersedia.

### P2-8 — Status gagal memuat satu gambar koleksi melekat pada gambar berikutnya dalam modal

**Lokasi:** [src/app/detail-apk.tsx:354-359](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/detail-apk.tsx#L354-L359), [src/app/detail-apk.tsx:506-511](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/detail-apk.tsx#L506-L511), dan [src/app/detail-apk.tsx:632-653](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/detail-apk.tsx#L632-L653).

**Masalah dan bukti:** gagalMuatModal menjadi true ketika gambar gagal. pilihKoleksi tidak mengatur ulang gagalMuatModal atau dataUriModal saat memilih foto lain.

**Dampak:** satu foto yang gagal dapat menyebabkan foto valid berikutnya tetap menampilkan placeholder.

**Ganti pilihKoleksi dengan:**

~~~ts
const pilihKoleksi = useCallback((koleksi: KoleksiDummy) => {
  const idKoleksi = koleksi.id;
  log.info({ idKoleksi });

  setGagalMuatModal(false);
  setDataUriModal(null);
  setKoleksiDipilih(koleksi);
  setModalTampil(true);
}, []);
~~~

**Verifikasi:** buka foto yang URL-nya gagal, tutup modal, lalu buka foto yang valid. Foto kedua harus dicoba dimuat.

## 5. Temuan prioritas P3

### P3-1 — Aksi tambah dan hapus ulasan hanya mengubah state lokal

**Lokasi:** [src/store/ulasan-store.ts:11-20](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/store/ulasan-store.ts#L11-L20), [src/store/ulasan-store.ts:50-63](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/store/ulasan-store.ts#L50-L63), dan [README.md:14](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/README.md#L14).

**Masalah dan bukti:** repository sudah menyediakan tambahUlasan dan hapusUlasan untuk Supabase, tetapi store memakai fungsi sinkron yang hanya memodifikasi daftar lokal. README juga mencatat bahwa aksi tersebut belum tersambung ke backend.

**Dampak:** perubahan ulasan hilang setelah aplikasi dimuat ulang. Ini belum menjadi jalur utama UI yang terlihat, tetapi kontrak store dapat menyesatkan pemanggil baru.

**Kontrak implementasi yang disarankan ketika fitur tulis ulasan diaktifkan:**

~~~ts
tambahUlasan: async (ulasan) => {
  const ulasanTersimpan = await tambahUlasanDiRepo(ulasan);
  const daftarBaru = [...get().daftarUlasan, ulasanTersimpan];
  set({ daftarUlasan: daftarBaru });
},

hapusUlasan: async (id) => {
  await hapusUlasanDiRepo(id);
  const daftarBaru = get().daftarUlasan.filter(
    (item) => item.id !== id
  );
  set({ daftarUlasan: daftarBaru });
},
~~~

Jika diterapkan, ubah tipe aksi UlasanState menjadi Promise dan impor repository tambah/hapus. Jangan aktifkan sebelum kontrak UI dan policy pemilik ulasan siap.

### P3-2 — CI hanya menjalankan TypeScript; ESLint dan Jest bukan gerbang otomatis

**Lokasi:** [.github/workflows/ci.yml:25-58](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/.github/workflows/ci.yml#L25-L58).

**Masalah dan bukti:** workflow CI hanya memiliki job TypeScript dengan npx tsc --noEmit. package.json telah menyediakan npm run lint dan npm test, tetapi keduanya tidak dijalankan CI.

**Dampak:** error ESLint dan regresi perilaku dapat lolos selama pemeriksaan tipe tetap sukses.

**Tindakan penerapan:** setelah baseline test diperbaiki, tambahkan langkah berikut pada job CI setelah langkah Siapkan berkas expo-env. Hapus langkah TypeScript lama agar tidak dijalankan dua kali.

~~~yaml
      - name: Pemeriksaan ESLint
        run: npm run lint

      - name: Pengujian Jest
        run: npm test -- --ci

      - name: Pemeriksaan tipe TypeScript
        run: npx tsc --noEmit
~~~

Jangan aktifkan Jest sebagai gerbang sebelum tes yang tidak sinkron pada bagian 6 diperbaiki.

### P3-3 — Dependency pengujian tercantum ganda dan versi jest-expo berbeda

**Lokasi:** [package.json](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/package.json) dan [package-lock.json](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/package-lock.json).

**Masalah dan bukti:** jest dan @types/jest tercantum pada dependencies sekaligus devDependencies. jest-expo juga dideklarasikan dua kali, dengan rentang ~58.0.16 pada dependencies dan ~58.0.17 pada devDependencies. Lockfile saat ini memilih 58.0.17.

**Dampak:** manifest menjadi sulit dibaca dan memiliki dua deklarasi versi untuk tool pengujian. Ini bukan bukti instalasi saat ini gagal, tetapi dapat menyulitkan pemeliharaan versi.

**Kode deklarasi yang harus dipertahankan hanya pada devDependencies:**

~~~json
{
  "devDependencies": {
    "@types/jest": "30.0.0",
    "jest": "~30.5.2",
    "jest-expo": "~58.0.17"
  }
}
~~~

Hapus deklarasi yang sama dari dependencies. Setelah itu gunakan prosedur dependency Expo/npm yang berlaku untuk menyelaraskan package-lock; jangan mengedit lockfile secara manual.

## 6. Ketidaksesuaian tes terhadap implementasi

Bagian ini adalah masalah keandalan verifikasi dan tidak dihitung sebagai temuan prioritas tambahan.

1. [test/login.test.tsx:276-295](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/test/login.test.tsx#L276-L295) masih mencari tombol login pengguna dummy, sedangkan layar [src/app/login.tsx:92-149](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/login.tsx#L92-L149) memakai formulir Supabase dan Google Sign-In. Tes harus menilai perilaku autentikasi terbaru.
2. [test/profil.test.tsx:44-49](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/test/profil.test.tsx#L44-L49) mem-mock komponen shared tetapi belum menyediakan useDialogKonfirmasiStore, sedangkan [src/app/(tabs)/profil.tsx:43-48](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/(tabs)/profil.tsx#L43-L48) memanggil hook tersebut dua kali. Implementasi internal hook berada dalam submodule shared_react_native yang tidak termasuk lingkup audit ini, sehingga mock lengkap belum dapat diverifikasi.
3. Mock FileSystem pada [test/detail-apk.test.tsx:85-107](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/test/detail-apk.test.tsx#L85-L107) menyediakan Paths.cache tetapi layar memakai Paths.document pada [src/app/detail-apk.tsx:428-435](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/detail-apk.tsx#L428-L435). Fixture perlu menyediakan document dan ekspektasi URI harus disesuaikan.
4. [test/form-apk.test.tsx:131-133](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/test/form-apk.test.tsx#L131-L133) masih mencetak console.log saat mock store dimuat. Log tersebut tidak menguji perilaku dan sebaiknya dihapus saat test diperbarui.

**Contoh perbaikan fixture FileSystem:**

~~~ts
Paths: {
  cache: 'cache-uji',
  document: 'document-uji',
},
~~~

Sesuaikan fixture hasil unduhan dan ekspektasi getContentUriAsync menjadi file://document-uji/apk-dua.apk, bukan path cache lama. Perubahan ini hanya menyelaraskan mock dengan lokasi file yang dipakai layar; keseluruhan tes tetap perlu dijalankan.

## 7. Temuan audit lama yang sudah diperbaiki

Temuan lama mengenai penghapusan logo baru ketika path logo lama dan baru sama **sudah diperbaiki**. Kode terbaru membandingkan jalur lama dengan jalur baru dan melewati penghapusan bila sama pada [src/app/form-apk.tsx:428-452](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/form-apk.tsx#L428-L452). Masalah yang masih ada berbeda: bila path berbeda, logo lama dihapus sebelum update baris database berhasil (P2-1).

Struktur repository Supabase juga membaik dibanding audit sebelumnya: pembacaan menggunakan kolom eksplisit, validasi runtime menggunakan Zod, dan tipe serta helper database dipusatkan pada [src/repo/baris-supabase.ts](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/repo/baris-supabase.ts). ID UUID untuk insert ditangani helper terpusat. Struktur ini sebaiknya dipertahankan.

## 8. Kualitas struktur dan maintainability

**Hal yang sudah baik:**

- Repository dipisah per entitas dan helper bersama memusatkan skema/validasi database.
- Store memakai penanda sudah dimuat yang terpisah dari jumlah item; daftar kosong tidak otomatis disamakan dengan belum dimuat.
- TypeScript strict dan ESLint mencakup aturan keamanan tipe, promise, React Hooks, serta API deprecated.
- Konfigurasi build Expo dikelola melalui config plugin dan workflow GitHub Actions, bukan dengan mengedit hasil prebuild.
- README menjelaskan variabel Supabase, submodule privat, serta keterbatasan policy saat ini.

**Hal yang perlu dirapikan:**

- [src/lib/supabase-repo.ts](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/lib/supabase-repo.ts) kosong (0 byte). Pastikan tidak ada import yang mengandalkannya; bila tidak dipakai, hapus melalui pekerjaan terpisah.
- [supabase/pengguna.sql:25-33](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/supabase/pengguna.sql#L25-L33) membuat kolom url_profil, sedangkan [supabase/schema.sql:27-34](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/supabase/schema.sql#L27-L34) tidak memilikinya. Tegaskan apakah file pengguna.sql merupakan migrasi historis atau sinkronkan agar pengguna tidak menjalankan dua definisi berbeda.
- Deklarasi dependency pengujian ganda pada package.json perlu disederhanakan (P3-3).
- [src/app/form-apk.tsx](https://github.com/mbadrudin170-jpg/toko-apk/blob/6abe9d71f406e26de1c1a6f9cd2a57697e8bd7a4/src/app/form-apk.tsx) berukuran sekitar 36 KB dan mencakup upload, penghapusan Storage, ukuran URL, serta simpan database. Pemecahan ke modul layanan form/storage layak dilakukan setelah bug integritas diperbaiki; hindari refactor besar bersamaan dengan perbaikan data-loss.
- Tes layar masih memuat mock untuk bentuk UI sebelumnya. Selaraskan tes sebelum menjadikannya gerbang CI.

## 9. Urutan perbaikan yang disarankan

1. Perbaiki header autentikasi Storage dan hapus penghapusan APK yang salah (P1-2 dan P1-3).
2. Perbaiki benturan nama objek foto dan tunda penghapusan foto sampai operasi database sukses (P1-4 dan P1-5).
3. Perketat RLS pada proyek uji, migrasikan kepemilikan data lama, ubah path upload APK/logo, lalu uji dua akun sebelum menerapkan di proyek aktif (P1-1).
4. Tunda penghapusan logo sampai update metadata sukses dan cegah form edit menyimpan sebelum daftar koleksi terkonfirmasi (P2-1 dan P2-2).
5. Perbaiki pemeriksaan session pendaftaran dan race pembuatan profil (P2-3 dan P2-4).
6. Perbaiki penyimpanan foto profil, unduhan, ukuran URL, dan status modal gambar (P2-5 sampai P2-8).
7. Selaraskan test, kemudian aktifkan ESLint/Jest di CI. Rapikan dependency setelah test baseline stabil (P3-2 dan P3-3).

## 10. Status verifikasi dan keterbatasan

**Yang berhasil diperiksa secara statis:**
- Snapshot dan struktur tree pada commit audit.
- Riwayat commit baru sejak audit terdahulu.
- Alur utama form APK, auth/login, profil, download, store, repository Supabase, schema SQL, dependency, dan CI.
- Lockfile dibandingkan dengan deklarasi pada package.json.
- Kesesuaian beberapa tes UI dengan komponen terbaru.

**Yang tidak dijalankan:**
- Tidak menjalankan ESLint, TypeScript compiler, Jest, Prettier, Expo prebuild, Gradle, atau build APK.
- Tidak menjalankan workflow GitHub Actions, rerun, atau tindakan trigger.
- Tidak melakukan operasi tulis ke database/Storage Supabase dan tidak menguji dua akun secara langsung.
- Tidak melakukan pemeriksaan runtime pada perangkat Android.

**Keterbatasan cakupan:**
- Submodule [docs](https://github.com/mbadrudin170-jpg/docs) dipatok pada SHA 94f001113030e71529a6274ba49c720739afc4b8 dan [shared_react_native](https://github.com/mbadrudin170-jpg/shared_react_native) pada SHA 7fcc62d7f28a104248f9b71814660c8489f3c68d. Isi repository submodule tidak termasuk audit kode aplikasi ini.
- Isi node_modules, cache, hasil generate, dan binary tidak diaudit.
- Pemeriksaan tes bersifat statis dan terarah; seluruh suite belum dieksekusi. Status lulus/gagal test belum dapat dinyatakan.
- Implementasi penuh foto profil belum dapat diberikan sebagai kode siap salin karena kontrak bucket/policy foto profil belum ada.
- Audit ini tidak menyatakan repository bebas bug. Temuan dapat bertambah setelah seluruh tes dijalankan dan backend diuji dengan dua akun.

## 11. Referensi resmi

- Supabase Storage standard uploads: https://supabase.com/docs/guides/storage/uploads/standard-uploads
- Supabase Storage access control: https://supabase.com/docs/guides/storage/security/access-control
- Supabase JavaScript Auth signUp: https://supabase.com/docs/reference/javascript/auth-signup
- Dokumentasi Expo SDK: https://docs.expo.dev/
- Dokumentasi React Native: https://reactnative.dev/docs/getting-started
