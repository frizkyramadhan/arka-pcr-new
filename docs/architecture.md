Purpose: Technical reference for ARKA MMS (Maintenance Monitoring System)
Last Updated: 2026-06-02

## Architecture Documentation Guidelines

### Document Purpose

This document describes the CURRENT WORKING STATE of the application architecture. It serves as:

- Technical reference for understanding how the system currently works
- Onboarding guide for new developers
- Design pattern documentation for consistent development
- Schema and data flow documentation reflecting actual implementation

### What TO Include

- **Current Technology Stack**: Technologies actually in use
- **Working Components**: Components that are implemented and functional
- **File and Function Descriptions**: Short descriptions of ALL the files and functions in the codebase
- **Actual Database Schema**: Tables, fields, and relationships as they exist
- **Implemented Data Flows**: How data actually moves through the system
- **Working API Endpoints**: Routes that are active and functional
- **Deployment Patterns**: How the system is actually deployed
- **Security Measures**: Security implementations that are active

### What NOT to Include

- **Issues or Bugs**: These belong in `MEMORY.md` with technical debt entries
- **Limitations or Problems**: Document what IS working, not what isn't
- **Future Plans**: Enhancement ideas belong in `backlog.md`
- **Deprecated Features**: Remove outdated information rather than marking as deprecated
- **Wishlist Items**: Planned features that aren't implemented yet

### Update Guidelines

- **Reflect Reality**: Always document the actual current state, not intended state
- **Schema Notes**: When database schema has unused fields, note them factually
- **Cross-Reference**: Link to other docs when appropriate, but don't duplicate content

### For AI Coding Agents

- **Investigate Before Updating**: Use codebase search to verify current implementation
- **Move Issues to Memory**: If you discover problems, document them in `MEMORY.md`
- **Factual Documentation**: Describe what exists, not what should exist

---

# ARKA MMS - Maintenance Monitoring System Architecture

> **Sumber desain lengkap**: `docs/maintenance-monitoring-system.md` — Referensi utama untuk domain, model data, business rules, dan alur proses.
>
> **User Manual (pengguna akhir)**: [`docs/user-manual/ARKA-PCR-User-Manual.md`](user-manual/ARKA-PCR-User-Manual.md) — panduan operasional ARKA PCR (Bahasa Indonesia) beserta screenshot di `docs/user-manual/images/`.
>
> **User Manual Maintenance**: [`docs/user-manual/maintenance/ARKA-PCR-Maintenance-User-Manual.md`](user-manual/maintenance/ARKA-PCR-Maintenance-User-Manual.md) — Type, Plan, Actual, Failure, dan Maintenance Control (8 Okt 2026). Screenshot di `docs/user-manual/maintenance/images/`.

## Project Overview

**ARKA MMS** adalah sistem monitoring maintenance fundamental unit alat berat pertambangan secara terpusat, terstruktur, dan dapat diaudit.

### Tujuan Sistem

- Perencanaan maintenance (HO)
- Pelaporan actual maintenance (Site)
- Monitoring compliance
- Penyimpanan dokumen maintenance
- Reporting bulanan dan tahunan

### Jenis Maintenance

Inspection, Washing, Greasing, Track Cleaning, PPU/CTS

## Technology Stack

### Frontend + Backend

- **Framework**: Next.js (App Router, Fullstack)

### Database

- **Database**: MySQL (Laragon), database `arka_mms`
- **ORM**: Prisma — schema di `prisma/schema.prisma`, terhubung via `DATABASE_URL` di `.env`
- **Status**: Schema diterapkan (`prisma db push`), seed `maintenance_types` (5 jenis) sudah dijalankan. Attachment dipodel polymorphic (`entity_type` + `entity_id`), tanpa relasi Prisma ke Plan/Actual; query di aplikasi pakai filter. Relasi Plan–Actual one-to-one: `maintenance_actuals.plan_id` @unique.

### Storage Dokumen

- **Storage**: Local disk via `UPLOAD_DIR` (replacement reports + FMS attachments under `{UPLOAD_DIR}/attachments`). MinIO mentioned historically but not implemented for uploads.

### Optional Infrastructure

- **Redis**: Cache / queue (belum dipakai untuk email)
- **Worker Node**: Cron job & scheduler (OS cron / Task Scheduler — script `tsx`)
- **Email**: Nodemailer SMTP (`lib/notifications/*`) — approval, cannibal handoff/requestor, cannibal expired SLA, admin trial
- **Deployment**: Docker Compose (Debian production stack `/home/skyone/stack`)

### Production Deployment (Docker Compose — Debian)

- **Target**: Server Debian + Docker Engine + Docker Compose (`/home/skyone/stack`).
- **Aplikasi**: Next.js container sendiri (`arka-pcr`), **bukan** PHP-FPM. Pola sama dengan Next.js lain (mis. `apps/app81/arka-fms`).
- **DB**: hostname service `mysql` di network `appnet` — `DATABASE_URL=mysql://…@mysql:3306/arka_pcr_new`.
- **Proxy**: Nginx `conf.d/arka-pcr.conf` → `arka-pcr:3000`.
- **Artefak**: `Dockerfile`, `docker/entrypoint.sh`, `deploy/*`, panduan `docs/deployment-docker-debian.md`, checklist akses `docs/deployment-access-checklist.md`.
- **Legacy note**: panduan Windows/XAMPP digantikan oleh Docker Debian di atas (Laragon tetap untuk development lokal).

### Production Deployment (Windows + XAMPP) — legacy / local only

- **Target**: Workstation Windows, XAMPP (MySQL), IP internal (mis. 192.168.32.37) — **development**, bukan target production stack Docker.
- **Aplikasi**: Next.js dijalankan dengan `next start` (Node.js).
- Merujuk pada [Next.js Production Checklist](https://nextjs.org/docs/app/building-your-application/deploying/production-checklist) dan [Self-Hosting](https://nextjs.org/docs/app/guides/self-hosting).

## Role Pengguna

Template role (`lib/rbac/role-templates.ts`, disinkron ke DB oleh `npm run rbac:seed`). Pemetaan FMS mengikuti spec bagian 2:

| Spec bagian 2 | Role template | FMS data | Dashboard maintenance |
| ------------- | ------------- | -------- | --------------------- |
| Management | `operational_director`, `operational_gm`, `commercial_treasury_director`, `president_director` | — | `maintenance-dashboard.read` (lihat, semua site via 000H) |
| Plant / Maintenance Manager | `plant_manager`, `project_manager` | read type/plan/actual | read + `.drilldown` + `.export` |
| Supervisor / Foreman | `plant_foreman` | read + ubah/hapus tanggal plan yang sudah ada (`maintenance-plan.update`, plus pending reason) + create/update actual. Tidak bisa menambah tanggal | read + drilldown + export |
| Planner / Admin | `planner`, `plant_superintendent` | CRUD type/plan/actual. Excel import/export plan dan actual+temuan hanya di `planner` (`exports.maintenance_plans`, `imports.maintenance_plans`, `exports.maintenance_actuals`, `imports.maintenance_actuals`); `plant_superintendent` tidak memegang keempat kode itu. `exports.maintenance` dihapus | read + drilldown + export |
| IT / System Admin | `administrator` | semua (`system.admin`) | semua |

**Breakdown (DMBD)** ikut bundle FMS: `breakdown.read` di `FMS_READ_CODES`; `breakdown.create` / `.update` / `.delete` di supervisor + planner/PS. **SAP Employees** masuk `SYSTEM_MENU_PERMISSION_CODES` (template `administrator`).

Production juga punya role custom di luar template (`system_admin`, `auditor`, `procurement`). Untuk permission fitur baru di production, pakai **`npm run rbac:sync-features`** (additive) — jangan `rbac:seed` penuh kecuali memang ingin reset seluruh permission role template.

**Menu System**: grup menu butuh `system.access`; tiap halaman butuh `system.access` **dan** permission fiturnya (route guard `allOf`, API `requireSystemPermissionOrForbidden` di `lib/utils/api-auth.ts`):

| Halaman | Permission |
| ------- | ---------- |
| Users | `users.read` / `.create` / `.update` / `.delete` |
| Roles | `roles.read` / `.create` / `.update` / `.delete` |
| Permissions | `permissions.read` / `.create` / `.update` / `.delete` |
| Email Notifications | `email-notifications.read` (status + preview) / `.send` (trial) / `.update` (toggle MAIL_ENABLED) |
| KPI Targets | `kpi-target.read` / `.create` / `.update` / `.delete` |
| API Tokens | `api-tokens.read` / `.create` / `.revoke` |
| SAP Employees | `sap-employees.read` / `.create` / `.update` (EmployeesInfo; deactivate = status D; Position filter) |
| Activity Logs | `activity-logs.read` |

`GET /api/roles` juga menerima `users.read` / `permissions.read` (pilihan role di halaman Users/Permissions); `GET /api/permissions` juga menerima `roles.read`. `system.admin` tetap bypass semua cek.

## Authentication & Access Control

- **Auth flow**: Login (`POST /api/auth/login`) → JWT (payload: `id`, `role`) → disimpan di `localStorage`/`sessionStorage` dan cookie `accessToken` (HttpOnly) untuk middleware. Cookie di production default pakai **Secure** (hanya HTTPS); deployment HTTP (mis. Docker tanpa TLS) wajib set env **`JWT_COOKIE_SECURE=false`** agar middleware dapat membaca cookie (hindari redirect loop login).
- **Next.js Middleware** (`src/middleware.js`): Berjalan di Edge sebelum route; memverifikasi cookie `accessToken` dengan **jose**; route `/apps/*` dan `/dashboards/*` dilindungi; `/apps/user/*` hanya untuk role **ADMIN_HO**; tidak ada token/token invalid → redirect `/login`; token valid tapi role tidak sesuai → redirect `/401`. Proteksi berbasis **role** (bukan permission DB) karena middleware Edge tidak mengakses DB. Ref: [Next.js Middleware](https://nextjs.org/docs/advanced-features/middleware).
- **Role & Permission (Spatie-like)**:
  - **Tabel**: `permissions` (id, name e.g. `plan.create`, `user.manage`), `roles` (id, name: ADMIN_HO/ADMIN_SITE/MECHANIC), `role_permissions`, `user_roles`. User bisa punya banyak role lewat `user_roles`; saat ini disinkron dengan `users.role` (satu role per user).
  - **Lib** (`src/lib/permissions.js`): `getPermissionsForUser(userId)` — load permission names dari DB; `buildAbilityFromPermissions(permissions)` — build CASL Ability; `getAbilityForUser(userId, roleLegacy)` — untuk pengecekan server-side (API).
  - **Auth response**: `GET /api/auth/me` dan response login mengembalikan `userData.permissions` (array string) agar client bisa build ability tanpa request tambahan.
- **ACL (CASL)** (`src/configs/acl.js`): `buildAbilityFor(user, subject)` — jika `user.permissions` ada, build dari permissions (DB); else fallback rules berdasarkan `user.role`. Halaman dan menu di-filter oleh `AclGuard` dan `CanViewNavLink`; subject `user-list` hanya boleh `manage`/`read` oleh yang punya permission (ADMIN_HO).
- **API guard**: `GET/POST /api/users` dan `GET/PATCH/DELETE /api/users/[id]` memeriksa `Authorization: Bearer <token>` dan mengembalikan 403 jika `payload.role !== 'ADMIN_HO'`. Untuk pengecekan granular bisa pakai `getAbilityForUser(decoded.id, decoded.role)` lalu `ability.can('manage', 'user-list')`.
- **Logout**: `POST /api/auth/logout` menghapus cookie; client membersihkan storage dan redirect ke `/login`.

## Core Domain Models

- **SOS / Inspection WO** — `sos.wo_no` dan `inspection.wo_no` VARCHAR(30) nullable. Form memakai `SapDocumentPicker`; nomor yang diketik ikut tersimpan saat Save. List/report membuka detail WO lewat `SapDocumentBadge`. Tidak membuat atau mengubah WO di SAP. Filter **WO No.** ada di `/sos`, `/inspections`, Reports SOS/Inspection, dan halaman unit; query `woNo` memakai `contains` setelah digit dinormalisasi.
- **SOS / Inspection table** — List operasional dan Reports memakai MUI `DataGrid` seperti Forecast/Breakdown: grid selebar card, scroll horizontal di `virtualScroller`, pagination tetap di lebar card.
- **SOS / Inspection edit** — Dialog Edit SOS dan drawer Edit Inspection menampilkan **Unit No** sebagai dropdown yang bisa diganti, termasuk dari halaman unit. Jika model unit baru berbeda, Component dikosongkan sampai dipilih ulang. Add tetap memilih unit di dropdown bila filter unit kosong.
- **SOS / Inspection Excel** — Export (`/api/exports/sos`, `/api/exports/inspections`) menulis kolom yang bisa di-import kembali: Unit No, Component, tanggal tampilan `11 Jan 2025`, eval/rating, dan WO. Kolom `id_mod` tidak ikut diekspor. Import `POST /api/imports/sos` dan `POST /api/imports/inspections` mencocokkan komponen dari nama `Component` pada model unit; file lama yang masih punya `id_mod` tetap diterima. Tanggal: Date/serial Excel, ISO, `dd/mm/yyyy`, `dd-mm-yyyy`, `dd.mm.yyyy`, dan nama bulan EN/ID. Tanggal ambigu memakai dd/mm/yyyy. Duplikat dicek dari beberapa kolom: SOS unit+komponen+tanggal+lab no; Inspection unit+komponen+type+tanggal. Baris duplikat tidak dilewati begitu saja: kolom yang terisi di file ditulis ke record yang sudah ada, termasuk Evaluation Code, lab, dan WO. Sel kosong tidak menghapus nilai lama. Form Add/Edit SOS menampilkan Evaluation Code sebagai **Select Code** sampai user memilih; nilai awal tidak lagi otomatis `A`. Jika import punya error, dialog hasil menampilkan setiap baris gagal lengkap: nomor baris, Unit No, Component, Lab No/Type, kolom, nilai, dan pesan. Tombol Import ada di `/sos`, `/inspections`, dan halaman unit.
- **SOS eval di tab unit** — kolom Eval memakai `sos.eval_code` sample terakhir per komponen (`getUnitPcrSummary` + `displaySosEvalCode`). Label `Normal` / `Attention` / `Urgent` tampil utuh, termasuk sisa import yang terpotong 5 karakter (`Norma`, `Atten`, `Urgen` — `Atten` tidak lagi jadi `A`). Export Excel SOS (`/api/exports/sos` dan `/api/exports/sos/[fleetId]`) menulis label yang sama lewat `displaySosEvalCode`. Recompute menulis kode kanonik ke `condition.sos_rating` VARCHAR(25). Snapshot forecast tetap memetakan label panjang ke satu huruf (`rating_sos` VARCHAR(1)) lewat `toSingleLetterSosRating`.

Lihat `docs/maintenance-monitoring-system.md` §5 untuk ERD lengkap. Ringkasan:

- **units** — Cache dari API eksternal (id, code, model, project_id, project_name)
- **maintenance_types** — Inspection, Washing, Greasing, dll.
- **users** — username (unique), name, email (opsional), role (enum), project_scope; relasi `user_roles` → roles
- **permissions** — name (e.g. plan.create, user.manage); **roles** — name (ADMIN_HO, ADMIN_SITE, MECHANIC); **role_permissions**, **user_roles** — many-to-many
- **maintenance_plans** — header bulan: site + tahun + bulan + program, unik pada keempatnya. `sum_plan` adalah jumlah detail, atau kuota lama bila belum ada detail.
- **maintenance_plan_details** — satu centang: unit + `plan_date` pada header itu. Grid di `/maintenance-plans/add` dan `/edit` (`POST /api/maintenance-plans/schedule`). Tanggal baru butuh `maintenance-plan.create`. Mengubah atau menghapus tanggal yang sudah ada butuh `maintenance-plan.update`; tanpa itu centang tersimpan terkunci di grid dan API menolak. Import Excel hanya menambah tanggal, tidak menghapus yang sudah ada. Export dan import memakai kolom yang sama: Project, Year, Month, Unit, Plan Date, Maintenance Type. Kolom Month di Excel adalah nama penuh (`January`–`December`).
- **List FMS** — `GET /api/maintenance-plans`, `GET /api/maintenance-actuals`, dan `GET /api/maintenance-failures/list` memakai `resolveProjectIdFilter` (scope `projectCodes` sesi; `000H` dan `system.admin` melihat semua site). Filter project di UI yang di luar scope menghasilkan daftar kosong, bukan data site lain. Grid list (`TableServerSide` `serverPagination`, sama seperti Hour Meters) mengirim `page`, `pageSize`, `column`, dan `sort`; API menjawab `{ total, data }` dengan `skip`/`take`. Tanpa `page` (export `export=1`, sheet, tab unit) daftar tetap utuh.
- **Export list plan** — `handleExport` di `/maintenance-plans` meminta `GET /api/maintenance-plans?details=1&export=1` dengan filter project, year, month, dan maintenance type yang sedang tampil (`planListRequestParams` / `planExportRows`). Tombol dan query `export=1` butuh `exports.maintenance_plans` (list biasa tetap `maintenance-plan.read`; `details=1` tanpa `export=1` tetap untuk grid jadwal dan form). Baris Excel diambil dari `maintenancePlans` (where yang sama dengan grid, plus scope sesi), bukan `allData`. `allData` hanya di-scope site dan mengabaikan year/month/type. Import `POST /api/maintenance-plans/import` butuh `imports.maintenance_plans`, bukan `maintenance-plan.create`.
- **Import guide** — tombol import di plan dan actual membuka `ImportGuideDialog` (`src/views/apps/maintenance-import/ImportGuideDialog.js`, `kind` `plan` | `actual`): alur, tabel kolom (Wajib / Wajib (actual baru) / Wajib bila ada temuan / Opsional / Diabaikan), catatan. Input file `.xlsx` ada di tombol **Pilih File** dialog; `onFileChange` memanggil `handleImport` halaman yang sama seperti sebelumnya.
- **Export/import actual + failure** — toolbar hanya di `/maintenance-actuals/list`; halaman `/maintenance-failures` tidak punya tombol export/import (dihapus 2026-10-13). `GET /api/maintenance-failures/sheet` masih ada tetapi tidak dipanggil UI. Satu sheet, kolom yang sama (`lib/fms/maintenance-actual-sheet.ts`). Enam kolom pertama sama dengan Excel plan (Project, Year, Month, Unit, Plan Date, Maintenance Type); Month nama penuh. Export actual juga memuat baris plan yang belum punya actual (Register No dan Hour Meter kosong); rentang tanggal untuk baris itu memakai plan date. Import melewati baris yang hanya salinan plan. Register No kosong digenerate `PM-{project}.{yymm}-{seq}` dari tanggal pelaksanaan. Hour Meter boleh kosong. Kolom `Created By` (actual) dan `Finding Created By` (temuan) hanya informasi; header lama `Actual PIC` / `Failure PIC` masih terbaca, tetapi import selalu mengisi PIC actual dan temuan baru dengan user yang mengimpor. Tombol export dan `GET /api/maintenance-actuals/sheet` serta `GET /api/maintenance-failures/sheet` butuh `exports.maintenance_actuals`. Export actual memakai filter list actual (project, type, unit, tanggal pelaksanaan); export failure memakai filter list failure. Keduanya tetap di dalam scope site. File kosong mengunduh template. Tombol import dan `POST /api/maintenance-actuals/import` butuh `imports.maintenance_actuals` (bukan `maintenance-actual.create`): menambah actual baru pada plan date yang belum punya actual, dan menambah temuan yang belum ada. Baris yang sudah ada tidak diubah dan tidak dihapus. Beberapa baris temuan dengan unit + program + plan date yang sama menjadi satu actual. Import juga menerima header `Unit No`, `Type`, `Date`, `Actual Date`, dan `HM`. Satu kolom tanggal mengisi Plan Date bila kolom itu kosong. Kesalahan yang sama di setiap baris diringkas jadi satu pesan. Keempat kode hanya pada template `planner`. `rbac:seed` production tidak dijalankan untuk perubahan ini.
- **maintenance_actuals** — `register_no` (`PM-{project}.{yymm}-{seq}`, contoh `PM-021C.2609-0001`, unik, diisi sekali dari tanggal pelaksanaan). `hour_meter` boleh null (migrasi `20261012140000`). Form add menampilkan pratinjau nomor itu; nomor tersimpan saat create yang berlaku. Kartu Maintenance Plan di add/edit punya filter Unit sebelum Search Plan. Daftar unit itu hanya unit fleet dari project yang sedang dipilih. Header plan, `maintenance_plan_detail_id` (null pada kuota lama), unit, `maintenance_date`, hour_meter. Satu actual per plan date. `status` (default CLOSED; edit boleh CANCELLED), `qc_status` (PASS/FAIL/NA/null), `pic_user_id` (FK user; form add/edit menampilkannya sebagai **Created By** read-only dan saat add mengisinya dengan user login; edit tidak mengubahnya. Excel menulisnya di kolom `Created By`; import mengisi user yang mengimpor, bukan isi kolom), `closed_at`, `updated_at` (migrasi `20261005100000`). Halaman detail `/maintenance-actuals/view/[id]` punya tombol **Cancel** (status bukan CANCELLED) dan **Closed** (status bukan CLOSED) dengan dialog konfirmasi; keduanya `PATCH /api/maintenance-actuals/[id]` dengan `{ status }` saja (butuh `maintenance-actual.update`), lalu memuat ulang detail. `updateMaintenanceActual` mengisi `closed_at` saat CLOSED dan mengosongkannya saat CANCELLED. **Delete** (`deleteMaintenanceActual`) dalam satu transaksi menghapus foto actual (`attachments` `MAINTENANCE_ACTUAL`), semua temuan dengan `maintenance_actual_id` itu beserta fotonya (`MAINTENANCE_FAILURE`), lalu actual; file foto dihapus dari disk setelah commit. Follow temuan dari actual lain yang menunjuk actual ini ikut hilang lewat cascade, temuannya tetap. Daftar actual membuka `DeleteMaintenanceActualDialog`, yang memanggil `GET /api/maintenance-actuals/[id]/delete-impact` (butuh `maintenance-actual.delete`) untuk jumlah temuan dan foto sebelum `DELETE`.
- **maintenance_failures** — satu defect per baris. `occurred_at` adalah finding date, terpisah dari `created_at`. `maintenance_failure_follows` bertambah satu tiap actual berikutnya selama `closure_date` kosong. Frequency = 1 + jumlah follow. Kode failure disalin dari SAP saat simpan: component `MIS_COMPONENTNO`, sub component baris `MIS_COMPONENTNOLCollection`, damage `MIS_DAMAGE` (`GET /api/sap/failure-codes`). Foto: `attachments` entity `MAINTENANCE_FAILURE`. `pic_user_id` (FK user, SET NULL) tampil sebagai **Created By** read-only di kartu temuan form actual; temuan baru diisi user login, temuan lama mempertahankan nilai tersimpan; disimpan lewat `syncActualFailures` (`POST /api/maintenance-failures`).
- **breakdowns** / **breakdown_activities** — satu episode downtime per baris. Untuk sementara input hanya lokal: `work_order`, `sap_service_call_id`, dan `sap_activity_code` null sampai sinkronisasi SAP diaktifkan. Saat sinkronisasi hidup, `U_MIS_WODate` memakai tanggal `created_at`, start work memakai BD date, end work memakai finish, series dicari sebagai `{tahun}-{nomor site}`, dengan tahun dari `SAP_B1_SERVICE_CALL_SERIES_YEAR` (2024 selama company DB masih SBO_AAP) atau tahun dokumen bila env itu kosong, dan serial number diisi dari ARKFleet `equipments.serial_no`. `AssigneeCode` memakai internal key user SAP di branch project dengan department Plant. `U_MIS_LastOpUse` memakai NIK employee Production yang aktif dan bukan mekanik. `U_MIS_Mech1` memakai NIK mekanik Plant yang aktif. Branch employee dan user dicocokkan lewat nama branch yang sama dengan kode project. Satu unit hanya boleh punya satu baris dengan `finished_at` null (dicek di aplikasi). Tombol Refresh WO menarik data SAP dan menimpa baris lokal, termasuk activity, finish date, time, dan resolution bila WO ditutup. Membuka halaman tidak menarik SAP. Remark tidak ikut. Edit BD yang sudah punya service call memakai langkah Update SAP WO dan Save selalu PATCH WO yang sama. Simpan form tetap menulis ke SAP. Add/edit/delete activity pada service call yang ada ikut menulis ke SAP. Close dari aplikasi mengirim finish date, time, dan resolution. `started_at` adalah start date dan BD date. `resolution` (varchar 254) diisi saat close dan disimpan lokal. Tombol Close di detail tidak aktif bila `work_order` kosong. Filter list: BD date dan finish date (dari–sampai, hari kalender lokal) serta description pada problem. Activity menyimpan kode `MIS_ACTIVITY`, posisi BD/OP/SB/AJ, dan waktu kerja. Activity SAP masuk ke tab Activities service call lewat `ServiceCallActivities`; Service Layer mengabaikan `ParentObjectId` pada POST activity. Menu sendiri **Breakdowns** (kanan Units): List `/breakdowns`, Add `/breakdowns/add`, edit `/breakdowns/edit/[id]`. List memakai kolom laporan harian: Project, TYPE, UNIT, HM, WO, OPERATOR, MECHANIC, STATUS WO, STATUS UNIT, BD CODE, DESCRIPTION, BD DATE, FINISH DATE, DOWN TIME (Hrs), Component Code, REMARK. OPERATOR dan MECHANIC menampilkan NIK beserta nama employee bila nama tersimpan hanya berupa NIK. BD DATE ditampilkan lengkap dengan jamnya. Detail `/breakdowns/view/[id]` menampilkan data yang sama sebagai kartu: status, HM, downtime, BD date, finish, lalu kartu unit di kiri dan description di kanan. Activity berurutan; yang masih terbuka bisa diubah lewat modal dan dihapus (`PATCH|DELETE /api/breakdowns/[id]/activities/[activityId]`). Handled by activity tidak berubah saat edit. STATUS UNIT adalah RFU bila selesai, selain itu posisi activity terakhir. DOWN TIME dihitung dari start ke finish atau ke sekarang, bukan rumus Excel. Dashboard DMBD ada di menu Dashboard (`/dashboards/dmbd`, `GET /api/dashboard/dmbd`, permission `breakdown.read`). Site = project, plant = plant type, category = plant group. KPI: total unit, breakdown, waiting part (B3/B10/B11), under repair (B0, B01–B04, B1, B9), ready, lost hours, MTTR, plus selisih terhadap periode pembanding. Filter Period + MTD/YTD sama seperti dashboard maintenance (MTD = bulan terpilih, YTD = 1 Januari sampai akhir bulan itu, dipotong hari ini; pembanding MTD bulan lalu, YTD tahun lalu). Jumlah unit yang sedang breakdown mengikuti akhir periode, jadi MTD dan YTD bulan yang sama menampilkan jumlah status yang sama. Lost hours, MTTR, tren, bar, dan baris yang pernah breakdown mengikuti rentang itu. Tanpa mode, API tetap memakai hari yang dipilih: MTTR hari itu dan selisih terhadap kemarin, tren 7 hari. Pie site, top 5 component, tabel monitoring, dan 5 breakdown terlama. Priority tidak ditampilkan. Setiap project yang masih punya unit selain RFU mendapat kartu sendiri (jumlah breakdown, waiting part, under repair, dan nomor unit). MTTR, MTBF, dan PA dihitung dari breakdown (bukan temuan maintenance): MTTR rata-rata durasi yang selesai di periode, MTBF jam HM ÷ jumlah breakdown yang mulai di periode, PA jam kalender unit ACTIVE dikurangi downtime breakdown. Warna kartu memakai target KPI yang sama (`MTTR`, `MTBF`, `PA_AVAILABILITY`). Auto refresh default 5 menit. Tampilan memakai kartu, chip, dan warna Vuexy yang sama dengan dashboard maintenance. Report Summary Breakdown ada di menu Reports (`/reports/breakdowns`, `GET /api/reports/breakdown-board`, `GET /api/exports/breakdowns`): filter Site/Plant/Plant group/Status seperti DMBD; `eta_rfu_date` (tanggal) dan `eta_rfu_if_part` (estimasi hari) diedit inline di board lewat `PATCH /api/breakdowns/[id]/eta`. Edit BD (permission `breakdown.update`) membuka `EditBreakdownDialog` dengan `BreakdownForm` embedded di modal, lalu reload board. Form add/edit adalah wizard empat langkah: Breakdown (unit, problem, remark, component code di samping hour meter, last operator), Activity (pekerjaan pertama, hanya saat tambah; mekanik Plant di samping prepared by, nama mekanik disimpan pada activity), Create SAP WO (user Plant berlabel Handled By), Review. Edit tidak punya langkah Activity, jadi mekanik tetap di langkah Create SAP WO. Isian Create SAP WO tetap terlihat. Centang mengaktifkannya dan mewajibkannya; tidak centang membuat isian itu tidak aktif dan hanya nomor WO yang bisa diisi. Simpan tanpa centang tidak mewajibkan header SAP. Project form mengikuti scope user; unit mengikuti project. Last operator, mechanic leader, dan assignee adalah dropdown SAP yang mengikuti project. Prepared by adalah nama user yang login, dipotong 20 karakter, dan tidak dipilih dari karyawan SAP. Centang Create WO SAP membuat atau memperbarui WO SAP sekaligus menyimpan lokal. Nomor WO yang sudah ada diisi lewat `SapDocumentPicker` (sama dengan cannibal) dan disimpan di `work_order` bila WO baru tidak diterbitkan. Activity tambahan dan close tetap mengikuti `BREAKDOWN_SAP_SYNC_ENABLED`. Hour meter add diambil dari `hm` terdekat (`GET /api/breakdowns/hour-meter`) dan boleh diubah. `handled_by` adalah user login, tidak dikirim sebagai employee SAP. API `GET|POST /api/breakdowns`, `GET|PATCH /api/breakdowns/[id]`, `POST .../activities`, `PATCH|DELETE .../activities/[activityId]`, `POST .../close`, `GET /api/breakdowns/lookups`. Permission `breakdown.read|create|update`. PA dashboard belum memakai durasi breakdown.
- ~~**unit_availability_days**~~ — dihapus 2026-10-06 (migrasi `20261006120000_drop_unit_availability_days`) bersama menu/halaman Units → Availability, API `/api/unit-availability`, `lib/fms/unit-availability.ts`, dan permission `unit-availability.*` (nonaktif via `rbac:seed`). PA dashboard dihitung dari jam kalender × unit ACTIVE dikurangi downtime temuan failure.
- **kpi_targets** — target + aturan warna per `kpi_code`, `project_id` (`*` = semua site), `maintenance_type_id` (`*` = semua program), `effective_from`. CRUD di **System → KPI Targets** (`/admin/kpi-targets`, `GET|POST /api/kpi-targets`, `PUT|DELETE /api/kpi-targets/:id`, 409 bila scope + tanggal dobel). `resolveKpiTarget()` memilih site+program → site → program → `*`/`*`, `effective_from` terakhir ≤ akhir periode; `kpiStatusColor()` memberi green/yellow/red.
- **maintenance_actual_mechanics** — Assignment mechanic ke actual
- **attachments** — entity_type (MAINTENANCE_PLAN \| MAINTENANCE_ACTUAL \| MAINTENANCE_FAILURE \| INSPECTION \| PCR_FORECAST), entity_id, storage_path (kunci file di disk, bukan URL publik). Gambar actual (`MAINTENANCE_ACTUAL`) dan temuan (`MAINTENANCE_FAILURE`) diunggah dari form actual; halaman view menampilkannya. URL yang dibuka browser: `{AUTH_URL}/api/attachments/{id}/download/` (production: `http://<host>/arka-pcr/api/attachments/{id}/download/`). `/uploads/attachments/...` tidak dilayani.
- **monthly_reports** / **yearly_reports** — (schema ada; fitur report dihapus dari aplikasi)

### Fleet cache naming convention (2026-06)

- Internal Prisma/domain naming now uses **unit** semantics: model `FleetUnitCache`, scalar key `fleetUnitId`, and relation field `unit`.
- Database compatibility is preserved using existing column/table mappings (`@map("fleet_equipment_id")` and `@@map("fleet_equipment_cache")`).
- External route contracts remain unchanged where already public, including `/fleet/equipments` and Fleet source path `/equipments`.

### Fleet model cache (2026-06)

- **`fleet_model_cache`** — master model ARKFleet (`fleet_model_id`, `model_name`, `manufacture`, `plant_group`); di-sync via `syncFleetModelCache()` (dipanggil dari `POST /api/fleet/sync` sebelum upsert unit).
- **`legacy_model_mapping`** — mapping `legacy_model_id` (db `arka_pcr.model`) → `fleet_model_id`; diisi dari `data/migration/model-mapping.csv` (`npm run migrate:model-mapping`).
- **`commod.id_model`** — FK ke `fleet_model_cache.fleet_model_id` (bukan id legacy). Re-import: `npm run migrate:import-commod` setelah mapping diperbarui.
- Matching legacy ↔ fleet: prioritas nama model (`model_no` ↔ `model_name`), fallback via unit mapping (`npm run migrate:generate-mappings`).

## Business Flow

### Flow HO

```mermaid
graph LR
    A[Login] --> B[Sinkron Unit dari API]
    B --> C[Membuat Maintenance Plan]
    C --> D[Plan tersedia untuk Site]
```

### Flow Site

```mermaid
graph LR
    A[Melihat Plan OPEN] --> B[Melakukan Maintenance]
    B --> C[Input Actual]
    C --> D[Assign Mechanic]
    D --> E[Upload Dokumen]
    E --> F[Plan → DONE]
```

### Scheduler

- Plan lewat tanggal tanpa actual → **MISSED**
- Sinkron unit dari API eksternal

## API Endpoints (Konseptual)

| Area        | Endpoints                                                                                                                                                            |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Maintenance | POST/GET `/api/maintenances`                                                                                                                                         |
| Plan        | POST/GET `/api/plans`                                                                                                                                                |
| Attachment  | POST/GET `/api/attachments`                                                                                                                                          |
| Unit        | GET `/api/units`, POST `/api/units/sync`                                                                                                                             |
| Dashboard   | GET `/api/dashboard/stats?year=`; GET `/api/dashboard/achievement?year=`; GET `/api/dashboard/cannibal-stats?year=`; GET `/api/dashboard/cannibal-achievement?year=` |

## Dashboard (Implementasi PCR)

- **Route**: `/dashboard` — halaman utama setelah login (`getHomeRoute` → `/dashboard`; `/` redirect).
- **API** (relocated for FMS parity):
  - `GET /api/dashboard/pcr/stats?year=` — equipment, open forecasts/WO, pending PCR+BA approvals, forecast by quarter, critical components, **strategic**.
  - `GET /api/dashboard/pcr/achievement?year=` — Achievement PCR tahunan per project × planPeriod.
- **Halaman**: `src/pages/dashboard/index.js` — year selector, KPI, strategic insights, ApexCharts, Achievement PCR.
- **Logic**: `lib/dashboard/stats.ts`, `lib/dashboard/achievement.ts`.

## Dashboard (Implementasi FMS)

- **Route**: `/dashboards/maintenance` — ACL `maintenance-dashboard.read`. Tidak ada di menu; dibuka dari tombol "Old Dashboard" di Maintenance Control (tombol Back kembali), menu Maintenance Control tetap aktif lewat `NAV_ACTIVE_ALIASES`.
- **API**: `GET /api/dashboard/stats`, `GET /api/dashboard/achievement?year=` — plan/actual FMS (`lib/fms/dashboard/*`).
- **UI**: `src/views/dashboards/maintenance/*`.
- **Maintenance Control** (terpisah dari dashboard lama): route `/dashboards/maintenance-control` (ACL `maintenance-dashboard.read`; drill-down `maintenance-dashboard.drilldown`; Excel + Print/PDF `maintenance-dashboard.export`; menu Dashboard → Maintenance Control). API `GET /api/dashboard/maintenance-control?year=&month=&mode=MTD|YTD&projectId=&programId=` → `getMaintenanceControl()` di `lib/fms/dashboard/control.ts` (plan details + actual, failures + follows, unit ACTIVE `fleet_equipment_cache` untuk PA, hour meter, target `kpi_targets`). UI `src/pages/dashboards/maintenance-control/index.js` + `src/views/dashboards/maintenance-control/*`: filter bar global (Period, MTD/YTD, Site, Program; disimpan di URL query; klik program di donut/tabel = drill-down), 9 kartu KPI, tren YTD, backlog aging, donut program, tabel KPI per kategori, top issues, detail program, critical finding aging, reliability sparkline. Tiap KPI menampilkan status target (tercapai/mendekati/belum/monitor) dan kesiapan data (Live/No data yet/Not built yet). Klik kartu KPI / baris tabel KPI / tombol Detail panel → `DrilldownDialog` (`GET /api/dashboard/maintenance-control/drilldown?kind=pm|backlog|qc|findings|repeat-failure|reliability|availability|program` → `getControlDrilldown()` di `lib/fms/dashboard/control-drilldown.ts`). KPI dan drill-down memuat data lewat `loadControlData()` yang sama. Alasan backlog (`maintenance_plan_details.pending_reason`) diedit di dialog via `PATCH /api/maintenance-plans/details/[id]/reason`. Output (spec bagian 14): `ReportActions.js` → Excel `GET /api/exports/maintenance-control` (`buildControlWorkbook()` di `lib/fms/dashboard/control-export.ts`, satu kali `loadControlData` untuk sheet KPI + trend + semua daftar drill-down) dan halaman cetak `/dashboards/maintenance-control/print` (BlankLayout, tema terang, A4 landscape, PDF via Save as PDF browser). Rumus: `docs/fms-control-dashboard-implementation.md`.

```mermaid
graph LR
  Page[maintenance-control page] -->|year, month, mode, projectId, programId| API[/api/dashboard/maintenance-control/]
  Page -->|KPI click: kind + options| DD[/api/dashboard/maintenance-control/drilldown/]
  DD --> DSvc[getControlDrilldown]
  DSvc --> Load
  Page -->|edit reason| R[/api/maintenance-plans/details/:id/reason/]
  R --> PD
  Page -->|Export Excel| X[/api/exports/maintenance-control/]
  X --> XB[buildControlWorkbook]
  XB --> Load
  XB --> Svc
  XB --> DSvc
  Page -->|Print / PDF| P[print page]
  P --> API
  Ext[other application] -->|Bearer API token| V1[/api/v1/fms/kpi, details/:list, meta/]
  V1 --> Tok[authenticateApiToken: api_tokens + user scope]
  V1 --> Svc
  V1 --> DSvc
  Ext --> V1d[/api/v1/dmbd/kpi, breakdowns, meta/]
  V1d --> Tok
  V1d --> DmbdLoad[loadDmbdDashboard / listBreakdowns]
  API --> Svc[getMaintenanceControl]
  Svc --> Load[loadControlData]
  Load --> PD[(maintenance_plan_details + actuals)]
  Load --> F[(maintenance_failures + follows)]
  Load --> A[(fleet_equipment_cache ACTIVE units)]
  Load --> HM[(hour meter readings)]
  Svc --> T[resolveKpiTarget / kpiStatusColor]
```

- **API v1 untuk aplikasi lain** (spec bagian 17):
  - Endpoint: `GET /api/v1/fms/kpi/`, `/api/v1/fms/details/{list}/` (paging), dan `/api/v1/fms/meta/`.
  - Auth: `Authorization: Bearer <token>` lewat `authenticateFmsApi` di `lib/fms/api-v1.ts`. Tanpa header, fallback ke sesi browser.
  - Token dikelola admin di **System → API Tokens** (`/admin/api-tokens`, API `/api/api-tokens`), tabel `api_tokens` yang hanya menyimpan hash SHA-256.
  - Akses halaman dan API admin dijaga permission `api-tokens.read` / `.create` / `.revoke`, default hanya role `administrator`.
  - `authenticateApiToken` di `lib/api-tokens.ts` membangun `Session` dari user pemilik (site + permission dari DB), lalu memakai loader yang sama dengan dashboard. Token hanya diterima di `/api/v1/*`.
  - Referensi: `docs/fms-api.md` dan `docs/fms-api.openapi.yaml`.
- **API v1 DMBD** (Daily Monitoring Breakdown) untuk aplikasi lain:
  - Endpoint: `GET /api/v1/dmbd/meta/`, `/kpi/`, `/breakdowns/`, `/breakdowns/{id}/`.
  - Auth sama (Bearer API token); permission **`breakdown.read`**; site scope user token.
  - KPI memakai `loadDmbdDashboard` (angka sama dashboard DMBD). List/detail memakai `lib/dmbd/list.ts`.
  - Referensi: `docs/dmbd-api.md` dan `docs/dmbd-api.openapi.yaml`.
- **CRUD**: `/maintenance-types`, `/maintenance-plans`, `/maintenance-actuals`, `/maintenance-failures` + `/api/maintenance-*` + `/api/attachments` (disk lokal). Menu Maintenance: Type, Plan, Actual, Failure.

## Dashboard (Implementasi Cannibal)

- **Route**: `/dashboard/cannibal` — ACL `cannibals.access`.
- **API**:
  - `GET /api/dashboard/cannibal-stats?year=` — pipeline counts (Draft / Logistics / In Approval / Approved / Closed), pending by PS→OD, status mix, recent active BA, **strategic** (PCR Other Unit links + SLA ≤24h / stage overdue / expired). Scoped by `postingDate` year + project filter.
  - `GET /api/dashboard/cannibal-achievement?year=` — Achievement Cannibal: `ba` groupBy `projectCode` × `postingDate` × `statusBa`; Close=`CLOSED`; Open=non-closed; CANCELLED excluded; Ach% = Close/Total.
- **Halaman**: `src/pages/dashboard/cannibal/index.js` — KPI, strategic PCR↔cannibal + SLA, status donut, Ach trend, volume chart, achievement table, approval backlog, recent BA.
- **Widgets**: `src/views/pcr/dashboard/cannibal/*` (+ `CannibalStrategicInsights`).
- **Logic**: `lib/dashboard/cannibal-stats.ts`, `lib/dashboard/cannibal-achievement.ts`.

## Dashboard (Implementasi Condition)

- **Route**: `/dashboards/condition` — menu Dashboard → Condition. Akses jika user punya salah satu `sos.access`, `inspections.access`, `reports.access`, atau `units.access`. Rule route ini lebih spesifik dari prefix `/dashboards` (`maintenance-dashboard.read`).
- **API**: `GET /api/dashboard/condition?period=YYYY-MM&mode=MTD|YTD&projectCode=` → `loadConditionDashboard()` di `lib/condition/dashboard-db.ts`. Angka disusun `buildConditionDashboard()` di `lib/condition/dashboard.ts`.
- **Periode**: MTD = bulan terpilih. YTD = 1 Januari sampai akhir bulan itu, dipotong hari ini. Perbandingan MTD vs bulan sebelumnya; YTD vs tahun sebelumnya sampai bulan yang sama.
- **KPI periode**: jumlah sample SOS, SOS Urgent, SOS Attention, inspection, inspection C/X. Eval SOS memakai `displaySosEvalCode` / `normalizeEvalCodeForStorage` (termasuk sisa `Urgen` / `Atten`).
- **Snapshot**: kartu dan mix Condition (NORMAL / ATTENTION / CRITICAL) memakai tabel `condition` saat ini, tidak mengikuti periode.
- **UI**: `src/pages/dashboards/condition/index.js` — filter Period + MTD/YTD + Site, auto refresh 5 menit, tren SOS/Inspection, mix eval/rating/type/site, tabel SOS attention/urgent, inspection C/X, dan komponen critical/attention. Jika bulan berjalan tidak punya sample, halaman loncat sekali ke bulan data SOS/Inspection terakhir.
- **Scope**: `resolveProjectFilter` — `000H` / `system.admin` melihat semua site.

## Business Rules (Ringkasan)

- Hour meter tidak boleh lebih kecil dari histori sebelumnya
- Actual yang sesuai plan → status plan menjadi DONE
- Maintenance status: OPEN, DONE, MISSED, UNPLANNED
- Attachment: optional, multi file, cascade delete
- Cannibal `PENDING_DOCUMENT`: Save Documentation menyimpan planning action, WO, MR/PR/PO, dan catatan tanpa centang selesai. Submit for Approval menolak bila MR#, PR#, WO REMOVE, WO INSTALL, atau documentation notes masih kosong (`cannibalSubmitDocumentError`).

## Status Implementasi

Desain sistem lengkap. **Sistem siap memasuki tahap implementasi.** Lihat `docs/todo.md` untuk task implementasi.

---

## Quick Reference

### Key File Locations (Vuexy Next.js – Pages Router)

- **Template**: Vuexy Next.js Admin Template v1.2.0 (JavaScript, MUI, Pages Router).
- **Pages & API**: `src/pages/` (routing), `src/pages/api/` (API routes).
- **Core (jangan diubah)**: `src/@core/` — layouts, theme, components, hooks.
- **Menu (data)**: `src/navigation/menuConfig.js` (sumber bersama); `src/navigation/vertical/index.js` dan `src/navigation/horizontal/index.js` mengimpor config yang sama (horizontal memfilter `sectionTitle`). Urutan utama: Dashboard → Units → **Replacements** (Forecast `/forecasts`, Actual `/replacements`) → **Condition** (SOS `/sos`, Inspection `/inspections`) → Cannibals → Maintenance → Reports → **Approval** → Administration. Menu Dashboard → Condition membuka `/dashboards/condition`. Menu Condition memakai `sos.access` dan `inspections.access`. Laporan SOS dan Inspection tetap di Reports. Template `plant_foreman` dan `plant_superintendent` memegang CRUD + `exports.sos` / `exports.inspections`; planner hanya laporan. API list/detail SOS dan Inspection menerima `*.access`, `reports.access`, atau `units.access`. Pilihan project/unit di halaman itu mengikuti project scope user login; `000H` melihat semua unit. Tombol Add SOS / Add Inspection berada di baris aksi kanan bawah filter, bersama Export Excel dan Import Excel, sama seperti Add Forecast. Active style: `isNavPathActive` + `NAV_ACTIVE_ALIASES` di `src/@core/layouts/utils.js` (unit replacement detail → Replacements Actual; maintenance add/view/edit → Maintenance Actual).
- **Custom layout/ACL**: `src/layouts/components/acl/getHomeRoute.js`.
- **Auth & RBAC**: NextAuth (`lib/auth-options.ts`) — session berisi `projectCodes`, `roles`, `permissions`; helper `hasPermission` / `hasAnyPermission` di `lib/utils/api-auth.ts`; seed & role template di `lib/rbac/`; client `src/hooks/useCan.js` + `src/context/AuthContext.js`; API routes memakai `requirePermissionOrForbidden`. Nav & page guard: `src/configs/acl.js` (`buildAbilityFromPermissions`), `src/navigation/menuConfig.js`, `src/navigation/route-permissions.js`, `AclGuard.js`. Legacy kolom `user.level`, `project_code`, `sign`, `pcr_sign` dihapus (migration `20260603180000_drop_user_legacy_rbac`).
- **Views**: `src/views/` — komponen halaman (apps/user, unit, invoice, dll.).
- **Config**: `src/configs/` (themeConfig, acl, auth, APIs).
- **Prisma**: `prisma/schema.prisma`, client: `src/lib/prisma.js`.
- **Perbandingan dengan Vuexy terbaru**: `docs/vuexy-folder-structure-comparison.md`.

### UI / Layout (Vuexy MUI)

Dashboard menggunakan Vuexy (MUI, vertical/horizontal layout):

- **Layout**: `src/@core/layouts/` — VerticalLayout, HorizontalLayout, BlankLayout.
- **Sidebar/Nav**: Komponen di `@core/layouts/components/vertical` / `horizontal`.
- **Theme**: MUI + `@core/theme` (ThemeOptions, overrides, palette). Default mode **semi-dark**: navigasi (sidebar vertical, **top app bar**, app bar + menu horizontal) memakai palet gelap via `NavThemeProvider`; area konten (`layout-page-content`) tetap light. Toggle mode di app bar: semi-dark ↔ dark.
- **User dropdown**: `@core/layouts/components/shared-components/UserDropdown.js` — Change Password (dialog → `POST /api/auth/change-password`) + Sign Out.
- **Searchable selects**: PCR filters and form dropdowns use `src/@core/components/mui/searchable-select` (`SearchableSelect`). `onChange` matches CustomTextField select (`e.target.value`). Vuexy demo pages keep MUI `select` + `MenuItem`. Lookup catalogs (`GET /api/components`, fleet units) must be fetched **without** `page`/`pageSize` — those params activate `MAX_PAGE_SIZE` (100) via `parseOptionalPageFromSearchParams`.

### Common Commands

```bash
# Development
npm run dev

# Database (Prisma)
npm run db:generate   # generate Prisma Client
npm run db:push       # sync schema ke MySQL (tanpa migration file)
npm run db:migrate    # prisma migrate dev
npm run db:studio     # buka Prisma Studio
npm run db:seed       # seed maintenance_types

# Build
npm run build
```

### Environment Variables

```env
DATABASE_URL="mysql://root:@localhost:3306/arka_mms"
MINIO_ENDPOINT="..."
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

---

## PCR Forecast Module (2026-06-19)

Alur **Forecasting → BA PCR → Approval → Realisasi** memakai tiga entitas utama:

| Tabel                   | Peran                                                                                                                                              |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pcr_forecast`          | Rencana: snapshot HM/life/CBM, `forecast_status`, `is_warranty` (rantai BA pendek bila true), `id_rep` (nullable — history WO atau hasil convert), `converted_at` |
| `ba_pcr`                | Dokumen BA: multi-row per forecast (`is_active`); resubmit = nomor baru; row reject tetap + approval lengkap; `rejection_history` (JSON, opsional) |
| `pcr_forecast_approval` | Level mengikuti chain forecast: normal 6 (PS → PM/PLM → OD/FD/PD); warranty 3 (PS → PM → PLM). FK `id_ba_pcr` |
| `replacement`           | WO actual; kolom tambahan `mr_no`, `pr_no`, `po_no`, `return_oldcore_date`, `spb_ba_return_oldcore`                                                |

**Warranty BA**: eligible saat `lifePercent < 100`; Fully Approved setelah PLM; print subject/intro “Pergantian Warranty”. Helper: `getForecastApprovalChain` / `lib/forecasts/warranty.ts`.

**Close forecast**: otomatis saat close WO pada replacement ter-link dengan `po_no` terisi.

**Layanan**: `lib/forecasts/service.ts`, `lib/forecasts/ba-pcr-number.ts`, `lib/replacement/service.ts`.

**Create/edit UI**: halaman penuh `/forecasts/create` dan `/forecasts/[id]/edit` (bukan modal). Form: `ForecastCreateForm`, `ForecastEditForm`. Query create: `fleetUnitId`, `idMod`, `idRep`, `from` (return path). Convert/submit BA tetap dialog.

**List filter** (`/forecasts`): toolbar mengikuti kolom grid (Model Unit, Unit No, Component, HM, Policy, Life %, SOS, CBM, Plan Periode, Site, Quarter, Nomor BA PCR, Status + Warranty, status BA PCR). Nomor BA PCR memfilter `ba_pcr.no_ba_pcr` pada baris aktif (`contains`). Parse query bersama export Excel: `lib/forecasts/list-query.ts`. Status `WARRANTY` = `isWarranty` saja (bukan `forecastStatus`). Toolbar list: Bulk Refresh + Add Forecast (Auto Generate disembunyikan).

**Dokumen lengkap hubungan Forecast ↔ Replacement** (alur `id_rep`, Proceed to Replacement, close normal vs warranty, peran WO SAP): [`docs/forecast-replacement-relationship.md`](./forecast-replacement-relationship.md) · [PDF](./forecast-replacement-relationship.pdf).

**PCR supply type (2026-09-15)**: non-warranty create wajib `pcr_supply_category` plus Location, Lifetime Mode, Return To (Repair may Return To Other Unit). Out Site destination: APS / Dealer / Vendor OEM; Component Grade only Out Site+APS. Warranty = field null. Submit BA menolak kategori/nested kosong; Other Unit wajib taut kanibal (draft cukup). Convert Other Unit: WO di unit Other (`id_rep` = kanibal INSTALL). Close Normal: MR/PR/PO + bukti oldcore + Oldcore Status + Prediction Oldcore. Glossary: [`docs/pcr-supply-kinds-glossary.md`](./pcr-supply-kinds-glossary.md).

**Near-term BA lampiran (2026-09-22)**: jika Plan Periode ≤3 bulan dari bulan submit (termasuk masa lalu), submit BA wajib ≥1 `Attachment` dengan `entityType=PCR_FORECAST`, `entityId=idForecast`. Helper `lib/forecasts/near-term-attachment.ts`; gate di `submitForecastBa` + flag preview `requiresNearTermAttachment`. UI: `SubmitBaPcrDialog` + list di detail forecast (`EntityAttachmentsSection`).

---

## Email Notifications (Nodemailer SMTP) — 2026-08-12

Outbound email memakai **Nodemailer** via SMTP. Modul: `lib/notifications/` (`mailer`, `recipients`, `templates`, `events`, `log`).

```mermaid
flowchart LR
  ForecastSvc[forecasts/service]
  CannibalSvc[cannibal/service]
  AdminTrial["/api/admin/email-test"]
  Events[lib/notifications/events]
  SMTP[SMTP server]
  ForecastSvc --> Events
  CannibalSvc --> Events
  AdminTrial --> Events
  Events --> SMTP
```

| Trigger | Penerima |
|---------|----------|
| Submit BA PCR / cannibal approval | Approver level pending (RBAC; PS/PM project-scoped + HO `000H`) |
| Approve (bukan final) / reject / revoke | Submitter (+ next pending) |
| Fully approved (level terakhir) | Submitter — **satu** email `fully_approved` (tanpa `approval_decision` ganda) |
| Cannibal plant→requestor | User `requested_by` (jabatan Request By) |
| Cannibal requestor confirm | Plant submitter / creator + logistics handoff |
| Cannibal requestor reject | Plant submitter / creator |
| Cannibal → logistics (setelah requestor) | `cannibals.update.logistic` |
| Logistics confirmed | Plant submitter / creator |

**Env**: `MAIL_ENABLED`, `MAIL_FROM`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` (deep link pakai `AUTH_URL`).  
**Runtime toggle**: admin dapat On/Off `MAIL_ENABLED` di `/admin/email-notifications` tanpa restart (`PATCH /api/admin/email-test`, persist `data/runtime-settings.json`; override env).  
**Dev**: Mailpit/smtp4dev `127.0.0.1:1025`. **Prod**: corporate SMTP (e.g. `mail.arka.co.id`).  
**Fail-soft**: error SMTP di-log ke `notification_log`, tidak membatalkan transaksi approval.  
**Admin trial**: `/admin/email-notifications` + `GET|POST|PATCH /api/admin/email-test` (`system.admin`).  
**Tidak ada cron due/overdue** — dihapus 2026-08-26 (risiko spam broadcast harian).

**Maintenance ACH digest (2026-09-22)**: cron Jumat 07:00 WITA → `npm run notify:maint-ach:docker` (tools profile). Flag `MAINT_ACH_EMAIL_ENABLED`; TO plant site + CC HO; idempotency per ISO week × site.

---

## Activity Log (Spatie-style) — 2026-08-13

Audit trail user actions, setara [spatie/laravel-activitylog](https://spatie.be/docs/laravel-activitylog/v5/introduction). Prisma tidak punya Eloquent model events, jadi logging **eksplisit** di service (bukan auto-hook semua `create`/`update`).

```mermaid
flowchart LR
  Svc["forecasts / cannibal / users"]
  Logger["activity() / logActivity()"]
  Table[("activity_log")]
  Admin["/admin/activity-logs"]
  Svc --> Logger
  Logger --> Table
  Admin --> Table
```

| Konsep Spatie | ARKA PCR |
|---------------|----------|
| `activity()->log()` | `activity().log()` / `logActivity()` |
| `causedBy($user)` | `.causedBy(session)` |
| `performedOn($model)` | `.performedOn('PcrForecast', id)` |
| `withProperties()` | `.withProperties({ ... })` |
| `attribute_changes` old/new | `attributeChanges(old, next)` |
| `activitylog:clean` | `npm run activitylog:clean` |

**Env**: `ACTIVITYLOG_ENABLED` (default on), `ACTIVITYLOG_CLEAN_AFTER_DAYS` (default 365).  
**Fail-soft**: gagal tulis log tidak membatalkan CRUD.  
**Admin**: `/admin/activity-logs` + `GET /api/admin/activity-logs` (`system.access` + `activity-logs.read`; `system.admin` bypass).  
**Filter**: logName, event, subjectType, causerId, projectCode (JSON `properties`), dateFrom/dateTo, search `q`.

Hook saat ini:
- **users**: create/update/delete
- **forecasts**: CRUD + submit/approve/reject BA PCR
- **cannibals**: create/delete, edit plant/logistic/execution/planning, handoff `TO_LOGISTICS` / `STATEMENT_CONFIRMED`, submit/approve/reject; SLA expire 5×24h from Plant Submit (`EXPIRED`)
- **replacements**: create/update/delete/close/reopen + upload/delete report
- **maintenance-plans**: create/update/delete + import summary (entity id string di `properties.entityId`)
- **maintenance-actuals**: create/update/delete (entity id string di `properties.entityId`)
- **sos / inspections**: create/update/delete
- **hour-meters**: create/update/delete; import Excel = 1 ringkasan (bukan per baris)
- **conditions**: recompute unit (`POST /api/conditions`) — condition tidak punya CRUD langsung (dihitung dari SOS/inspection)

---

## SAP B1 Integration (2026-07-16)

Integrasi ke SAP Business One Service Layer saat ini dipakai untuk lookup (P/N Cannibal, dokumen WO/MR/PR/PO/MI, kode failure, dan master activity breakdown). Breakdown untuk sementara **tidak menulis balik ke SAP**: input BD hanya disimpan lokal, belum menerbitkan ServiceCalls atau Activities. Entity SAP lain tidak ditulis.

### Service Layer client

- **Sesi**: `lib/sap-b1/session.ts` + `lib/sap-b1/cookie-jar.ts` — login sekali, cookie `B1SESSION`/`ROUTEID` disimpan in-memory per proses Node (bukan store terpusat — deployment saat ini single Node process; lihat ADR di bawah). Auto re-login saat sesi invalid/expired.
- **Config**: `lib/sap-b1/config.ts` — env `SAP_B1_*` (`SAP_B1_ENABLED`, `SAP_B1_BASE_URL`, `SAP_B1_COMPANY_DB`, `SAP_B1_USER/PASSWORD`, `SAP_B1_ITEM_GROUP_CODES`, `SAP_B1_TIMEOUT_MS`, `SAP_B1_SERVICE_CALL_CARD_CODE`, `SAP_B1_SERVICE_CALL_SERIES`, `SAP_B1_SERVICE_CALL_SERIES_YEAR`).
- **Cache TTL** (`lib/sap-b1/cache.ts`, SAP #2): module-level `Map` + TTL default 45s, key `doc:<entity>:<docNum>` / `summary:<type>:<docNum>`. Diterapkan di `fetchDocumentByDocNum` dan `getSummaryForDoc` (`lib/sap-b1/documents-service.ts`) — mengurangi GET berulang untuk dokumen yang sama dalam satu chain-build atau antar-request berdekatan. TTL expiry saja sebagai invalidasi (read-only, eventual consistency dapat diterima).
- **Entity yang dipakai**: `Items` (+ `ItemGroups`), `ServiceCalls` (WO, lookup), `Activities` (lookup), `Orders` (MR), `PurchaseRequests` (PR), `PurchaseOrders` (PO), `DeliveryNotes` (MI), `DistributionRules`, `SalesPersons`, `EmployeesInfo` (OHEM), `Branches`, `Departments`, UDO `MIS_ACTIVITY`.
- **SAP Employees admin** (`lib/sap-b1/employees-service.ts`, `/admin/sap-employees`, `GET|POST /api/admin/sap-employees`, `GET|PUT|PATCH /api/admin/sap-employees/:id`): CRUD master karyawan untuk field PCR (`U_MIS_NIK`, `U_MIS_RecordSt` A/D, `Branch`, `Department`, `U_MIS_IsMechanic`). Soft deactivate = `U_MIS_RecordSt = D` (bukan DELETE / bukan I). Excel: `GET /api/admin/sap-employees/export` (filter / `?template=1`), `POST /api/admin/sap-employees/import` (upsert by `employee_id` lalu NIK; sheet `lib/sap-b1/employees-sheet.ts`). Permission: `sap-employees.read` / `.create` / `.update` (+ `system.access`); import butuh create dan/atau update.
- **Breakdown SAP write** (`lib/dmbd/breakdowns.ts`): create/update WO dipilih per save (`issueWorkOrder`). Bila `sap_service_call_id` ada, form edit berlabel Update SAP WO dan Save selalu PATCH service call yang sama (bukan POST WO baru); add/edit/delete activity menulis ke SAP (POST + link `ServiceCallActivities`, PATCH, atau deactivate); close menulis finish date, time, dan resolution. Tanpa service call, Create WO SAP tetap opt-in; activity dan header lokal. Refresh WO menarik header dan activity dari SAP.
- **Stok**: field `QuantityOnStock` (dan `QuantityOrderedFromVendors`/`QuantityOrderedByCustomers`) langsung pada `Items` — **`$expand=ItemWarehouseInfoCollection` TIDAK didukung** di instance SAP ini (diverifikasi `scripts/debug-sap-item-stock.ts`, SAP #6). Jangan asumsikan sub-collection warehouse tersedia tanpa verifikasi ulang bila ganti instance SAP.

### Endpoint `/api/sap/*`

| Route                                         | Fungsi                                                             |
| --------------------------------------------- | ------------------------------------------------------------------ |
| `GET /api/sap/materials`                      | Autocomplete P/N (Cannibal) — `searchMaterials`, termasuk `onHand` |
| `GET /api/sap/documents`, `/documents/search` | Lookup & search dokumen WO/MR/PR/PO/MI                             |
| `GET /api/sap/documents/chain`                | Chain WO→MR→PR→PO→MI penuh (`buildSapDocumentChain`)               |
| `GET /api/sap/health`                         | Ping SAP on-demand (`npm run sap:ping`)                            |

### Komponen UI

- `SapMaterialAutocomplete.js` (Cannibal transfer form) — tampilkan `onHand` di option, warna hijau/merah.
- `src/views/pcr/sap/*` — `SapDocumentBadge`, `SapDocumentChain`, `SapDocumentPicker`, `SapDocumentDetailDrawer`. Detail WO menampilkan `ServiceCalls.Subject` dan `ServiceCalls.Description` (OSCL); Description ada di paling bawah drawer.

### Reliability (SAP #1, #5) — opsional, UI dihapus 2026-08-12

Tabel `sap_health_check_log` dan `sap_reconciliation_log` tetap di schema (migration historis). Script terjadwal, banner in-app, halaman `/admin/sap-integration`, dan API `health-status` / `reconciliation` **dihapus** karena jarang dipakai. Health check manual: `npm run sap:ping` → `GET /api/sap/health`.

### Chain building (WO → MR → PR → PO → MI)

```mermaid
flowchart LR
    WO["ServiceCalls (WO)"] -->|U_MIS_WoNo| MR["Orders (MR)"]
    MR -->|U_MIS_MRNo| PR["PurchaseRequests (PR)"]
    PR -->|BaseEntry / U_MIS_PRNo| PO["PurchaseOrders (PO)"]
    WO -->|U_MIS_WoNo| MI["DeliveryNotes (MI)"]
    MR -.->|filter lines.BaseEntry| MI
```

Sejak SAP #3 (kurangi N+1), `buildLaneForWo` fetch daftar kandidat MI **sekali per WO** (bukan sekali per MR) lalu dibagi ke semua MR pada WO tersebut; `buildPathsForMr` fetch `getPosForMr` **sekali per MR** (bukan sekali per PR di dalam loop). Lihat `tests/lib/sap-b1/documents-service.test.ts` untuk verifikasi jumlah call SAP.

---

## RUL by AI — regresi statistik (tidak ditampilkan)

Helper `lib/calculations/rul.ts` dan kolom DB `pcr_forecast.rul_*` masih ada, tapi **tidak dipakai di UI**. Kolom/tile "RUL Estimate (AI)" dihapus 2026-08-19 (list forecast, detail forecast, riwayat replacement). Snapshot forecast dan detail replacement tidak lagi menghitung RUL.

Capture lead-time SAP (`scripts/capture-sap-lead-time.ts`, `sap_lead_time_sample`) tetap jalan; rekomendasi PR dari RUL tidak lagi ditampilkan.

---

## Deploy subpath (`/apms`)

- App brand: **APMS** (ARKA Plant Management System). Modul PCR/FMS/DMBD tetap nama domain.
- Lokal: tanpa `NEXT_PUBLIC_BASE_PATH` → `http://localhost:3000/`. Production: `NEXT_PUBLIC_BASE_PATH=/apms`.
- `NEXTAUTH_URL=http://host/apms/api/auth`; `AUTH_URL=http://host/apms` (email deep links).
- Helpers: `src/utils/base-path.js` (`withBasePath`, `stripBasePath`, `toRouterPath`, `apiPath`, `nextAuthBasePath`).
- Client guard: `src/utils/patch-router-base-path.js` (loaded from `_app.js`) strips basePath on `Router.push`/`replace` and self-heals `/apms/apms/...` in the address bar (Next 13.3.2 always re-prefixes).
- Nginx: `location /apms/` + redirect legacy `/arka-pcr/` → `/apms/` (`deploy/nginx/arka-pcr-site-locations.snippet`).
- Upload: `arkaApi` → `/apms/api/.../`; FormData jangan set `Content-Type` manual.

### Replacement edit

- Full page: `/units/[fleetId]/replacements/[idMod]/[idRep]/edit` (`ReplacementForm`). List/detail row **Edit** navigates here (modal dihapus).

---

**Last Updated**: 2026-11-04
