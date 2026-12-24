**Purpose**: Record technical decisions and rationale for future reference
**Last Updated**: 2026-12-24

# Technical Decision Records - APMS

> **Proyek**: APMS (ARKA Plant Management System). Domain glossary: `CONTEXT.md`. ADR: `docs/adr/0001-fms-parity-in-pcr.md`, `docs/adr/0002-dmbd-from-january-daily-report.md`.

### Decision: Rebrand ARKA PCR → APMS, public path `/apms` - 2026-11-04

**Context**: Aplikasi sudah mencakup PCR, FMS, DMBD, Cannibal, dll. Nama "ARKA PCR" dan URL `/arka-pcr` tidak lagi menggambarkan scope.

**Decision**: Brand **APMS** (ARKA Plant Management System); `NEXT_PUBLIC_BASE_PATH=/apms`; AUTH_URL/NEXTAUTH_URL ikut `/apms`. Istilah modul PCR (BA PCR, PCR Forecast) tetap. Docker service `arka-pcr` dan DB `arka_pcr_new` ditunda rename.

**Consequences**: Rebuild/restart setelah ubah basePath; nginx production perlu `location /apms/` + redirect legacy `/arka-pcr/`.

### Decision: Import SOS/Inspection mengisi ulang record duplikat - 2026-12-24

**Context**: Import sebelumnya melewati baris yang sudah ada. Re-import file yang sama atau file yang kolomnya baru diisi tidak mengubah Evaluation Code atau kolom lain yang kosong.

**Decision**: Duplikat dikenali dari beberapa kolom identitas (SOS: unit, komponen, tanggal, lab no; Inspection: unit, komponen, type, tanggal). Jika record sudah ada dan user punya permission update, kolom yang terisi di file ditulis ke record itu. Sel kosong tidak menghapus nilai lama.

**Alternatives**: Tetap skip duplikat; atau anggap duplikat hanya jika semua kolom sama, lalu insert baris baru.

**Consequences**: Re-import dapat memperbaiki record yang kolomnya kosong. User yang hanya punya create tetap melewati duplikat. Form SOS tidak lagi mengisi Evaluation Code dengan `A` secara otomatis. Error import ditampilkan lengkap per baris di dialog hasil, termasuk kolom dan nilai yang gagal.

## Decision Template

Decision: [Title] - [YYYY-MM-DD]

**Context**: [What situation led to this decision?]

**Options Considered**:

1. **Option A**: [Description]
   - ✅ Pros: [Benefits]
   - ❌ Cons: [Drawbacks]
2. **Option B**: [Description]
   - ✅ Pros: [Benefits]
   - ❌ Cons: [Drawbacks]

**Decision**: [What we chose]

**Rationale**: [Why we chose this option]

**Implementation**: [How this affects the codebase]

**Review Date**: [When to revisit this decision]

---

## Decision: Hapus actual ikut menghapus temuan dan foto - 2026-10-13

**Context**: Menghapus maintenance actual meninggalkan temuan dengan `maintenance_actual_id` null (FK `SET NULL`) dan baris `attachments` polimorfik tanpa pemilik, plus file foto di disk. Temuan yatim tidak bisa diubah lagi karena temuan hanya diedit dari form actual.

**Options Considered**:

1. **Biarkan temuan (perilaku lama)**
   - ✅ Riwayat kerusakan tetap ada
   - ❌ Temuan yatim tidak bisa diedit atau dihapus; foto dan file tertinggal
2. **Tolak hapus bila actual punya temuan**
   - ✅ Tidak ada data hilang tanpa sengaja
   - ❌ User tidak punya cara menghapus actual yang salah catat
3. **Hapus bersama, dengan konfirmasi yang menulis jumlahnya**
   - ✅ Tidak ada data yatim; user tahu persis apa yang hilang
   - ❌ Tidak bisa dibatalkan

**Decision**: Opsi 3, atas permintaan user.

**Rationale**: Temuan milik actual tempat ia dicatat. Untuk pekerjaan batal yang catatannya perlu disimpan, sudah ada status `CANCELLED`.

**Implementation**: `deleteMaintenanceActual` (`lib/fms/maintenance-actuals.ts`) menghapus attachments `MAINTENANCE_ACTUAL` + `MAINTENANCE_FAILURE`, temuan, dan actual dalam satu `$transaction`, lalu file di disk. FK `maintenance_failures.maintenance_actual_id` tetap `SET NULL` (tidak ada migrasi). Temuan dari actual sebelumnya tidak dihapus; follow di actual ini hilang lewat cascade. Konfirmasi: `DeleteMaintenanceActualDialog` + `GET /api/maintenance-actuals/[id]/delete-impact`.

**Review Date**: 2027-01-13

---

## Decision: Role sesuai spec bagian 2 dan permission per fitur menu System - 2026-10-07

**Context**: Audit spec bagian 2 vs production (`a9676ca`) menemukan beberapa gap:
- Management (OD/OGM/PD/CTD) tidak bisa membuka dashboard karena dashboard dijaga `maintenance-plan.read`.
- View, drill-down, dan export dashboard memakai satu permission.
- `plant_manager` dan `plant_foreman` punya CRUD FMS penuh.
- `project_manager` tanpa FMS, dan belum ada role Planner.
- Menu System memakai `users.access` / `roles.access` / `permissions.access` (satu kode = baca + tulis), Email Notifications memakai `system.admin`, dan grup menu System tidak punya permission sendiri.

**Options Considered**:

1. **Tambah `maintenance-plan.read` ke role management**
   - ❌ Cons: Management ikut bisa membuka list plan dan drill-down; tidak sesuai "view only".
2. **Permission dashboard terpisah + permission CRUD per fitur System** (dipilih)
   - ✅ Pros: Peta spec 2 bisa diwujudkan 1:1; admin bisa memberi akses System sebagian (mis. auditor hanya Activity Logs).
   - ❌ Cons: Kode permission lama harus dimigrasi; template role direset saat seed.

**Decision**:
- Dashboard: `maintenance-dashboard.read` (halaman + KPI API), `.drilldown` (daftar detail + `/api/v1/fms/details`), `.export` (Excel + Print/PDF). Spec 3 menaruh "Export Excel/PDF" bersama, jadi print ikut export.
- Role per spec 2:
  - Management: read saja.
  - `plant_manager` / `project_manager`: read data FMS + analisis.
  - `plant_foreman`: update plan (reason) + create/update actual, tanpa delete dan master type.
  - `planner` (baru) dan `plant_superintendent`: CRUD FMS.
  - `administrator`: semua.
- System: `system.access` membuka grup menu. Setiap halaman butuh `system.access` **dan** permission fiturnya:
  - `users.*`, `roles.*`, `permissions.*` (read/create/update/delete);
  - `email-notifications.read/.send/.update`;
  - `kpi-target.*`;
  - `api-tokens.*`;
  - `activity-logs.read`.
- Kode lama `users.access`, `roles.access`, `permissions.access`, `activity-logs.access` masuk `LEGACY_PERMISSION_CODES`. `PERMISSION_REPLACEMENTS` memetakan ke kode baru; seed menyalin assignment ke role yang memegang kode lama (termasuk role custom) sebelum menonaktifkan kode lama.

**Implementation**:
- `lib/rbac/permission-catalog.ts`, `lib/rbac/role-templates.ts`, `lib/rbac/defaults.ts` (`carryOverReplacedPermissions`).
- `lib/utils/api-auth.ts` (`requireSystemPermissionOrForbidden`).
- `src/configs/acl.js` (grant baru + `allOf` di `canAccessPage`); `src/navigation/route-permissions.js` (`systemPage`); `src/navigation/menuConfig.js` (grup System `read system`).
- Halaman Users/Roles/Permissions: tombol Add/Edit/Delete per permission (`TableCrudActions` `canUpdate` / `canDelete`; TableHeader tanpa `toggle` = tanpa tombol Add).

**Review Date**: Setelah deploy ke production dan satu bulan pemakaian — cek apakah ada role custom yang perlu template baru (mis. auditor).

---

## Decision: API v1 untuk aplikasi lain — token Bearer per user, endpoint baca-saja dari loader dashboard - 2026-10-07

**Context**: Spec bagian 17 memberi contoh struktur KPI JSON untuk developer (`site`, `period`, `view`, `kpi{...}`). Aplikasi lain (Power BI, dashboard HO, script) butuh akses tanpa login browser. Sebelumnya semua API hanya menerima sesi NextAuth (cookie).

**Options Considered**:

1. **Satu API key global di `.env`**
   - ✅ Pros: Paling sederhana
   - ❌ Cons: Tidak ada scope site, tidak bisa dicabut per aplikasi, rotasi butuh redeploy
2. **API token per user, dikelola admin** (dipilih user)
   - ✅ Pros: Site scope + permission ikut user (dibaca ulang dari DB tiap request); revoke/kedaluwarsa per token; jejak last used + activity log
   - ❌ Cons: Butuh tabel dan halaman admin
3. **OAuth2 client credentials**
   - ❌ Cons: Terlalu berat untuk kebutuhan baca-saja internal

**Decision**:
- Auth memakai opsi 2. Token `arka_<32 byte base64url>`; hanya hash SHA-256 yang disimpan, dan plain token tampil sekali.
- Token hanya berlaku untuk `/api/v1/*`. API internal tetap hanya menerima sesi.
- Endpoint:
  - `kpi`: objek `kpi` persis spec 17, plus `indicators` berisi 19 KPI dengan target, status, dan `detail_list`;
  - `details/{list}`: daftar drill-down dengan paging. Cell UI diratakan: WO menjadi `{id, reg_no, url}`, chip menjadi label;
  - `meta`.
- Semua angka dihitung dari `loadControlData`, `getMaintenanceControl`, dan `buildDrilldown` yang sama dengan dashboard dan Excel.
- Site di luar scope dijawab `403 SITE_FORBIDDEN`, bukan angka nol. Error memakai format `{error:{code,message}}`.
- Per-site breakdown dan trend tidak dibuat; user hanya memilih daftar detail.

**Implementation**:
- `ApiToken` di `prisma/schema.prisma` (migrasi `20261007140000_api_tokens`).
- `lib/api-tokens.ts` dan `lib/fms/api-v1.ts`.
- `src/app/api/v1/fms/{kpi,details/[list],meta}`.
- `src/pages/admin/api-tokens` dan `src/app/api/api-tokens`.
- Dokumentasi di `docs/fms-api.md` dan `docs/fms-api.openapi.yaml`.

**Review Date**: Saat ada aplikasi kedua yang memakai API, untuk meninjau perlu tidaknya rate limit, endpoint trend/per-site, dan scope token yang lebih sempit dari user.

---

## Decision: Acceptance bagian 15 — timestamp data, drill-down PA, margin COUNT_ZERO; denominator PM tetap - 2026-10-07

**Context**: Pengecekan acceptance criteria (spec bagian 15) menemukan beberapa celah. Belum ada timestamp update data. PA belum punya drill-down. Ambang kuning COUNT_ZERO dikunci +1 di kode, padahal spec bagian 11 meminta ambang bisa diubah admin. PM Compliance dibagi semua baris plan di periode, bukan PM Due.

**Options Considered**:

1. **Timestamp = waktu muat saja**
   - ❌ Cons: Tidak menunjukkan kapan data terakhir diinput
2. **Timestamp = max(updated_at) sumber data di scope site + waktu muat** (dipilih)
   - ✅ Pros: User tahu apakah input terbaru sudah masuk; tidak perlu tabel log refresh (dashboard live query)
3. **COUNT_ZERO pakai `yellow_margin` + migrasi margin 0 → 1** (dipilih)
   - ✅ Pros: Sesuai spec (ambang di Master KPI Target); warna yang tampil sekarang tidak berubah
4. **PM Compliance ÷ PM Due**
   - User memilih tidak diubah dulu. Data skenario sampai akhir tahun hanya untuk melihat bentuk dashboard, bukan kondisi production

**Decision**: Opsi 2 dan 3, plus drill-down `availability` dari `downtimeByUnit()` yang juga dipakai KPI PA. Denominator PM tidak diubah.

**Implementation**: `loadControlData` (`dataUpdatedAt`, `loadedAt`, `unitInfo`), `downtimeByUnit` di `control.ts`, `availabilityList` di `control-drilldown.ts`, sheet *PA by Unit*, `kpiStatusColor` / `statusColor`, form KPI Targets, migrasi `20261007120000_kpi_target_count_zero_margin`.

**Review Date**: Saat dashboard dipakai di production untuk bulan berjalan. Cek apakah PM Compliance bulan berjalan terlihat terlalu rendah karena plan yang belum jatuh tempo.

---

## Decision: Output dashboard control — Excel di server, PDF lewat cetak browser - 2026-10-07

**Context**: Spec bagian 14 meminta Excel (detail transaksi + KPI), PDF (management report), CSV, dan ringkasan print-friendly. Bagian 15 mensyaratkan export menghasilkan angka yang sama dengan dashboard untuk filter yang sama.

**Options Considered**:

1. **PDF dibuat di server (Playwright/Puppeteer)**
   - ✅ Pros: File PDF langsung terunduh
   - ❌ Cons: Playwright hanya devDependency, jadi tidak ada di image production. Butuh Chromium di container dan sesi login headless
2. **Library PDF (pdfkit/react-pdf) dengan layout sendiri**
   - ❌ Cons: Semua chart dan tabel harus digambar ulang, dan tampilannya bisa berbeda dari dashboard
3. **Halaman cetak + "Save as PDF" browser** (dipilih, pola yang sama dengan BA Kanibal / BA PCR)
   - ✅ Pros: Komponen dashboard dipakai ulang, tanpa dependency baru, satu halaman untuk PDF sekaligus print
   - ❌ Cons: User harus memilih "Save as PDF" sendiri
4. **Excel dari data yang sama di server (exceljs)** (dipilih)
   - ✅ Pros: Bisa banyak sheet, hyperlink, filter kolom, dan angkanya sama karena memakai `loadControlData` + `buildDrilldown`

**Decision**: Excel = `GET /api/exports/maintenance-control` (10 sheet). PDF + print = `/dashboards/maintenance-control/print` (A4 landscape, tema terang). CSV tetap per daftar drill-down.

**Implementation**: `lib/fms/dashboard/control-export.ts`, `src/app/api/exports/maintenance-control/route.ts`, `ReportActions.js`, `src/pages/dashboards/maintenance-control/print.js`.

**Review Date**: Bila management minta PDF terkirim otomatis (email terjadwal). Saat itu perlu renderer di server.

---

## Decision: Drill-down dashboard control dari loader yang sama, alasan backlog di baris plan - 2026-10-07

**Context**: Spec bagian 13 meminta daftar di balik angka KPI: PM Compliance (plan vs actual), Backlog > 30 hari (beserta alasan), QC Pass Rate (WO + detail checklist), dan seterusnya. Skema belum punya kolom alasan untuk plan yang tertunda maupun tabel checklist QC. User menjelaskan bahwa "WO" = `maintenance_actuals` dan "detail checklist" = detail maintenance pada actual.

**Options Considered**:

1. **Query terpisah per daftar**
   - ❌ Cons: Rumus diulang dua kali, sehingga jumlah baris bisa berbeda dengan angka KPI
2. **`loadControlData` dipakai bersama oleh KPI dan drill-down** (dipilih)
   - ✅ Pros: Baris daftar = baris yang dihitung KPI; filter period/site/program sama persis
   - ❌ Cons: Drill-down memuat semua data periode (sama beratnya dengan dashboard)
3. **Alasan backlog di tabel log terpisah (riwayat alasan)**
   - ❌ Cons: Lebih banyak skema dan UI; spec hanya butuh satu alasan terkini
4. **Alasan sebagai kolom di `maintenance_plan_details`** (dipilih) + riwayat lewat activity log

**Decision**: Satu endpoint drill-down (`kind` + opsi) yang memakai `loadControlData`. Kolom `pending_reason` (+ updated_at/by) di `maintenance_plan_details`, diedit langsung di dialog Backlog oleh user dengan `maintenance-plan.update`; setiap perubahan dicatat di activity log. QC tidak mendapat tabel checklist baru: daftar QC menampilkan WO (actual) dengan PIC, mekanik, remarks, dan jumlah temuan, lalu link ke halaman view actual untuk detail lengkap.

**Implementation**: `lib/fms/dashboard/control-drilldown.ts`, `GET /api/dashboard/maintenance-control/drilldown`, `PATCH /api/maintenance-plans/details/[id]/reason`, `updatePlanDetailReason`, migrasi `20261007090000_plan_detail_pending_reason`, `DrilldownDialog.js`, mapping `DRILLDOWNS` di `shared.js`.

**Review Date**: Bila QC butuh checklist item per item (tabel checklist baru) atau alasan backlog butuh pilihan kategori.

---

## Decision: Critical Backlog dari temuan critical, due date = tanggal temuan - 2026-10-06

**Context**: Spec bagian 10: Critical Backlog = job overdue dengan severity Critical; aging dari due date sampai cut-off untuk job yang belum closed. Baris plan punya due date (plan date) tapi tidak punya severity; temuan punya severity tapi tidak punya kolom due date.

**Options Considered**:

1. **Kolom due date baru di temuan** (default per severity)
   - ✅ Pros: Sesuai spec bagian 8 (finding punya Due Date)
   - ❌ Cons: Migrasi skema + input form + backfill
2. **Due date = tanggal temuan + SLA per severity, dihitung di dashboard**
   - ❌ Cons: Angka SLA perlu disepakati
3. **Due date = tanggal temuan, SLA 0 hari** (dipilih user)
   - ✅ Pros: Tanpa perubahan skema; critical harus ditangani hari itu juga
   - ❌ Cons: Hampir sama dengan Critical Finding (beda hanya temuan di hari cut-off)
4. **Baris plan overdue pada unit yang punya temuan critical open**
   - ❌ Cons: Severity bukan milik job itu

**Decision**: Critical Backlog = temuan CRITICAL yang belum closed pada cut-off dengan tanggal temuan < cut-off. Aging = cut-off − tanggal temuan. Target `CRITICAL_BACKLOG` 0 (COUNT_ZERO, spec bagian 11).

**Implementation**: `criticalBacklog` / `criticalBacklogAging` di `lib/fms/dashboard/control.ts`; `KPI_DEFINITIONS` + migrasi `20261006140000_kpi_target_critical_backlog`; callout di panel Backlog Aging dan baris di tabel Backlog Control.

**Review Date**: Bila temuan diberi kolom due date / SLA per severity.

---

## Decision: Filter Program memfilter seluruh dashboard - 2026-10-06

**Context**: Spec bagian 5 meminta filter Program (opsional, untuk drill-down) di samping Site, Period, MTD/YTD. Perlu diputuskan KPI mana yang ikut terfilter.

**Options Considered**:

1. **Hanya kartu/tabel berbasis plan**
   - ✅ Pros: Sederhana
   - ❌ Cons: Temuan, top issues, reliability tidak berubah, sehingga terlihat tidak konsisten
2. **Semua panel ikut terfilter** (dipilih)
   - ✅ Pros: Sesuai acceptance criteria "filter mengubah seluruh komponen secara konsisten"
   - ❌ Cons: PA per program hanya mengurangi downtime temuan program itu (penyebut tetap semua unit ACTIVE site), jadi angkanya mendekati 100%

**Decision**: Program menyaring baris plan dan temuan (lewat tipe plan dari actual temuan), target memakai `resolveKpiTarget` dengan `maintenanceTypeId`. Repeat failure tetap mengecek riwayat semua program. Detail kartu PA menyebut nama program.

**Implementation**: `getMaintenanceControl({ programId })`, `FilterBar.js`, filter di URL query.

**Review Date**: Saat PA beralih ke downtime breakdown (PA per program mungkin perlu disembunyikan).

---

## Decision: PA dari jam kalender dan downtime temuan - 2026-10-06

**Context**: User ingin penyebut PA = total jam periode filter (Okt = 31 × 24 = 744 jam per unit), bukan `planned_hours` input harian.

**Options Considered**:

1. **Input harian `unit_availability_days`** (sebelumnya)
   - ✅ Pros: Jam rencana nyata per unit
   - ❌ Cons: Butuh input harian; PA kosong tanpa input
2. **Jam kalender × unit aktif − downtime temuan** (dipilih)
   - ✅ Pros: Tanpa input tambahan; downtime sama dengan kolom Downtime Hours list Failure
   - ❌ Cons: Unit tanpa temuan dianggap 100% tersedia; breakdown yang tidak dicatat sebagai failure tidak mengurangi PA

**Decision**: Unit = unit `ACTIVE` di `fleet_equipment_cache` site terpilih (+ unit non-aktif yang punya downtime). Jam = hari periode filter × 24 (sebulan/setahun penuh). Downtime = finding date → closure date (open → cut-off), dipotong ke periode, digabung bila tumpang tindih per unit, semua severity.

**Implementation**: `availabilityPct()` di `lib/fms/dashboard/control.ts`. `unit_availability_days`, halaman Units → Availability, API, dan permission `unit-availability.*` dihapus (migrasi `20261006120000_drop_unit_availability_days`).

**Arah berikutnya**: downtime PA akan mengambil seluruh downtime breakdown unit (bukan hanya temuan dari konteks maintenance). Sumber breakdown belum ditentukan; ganti bagian downtime di `availabilityPct()` saat sumber itu ada.

**Review Date**: Saat sumber data breakdown tersedia.

---

## Decision: Dashboard Maintenance Control sebagai halaman terpisah - 2026-10-05

**Context**: Rancangan "Fundamental Maintenance Control" butuh 9 kartu KPI, tren, backlog aging, tabel per kategori, dan reliability. Dashboard lama `/dashboards/maintenance` masih dipakai untuk achievement plan vs actual. Sebagian KPI rancangan belum punya data (QC, PA) atau belum punya kolom sumber (critical backlog).

**Options Considered**:

1. **Ubah dashboard lama**
   - ✅ Pros: Satu halaman
   - ❌ Cons: Mengganggu tab achievement dan email Jumat yang memakai angka yang sama
2. **Halaman baru `/dashboards/maintenance-control`**
   - ✅ Pros: Dashboard lama tetap; rancangan bisa diikuti utuh
   - ❌ Cons: Dua menu dashboard maintenance

**Decision**: Halaman baru, satu service `getMaintenanceControl` + satu API. Setiap KPI menampilkan status target dan kesiapan data (Live / No data yet / Not built yet), sehingga bagian rancangan yang belum terpenuhi terlihat di layar, bukan disembunyikan.

**Rationale**: Pilihan rumus: On-Time (actual ≤ plan date, penyebut baris jatuh tempo) dipisah dari Schedule Adherence (actual = plan date, penyebut semua baris periode); Overdue dihitung atas baris jatuh tempo; Repeat Failure = unit + komponen + damage yang sama dengan temuan sebelumnya; MTBF memakai kenaikan HM yang wajar saja karena data HM punya lonjakan. Critical Backlog ditandai Not built yet karena baris plan tidak punya kritikalitas.

**Implementation**: `lib/fms/dashboard/control.ts`, `src/app/api/dashboard/maintenance-control/route.ts`, `src/pages/dashboards/maintenance-control/index.js`, `src/views/dashboards/maintenance-control/*`. Target REPEAT_FINDING ditambah lewat migrasi `20261005160000`.

**Review Date**: Setelah QC status dan availability mulai diinput, atau bila kritikalitas plan ditambahkan (2026-12).

---

## Decision: Availability diinput harian, target KPI di tabel dengan scope `*` - 2026-10-05

> Bagian availability digantikan oleh "PA dari jam kalender dan downtime temuan" (2026-10-06); tabel dan halamannya sudah dihapus. Bagian `kpi_targets` tetap berlaku.

**Context**: PA butuh jam terencana dan jam berhenti per unit per hari, dan belum ada sistem lain yang mengirimkannya. Warna kartu butuh target yang bisa diubah per site dan program tanpa ubah kode.

**Options Considered**:

1. **PA dari downtime failure**
   - ✅ Pros: Tanpa input baru
   - ❌ Cons: Downtime failure berupa hari penuh dan dihitung sampai temuan ditutup, bukan jam unit berhenti. PA jadi terlalu rendah
2. **Input harian manual + impor Excel (dipilih)**
   - ✅ Pros: Sama dengan cara site mencatat sekarang (Excel harian), bisa dicocokkan
   - ❌ Cons: Tergantung disiplin input; hari yang kosong tidak masuk penyebut
3. **Target dikunci di frontend**
   - ❌ Cons: Ubah target perlu deploy

**Decision**: `unit_availability_days` diisi di **Units → Availability** (form atau impor Excel, menimpa unit + tanggal yang sudah ada). `kpi_targets` memakai `*` untuk semua site/program dan diisi 12 target awal dari spesifikasi. Margin kuning awal: 5 poin di bawah target (HIGHER %), 10 poin di atas target (LOWER %), MTTR 1,2 jam, MTBF 3 jam. Count (backlog > 30, critical) hijau 0, kuning 1, merah lebih dari 1. KPI target hanya administrator; availability ikut bundle FMS (Plant Foreman ke atas).

**Rationale**: Spesifikasi menyebut LOWER kuning sampai target + 10%, artinya 10% relatif. Pada target 5%, itu cuma 0,5 poin, terlalu sempit untuk persentase kecil. Margin disimpan per baris sehingga admin bisa menyesuaikan. TOTAL_BACKLOG dan FAILURE_FREQUENCY tidak diberi target karena spesifikasi tidak menyebutkannya.

**Implementation**: `lib/fms/unit-availability.ts`, `lib/fms/kpi-targets.ts` (`resolveKpiTarget`, `kpiStatusColor`), migrasi `20261005140000_unit_availability_kpi_targets`. Kartu dashboard memakai resolver itu ketika dibuat.

**Review Date**: 2027-01-05

---

## Decision: MTTR dari downtime terhitung, bukan kolom - 2026-10-05

**Context**: Skema awal menyiapkan `downtime_hours` yang diisi manual per failure untuk MTTR. Kolom itu belum pernah dibuat. List Failure sudah menampilkan Downtime Hours yang dihitung dari tanggal.

**Options Considered**:

1. **Kolom `downtime_hours` diisi manual**
   - ✅ Pros: Bisa mencatat jam berhenti unit yang sebenarnya
   - ❌ Cons: Butuh input tambahan, sering kosong, bisa beda dengan angka di list
2. **Dihitung dari `occurred_at` sampai `closure_date`**
   - ✅ Pros: Tanpa input dan tanpa migrasi. Angka sama dengan list Failure
   - ❌ Cons: Satuan per hari karena tanggal tanpa jam. Yang diukur waktu sampai temuan ditutup, bukan jam unit berhenti

**Decision**: MTTR = jumlah jam (`closure_date` − `occurred_at`) ÷ jumlah failure yang ditutup pada periode itu. Semua severity. Failure terbuka tidak masuk MTTR; umurnya tampil di Critical Failure dan kolom Downtime Hours. `downtime_hours` dihapus dari rencana skema.

**Rationale**: Failure terbuka yang dihitung sampai sekarang membuat MTTR naik tiap kali dibuka dan angka bulan lalu berubah, sehingga tidak bisa dicocokkan dengan Excel. Periode mengikuti bulan `closure_date`.

**Implementation**: Saat kartu MTTR dibuat, satu helper hitung jam dipakai bersama oleh list Failure (`src/pages/maintenance-failures/index.js`) dan dashboard. Penutupan di hari yang sama bernilai 0 jam. Bila nanti butuh jam, form perlu input jam finding dan closure.

**Review Date**: 2027-01-05

---

## Decision: Failure code dari tiga UDO SAP - 2026-10-01

**Context**: Kode failure harus berasal dari SAP, bukan teks bebas dan bukan master lokal.

**Options Considered**:

1. **Satu kolom `sap_failure_code` dari `U_MIS_Damage` atau `U_MIS_FailCause` di service call**
   - ✅ Pros: Satu field
   - ❌ Cons: Bukan sumber yang diminta. Service call bukan master component
2. **Tiga kode dari UDO `MIS_COMPONENTNO`, baris `MIS_COMPONENTNOL`, dan `MIS_DAMAGE`**
   - ✅ Pros: Sesuai master SAP. Sub component mengikuti component induknya
   - ❌ Cons: Form butuh tiga pilihan, dan simpan gagal saat SAP tidak terjangkau

**Decision**: Simpan `component_code`, `sub_component_code`, dan `damage_code` plus nama saat simpan. Pilihan di form diambil lewat Service Layer. `sap_failure_code` tetap ada untuk baris lama dan tidak diisi lagi.

**Rationale**: UDT `@MIS_COMPONENTNO` terbuka sebagai `MIS_COMPONENTNO`. Sub component bukan service sendiri; ada di `MIS_COMPONENTNOLCollection` dengan `U_MIS_CompNoLine`. Damage ada di `MIS_DAMAGE`. Status kosong atau `Y` dipakai. `N` dan baris canceled dilewati.

**Implementation**: `lib/sap-b1/failure-codes.ts`, `GET /api/sap/failure-codes`, form actual, list failure. Nama disalin dari SAP di server saat simpan.

**Review Date**: 2026-12-30

---

## Decision: Maintenance actual register number - 2026-09-30

**Context**: Setiap pelaksanaan perlu nomor yang bisa disebut di lapangan, terpisah dari id internal.

**Options Considered**:

1. **Urut global**
   - ✅ Pros: Satu deret
   - ❌ Cons: Nomor tidak menunjukkan site atau bulan
2. **Urut per site dan bulan tanggal pelaksanaan**
   - ✅ Pros: `PM-021C.2609-0001` langsung terbaca
   - ❌ Cons: Mengubah tanggal setelah simpan tidak boleh mengubah nomor, supaya referensi tetap

**Decision**: `PM-{project_code}.yymm-{seq}`, seq 4 digit per site + `yymm` dari `maintenance_date`. Diberikan sekali saat create.

**Rationale**: Kode project sudah ada di header plan. Bulan diambil dari tanggal pelaksanaan, bukan dari bulan plan, karena actual boleh telat.

**Implementation**: Kolom unik `maintenance_actuals.register_no`. Alokasi di transaksi create, ulang jika bentrok. Baris yang sudah ada diisi urut `created_at`.

**Review Date**: 2026-12-30

---

## Decision: Forecast BA near-term attachment (0–3 months) - 2026-09-22

**Context**: Near-term PCR plans need supporting CBM/CCR evidence before BA submit; far-ahead plans should not block on files.

**Options Considered**:

1. **Separate CBM vs CCR categories in DB**
   - ✅ Pros: Explicit document types
   - ❌ Cons: Extra schema/UI; business only needs “any supporting file”
2. **Single attachment pool ≥1 when monthsDiff ≤ 3**
   - ✅ Pros: Reuses polymorphic Attachment; clear gate
   - ❌ Cons: No typed document enforcement

**Decision**: Option 2 — `AttachmentEntityType.PCR_FORECAST`, one pool, UI guidance only for CBM/CCR.

**Rationale**: Matches FMS/inspection attachment stack; past plans stay required (urgent); only `diff > 3` is free.

**Implementation**: `lib/forecasts/near-term-attachment.ts`; migration `20260922120000_attachment_pcr_forecast_entity`; `submitForecastBa` + `SubmitBaPcrDialog`.

**Review Date**: 2026-12-22

---

### Decision: FMS parity in PCR — 2026-09-17

**Context**: Port Fundamental Maintenance System from arka-fms into arka-pcr-new without breaking PCR.

**Decision**: See [`docs/adr/0001-fms-parity-in-pcr.md`](adr/0001-fms-parity-in-pcr.md) and [`docs/fms-parity-plan.md`](fms-parity-plan.md). Dashboard PCR APIs under `/api/dashboard/pcr/*`; FMS keeps `/api/dashboard/stats|achievement`. Single unit table (`FleetUnitCache`). Attachments on local disk.

**Review Date**: 2026-12-17

---

### Decision: Cannibal BA SLA 5×24h from Plant Submit — 2026-09-15

**Context**: BA kanibal sering mengendap di Request By / Logistic / dokumentasi / approval. Perlu batas waktu, tampilan sisa waktu, dan expire yang memaksa Plant mengajukan BA baru.

**Options Considered**:

1. **Daily digest cron** ke semua pihak yang telat.
   - ✅ Pengingat aktif
   - ❌ Sudah dihapus 2026-08-26 karena spam
2. **Lazy expire + satu email expire ke Plant + countdown UI** (dipilih).
   - ✅ Satu event per BA (`cannibal_expired/{idBa}`)
   - ✅ Sisa waktu tampil di list/detail tanpa config baru
   - ❌ Email tertunda jika tidak ada yang buka list — ditutup tick instrumentation 15 menit

**Decision**: Jam mulai Plant Submit. Stage 1/1/1/2 hari (24h). Overall 5×24h → `EXPIRED` (tidak bisa dilanjutkan). Waiting-on di email = pihak yang stuck. Sisa tahap + sisa pengajuan di UI.

**Implementation**: `ba.approval_submitted_at`, `expired_at`, `expired_from_status`; `lib/cannibal/sla.ts`; `expireOverdueCannibalBas` on list/get + `instrumentation.ts`; template `cannibal_expired`.

**Review Date**: 2026-12-15

---

### Decision: PCR Forecast create/edit as full pages — 2026-09-09

**Context**: Form create/edit forecast di modal terlalu sempit (preview komponen, dual create warranty, banyak field).

**Options Considered**:

1. **Fullscreen dialog**: tetap overlay, layout lebih luas.
2. **Dedicated pages** (seperti Create Cannibal BA).

**Decision**: Halaman `/forecasts/create` dan `/forecasts/[id]/edit`.

**Rationale**: Pola cannibal create sudah ada; deep-link + Back jelas; modal convert/submit BA tetap karena itu aksi konfirmasi singkat.

**Implementation**: `ForecastCreateForm` / `ForecastEditForm`; entry dari list, unit tab, replacement. Confirm create tetap `DeleteConfirmDialog`.

**Review Date**: 2026-12-09

---

### Decision: Location semua PCR Type, Lifetime Mode, Return To, Oldcore Status — grill 2026-09-11

**Context**: User ubah nested Repair. Location hanya Repair, Life Mode punya `RETURN`, close oldcore hanya tanggal+SPB.

**Decision**:
1. **Location** On Site/Out Site = tempat proses, wajib PTA Reman / New / Repair. Warranty skip.
2. Out Site destination: APS (tanpa nama) / Dealer (nama wajib) / **Vendor OEM tanpa nama**.
3. **Lifetime Mode** = Continue Life | Back to Zero. Wajib semua non-warranty. APS Used: Continue Life only. Enum life `RETURN` **dihapus**.
4. **Return To Other Unit = Repair only, donor only.** New/PTA tidak boleh Other Unit. BA Kanibal wajib sebelum Submit BA PCR; **draft cukup**. Convert/WO di unit Other; `id_rep` forecast = kanibal INSTALL. WO project = unit Other (beda project boleh). Convert tetap aturan convert forecast hari ini.
5. Close Normal (termasuk WO tanpa forecast): bukti oldcore **plus** Oldcore Status (80/60/40, klasifikasi saja) **plus** Prediction (Full/Partial/BER; BER boleh close). Warranty close: aturan lama, **tanpa** Status/Prediction.
6. Lifetime Mode berlaku PTA/New/Repair. PTA/New **boleh** Continue Life.
7. Forecast lama `RETURN` di-remap diam ke Continue Life + Return To Original Unit.

**Rationale**: Satu kata satu konsep (`Return` bukan lagi mode life). Location satu makna di semua tipe. OEM bukan dealer. Warranty tetap jalur ringan. Other Unit = Repair + donor only. Convert WO di unit Other. BA Kanibal wajib Submit BA PCR.

**Review Date**: Setelah integrasi kanibal dikunci.

---

### Decision: PCR supply kinds & split approval/close/life profiles — PROPOSED 2026-09-08, Q&A 2026-09-09

**Status**: **IMPLEMENTED (2026-09-15)** for Location / Lifetime / Return To / oldcore class. Capture + submit gate + Edit / Update Tipe PCR + approval `SHORT_TO_PLM` Repair + spawn `compHour` by Lifetime Mode (PTA/New/Repair). Backfill produksi **belum**. Glossary: [`docs/pcr-supply-kinds-glossary.md`](./pcr-supply-kinds-glossary.md).

**Context**: Tiga kategori create non-warranty (PTA Reman / New / Repair), nested Repair, life mode, remarks auto. `is_warranty` tetap jalur terpisah (tombol lama hidup; jangan remap BA warranty ke Repair).

Hari ini `is_warranty` menggabungkan rantai pendek **dan** close tanpa procurement. Repair butuh rantai pendek **tetapi** close sama non-warranty.

**Options Considered** *(tidak berubah)*: A flags; B satu enum; C category + matrix profile.

**Decision (PROPOSED)**: **Option C**. Repair **bukan** `is_warranty`.

**Locked 2026-09-09**:

| Topik | Keputusan stakeholder |
|-------|------------------------|
| Return vs Continue Life | Dua tipe. Mekanik sama. Spawn: **`compHour` tidak di-nol**. |
| APS | Workshop Kariangau. Unit non-APS **boleh** Out Site ke sana. |
| Remark | Semua kategori; kata kunci (termasuk CYLINDER HEAD = Reseal); ganti komponen = **isi ulang**. |
| Backfill | **Bukan** default New massal. Belum submit: validasi + **Edit**. Sudah submit kosong: **tombol update khusus**. Hitung di arka-docker. |
| Close PTA / New / Repair (semua site & life mode) | **Sama** checklist close replacement **non-warranty hari ini** (MR+PR+PO+oldcore; report jika MAJOR). |
| Warranty | Tombol tetap. PTA/New/Repair **hanya non-warranty**. In-flight warranty **jangan** di-remap. |
| PTA vs New close | **Sama.** |

**Recommended fields** (ilustratif — **bukan** schema). Nested Repair null jika category ≠ `REPAIR`. Category null pada forecast warranty.

| Field (usulan) | Values | Rules |
|----------------|--------|--------|
| `pcrSupplyCategory` | `PTA_REMAN` \| `NEW_COMPONENT` \| `REPAIR` | Required **iff** non-warranty create. |
| `approvalProfile` | `FULL_TO_PD` \| `SHORT_TO_PLM` | PTA & New → PD; Repair → PLM. Warranty → PLM tanpa category Repair. |
| `closeProfile` | procurement-non-warranty \| install-report-only | PTA+New+Repair → procurement-non-warranty. Warranty → install-report-only. |
| `repairSite` | `ON_SITE` \| `OUT_SITE` \| ∅ | Hanya `REPAIR`. |
| `repairVendorKind` | `APS` \| `DEALER` \| ∅ | Hanya Out Site. `APS` = workshop Kariangau. |
| `repairDealerName` | string \| ∅ | Required iff Out Site + Dealer. |
| `repairLifeMode` | `RETURN` \| `CONTINUE_LIFE` \| `BACK_TO_ZERO` \| ∅ | Return/Continue: spawn **`compHour` tidak di-nol**. Back to 0: `compHour: 0`. |
| `remark` | string | Keyword default; ganti komponen = isi ulang. Bukan `replacement.remarks`. |
| `is_warranty` | boolean | Jalur lama. **Bukan** Repair. |

**Matrix**:

| Kind | Approval | Close | Life on close |
|------|----------|-------|----------------|
| `NEW_COMPONENT` | `FULL_TO_PD` | non-warranty hari ini | spawn 0 (perilaku sekarang) |
| `PTA_REMAN` | `FULL_TO_PD` | sama New | spawn 0 |
| `REPAIR` | `SHORT_TO_PLM` | sama New | Return/Continue: `compHour` lanjut; Back to 0: `compHour: 0` |
| Warranty | `SHORT_TO_PLM` | tanpa procurement; report MAJOR | tidak diubah Q&A ini |

**Rationale**: Approval, close, dan life-reset tiga sumbu. Category hanya non-warranty.

**Implementation** *(capture 2026-09-09)*: kolom `pcr_forecast.pcr_supply_*`; Zod nested Repair; create non-warranty wajib kategori; `submitForecastBa` + preview menolak kosong; Edit (PENDING/REJECTED); `POST /forecasts/:id/pcr-type` jika BA sudah submit dan kategori null. Remark keyword default di create. Warranty create tidak set category.

**Belum**: recount produksi saat SSH arka-docker nyambung.

**Sisa open**: dealer master; recount produksi saat SSH arka-docker nyambung; keyword `mesin`/`silinder` extra?

**Review Date**: Setelah recount produksi + schema; status PROPOSED sampai coding.
---

## Recent Decisions

### Decision: Client Router basePath strip patch (Next 13.3.2) — 2026-09-02

**Context**: Deploy di subpath `/arka-pcr`. Navbar Link `href=/units` merender `/arka-pcr/units/` (benar), tetapi navigasi client lain yang memasukkan path sudah ber-prefix (atau `callbackUrl` next-auth `/arka-pcr/...`) menghasilkan `/arka-pcr/arka-pcr/...` karena Next 13.3.2 `addBasePath` selalu menambahkan prefix tanpa cek.

**Options Considered**:

1. **Option A**: Audit setiap Link/`router.push` manual
   - ✅ Pros: Tidak ada monkey-patch
   - ❌ Cons: Mudah lolos lagi (next-auth callback, asPath terkontaminasi, MUI)
2. **Option B**: Patch global `Router.push`/`replace` + self-heal address bar
   - ✅ Pros: Menutup semua jalur client; Link juga aman
   - ❌ Cons: Sedikit indirection di bootstrap

**Decision**: Option B — `patchRouterBasePath()` di `_app.js`.

**Implementation**: `src/utils/patch-router-base-path.js`; login juga `toRouterPath(returnUrl || callbackUrl)`.

**Review Date**: 2026-12-01 (atau saat upgrade Next.js yang sudah punya hasBasePath guard)

---

### Decision: Warranty Forecast BA chain PS→PM→PLM — 2026-09-01

**Context**: Komponen masih di bawah policy (`lifePercent < 100`) sering diganti via claim warranty. BA PCR biasa menunggu 6 level sampai Direksi; untuk warranty, approval cukup sampai Plant Manager.

**Options Considered**:

1. **Option A**: Flag `pcr_forecast.is_warranty` + rantai pendek PS → PM → PLM; Fully Approved setelah PLM; BA label “Pergantian Warranty”
   - ✅ Pros: satu entitas forecast, engine approval reuse, permission existing
   - ❌ Cons: dua rantai harus di-resolve di seed/fullyApproved/notify/UI
2. **Option B**: Modul/menu Warranty terpisah + field warranty HM khusus
   - ✅ Pros: isolasi fitur
   - ❌ Cons: duplikasi alur BA/forecast; out of scope v1

**Decision**: Option A.

**Rationale**: Eligibility jelas (under policy); dual button create; print/UI cukup label. Close WO: warranty tanpa MR/PR/PO; normal wajib MR/PR/PO + oldcore; installation report hanya MAJOR (`lib/replacement/close-requirements.ts`, 2026-09-01).

**Implementation**:
- Schema: `PcrForecast.isWarranty` (`is_warranty`)
- Registry: `PCR_FORECAST_WARRANTY_APPROVAL_CHAIN` + `getForecastApprovalChain(isWarranty)`
- Create validates under policy when `isWarranty`; submit BA seeds short chain
- UI: dual create buttons, Warranty chip, timeline/print trim Direksi

**Review Date**: 2026-12-01 (filter monitor Warranty / warrantyHm terpisah)

---

### Decision: BA Kanibal Request By jabatan (form Rev 5) — grilling 2026-08-20

**Context**: Form kertas punya CANNIBAL REQUEST BY (Supt. Production / PJO / GM Operation / GM Plant) lalu TTD REQUEST BY. App baru menaruh REQUEST BY sebagai `statementRequestedBy` dengan label Foreman/Supervisor Plant. `user.sign` sudah tidak ada; jabatan = role RBAC.

**Decision**:
1. Plant Statement dan Logistic Statement tetap **pilih satu** (sudah radio di UI).
2. Request By jabatan **pilih satu**; TTD adalah **user yang memegang jabatan itu**.
3. **PJO = Project Manager** → role `project_manager`.
4. **Supt. Production terpisah** dari `plant_superintendent` (PS approver). Perlu role requester baru, tidak masuk rantai approval.
5. **GM Operation = `operational_gm` (OGM).** Pool user yang sama untuk Request By dan approval.
6. **GM Plant = `plant_manager` (PGM).** Pool user yang sama untuk Request By dan approval.
7. **Creator ≠ Requestor.** Pembuat BA tetap user plant (`createdBy`). Requestor = jabatan terpilih + user jabatan itu pada kolom baru (`cannibal_request_role`, `requested_by`). Jangan reuse `statementRequestedBy`.
8. Role baru **`production_superintendent`**.
9. Setiap requestor terpilih **wajib konfirmasi di sistem** (mirip approval: confirm/reject), bukan hanya tercetak nama.
10. Urutan: **Plant → konfirmasi requestor (`PENDING_REQUESTOR`) → Logistics → Documentation → PS–PD**. Hanya user `requested_by` yang boleh act.
11. **Reject requestor → kembali ke Plant** sebagai acuan **naikkan order P1**. Plant **boleh edit** (plant statement, dll.) dan **submit ulang** BA yang sama. Bukan auto-cancel, bukan arsip-only.
12. **Submit ulang selalu ke `PENDING_REQUESTOR` lagi.** Requestor boleh diganti; konfirmasi lama di-reset.
13. **Symptom dan Failure Cause tidak ditampilkan di UI baru** dan tidak wajib. Kolom tetap untuk data lama.
14. **RESEAL ONLY disembunyikan di form baru.** Baris `ba_status` tidak dihapus (BA lama).

**Implementation**: Done 2026-08-20. Kolom `ba.cannibal_request_role`, `requested_by`, `requested_confirmed_at`, `requested_reject_remark`; `id_caused` nullable. Status `PENDING_REQUESTOR` di antara Plant dan Logistics. Role `production_superintendent` (`cannibals.access` only). Confirm/reject identity-gated ke `requested_by`. Print REQUEST BY memakai requestor, bukan `statementRequestedBy`. Symptom / Failure Cause / RESEAL ONLY disembunyikan di form & print baru. Seed: `npm run rbac:seed`.

**Review Date**: 2026-09-20

---


### Decision: Activity log setara Spatie laravel-activitylog - 2026-08-13

**Context**: Perlu audit trail siapa melakukan apa pada forecast, cannibal, user, dan approval. Spatie `laravel-activitylog` adalah referensi (subject/causer morphs, properties, attribute_changes). Prisma tidak punya Eloquent observers.

**Options Considered**:

1. **Explicit logger di service** (dipilih)
   - ✅ Pola Spatie `activity()->causedBy()->performedOn()->log()`
   - ✅ Fail-soft, tidak mengandalkan magic Prisma middleware
   - ❌ Harus di-hook per aksi (bukan auto semua model)
2. **Prisma `$use` middleware**
   - ✅ Otomatis semua CRUD
   - ❌ Noise (lastLogin, snapshot refresh), sulit filter field, tidak ada description bisnis

**Decision**: Tabel `activity_log` + fluent `activity()` / `logActivity()`. Hook eksplisit di users, forecasts, cannibal (termasuk plant/logistic/execution + handoff), approvals, replacement, SOS, inspection, hour meter, condition recompute, **maintenance plan/actual (FMS)**. Admin page memakai permission `activity-logs.access` (`system.admin` tetap bypass). *Update 2026-10-07: diganti `system.access` + `activity-logs.read`, lihat ADR System menu permissions.*

**Implementation**: `lib/activity-log/*`; `GET /api/admin/activity-logs`; `/admin/activity-logs`; `npm run activitylog:clean`. FMS cuid → `properties.entityId`. Permission di `permission-catalog` + ACL subject `activity-logs`.

**Review Date**: 2026-11-13

---

**Context**: Outbound email for approval workflows, logistics handoff, admin trial. Resend tried first; corporate SMTP preferred for `@arka.co.id`. Cron due/overdue dihapus 2026-08-26 (spam risk broadcast harian).

**Decision**: Nodemailer with generic SMTP env (`SMTP_HOST`, `SMTP_PORT`, etc.), fail-soft delivery, audit in `notification_log`, admin trial at `/admin/email-notifications`. Workflow-only events (no daily digest cron).

**Implementation**: `lib/notifications/mailer.ts`; hooks unchanged in forecast/cannibal services. Admin runtime toggle `MAIL_ENABLED` via `PATCH /api/admin/email-test` + `data/runtime-settings.json` (override env tanpa restart).

**Review Date**: 2026-11-01

---

### Decision: Production deploy ARKA PCR ke Docker Compose Debian (`/home/skyone/stack`) - 2026-07-17

**Context**: Production target adalah server Debian dengan Docker Compose bersama (nginx, mysql, php74/81/82, appnet). ARKA PCR adalah Next.js + Prisma, bukan Laravel PHP.

**Decision**:
1. Deploy sebagai service Node terpisah `arka-pcr` di `apps/app81/arka-pcr` (pola seperti `arka-fms`).
2. Multi-stage Dockerfile: `deps` → `builder` → `tools` (ops) → `runner` (standalone Next.js).
3. DB via hostname `mysql` di `appnet`; Nginx reverse proxy; volume `uploads`.
4. `prisma migrate deploy` di entrypoint; seed/fleet/legacy migration via Compose profile `tools`.
5. Remigrasi data legacy penuh saat cutover (legacy masih write sampai freeze).

**Rationale**: Tidak mengubah PHP stack; selaras infrastruktur existing; image runner ramping; tools image untuk skrip `tsx`.

**Implementation**: `Dockerfile`, `docker/entrypoint.sh`, `deploy/*`, `docs/deployment-docker-debian.md`, `docs/deployment-access-checklist.md`, `output: 'standalone'` di `next.config.js`.

**Review Date**: 2026-10-17

---

### Decision: SAP B1 integration tetap read-only lookup + reliability improvements - 2026-07-16

**Context**: Integrasi SAP B1 (P/N lookup, dokumen WO/MR/PR/PO/MI) sudah live sejak awal Juli 2026 tapi punya risiko operasional: tidak ada monitoring saat SAP down, chain-building WO→MR→PR→PO→MI melakukan banyak GET N+1, tidak ada deteksi selisih status SAP vs PCR, dan session store SAP hanya in-memory per proses.

**Options Considered**:

1. **Session store terpusat (Redis/DB) untuk multi-instance SAP session** — Pros: siap horizontal scale; Cons: kompleksitas + dependency baru, deployment saat ini single Node process (Windows/XAMPP), tidak relevan sekarang.
2. **SAP jadi source-of-truth, PCR menulis balik status** — Pros: selalu sinkron; Cons: risiko tinggi menulis ke sistem produksi pihak lain, di luar scope PCR sebagai monitoring tool.
3. **Tetap read-only lookup, tambah reliability layer (health check, cache, kurangi N+1, job rekonsiliasi read-only, extend field stok)** — Pros: risiko rendah, tidak mengubah kontrak SAP, cepat memberi visibility ke admin; Cons: tidak menghilangkan celah data selama window antar-check.

**Decision**: Pilih opsi 3. SAP B1 tetap read-only lookup. Tambah: (1) health check terjadwal + banner in-app admin, (2) TTL cache 45s untuk dokumen/chain, (3) kurangi N+1 pada chain-building (hoist `getMisForWo`/`getPosForMr` ke level lane/MR), (4) job rekonsiliasi harian read-only (deteksi selisih, tidak menulis ke SAP), (5) extend lookup P/N dengan on-hand qty (`QuantityOnStock`). Session store terpusat (#4 pada rencana awal) **ditunda** — revisit jika deployment jadi multi-instance.

**Rationale**: Semua perbaikan bisa diterapkan tanpa mengubah kontrak/write access ke SAP, cocok dengan skala deployment saat ini (single Node process), dan memberi visibility operasional (admin tahu SAP down / status tidak sinkron) tanpa menambah risiko menulis ke sistem SAP produksi.

**Implementation**: `lib/sap-b1/cache.ts`; refactor `lib/sap-b1/documents-service.ts` (`buildLaneForWo`, `buildPathsForMr`, `getMisForMr`); `scripts/debug-sap-item-stock.ts` (verifikasi field) + `SapB1Material.onHand`. Migration `20260715160000_sap_reliability_logs_and_forecast_rul` (tabel log health/reconcile — UI & script terjadwal dihapus 2026-08-12).

**Review Date**: 2026-10-16

---

### Decision: Cannibal BA — Plant/Logistic justification schema + logistic confirm gate - 2026-06-30

**Context**: Form kertas BERITA ACARA KANIBAL punya section Plant Statement + Logistic Statement (min 1 per kolom) dan tanda tangan Request By / Confirmed By Logistic terpisah dari approval chain PS→OD. Skema legacy `ba_caused` hanya failure taxonomy; tidak ada kolom justification.

**Decision**: Perluas `ba` dengan boolean Plant/Logistic + `statement_requested_by/at` + `statement_confirmed_by/at`. Tambah `kanibal.pair_index` untuk pairing REMOVE/INSTALL. Submit ke approval wajib logistic statement dulu (`cannibals.update.logistic`).

**Rationale**: Form fidelity tanpa mengubah semantik `ba_caused` legacy; konfirmasi logistic = gate operasional sebelum approval manajemen.

**Implementation**: Migration `20260630120000_ba_justification_statement_pairs`, `lib/cannibal/pair-helpers.ts`, `lib/validations/cannibal.ts` (pairs payload), `POST /api/cannibal/[id]/confirm-statement`, UI refactor `CannibalDialog` + detail/print.

**Review Date**: 2026-09-30

---

### Decision: RBAC simplification — 9 job roles + cannibal 5-level approval - 2026-06-22

**Context**: Role teknis (`planner_pf`, `cannibal_l1`, `super_user`, …) dan permission L1/L2/L3 sulit dipahami admin dan tidak selaras jabatan organisasi ARKA.

**Decision**: Ganti seed template menjadi 9 role jabatan. Cannibal BA approval: PS → PM → PLM → OGM → OD (permission `cannibals.approve.*`). Forecast label: PS = Superintendent, FD = Commercial & Treasury Director. Hapus `system.super` dari katalog aktif.

**Rationale**: Satu role = satu jabatan; kode approval cannibal selaras forecast (PS, PM, PLM, OD) + OGM khusus cannibal.

**Implementation**: `lib/rbac/role-templates.ts`, `lib/rbac/permission-catalog.ts`, `lib/cannibal/approval-workflow.ts`, scripts `rbac:migrate-job-roles`, `rbac:migrate-cannibal-approvals`. Legacy roles/permissions soft-deactivated.

**Review Date**: 2026-09-22

---

### Decision: Migrasi otorisasi User — RBAC menggantikan level / sign / pcr_sign / project_code - 2026-06-03

**Context**: Modul Users, Roles, dan Permissions (UI Vuexy + API) sudah ada, tetapi akses operasional PCR masih memakai kolom legacy di tabel `user`. User ingin assignment **roles + project scope** di halaman Users menjadi satu-satunya konfigurasi akses.

**Decision**: Dua dimensi tetap terpisah — **user_projects** untuk scope data, **roles/permissions** untuk aksi & workflow approval. Kolom `level`, `project_code`, `sign`, `pcr_sign` dihapus setelah katalog permission lengkap dan semua check API/UI bermigrasi.

**Rationale**: Permission granular (`forecast.approve.PM`, `cannibal.approve.L2`) memetakan langsung ke workflow existing; role template memudahkan assignment di User tanpa mengisi sign/pcrSign manual.

**Implementation**: Selesai fase 1–4 (2026-06-03). Katalog ~70 permission, role template (admin, super_user, viewer, planner_pf, approver_*, cannibal_l*), migrasi `npm run rbac:migrate`, drop kolom legacy. Detail: `docs/rbac-migration-draft.md` § Implementasi.

**Review Date**: 2026-09-03 (evaluasi fase 5 menu ACL)

---

### Decision: Split `ba_pcr` dari `pcr_forecast` + procurement di `replacement` - 2026-06-19

**Context**: Alur PCR Forecast → BA PCR → Approval → Realisasi mencampur rencana, dokumen BA, dan data eksekusi (PO) dalam satu tabel `pcr_forecast`. `no_ba_pcr` tidak pernah persisten; close forecast dan close WO punya jalur terpisah.

**Decision**:
1. **`pcr_forecast`** — hanya rencana (snapshot, `forecast_status`, `id_rep` nullable, `converted_at`).
2. **`ba_pcr`** — dokumen persetujuan (`no_ba_pcr`, status BA, `submitted_by`).
3. **`pcr_forecast_approval`** — FK ke `id_ba_pcr` (bukan `id_forecast`).
4. **`replacement`** — tambah `mr_no`, `pr_no`, `po_no`, `return_oldcore_date`, `spb_ba_return_oldcore` (additive only).
5. Close forecast normal: **hanya** saat close WO dengan `po_no` terisi pada replacement ter-link.

**Rationale**: Selaras spreadsheet operasional; `id_rep` di forecast bisa terisi sejak planning (history WO) atau saat convert (komponen baru); PO sebagai sumber kebenaran di WO actual.

**Implementation**: Migration `20260619100000_pcr_forecast_ba_pcr_redesign`, `lib/forecasts/service.ts`, `lib/forecasts/ba-pcr-number.ts`, `lib/replacement/service.ts`.

**Review Date**: 2026-12-19

---

### Decision: Role-Based Access Control via Next.js Middleware + ACL - 2026-03-03

**Context**: Perlu membatasi akses user berdasarkan role (ADMIN_HO, ADMIN_SITE, MECHANIC). Halaman User (CRUD) hanya untuk ADMIN_HO. Menggunakan dokumentasi resmi Next.js untuk middleware.

**Options Considered**:

1. **Hanya client-side (AclGuard + CASL)**
   - ✅ Pros: Sudah ada; tidak perlu cookie
   - ❌ Cons: User bisa buka URL /apps/user/list langsung; API tetap harus di-guard
2. **Next.js Middleware + cookie JWT**
   - ✅ Pros: Route dilindungi di Edge sebelum render; sesuai panduan Next.js
   - ❌ Cons: Perlu set cookie pada login dan clear pada logout; JWT harus berisi role (Edge tidak bisa panggil DB)
3. **getServerSideProps per halaman**
   - ✅ Pros: Fleksibel
   - ❌ Cons: Duplikasi; tidak sentral seperti middleware

**Decision**: Next.js Middleware untuk route protection + CASL untuk UI (menu/halaman) + API guard untuk `/api/users`. JWT payload ditambah `role`; cookie `accessToken` (HttpOnly) diset saat login; middleware memverifikasi dengan **jose** (Edge-compatible).

**Rationale**: Middleware memberikan lapisan pertama di Edge; ACL menyembunyikan menu dan redirect ke 401 jika akses halaman tanpa izin; API guard mencegah panggilan langsung ke API users oleh non-ADMIN_HO.

**Implementation**: `src/middleware.js`, `src/configs/acl.js` (cannot user-list untuk ADMIN_SITE/MECHANIC), nav item Users pakai `subject: 'user-list'`, halaman user list pakai `UserList.acl`, login set cookie + JWT role, `POST /api/auth/logout`, API users require ADMIN_HO.

**Review Date**: N/A.

---

### Decision: Production Deployment — Windows + XAMPP, Next.js Self-Hosted - 2026-03-10

**Context**: Aplikasi siap production; server internal Windows dengan XAMPP (IP 192.168.32.37). Perlu panduan sesuai dokumentasi resmi Next.js.

**Decision**: Self-hosting dengan `next build` + `next start` (Node.js). MySQL dari XAMPP; Apache opsional sebagai reverse proxy. Process manager (PM2 atau NSSM) untuk persistensi. Panduan lengkap di `docs/deployment-production.md` mengacu pada [Next.js Production Checklist](https://nextjs.org/docs/app/building-your-application/deploying/production-checklist) dan [Self-Hosting](https://nextjs.org/docs/app/guides/self-hosting).

**Implementation**: Dokumen `docs/deployment-production.md`; referensi di `docs/architecture.md` § Technology Stack.

**Review Date**: N/A.

---

### Decision: Prisma Schema — Attachment Polymorphic & Plan–Actual One-to-One - 2026-02-23

**Context**: Implementasi schema Prisma sesuai `docs/maintenance-monitoring-system.md` §5. Attachment punya `entity_type` (MAINTENANCE_PLAN | MAINTENANCE_ACTUAL) dan `entity_id`; satu plan bisa punya banyak actual (dari sudut plan), tapi desain bilang 1 plan → 0..1 actual.

**Options Considered**:

1. **Relasi eksplisit Attachment → Plan dan Attachment → Actual**
   - ✅ Pros: Query via Prisma include
   - ❌ Cons: Prisma tidak mendukung polymorphic FK ke dua tabel; constraint name bentrok
2. **Attachment tanpa relasi ke Plan/Actual; Plan/Actual tanpa field attachments**
   - ✅ Pros: Sesuai model polymorphic (entity_type + entity_id), query di aplikasi dengan filter
   - ❌ Cons: Tidak bisa `plan.attachments` di Prisma
3. **Satu FK optional (plan_id atau actual_id) di Attachment**
   - ✅ Pros: Relasi Prisma tetap
   - ❌ Cons: Dua kolom nullable, validasi entity_type vs id harus di aplikasi

**Decision**: Attachment tanpa relasi Prisma ke Plan/Actual. Relasi Plan–Actual one-to-one: `maintenance_actuals.plan_id` diberi `@unique` agar satu plan maksimal satu actual.

**Rationale**: Desain dokumen memakai entity_type + entity_id; Prisma tidak mendukung polymorphic relation native. Query attachment pakai `where: { entityType, entityId }` di kode. One-to-one Plan–Actual dipenuhi dengan `planId` @unique.

**Implementation**: `prisma/schema.prisma` — model MaintenancePlan dan MaintenanceActual tidak punya field `attachments`; model Attachment hanya relasi ke User (uploadedBy). MaintenanceActual.planId @unique. Koneksi database via `.env` DATABASE_URL; `prisma db push` dan `npm run db:seed` dijalankan.

**Review Date**: N/A (implementasi desain).

---

### Decision: Gunakan MySQL (Laragon) sebagai DBMS - 2026-02-19

**Context**: Development environment menggunakan Laragon yang sudah menyediakan MySQL. Agar tidak perlu install PostgreSQL terpisah, DBMS diseragamkan ke MySQL.

**Options Considered**:

1. **Tetap PostgreSQL**
   - ✅ Pros: Sesuai design doc awal
   - ❌ Cons: Perlu install/setup PostgreSQL terpisah dari Laragon
2. **Ganti ke MySQL (Laragon)**
   - ✅ Pros: Sudah terinstall, satu stack dengan Laragon, konsisten dengan environment
   - ❌ Cons: Perlu update schema dan dokumentasi

**Decision**: Gunakan MySQL. Prisma provider diubah ke `mysql`, seluruh dokumentasi (architecture, maintenance-monitoring-system, AGENTS, todo) dan .env.example disesuaikan.

**Rationale**: Laragon sudah menyediakan MySQL; mengurangi dependency dan mempermudah development lokal.

**Implementation**: `prisma/schema.prisma` provider = "mysql"; `.env.example` DATABASE_URL format `mysql://root:@localhost:3306/arka_mms`; update docs/\* dan AGENTS.md.

**Review Date**: N/A (keputusan environment).

---

### Decision: Align Documentation with maintenance-monitoring-system.md - 2026-02-19

**Context**: Workspace `arka-mms` berisi dokumentasi yang masih mengacu ke ARKA HERO HRMS. Desain Maintenance Monitoring System ada di `docs/maintenance-monitoring-system.md`. Perlu menyelaraskan seluruh dokumentasi dengan konteks MMS.

**Options Considered**:

1. **Keep ARKA HERO docs, add MMS as secondary**
   - ✅ Pros: Preserves existing content
   - ❌ Cons: Confusing context, wrong project reference
2. **Replace all docs with MMS context**
   - ✅ Pros: Clear single project focus, AI agents get correct context
   - ❌ Cons: Lose ARKA HERO specific details (not relevant for arka-mms)
3. **Update AGENTS.md + key docs to reference maintenance-monitoring-system.md**
   - ✅ Pros: Single source of truth, docs aligned with project folder
   - ❌ Cons: Requires updates across multiple files

**Decision**: Replace/align documentation dengan konteks MMS. AGENTS.md, architecture.md, todo.md, backlog.md, decisions.md diperbarui. maintenance-monitoring-system.md sebagai sumber kebenaran desain.

**Rationale**:

- Folder proyek adalah `arka-mms` (Maintenance Monitoring System)
- maintenance-monitoring-system.md sudah berisi desain lengkap (ERD, flow, API, business rules)
- AI agents dan developer perlu konteks yang konsisten
- Implementasi akan dimulai berdasarkan desain tersebut

**Implementation**:

- AGENTS.md: Tambah section "Project Context" dengan referensi ke maintenance-monitoring-system.md
- docs/architecture.md: Ganti ARKA HERO dengan arsitektur MMS dari design spec
- docs/todo.md: Task implementasi MMS (Next.js, Prisma, dll.)
- docs/backlog.md: Backlog fitur MMS
- docs/decisions.md: Header diperbarui untuk MMS

**Review Date**: 2026-06-01 (revisit when implementation phase begins)

---

## Archived Decisions (ARKA HERO - not applicable to MMS)

### Decision: Remove Unused leave_calculations Table - 2026-01-15

**Context**: The `leave_calculations` table and `LeaveCalculation` model were introduced as future infrastructure for an audit trail of leave entitlement calculations, but no code ever populated or queried this table. All current leave logic relies on `leave_entitlements` + `leave_requests` with runtime calculations in `LeaveEntitlement::getLeaveCalculationDetails()`.

**Options Considered**:

1. **Implement Full Audit Trail Using leave_calculations**
   - ✅ Pros: Strong historical audit trail, point-in-time balance snapshots, better for compliance
   - ❌ Cons: Additional complexity, data duplication, requires service layer and backfill, not currently needed by business
2. **Remove Table and Model as Unused Infrastructure**
   - ✅ Pros: Simpler schema, no dead code, clearer architecture, no maintenance cost for unused components
   - ❌ Cons: Losing prepared path for future audit-trail implementation (would need new migration later)
3. **Keep Table and Model but Still Unused**
   - ✅ Pros: Future option remains open without immediate work
   - ❌ Cons: Technical debt (dead schema + model), confusing for future developers, misleading documentation

**Decision**: Remove unused `leave_calculations` table and `LeaveCalculation` model.

**Rationale**:

- No production code path ever writes to or reads from `leave_calculations` (confirmed via code search and DB count = 0)
- Current leave features (entitlements, requests, reports) work entirely via `leave_entitlements` and `leave_requests`
- Keeping unused schema and model adds cognitive load and can mislead future maintenance
- If a formal audit trail is required in the future, it can be reintroduced with a fresh design aligned to real requirements

**Implementation**:

- Added migration `2026_01_15_120000_drop_leave_calculations_table.php` to drop `leave_calculations` (with down() recreating the latest known structure)
- Deleted `app/Models/LeaveCalculation.php`
- Removed `leaveCalculations()` relationship from `LeaveRequest` model
- Updated `docs/architecture.md` to remove `LeaveCalculation` and `leave_calculations` from the current model/table list

**Review Date**: 2026-12-01 (revisit if audit/compliance requirements around leave balances appear)

### Decision: Leave Entitlement Dual-System Architecture - 2025-09-XX

**Context**: ARKA has two types of projects with different leave management needs:

- Standard projects: Traditional office-based work with DOH-based leave entitlements
- Operational projects: Shift-based work requiring roster management and periodic leave

**Options Considered**:

1. **Single System with Complex Rules**
   - ✅ Pros: Unified codebase, single table structure, easier maintenance
   - ❌ Cons: Complex conditional logic, difficult to understand, prone to bugs
2. **Separate Systems for Each Project Type**
   - ✅ Pros: Clear separation, easier to understand, independent evolution
   - ❌ Cons: Code duplication, separate UIs, harder to maintain consistency
3. **Hybrid System with Project Classification**
   - ✅ Pros: Single codebase with clear business rules, flexible, maintainable
   - ❌ Cons: Requires project classification configuration, some conditional logic

**Decision**: Hybrid System with Project Classification

**Rationale**:

- Projects table includes `leave_type` field ('standard' vs 'periodic')
- Single entitlement generation system that adapts based on project classification
- Group 1 (standard): DOH-based calculations only
- Group 2 (periodic): Hybrid calculation (roster-based periodic + DOH-based standard types)
- Maintains single database schema while supporting different business rules
- Clear documentation in technical flow document

**Implementation**:

- `projects.leave_type` column determines calculation method
- `LeaveEntitlementController::generateProjectEntitlements()` contains business logic
- `docs/LEAVE_ENTITLEMENT_TECHNICAL_FLOW.md` documents the rules
- LSL special rules implemented for Group 2 (requires 10 days periodic leave taken)
- Roster system integrated with `levels` table for pattern configuration

**Review Date**: 2026-06-01 (after 6 months of production use)

---

### Decision: Recruitment Multi-Stage Table Architecture - 2025-08-XX

**Context**: Initial recruitment system used single `recruitment_assessments` and `recruitment_offers` tables. As requirements grew, it became difficult to manage different data structures for each recruitment stage (CV review, psychometric test, theory test, interviews, offering, MCU, hiring).

**Options Considered**:

1. **Single Table with JSON Columns**
   - ✅ Pros: Simple schema, easy to add fields, flexible structure
   - ❌ Cons: No query optimization, difficult validation, poor data integrity, hard to report
2. **Single Table with Many Nullable Columns**
   - ✅ Pros: Relational structure, query optimization possible
   - ❌ Cons: Very wide table, many unused columns per record, confusing schema
3. **Separate Table Per Stage**
   - ✅ Pros: Clear data structure, optimal queries, strong validation, easy to extend
   - ❌ Cons: More migrations, more models, more complexity in code

**Decision**: Separate Table Per Stage

**Rationale**:

- Each recruitment stage has distinct data requirements
- CV Review: result, notes
- Psikotes: provider, result, score, notes
- Theory Test: result, score, notes
- Interview: 3 separate interview records (user, HR, director) with different assessors
- Offering: salary offer, negotiation, acceptance decision
- MCU: provider, result, notes
- Hiring: agreement type, start date, employee creation

**Implementation**:

- Created 7 stage-specific tables: `recruitment_cv_reviews`, `recruitment_psikotes`, `recruitment_tes_teori`, `recruitment_interviews`, `recruitment_offerings`, `recruitment_mcu`, `recruitment_hiring`
- `recruitment_sessions` table tracks current stage and overall status
- `RecruitmentSessionController` manages stage transitions
- Migration 2025_08_07_150012 drops old tables
- Each stage has dedicated update methods in controller

**Review Date**: 2026-03-01

---

### Decision: Centralized Letter Numbering System - 2025-06-XX

**Context**: Multiple document types (Official Travel, Recruitment FPTK, future documents) require sequential letter numbers. Manual assignment was error-prone and caused number conflicts.

**Options Considered**:

1. **Per-Module Letter Numbering**
   - ✅ Pros: Simple per-module implementation, no dependencies
   - ❌ Cons: Duplicate code, inconsistent formats, no centralized tracking
2. **Centralized Service with Database**
   - ✅ Pros: Single source of truth, consistent format, lifecycle tracking, integration ready
   - ❌ Cons: Additional complexity, requires API integration
3. **Manual Assignment Only**
   - ✅ Pros: Simple, no automation needed
   - ❌ Cons: Error-prone, slow, no tracking

**Decision**: Centralized Service with Database

**Rationale**:

- Letter numbers are critical business documents requiring auditability
- Sequential number generation needs to be thread-safe and conflict-free
- Multiple document types will need letter numbers in the future
- Letter number lifecycle (available → reserved → used → cancelled) needed for proper tracking
- API integration allows documents to auto-request numbers upon approval

**Implementation**:

- `letter_categories` table: category configuration (code, format, numbering behavior)
- `letter_subjects` table: subject templates per category
- `letter_numbers` table: letter number records with status tracking
- `LetterNumberApiController`: API endpoints for document integration
- Format: `{sequential}/{category_code}/{subject_code}/{project_code}/{month_roman}/{year}`
- Integration points: `OfficialtravelController`, `RecruitmentRequestController`
- Auto-assignment on approval via API call

**Review Date**: 2026-06-01

---

### Decision: Laravel Sanctum for API Authentication - 2025-03-XX

**Context**: Need to provide RESTful API access for potential mobile app, third-party integrations, and JavaScript SPA features while maintaining session-based authentication for web interface.

**Options Considered**:

1. **Laravel Passport (OAuth2)**
   - ✅ Pros: Full OAuth2 implementation, supports client credentials, industry standard
   - ❌ Cons: Overkill for internal API, complex setup, more overhead
2. **Laravel Sanctum (Token-based)**
   - ✅ Pros: Lightweight, simple token management, works with SPA and mobile, built for Laravel
   - ❌ Cons: No OAuth2 flows, simpler than Passport
3. **JWT (tymon/jwt-auth)**
   - ✅ Pros: Stateless, standard JWT implementation
   - ❌ Cons: Third-party package, more complex to integrate with Laravel ecosystem

**Decision**: Laravel Sanctum

**Rationale**:

- Lightweight solution perfect for first-party API authentication
- Supports both SPA authentication and mobile app tokens
- Easy integration with existing session-based authentication
- Built and maintained by Laravel team
- Sufficient for current and foreseeable future needs
- Simple token management (issue, revoke, expiry)

**Implementation**:

- Installed `laravel/sanctum` package
- API routes protected with `auth:sanctum` middleware
- Authentication endpoints: `/api/v1/auth/login`, `/api/v1/auth/logout`, `/api/v1/auth/user`
- Token stored in `personal_access_tokens` table
- Legacy `/api/*` routes remain unprotected for backward compatibility
- Versioned `/api/v1/*` routes require authentication

**Review Date**: 2027-01-01 (after 2 years of use)

---

### Decision: AdminLTE 3 for UI Framework - 2025-XX-XX

**Context**: Need professional admin dashboard interface with comprehensive UI components, responsive design, and active community support.

**Options Considered**:

1. **Custom Bootstrap 4 Implementation**
   - ✅ Pros: Full control, no third-party dependencies, lightweight
   - ❌ Cons: Time-consuming, need to build all components from scratch, harder to maintain
2. **AdminLTE 3 (Bootstrap 4 based)**
   - ✅ Pros: Comprehensive components, professional design, active community, Laravel integration, pre-built widgets
   - ❌ Cons: Some unused features, specific design constraints
3. **CoreUI**
   - ✅ Pros: Modern design, good documentation
   - ❌ Cons: Less Laravel-focused, smaller community

**Decision**: AdminLTE 3

**Rationale**:

- Most popular admin template for Laravel (large community)
- Comprehensive widget library (cards, tables, forms, charts)
- Bootstrap 4 based (familiar to developers)
- Excellent documentation and examples
- Professional appearance suitable for enterprise HR system
- Active maintenance and regular updates
- Includes Chart.js integration for dashboards
- Pre-built authentication pages

**Implementation**:

- AdminLTE 3 assets in `public/assets/`
- Main layout: `resources/views/layouts/app.blade.php`
- Blade components for common widgets
- Custom CSS in `resources/css/app.css` for ARKA-specific branding
- JavaScript initialization in view files
- Badge color system for recruitment results: success (green), danger (red), warning (yellow), secondary (gray)

**Review Date**: 2026-12-01

---

### Decision: Spatie Laravel Permission for RBAC - 2025-03-XX

**Context**: Need robust role-based access control system to manage permissions for different user types (Administrator, HR Supervisor, HR Manager, Division Manager, Employee).

**Options Considered**:

1. **Custom RBAC Implementation**
   - ✅ Pros: Full control, no dependencies, tailored to needs
   - ❌ Cons: Time-consuming, need to handle all edge cases, maintenance burden
2. **Spatie Laravel Permission**
   - ✅ Pros: Battle-tested, flexible, comprehensive features, active maintenance, Laravel-first
   - ❌ Cons: Learning curve, some features may not be needed
3. **Laravel Built-in Gates & Policies Only**
   - ✅ Pros: Native Laravel, simple for basic needs
   - ❌ Cons: No role management UI, manual permission assignment, lacks advanced features

**Decision**: Spatie Laravel Permission

**Rationale**:

- Industry-standard package for Laravel RBAC
- Supports roles and direct permissions
- Flexible: assign permissions to roles or directly to users
- Middleware support for route protection
- Blade directives for UI permission checks (@role, @can)
- Database-backed (easy to manage via UI)
- Caching support for performance
- Widely used and well-documented

**Implementation**:

- Package: `spatie/laravel-permission: ^6.16`
- Tables: `roles`, `permissions`, `model_has_roles`, `model_has_permissions`, `role_has_permissions`
- Predefined roles: administrator, hr-supervisor, hr-manager, div-manager, user
- Seeders: `RoleAndPermissionSeeder`, `RecruitmentRolePermissionSeeder`
- Controllers: `RoleController`, `PermissionController` for management UI
- Middleware: `role`, `permission` for route protection
- Models: `User` model uses `HasRoles` trait

**Review Date**: 2027-01-01

---

### Decision: Project-Based Leave Type Classification - 2025-09-XX

**Context**: Different projects have different leave management requirements. Need a way to distinguish between standard office work and shift-based operational work.

**Options Considered**:

1. **Hardcoded Project Lists in Code**
   - ✅ Pros: Simple, no database changes needed
   - ❌ Cons: Requires code deployment for changes, not flexible, hard to maintain
2. **Boolean Flag: is_operational**
   - ✅ Pros: Simple database change, clear distinction
   - ❌ Cons: Limited to two types, not extensible if more types needed
3. **Enum Field: leave_type**
   - ✅ Pros: Flexible for future types, clear semantics, database-driven
   - ❌ Cons: Requires migration, need to update existing records

**Decision**: Enum Field: leave_type

**Rationale**:

- Future-proof: can add more leave types if needed (e.g., 'hybrid', 'remote')
- Database-driven: no code deployment needed to classify new projects
- Clear business meaning: 'standard' vs 'periodic'
- Single source of truth in database
- Easy to query and report on

**Implementation**:

- Migration 2025_09_29_093451: added `leave_type` enum to `projects` table
- Values: 'standard' (default), 'periodic'
- Group 1 Projects (standard): 000H, 001H, APS, 021C, 025C
- Group 2 Projects (periodic): 017C, 022C
- Leave entitlement generation logic checks this field
- Documented in `docs/LEAVE_ENTITLEMENT_TECHNICAL_FLOW.md`

**Review Date**: 2026-09-01

---

### Decision: Toast Helper Functions Over Toastr Library - 2025-XX-XX

**Context**: Need consistent notification system across the application. Initially using toastr JavaScript library directly, causing inconsistent styling and implementation.

**Options Considered**:

1. **Direct Toastr JavaScript Library Usage**
   - ✅ Pros: Full control, client-side only
   - ❌ Cons: Inconsistent usage, no server-side validation messages, different styles across modules
2. **SweetAlert2 Only**
   - ✅ Pros: Beautiful modals, comprehensive features
   - ❌ Cons: Overkill for simple notifications, more intrusive
3. **Custom Toast Helper Functions**
   - ✅ Pros: Consistent usage, server-side integration, simple API, unified styling
   - ❌ Cons: Abstraction layer, need to implement helper functions

**Decision**: Custom Toast Helper Functions

**Rationale**:

- Consistent API across all controllers: `toast_success()`, `toast_error()`, `toast_warning()`, `toast_info()`
- Server-side session flash messages automatically displayed
- Single point of configuration for styling
- Easy to switch underlying library if needed
- Forces consistent usage patterns
- Works with both redirect responses and API responses
- English messages for consistency

**Implementation**:

- Helper functions in `app/Helpers/Common.php`
- Functions: `toast_success($message)`, `toast_error($message)`, `toast_warning($message)`, `toast_info($message)`
- Auto-loaded via `composer.json` autoload files
- Controllers return with toast helpers instead of direct toastr
- JavaScript toast display in main layout
- Package: `realrashid/sweet-alert` for underlying functionality

**Review Date**: 2026-06-01

---

### Decision: Postman API MCP for API Documentation - 2025-XX-XX

**Context**: Need to maintain API documentation synchronized with codebase. Manual Postman collection updates are time-consuming and error-prone.

**Options Considered**:

1. **Manual Postman Collection Updates**
   - ✅ Pros: Simple, no automation needed, full control
   - ❌ Cons: Time-consuming, error-prone, often outdated, hard to maintain
2. **Swagger/OpenAPI Specification**
   - ✅ Pros: Industry standard, auto-documentation, interactive UI
   - ❌ Cons: Requires extensive annotations, Laravel integration not perfect, learning curve
3. **Postman API MCP Integration**
   - ✅ Pros: Automated sync, maintains Postman format, programmatic access, folder organization
   - ❌ Cons: Requires MCP setup, depends on Postman API

**Decision**: Postman API MCP Integration

**Rationale**:

- Automated sync of API routes to Postman collection
- Maintains familiar Postman interface for testing
- Programmatic collection updates via MCP tools
- Organized folder structure matching Laravel route groups
- Environment variables for BASE_URL and TOKEN
- Can generate collections from OpenAPI specs
- Supports mock server creation for testing
- Team already uses Postman, no new tool to learn

**Implementation**:

- MCP server: `postman-api-mcp`
- Collection name: "ARKA HERO - API"
- Workspace-scoped collection management
- Folder organization:
  - Authentication
  - Departments, Employees, Official Travels
  - Leave Management, Recruitment
  - Master Data, Dashboard, Letter Numbers
- Variables: `BASE_URL`, `TOKEN`
- Rules documented in `.cursor/rules/postman-api.mdc`
- Standard workflow: get workspace → get collection → update/create requests → sync

**Review Date**: 2026-06-01

---

---

## Decision: Cannibal PLM → PGM and OGM before PGM — 2026-08-06

**Context**: Cannibal memakai kode PLM (Plant Manager) lalu OGM. Business meminta label **Plant General Manager (PGM)** dan urutan **OGM dulu, baru PGM**.

**Decision**:
- Rename level cannibal `PLM` → `PGM` (label Plant General Manager)
- Urutan: PS → PM → **OGM → PGM** → OD → PD
- BA PCR tetap `PLM` = Plant Manager (tidak diubah)

**Implementation**: `lib/approval/registry.ts`; print box; role `plant_manager` → `cannibals.approve.PGM`; migrasi `scripts/approval/migrate-cannibal-plm-to-pgm.ts`; legacy permission `cannibals.approve.PLM` di-deactivate.

**Review Date**: 2026-11-06

---

## Decision: Cannibal Approval Adds President Director (PD) — 2026-08-06

**Context**: Cannibal BA sebelumnya berakhir di Operational Director (OD). Business meminta Presiden Direktur ikut menandatangani.

**Decision**: Tambah level `PD` setelah `OD` di `CANNIBAL_BA_APPROVAL_CHAIN` (`lib/approval/registry.ts`). Role template `president_director` mendapat `cannibals.approve.PD`.

**Implementation**:
- Registry: PS → PM → PLM → OGM → OD → **PD**
- Print BA: kotak ACKNOWLEDGE BY menambah PRESIDENT DIRECTOR
- BA in-flight: backfill `npx tsx scripts/approval/backfill-approval-level.ts --chain=CANNIBAL --level=PD`
- Permission: `npm run rbac:seed` (katalog generate dari registry)

**Review Date**: 2026-11-06

---

## Decision: Centralized Approval Level Registry — 2026-07-06

**Context**: Level approval BA PCR (6 level) dan Cannibal (5 level) tersebar di banyak file (workflow server/client, RBAC, ACL, dashboard, seed). Menambah level baru berisiko inkonsistensi.

**Options Considered**:

1. **Biarkan duplikasi + dokumentasi manual**
   - ✅ Pros: tidak ada refactor
   - ❌ Cons: mudah lupa update salah satu file

2. **Registry terpusat + workflow engine generik**
   - ✅ Pros: satu sumber kebenaran; workflow revoke/revisi otomatis mengikuti urutan; permission RBAC di-generate
   - ❌ Cons: refactor awal

**Decision**: Registry terpusat di `lib/approval/registry.ts` dengan engine generik `lib/approval/workflow-engine.ts`.

**Rationale**: Penambahan level baru cukup edit registry + seed permission + backfill DB; UI timeline, queue, dan validasi server mengikuti otomatis.

**Implementation**:

- `lib/approval/registry.ts` — definisi chain `PCR_FORECAST` dan `CANNIBAL`
- `lib/approval/workflow-engine.ts` — logika sequential approval (pending, revise, revoke)
- `lib/approval/instances.ts` — engine siap pakai per dokumen
- `src/utils/approval-registry.js` — re-export untuk client
- `scripts/approval/backfill-approval-level.ts` — backfill baris approval in-flight
- Permission catalog memakai `buildApprovePermissionDefs()`

**Cara menambah level baru**:

1. Tambah entry di `lib/approval/registry.ts` (kode max 5 karakter)
2. Jalankan seed/migrate permission RBAC
3. Assign permission ke role yang relevan
4. Backfill: `npx tsx scripts/approval/backfill-approval-level.ts --chain=... --level=...`
5. (PCR) Tambah `waitStageLabel` jika perlu filter queue; perbarui template print jika ada kotak tanda tangan per level

**Review Date**: 2026-10-06

---

## Future Decisions to Document

- Testing strategy (when implemented)
- CI/CD pipeline (when implemented)
- Production deployment strategy
- Backup and disaster recovery plan
- Performance optimization strategies
- Mobile app architecture (if developed)
- Third-party integration patterns

---

**Next Review**: Review all decisions quarterly to ensure they remain valid and update as needed.
