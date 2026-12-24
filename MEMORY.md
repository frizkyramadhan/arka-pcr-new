# Project Memory — APMS (ARKA Plant Management System)

## 2026-12-24 — Import SOS/Inspection menampilkan error lengkap

- Import sebelumnya hanya toast `Import failed` atau `No valid rows imported`. Error baris seperti `invalid data` atau unit/komponen tidak ketemu tidak muncul di layar. Sekarang dialog hasil menampilkan semua error: baris, unit, komponen, kolom, nilai, dan pesan. Daftar itu juga bisa diunduh.
- Nilai angka yang tidak valid, Evaluation Code yang tidak dikenali, dan WO tanpa digit ditolak dengan pesan kolom, tidak dilewati diam-diam.

## 2026-12-24 — Import SOS mengisi kolom duplikat; eval form tidak default A

- Import ulang sebelumnya melewati record yang sudah ada, jadi Evaluation Code dan kolom lain yang kosong tidak terisi dari file.
- Duplikat SOS: unit + komponen + tanggal sample + lab no. Duplikat Inspection: unit + komponen + type + tanggal. Jika cocok dan user punya `*.update`, kolom yang terisi di file ditulis ke record itu. Sel kosong tidak menghapus nilai lama. Re-import file yang sama tetap tidak membuat baris baru.
- Form Add/Edit SOS: Evaluation Code diawali **Select Code**. Record yang eval-nya kosong tidak lagi tampil sebagai `A`. Submit wajib memilih kode.

## 2026-12-22 — Menu Condition: SOS dan Inspection

- SOS dan Inspection sebelumnya hanya di Reports (baca) dan tab unit. Menu **Condition** membuka `/sos` dan `/inspections` untuk kerja operasional.
- Halaman memakai filter report (project/unit/component) plus aksi tambah/ubah/hapus. Add SOS / Add Inspection tetap aktif tanpa filter unit; unit dipilih di dialog. Dialog tetap butuh `fleetUnitId` dan `model_id` sebelum submit.
- Pilihan project/unit di SOS dan Inspection mengikuti project scope user login. `000H` melihat semua unit; user site hanya unit project assignment-nya.
- Tombol Add SOS / Add Inspection ada di baris aksi kanan bawah filter, sama seperti Add Forecast / Create BA. Export Excel ikut di baris itu.
- Export Excel SOS menulis Evaluation Code utuh (`Normal` / `Attention` / `Urgent`) lewat `displaySosEvalCode`. Kolom DB sudah VARCHAR(25); nilai `Norma` / `Atten` / `Urgen` adalah sisa import lama yang terpotong 5 karakter, bukan batas kolom saat ini.
- SOS dan Inspection punya `wo_no` nullable. Form memilih nomor lewat SAP picker; nomor yang diketik ikut tersimpan meski opsi dropdown belum diklik. Klik nomor di list membuka detail WO SAP. Tidak create/update WO dari SOS/Inspection.
- Detail WO SAP menampilkan `OSCL.Description` di paling bawah drawer. Lookup `GET /api/sap/documents?type=wo` ikut `$select=Description`.
- ACL: `sos.access` → subject `sos`, `inspections.access` → subject `inspections`. Route `/reports/sos` tidak bentrok dengan prefix `/sos`.
- Role operasional `plant_foreman` dan `plant_superintendent` sudah punya CRUD + export SOS/Inspection. Planner tetap hanya `reports.access` (laporan, tanpa menu Condition).
- GET `/api/sos` dan `/api/inspections` sekarang menolak user tanpa `*.access` / `reports.access` / `units.access`. Export memakai `exports.sos` / `exports.inspections` (atau reports/units).
- Export Excel SOS/Inspection sekarang bisa di-import kembali. Import SOS lama gagal karena header export (`Sample Date`, `Evaluation Code`, `WO No.`) dan tidak ada `id_mod`. Inspection sebelumnya tidak punya import. Parser tanggal menerima format export `11 Jan 2025`, ISO, locale dd/mm, serial Excel, dan nama bulan. Re-import file yang sama melewati record yang sudah ada, tidak menduplikasi.
- Export SOS/Inspection tidak lagi menulis kolom `id_mod`. Import mencocokkan komponen dari nama `Component` pada model unit; file lama yang masih berisi `id_mod` tetap bisa diimpor.
- Filter **WO No.** ditambahkan di SOS/Inspection operasional, Reports, dan halaman unit. Query `woNo` di list dan export memakai `contains` setelah mengambil digit, jadi `WO# 265157318` tetap ketemu.
- Tabel SOS/Inspection sebelumnya memakai `ReportDataGrid` dengan `minWidth` di seluruh grid, sehingga pagination ikut melebar dan terpotong saat scroll horizontal. Sekarang memakai `DataGrid` seperti Forecast/Breakdown: kolom yang di-scroll, pagination tetap di lebar card.
- Dashboard Condition ada di `/dashboards/condition` (menu Dashboard → Condition). SOS/Inspection mengikuti Period + MTD/YTD + Site seperti DMBD. Snapshot Condition selalu status saat ini. Route dijaga `anyOf` sos/inspections/reports/units supaya tidak tertelan prefix `/dashboards` → `maintenance-dashboard.read`. Sample SOS terakhir di data lokal ada di 2025; jika bulan berjalan kosong, halaman loncat sekali ke bulan data terakhir.
- Buka `/inspections` dari dashboard All Site sempat menampilkan Unhandled Runtime Error Axios 500. `useServerDataGrid` tidak menangkap gagalnya GET list, jadi overlay Next muncul. Dev server juga sempat OOM lalu restart saat compile `/inspections`. Hook sekarang menelan error fetch; GET `/api/inspections` mengembalikan JSON 500.
- Edit SOS dan Edit Inspection sebelumnya menyembunyikan unit karena dropdown Unit hanya tampil saat Add. Form edit sekarang menampilkan **Unit No** sebagai dropdown yang bisa diganti, karena unit bisa salah dipilih saat input awal. Ganti unit memuat ulang komponen model baru; PUT sudah menerima `fleetUnitId`.


## 2026-12-10 — SOS eval panjang (Urgent/Attention) hilang + recompute sos_rating

- RD 100 (`fleet_equipment_id` 587): ENGINE `A` tampil; FINAL DRIVE LH/RH `Urgent` (6) dan TRANSMISSION `Attention` (9) jadi strip karena tab SOS membaca `condition.sos_rating` dan upsert gagal. Kolom live masih VARCHAR(5); hanya ENGINE punya baris condition (`A`).
- Eval legacy terpotong 5 karakter: `Norma` 3320, `Atten` 1313, `Urgen` 1082. `Atten` ikut huruf pertama jadi `A`. Normalizer sekarang memulihkan prefix itu sebelum cek huruf pertama. Tab SOS memakai eval sample terakhir, bukan `condition.sos_rating`.
- `condition.sos_rating` dilebarkan ke VARCHAR(25) (migrasi `20261210160000`). Tab SOS sekarang memakai eval sample terakhir. Forecast `rating_sos` tetap VARCHAR(1): `Urgent`→`C`, `Attention`→`B`, `Normal`→`A`.
- Perlu migrate + rebuild di arka-docker sebelum recompute unit itu berhasil di server.

## 2026-11-04 — Deploy APMS `/apms` + BD History unit tab (PR #49)

- SHA `3074f7c`. Server: compose `NEXT_PUBLIC_BASE_PATH=/apms`, `.env` AUTH/NEXTAUTH → `/apms`, nginx `/apms/` + 301 legacy `/arka-pcr/` → `/apms/`. Rebuild `arka-pcr` + nginx restart. Verify: `/apms/`=200, `/arka-pcr/`=301.
- Unit detail tab BD History ikut ship (`UnitBreakdownTabPanel`).

## 2026-11-04 — Rename ARKA PCR → APMS, basePath `/apms`

- Brand UI: `themeConfig.templateName=APMS`, `SITE_NAME`, menu section, auth cover, email `[APMS]`, MAIL_FROM.
- Base path **production only**: `NEXT_PUBLIC_BASE_PATH=/apms` (Docker/nginx). Lokal tanpa subpath → `http://localhost:3000/`.
- Auth cover images: `public/images/pages/apms-auth-cover-{light,dark}.png`.
- Legacy nginx `/arka-pcr/` → 301 `/apms/`. Docker service name `arka-pcr` & DB `arka_pcr_new` belum diganti (infra).
- Upload tetap lewat `arkaApi`/`apiPath()` (otomatis prefix basePath bila di-set).

## 2026-11-04 — Unit detail tab BD History

- Tab `breakdown` di `UnitDetailTabs` → `UnitBreakdownTabPanel`.
- Data: `GET /api/breakdowns?fleetUnitId=` (filter unit sudah ada). Sort `startedAt` desc.
- Izin baca: `breakdown.read` atau `reports.access`.

## 2026-11-03 — User manual Breakdown PDF

- Screenshot: `node scripts/capture-breakdown-manual.mjs` (Chrome channel, login seed; BASE_URL default `http://127.0.0.1:3000`).
- Login field tanpa `name` di DOM — pakai `getByLabel(/username/i)`.
- PDF: `npx md-to-pdf` dari folder `docs/user-manual/breakdown/` agar path `images/` resolve.
- Build: blank line sebelum multiline `const` di `lib/dmbd/history-sheet.ts` (ESLint padding-line-between-statements).

## 2026-11-04 — Deploy Breakdown + SAP Employees ke live

- PR #48 merged → `main` `346553e`. Pull + rebuild `arka-pcr` di arka-docker; 8 migrasi BD applied; HTTP `/arka-pcr/` = 200.
- Live `.env` ditambah: `SAP_B1_SERVICE_CALL_CARD_CODE=CARAPIDR01`, `SERIES`/`SERIES_YEAR` kosong. Permission BD/SAP sudah aditif dari sesi sebelumnya.

## 2026-11-03 — RBAC BD + SAP Employees di live (additive)

- Live `arka_pcr_new` sebelumnya **tidak** punya `breakdown.*` / `sap-employees.*` (fitur belum di-deploy).
- Role custom live di luar template: `system_admin`, `auditor`, `procurement` — **jangan** `rbac:seed` penuh hanya untuk fitur baru (seed `deleteMany` permission role template).
- Sync aditif: `npm run rbac:sync-features` (`scripts/rbac/sync-feature-permissions.ts`).
  - BD: beside `maintenance-actual.read|create|update` (`delete` BD ikut `update`).
  - SAP Employees: beside `users.update` → `administrator` + `system_admin`.
- Sudah di-apply ke live DB + lokal. User perlu **login ulang** setelah deploy kode agar session permission terbarui.

## 2026-11-03 — Delete BD ≠ Cancel BD

- `breakdown.cancel` → soft CANCEL (POST …/cancel). `breakdown.delete` → hard delete (DELETE …/[id]).
- Cancel open only; Delete any status (open linked → cancel SAP dulu). List kolom Action. Sync: `rbac:sync-features`.

## 2026-11-03 — API Tokens tanpa pilih user

- Create token hanya Name + Expiry; `userId` = admin pembuat. Kolom/form "Acts as user" dihapus. Scope tetap dari permission + site pemilik token.

## 2026-11-03 — API v1 DMBD untuk aplikasi lain

- Endpoint baca-saja: `/api/v1/dmbd/meta|kpi|breakdowns|breakdowns/{id}` — auth Bearer API token sama FMS; permission `breakdown.read`.
- Helper `lib/dmbd/api-v1.ts`; KPI = `loadDmbdDashboard`; docs `docs/dmbd-api.md` + OpenAPI.

## 2026-11-03 — Register number Breakdown

- Format sama actual: `BD-{project}.{yymm}-{seq}` dari `started_at` (wall-clock). Unik, sekali saat create.
- Helper `lib/dmbd/register-no.ts`; create + history import; preview `GET /api/breakdowns/next-register`.
- Migrasi backfill `20261103120000_breakdown_register_no`. Tampil di list/detail/form/print.

## 2026-11-03 — Print layout detail BD

- Route `/breakdowns/print/[id]` (BlankLayout) + `BreakdownPrintView`: unit/timing, description/failure, tabel activity + details.
- Tombol Print di detail membuka tab baru; `@media print` sembunyikan toolbar. ACL sama `breakdown.read`.

## 2026-11-02 — Gap BD: cancel, edit start, audit, PA merge, manual

- **Cancel** = soft status: set `cancelled_at` + `work_order_status=CANCEL` (record tetap). Deactivate OCLG + cancel OSCL bila linked. Dikecualikan dari open BD, board, DMBD, PA. API `POST .../cancel`, permission `breakdown.delete`.
- **BD start** bisa diedit saat open; form: Model/Serial dulu, lalu Start date/time.
- **Audit**: deskripsi ID — `Membuat/Mengubah/Menutup/Membatalkan breakdown UNIT (SITE) · WO …`; subject di Activity Logs pakai unitNo.
- **PA Maintenance Control** = finding + BD (exclude cancelled), overlap merge.
- Manual: `docs/user-manual/breakdown/…`. Seed RBAC untuk `breakdown.delete`.

## 2026-10-30 — Filter Status unit (+ RFU)

- Dropdown list BD: label **Status unit**, opsi RFU/BD/OP/SB/AJ.
- RFU = `finishedAt` ada. BD/OP/SB/AJ = masih open + latest activity position itu (bukan closed yang last activity BD).
- Logic: `matchesStatusUnitFilter` di `lib/dmbd/list.ts` (list + export).

## 2026-10-30 — BD datetime UI = wall-clock MySQL

- Prisma `DATETIME` keluar sebagai `Date`/`…Z` dengan komponen = jam tersimpan (bukan UTC nyata).
- Jangan `toLocaleString` / `getHours()` lokal → geser (mis. WIB +7).
- Pakai `lib/utils/wall-clock.ts`: `toWallClockIso` di API list/detail/board; `formatWallClockDateTime` / `splitWallClock` di UI.
- Re-export lewat `src/utils/date-format.js` (`formatDisplayDateTime`).

## 2026-10-30 — Admin SAP Employees (EmployeesInfo)

- Halaman **System → SAP Employees** (`/admin/sap-employees`) menulis langsung ke Service Layer `EmployeesInfo` (bukan cache lokal).
- Field PCR: `U_MIS_NIK`, `U_MIS_RecordSt` (**A=Activated / D=Deactivated**, bukan I), `Branch`, `Department`, `Position` (→ `EmployeePosition`), `U_MIS_IsMechanic` (+ FirstName/LastName/JobTitle).
- Soft deactivate = PATCH `U_MIS_RecordSt = D` (jangan DELETE OHEM). NIK unik dicek sebelum create/update.
- UI: buka **kosong**; meta via `GET /api/admin/sap-employees/meta` (TTL 5 menit). List hanya setelah Search ≥1 filter; server ambil semua hasil (paging SAP 100, tanpa page-size UI).
- Jangan `Promise.all` ke Service Layer (list+meta, atau Branches/Departments/Positions/UserFieldsMD di `getEmployeeLookupMeta`) — parallel GET sering hang → timeout → **502**. Meta load berurutan; lookup gagal → array kosong. Nama Position di-resolve di client dari meta.
- Excel: export filter; template + Branches/Departments/Positions; import upsert. `lib/sap-b1/employees-sheet.ts`.
- Permission: `sap-employees.read` / `.create` / `.update` + `system.access`. Seed: `npm run rbac:seed`.
- Service: `lib/sap-b1/employees-service.ts`. Dropdown BD tetap `listProjectPeople`.

## 2026-10-29 — Desain: history import BD + aturan BD vs AJ (lanjut besok)

Paham bersama selesai (grill). Glossary: `CONTEXT.md` DMBD. ADR: `docs/adr/0003-breakdown-bd-vs-aj-open-and-history-import.md`.

**Sudah coding (2026-10-30)**
- `findOpenBdId` + create menolak position BD bila sudah ada open BD; AJ/OP/SB boleh paralel.
- Form add: `GET /api/breakdowns/open-bd` → alert + default activity AJ.
- Close: wajib semua activity punya `endedAt`.
- Summary board: kolom BD hanya open BD-position; open AJ = RFU di board.
- Import/export history: `lib/dmbd/history-sheet.ts`, `GET|POST /api/breakdowns/history/export|import`, tombol di `/breakdowns`. Seed saja; link WO best-effort; tidak create/close SAP.
- P2: Import buka `ImportGuideDialog` kind `breakdownHistory`. Error baris → dialog + `POST /api/breakdowns/history/import-errors` (xlsx). Parse tanggal: site / DMY / ISO / Excel serial; WO dinormalisasi spasi.

**Tujuan Excel**
- Import = seed **history** saja; setelah itu input BD di app.
- Format seed Excel sederhana: `unit_no`, `hm` (opt), `wo_sap` (opt), `status_unit`, `bd_code`, `description`, `bd_date`, `finish_date` (opt), `comp_code`, `remarks`. Project dari unit_no.
- Export = dump Breakdown filter project, kolom mirip sheet itu (bukan hanya template kosong).

**Map baris**
- 1 baris = 1 Breakdown + 1 Activity; **WO sama** → baris berikutnya = activity tambahan (position BD dobel → error; harus AJ/OP/SB).
- DOWN TIME Excel **jangan** diimport (hitung dari tanggal). STATUS UNIT: RFU → finish; BD/OP/SB/AJ → position activity.
- Closed: `finished_at` + activity `endedAt` = FINISH DATE; `resolution` = REMARK atau `"Imported history"`; **tidak** PATCH close SAP.
- Open: activity `endedAt` null; started = BD DATE.
- WO: link DocNum → DocEntry bila ketemu; else lokal (`work_order` teks, `sap_service_call_id` null). **Tidak** create WO SAP dari import.
- Unik: Unit+WO; tanpa WO → Unit+BD DATE+TIME. Unit: trim, case-insensitive `unit_no` dalam project.

**Domain (ganti “satu open total” di `lib/dmbd/breakdowns.ts`)**
- Maks **1 OPEN** yang latest activity position = **BD** per unit.
- **Banyak OPEN AJ** (WO beda) boleh paralel.
- Form BD baru: unit punya OPEN BD → **info** + default position jadi **AJ**.
- Position **hanya di Activity**; Breakdown derived (bukan kolom header).
- Close BD: semua activity wajib punya end date+time dulu.
- Summary board (`/reports/breakdowns`): RFU tetap; kolom BD hanya dari OPEN **BD**; OPEN **AJ** hanya di list `/breakdowns`. Unit hanya AJ terbuka = **RFU** di board.

**Urutan bangun (besok)**
1. Ubah aturan open BD vs AJ + warning form input
2. Gate close activity belum selesai
3. Import/export history Excel

## 2026-10-26 — Node.js lokal sudah di rilis keamanan 21 Oktober

- Celahnya ada di runtime Node (Brotli CVE-2026-111497 dan undici), bukan di `package.json`. Mesin dev, Laragon, dan container `arka-pcr` di arka-docker sekarang memakai Node **24.22.1** (undici 7.30.1, OpenSSL 3.5.9). Laragon: junction `bin/nodejs/node-v24` → `C:\Program Files\nodejs`, `laragon.ini` `Version=node-v24`. Folder `node-v18` (v18.8.0) dibiarkan, tidak dipakai.
- Image produksi di-pin `node:24.22.1-bookworm` di `Dockerfile`. Image lama tetap di host sebagai `stack-arka-pcr:pre-node24` (`d60138a1e6fe`, Node 20.20.2) untuk rollback. `arka-pcr-tools` dan `arka-fms` belum dinaikkan; keduanya tidak sedang melayani.
- Jangan hidupkan `SAP_B1_TLS_REJECT_UNAUTHORIZED` sebelum sertifikat Service Layer diganti. Sertifikat `arkasrv2` kedaluwarsa Oktober 2025. Fleet API lokal masih HTTP ke `192.168.32.15`; HTTPS menunggu server Fleet, bukan perubahan kode.

## 2026-10-26 — Dashboard DMBD MTD/YTD

- MTTR, MTBF, dan PA di dashboard DMBD memakai rumus yang sama bentuknya dengan maintenance, tetapi sumbernya breakdown: MTTR = rata-rata durasi yang selesai di periode, MTBF = kenaikan HM ÷ jumlah breakdown yang mulai di periode, PA = (jam kalender × unit ACTIVE − downtime breakdown yang digabung per unit) ÷ jam kalender. Warna dan teks target dari `kpi_targets` (`MTTR`, `MTBF`, `PA_AVAILABILITY`), bukan dari selisih kemarin.
- Filter Period + MTD/YTD mengikuti dashboard maintenance. Default bulan ini dan YTD. MTD = bulan terpilih, YTD = 1 Januari sampai akhir bulan itu (tidak melewati hari ini). Selisih MTD terhadap akhir bulan lalu, YTD terhadap akhir bulan yang sama tahun lalu. Jumlah status (breakdown, waiting, under repair, ready) tetap snapshot di akhir periode, jadi MTD dan YTD bulan yang sama sama. Lost hours, MTTR, tren, dan baris yang pernah breakdown memakai rentang periode. Tanpa `mode`, perilaku lama (hari terpilih, MTTR hari itu, vs yesterday) tetap dipakai tes.

## 2026-10-23 — Dashboard DMBD

- Report Summary Breakdown ada di menu Reports (`/reports/breakdowns`), shell yang sama dengan report lain, export `GET /api/exports/breakdowns`.
- Menu Dashboard → DMBD mengikuti layout Daily Monitoring, dengan warna dan komponen Vuexy yang sama seperti dashboard maintenance. Site = project, plant = plant type, category = plant group. Waiting part = B3/B10/B11. Under repair = B0, B01–B04, B1, B9. MTTR adalah rata-rata yang selesai pada hari yang dipilih. Priority tidak ada di dashboard (filter, chart, dan kolom dihapus). Project yang masih punya unit selain RFU ditampilkan sebagai kartu sendiri. Auto refresh default 5 menit.

## 2026-10-23 — Skenario BD

- Dua puluh tiga baris demo ditandai remark `Skenario BD` (batch pertama dan batch 2). Unit mengikuti `fleet_equipment_cache`. Satu unit tetap hanya satu breakdown terbuka. Tidak ada panggilan SAP.

## 2026-10-23 — Build BD

- `npm run build` gagal karena `saveHeader` menolak `string | null` pada header lokal. Tipe argumennya sekarang `Partial<LooseWoHeader>`, jadi field kosong tetap tersimpan sebagai null.

## 2026-10-20 — List dan detail BD mengikuti kolom laporan harian

- Urutan kolom: Project, TYPE, UNIT, HM, WO, OPERATOR, STATUS WO, STATUS UNIT, BD CODE, DESCRIPTION, BD DATE, FINISH DATE, DOWN TIME (Hrs), Component Code, REMARK. Kolom LIST dan START DATE tidak ditampilkan. Filter tambahan: BD date dari–sampai, finish date dari–sampai, dan description.
- STATUS UNIT = RFU bila `finished_at` terisi, selain itu posisi activity terakhir. DOWN TIME = finish − start, atau sekarang − start bila masih terbuka. Jangan hidupkan lagi rumus Excel yang menghasilkan −1.095.792 jam.
- Detail BD bukan tabel lebar. Kartu atas menampilkan status unit, status WO, HM, downtime, BD date lengkap dengan jam, dan finish. Kartu Unit di kiri hanya identitas (serial, lokasi, WO, operator, mechanic, prepared by). Kartu Description di kanan: problem, remark, resolution, lalu failure (job, component, damage, cause). Tombol Close, Edit, dan Back sejajar dengan judul unit. Close tidak aktif bila nomor WO masih kosong.
- Activity di detail ditampilkan sebagai timeline (titik warna posisi, waktu, detail, mechanics, handled by). Edit tetap lewat modal, hapus setelah konfirmasi. Edit tidak mengganti handled by. Selama sinkronisasi SAP mati, keduanya hanya menulis MySQL.

## 2026-10-20 — Input breakdown sementara lokal saja

- Work order date (`U_MIS_WODate`) memakai tanggal `created_at`, bukan BD date. Start work header = BD date. End work header = finish date, ditulis saat close. Series dicari dari nama `{tahun}-{nomor site}` (023C pada 2026 → `2026-023`). Customer tetap `CARAPIDR01`. Serial number (`U_MIS_SerialNo`) diambil live dari ARKFleet `equipments.serial_no`, bukan cache unit MySQL (cache itu tidak menyimpan serial). Service plan, kilo meter, HM change, department, dan time sheet tidak dikirim.
- Report Summary Breakdown = populasi unit ACTIVE ARKFleet per project (`/api/reports/breakdown-board`, `matchesUnitStatus(..., 'ACTIVE')`). Tampil per `plant_group`; breakdown terbuka mengisi kolom BD; RFU tanpa rincian BD. Total per grup = RFU vs BD. Filter board mengikuti DMBD: Site (=project), Plant (=plant_type), Plant group, Status RFU/BD. ETA RFU = tanggal (`eta_rfu_date`); ETA RFU IF PART SUPPLIED = estimasi hari (`eta_rfu_if_part` INT). Keduanya diedit inline di board lewat `PATCH /api/breakdowns/[id]/eta` (permission `breakdown.update` atau `reports.access`). Tombol Edit BD (permission `breakdown.update`) membuka `EditBreakdownDialog` dengan `BreakdownForm` `embedded` di modal; setelah simpan board di-reload. HM Update RFU = HM terbaru dari tabel `hm`; HM Update BD = HM BD.
- Tanpa `sap_service_call_id`, activity dan close hanya menulis MySQL; Create WO SAP tetap opt-in. Bila service call ada: form edit berlabel Update SAP WO, Save selalu PATCH WO yang sama (bukan POST baru), nomor WO read-only; add activity POST+link, edit PATCH (atau POST bila belum punya `sap_activity_code`), delete deactivate di SAP; close menulis finish date/time/resolution. Refresh WO menarik header dan activity.
- Lookup kode activity dan komponen dari SAP masih dipakai sebagai master baca. Terverifikasi 2026-10-20: 20 Activity/BD Code dan 18 Component Code terbaca. Kedua daftar dimuat terpisah di `/api/breakdowns/lookups`, jadi satu sumber gagal tidak menyembunyikan yang lain. Jangan parallel-kan banyak GET Service Layer sekaligus: host `arkasrv2:50000` tetap reachable (TCP/TLS/login OK), tetapi Promise.all pada lookup BD sering hang sampai `SAP_B1_TIMEOUT_MS` (15s). Loaders di route lookups dan `woCatalog` dijalankan berurutan. Last operator dan mechanic leader diketik manual (maks. 100 karakter; 30 karakter pertama yang dikirim ke `U_MIS_LastOpUse` / `U_MIS_Mech1`). Pembuatan WO SAP dipilih per submit (`issueWorkOrder`) hanya bila belum ada service call: hidup = ServiceCall + activity pertama lalu simpan lokal; mati = lokal saja. Edit yang sudah punya service call selalu PATCH WO yang sama (label Update SAP WO). Nomor WO manual memakai `SapDocumentPicker` yang sama dengan cannibal dan disimpan di `work_order` hanya bila WO baru tidak diterbitkan. Centang Create WO SAP mengosongkan nomor itu dan menampilkan field dengan gaya disabled; SAP yang mengisi nomornya. Tidak dicentang: nomor diketik atau dicari, disimpan di breakdown saja. Baris yang sudah punya WO, saklar hidup hanya PATCH header. Activity tambahan dan close tetap mengikuti `BREAKDOWN_SAP_SYNC_ENABLED`. Prepared by adalah nama user yang login (`session.user.name`, dipotong 20 karakter untuk `U_U_MIS_Prepared`), bukan pilihan dari daftar karyawan SAP.

## 2026-10-19 — Menu Breakdowns dan form input

- Menu Breakdowns berdiri sendiri di kanan Units, dengan List dan Add. Edit ada di `/breakdowns/edit/[id]`. Form tambah adalah wizard empat langkah: Breakdown, Activity, Create SAP WO, Review. Edit tidak menampilkan langkah Activity. Create SAP WO tetap terlihat; centang mengaktifkannya, tidak centang hanya nomor WO yang bisa diisi. Simpan tanpa centang tidak mewajibkan header SAP.
- Project form mengikuti `user_project`. Satu site dikunci. Daftar unit hanya unit project yang dipilih.
- Hour meter add diisi dari pembacaan `hm` terdekat pada atau sebelum tanggal mulai, lalu boleh diubah.
- Activity: label Mechanics, tanpa qty. `handled_by` adalah user login (readonly). Id itu tidak dikirim sebagai `HandledBy` SAP karena itu employee id.

## 2026-10-19 — Breakdown tersimpan sebagai work order plus activity

- Satu breakdown terbuka per unit = satu ServiceCalls (OSCL). Activity (OCLG) terpisah; kode dan posisi BD/OP/SB/AJ ada di activity. Posisi activity dikirim sebagai `U_U_MIS_StatPos`. Posisi header WO sebagai `U_MIS_StatPos`.
- `started_at` adalah start date dan BD date. RFU adalah `finished_at`, bukan nilai posisi. Resolution (maks 254) ditulis ke `ServiceCalls.Resolution` saat close.
- Urutan simpan: POST ServiceCalls, POST Activity, baru baris lokal. Gagal simpan lokal membatalkan WO (status 1) dan menonaktifkan activity. Jangan bungkus panggilan SAP di transaksi database.
- Master kode activity adalah UDO `MIS_ACTIVITY`, bukan tabel lokal. Komponen tetap `MIS_COMPONENTNO`.
- Layar: `/breakdowns`, `/breakdowns/add`, `/breakdowns/view/[id]`. Permission `breakdown.read|create|update`.

## 2026-10-16 — Referensi DMBD adalah DRB Januari 2025 site 023C

- Data inti satu breakdown = satu baris sheet JANUARI 2025 (tanggal mulai, yang sama dengan BD date, tanggal selesai, status BD/RFU/OP, problem, HM, operator, WO). Bukan sheet DATABASE site 022C, dan bukan temuan FMS.
- PENDINGAN adalah satu tampilan dashboard untuk baris yang masih BD, umur dari tanggal mulai sampai hari ini. Bukan tabel kedua.
- Kode BD dan kode komponen diambil dari SAP. Sheet BD & Comp Code tidak dijadikan master. Kode delay B0/B12 belum punya objek SAP di aplikasi (yang ada `MIS_COMPONENTNO` dan `MIS_DAMAGE` untuk temuan).
- Jangan salin rumus downtime Excel. Finish kosong jadi sekitar −1.095.792 jam.
- ADR: `docs/adr/0002-dmbd-from-january-daily-report.md`.

## 2026-10-13 — Hapus actual ikut hapus temuan dan foto

- `deleteMaintenanceActual` menghapus foto actual, semua temuan di actual itu, foto temuan, lalu actual, dalam satu transaksi. File di disk dihapus sesudah commit (`deleteAttachmentFileFromDisk`).
- `attachments` polimorfik tanpa FK. Menghapus entitas pemilik tidak menghapus foto; selalu hapus baris attachment dan file-nya secara eksplisit.
- Konfirmasi di daftar actual memakai `DeleteMaintenanceActualDialog` yang memuat `GET /api/maintenance-actuals/[id]/delete-impact` (jumlah temuan, foto actual, foto temuan). Tombol Delete nonaktif sampai jumlah itu termuat.
- Actual punya status **Cancelled** di form (bukan hanya Closed). Manual menyarankan Cancelled untuk pekerjaan batal yang catatannya perlu disimpan.
- Halaman detail actual punya tombol **Cancel** / **Closed** (yang tampil hanya yang mengubah status sekarang). Keduanya `PATCH { status }`; endpoint tidak diubah. Tombol tutup dialog berlabel **Back** supaya tidak bentrok dengan tombol **Cancel**.

## 2026-10-13 — User manual maintenance

- `docs/user-manual/maintenance/ARKA-PCR-Maintenance-User-Manual.md` ditulis ulang: tambah, lihat, ubah, hapus untuk Type, Plan, Actual, dan Failure, plus catatan kunci (tanggal plan yang sudah punya actual terkunci, boleh tambah tanggal, tidak ada hapus plan, import hanya menambah, temuan tersimpan tidak bisa dihapus).
- Gambar yang ada dipakai kembali. Form actual dan kartu temuan di gambar masih menampilkan PIC; keterangan gambar menjelaskan layar sekarang (Created By, filter Unit, tanggal `01 Dec 2026`). Screenshot baru belum diambil karena sesi browser belum login.

## 2026-10-13 — Modal ketentuan import

- Halaman Failure tidak lagi punya tombol export/import Excel. Temuan tetap ikut di Excel daftar Actual. `GET /api/maintenance-failures/sheet` dibiarkan, tidak dipakai UI.
- Tombol import plan dan actual tidak lagi langsung membuka file picker. Tombol membuka `ImportGuideDialog` (`src/views/apps/maintenance-import/ImportGuideDialog.js`); file dipilih dari tombol **Pilih File** di dialog.
- Isi dialog ditulis tangan dari aturan `importMaintenancePlans` dan `importMaintenanceActuals`. Bila aturan import berubah, ubah juga `PLAN_GUIDE` / `ACTUAL_GUIDE`.

## 2026-10-13 — Form actual: PIC jadi Created By

- Field PIC di form add/edit actual diganti teks read-only **Created By**. Add mengirim `picUserId` = user login (juga `createdById`). Edit tidak mengirim `picUserId`, jadi nilai lama tetap.
- Edit menampilkan nama PIC tersimpan, atau username pembuat bila PIC kosong.
- Kartu temuan sama: **Created By** read-only. Temuan baru mengirim `picUserId` = user login. Temuan lama mengirim balik `picUserId` tersimpan (server menimpa nilai itu, jadi jangan kirim null).
- Form tidak lagi memanggil `GET /api/maintenance-actuals/pic-options`. Endpoint tetap ada.
- Excel actual/failure: `Actual PIC` → `Created By`, `Failure PIC` → `Finding Created By` (dua nama berbeda supaya kolom tidak bentrok). Header lama masih dipetakan. Import tidak lagi mencocokkan nama user dari kolom; `picUserId` actual dan temuan baru = user yang mengimpor. Kolom itu juga tidak lagi membuat baris dianggap "sudah diisi".

## 2026-10-13 — Filter unit di form actual

- Add/edit actual: kartu Maintenance Plan punya filter Unit di samping project, tahun, bulan, dan program. Search Plan menyaring plan date unit itu.
- Opsi unit diambil dari `/fleet/units?projectCode=` untuk project yang sedang dipilih. Tanpa project, daftar unit kosong. Dialog dari halaman unit tetap mengunci unit dan tidak menampilkan filter ini.

## 2026-10-12 — Excel plan Month dan actual mengikuti plan

- Kolom Month di export plan adalah nama penuh (`January`–`December`), bukan angka.
- Enam kolom pertama export actual sama dengan plan. Baris plan yang belum punya actual ikut, Register No kosong.
- Import actual melewati baris yang belum diisi. Register No kosong digenerate dari tanggal pelaksanaan. Hour Meter boleh kosong (`hour_meter` nullable).

## 2026-10-09 — /cannibals crash DATABASE_URL di browser

- Halaman list dan detail mengimpor `cannibalSubmitDocumentError` dari `lib/cannibal/workflow.ts`. File itu mengimpor `hasPermission` dari `lib/utils/api-auth.ts`, yang memuat Prisma.
- Di browser `DATABASE_URL` tidak ada, jadi `resolveDatabaseUrl()` melempar overlay "DATABASE_URL tidak diset".
- Pengecekan MR/PR/WO/catatan dipindah ke `lib/cannibal/submit-documents.ts` (tanpa Prisma). Halaman client mengimpor file itu. `workflow.ts` tetap mengekspor fungsi yang sama untuk API.

## 2026-10-09 — Cannibal submit tanpa centang documentation complete

- Dialog Record & Documentation tidak lagi punya centang "Documentation complete". Label MR# / PR# tidak bertanda wajib. Save hanya menyimpan isian (planning action tetap wajib di form). MR/PR/WO/catatan tidak divalidasi saat save.
- Submit for Approval selalu bisa diklik. `cannibalSubmitDocumentError` mengecek MR#, PR#, WO REMOVE, WO INSTALL, dan documentation notes pada data yang sudah tersimpan. Lolos baru `POST /cannibals/:id/submit`. Server memakai fungsi yang sama.
- Close BA tetap butuh WO dan catatan, tanpa flag centang.

## 2026-10-09 — Import actual: header Excel

- Import menerima alias header (`Unit No`, `Type`, `Date`, `Actual Date`, `HM`, `Reg. No`). Satu kolom tanggal mengisi Plan Date bila kolom itu kosong.
- Bila setiap baris gagal dengan pesan yang sama, dialog menampilkan satu ringkasan, bukan satu baris error per record.

## 2026-10-09 — List plan, actual, failure server-side

- Grid ketiga halaman memakai `TableServerSide` `serverPagination`, pola yang sama dengan Hour Meters.
- Query `page` mengaktifkan `count` + `skip`/`take`. Tanpa `page`, response tetap daftar penuh untuk export, sheet, dan tab unit.
- Laporan Summary Maintenance ikut terpaginasi karena `useServerDataGrid` mengirim `page` dan API mengembalikan `rows` + `total`.

## 2026-10-09 — Permission Excel plan dan actual

- Empat kode di tier reports: `exports.maintenance_plans`, `imports.maintenance_plans`, `exports.maintenance_actuals`, `imports.maintenance_actuals` (actual mencakup temuan). `exports.maintenance` dihapus dari katalog. Laporan `/api/exports/maintenance` tetap terbuka lewat `reports.access` atau `maintenance-actual.read`.
- Hanya template `planner`. Tidak masuk `FMS_PERMISSION_CODES` dan tidak masuk `EXPORT_PERMISSION_CODES`, jadi `plant_foreman` dan `plant_superintendent` tidak mendapatkannya. `system.admin` tetap bypass.
- Tombol list memakai `useCan`. API: plan export = `GET /api/maintenance-plans?export=1`; plan import = `POST /api/maintenance-plans/import`; actual/failure sheet = `exports.maintenance_actuals`; `POST /api/maintenance-actuals/import` = `imports.maintenance_actuals`.
- `rbac:seed` tidak dijalankan ke production. Kode baru belum ada di halaman Permissions sampai seed.

## 2026-10-09 — Export/import actual + failure

- Konsep sama dengan plan: Excel mengikuti filter yang sedang tampil, file kosong = template, import hanya menambah, tidak menimpa dan tidak menghapus.
- Satu sheet untuk actual dan temuan. Kunci actual = Unit + Maintenance Type + Plan Date. Register No dipakai bila tanggal plan tidak ada. Temuan baru tetap lewat `syncActualFailures` (kode SAP wajib).



## 2026-10-09 — Export maintenance plan ikut filter list

- `handleExport` di `src/pages/maintenance-plans/index.js` mengunduh `maintenancePlans` dengan filter project, year, month, dan maintenance type yang sedang tampil, plus `details=1`.
- Scope site tetap di `listMaintenancePlans` lewat `resolveProjectIdFilter`. Mengosongkan filter project tidak mengekspor site di luar `projectCodes`. `allData` tidak dipakai export.

## 2026-10-09 — List plan, actual, failure ikut project scope

- Dropdown project sudah dari `/fleet/projects` (scoped), tetapi "All projects" di ketiga list mengirim query tanpa project lalu API mengembalikan semua site.
- `listMaintenancePlans`, `listMaintenanceActuals`, dan `listFailures` sekarang menerima session dan memakai `resolveProjectIdFilter`. `allData` plan juga di-scope, bukan dump seluruh tabel. Export actual (`/api/exports/maintenance`) ikut fungsi yang sama.



## 2026-10-09 — maintenance-plan.update = ubah tanggal yang sudah ada

- Bukan izin mengubah header plan. `POST /api/maintenance-plans/schedule`: tanggal baru butuh `maintenance-plan.create`; melepas tanggal yang sudah tersimpan butuh `maintenance-plan.update`. Tanpa update, grid mengunci centang lama (meski belum ada actual).
- Pindah tanggal = hapus hari lama (update) + centang hari baru (create). Import Excel hanya menambah, tidak menghapus.
- `plant_foreman` punya update tanpa create, jadi bisa menghapus tanggal yang sudah ada dan tidak bisa menambah. Pending reason tetap memakai permission yang sama.



## 2026-10-08 — Deploy production arka-pcr (54fc0fb)

- Image `stack-arka-pcr` di-rebuild, container di-recreate `--no-deps`, nginx di-restart. `curl http://127.0.0.1/arka-pcr/` = 200. Route lampiran tanpa sesi membalas 401 (bukan 404).
- Entrypoint menerapkan 14 migrasi FMS (`20260929160000` … `20261007140000_api_tokens`).
- Seed: `docker compose --profile tools run --rm` dengan mount read-only `lib` dan `scripts` host ke `/app/lib` dan `/app/scripts`, lalu `npm run rbac:seed:docker`. Tanpa mount, image tools yang basi tidak melihat katalog baru.
- Terverifikasi di DB: `system.access` dan `maintenance-dashboard.read/.drilldown/.export` aktif; `auditor` memegang `system.access` + `activity-logs.read`; `operational_director` hanya `maintenance-dashboard.read`; `planner` dan `plant_foreman` memegang ketiga permission dashboard.

## 2026-10-08 — URL lampiran gambar di production

- File ada di `UPLOAD_DIR/attachments`, bukan di `public/`. Path DB `/uploads/attachments/<file>` bukan URL yang bisa dibuka.
- URL yang benar: `{AUTH_URL}/api/attachments/{id}/download/` (slash akhir). Production `AUTH_URL` sudah berisi `/arka-pcr`, jadi link-nya `http://<host>/arka-pcr/api/attachments/{id}/download/`.
- API attachment mengembalikan field `url` itu. Pratinjau tetap lewat `AuthenticatedAttachmentImage` (request relatif + cookie). Klik nama/gambar memakai `url`.
- Berlaku untuk actual, temuan (failure), inspection, dan forecast — semuanya lewat `mapAttachment`.

## 2026-10-08 — User manual Fundamental Maintenance

- `docs/user-manual/maintenance/ARKA-PCR-Maintenance-User-Manual.md` plus screenshot di `images/`.
- Capture: `node scripts/capture-maintenance-manual.mjs` (Chrome). Perbaikan menu tertutup / grid tanpa centang / toast SAP: `node scripts/recapture-maintenance-manual.mjs`.
- Dashboard yang didokumentasikan adalah **Maintenance Control** (`/dashboards/maintenance-control`), bukan PCR Dashboard. Temuan diinput dari form Actual, daftarnya di `/maintenance-failures`.

## 2026-10-07 — Role spec bagian 2 + permission menu System

- `rbac:seed` **menghapus lalu membuat ulang** permission semua role template dari `ROLE_TEMPLATES`. Perubahan manual di Roles UI pada role template hilang saat seed; role custom (auditor, procurement di production) tidak disentuh, kecuali penggantian kode lama lewat `PERMISSION_REPLACEMENTS`.
- Saat mengganti kode permission: masukkan kode lama ke `LEGACY_PERMISSION_CODES` **dan** `PERMISSION_REPLACEMENTS`. `carryOverReplacedPermissions` harus jalan sebelum loop legacy (loop itu menghapus `role_permission` kode lama).
- Halaman System butuh dua permission (`system.access` + fitur). Client: aturan `allOf` di `route-permissions.js`; server: `requireSystemPermissionOrForbidden`. Grup menu System disembunyikan bila tidak ada `system.access` walau user punya `users.read`.
- Efek deploy ke production: `plant_foreman` kehilangan create/delete plan dan CRUD maintenance-type; management mendapat dashboard view; auditor otomatis dapat `system.access` + `activity-logs.read`. User perlu refresh/login ulang agar menu ikut berubah.
- Uji role non-admin lokal tanpa login UI: buat user sementara, `encode()` dari `next-auth/jwt` dengan `AUTH_SECRET`, kirim sebagai cookie `next-auth.session-token`; `requireSession` membaca ulang permission dari DB. Hapus user sementara sesudahnya.

## 2026-10-07 — API v1 untuk aplikasi lain (spec bagian 17)

- Token Bearer hanya divalidasi di `/api/v1/*` (`authenticateFmsApi` di `lib/fms/api-v1.ts`). `requireSession` di API internal **tidak** menerima token. Ini disengaja supaya token tidak bisa menulis data.
- Sesi dari token dibangun dari DB pada setiap request (`getUserProjectCodes` + `getUserRolesAndPermissions`). Mencabut site atau role user langsung berlaku ke token-nya.
- URL API wajib diakhiri `/` (`trailingSlash: true`). Tanpa slash server membalas 308, dan banyak client membuang header `Authorization` saat redirect. Semua contoh di `docs/fms-api.md` memakai slash.
- Manajemen token memakai permission `api-tokens.read` / `.create` / `.revoke`, default hanya role `administrator`. Saat deploy, jalankan `npm run rbac:seed` (atau `rbac:seed:docker`) setelah `migrate deploy`; tanpa itu permission belum ada di DB, dan hanya user `system.admin` yang bisa membuka halaman.
- Lokal hanya ada satu user aktif (admin), jadi uji scope site memakai sesi palsu di level fungsi (`parseFmsFilter`) dan uji token lewat curl ke dev server.
- Mematikan dev server lewat PowerShell `Where-Object { $_.CommandLine -match "next.*dev" -and ... "arka-pcr-new" }` bisa ikut membunuh shell yang menjalankannya, karena command line shell itu sendiri cocok dengan pola tersebut (exit -1). Cek ulang dengan `netstat -ano | grep :3000`.

## 2026-10-07 — Drill-down dashboard Maintenance Control

- `getMaintenanceControl` dan `getControlDrilldown` sama-sama memakai `loadControlData()` (`lib/fms/dashboard/control.ts`). Ubah rumus atau filter di loader, jangan di salah satu sisi saja, supaya jumlah baris daftar tetap = angka KPI.
- "WO" di spec = `maintenance_actuals` (register no). "Detail checklist QC" = detail maintenance pada actual; belum ada tabel checklist.
- Alasan backlog disimpan di `maintenance_plan_details.pending_reason` (maks 500 karakter, kosong = hapus). Activity log `ActivityLog.subjectId` bertipe Int, jadi id string (cuid) ditaruh di `properties.detailId`, bukan di `subjectId`.
- Export Excel/print (spec bagian 14): `buildControlWorkbook` memuat data sekali, lalu `getMaintenanceControl(session, query, data)` dan `buildDrilldown(data, …)`. Di ExcelJS, `worksheet.columns` kosong bila kolom tidak dideklarasikan, jadi lebar diatur lewat `getColumn(n).width`.
- Halaman cetak dengan `BlankLayout`: wrapper-nya `height: 100vh` dan `overflow: hidden`, sehingga cetakan bisa terpotong di halaman pertama. Reset `.layout-wrapper, .app-content { height:auto; overflow:visible }`. Lebar konten dikunci ke lebar kertas (281 mm untuk A4 landscape) agar ukuran chart ApexCharts sama di layar dan saat cetak.
- Acceptance bagian 15: `downtimeByUnit()` sumber tunggal untuk KPI PA dan drill-down PA. `dataUpdatedAt` = max dari `maintenance_plans.updated_at`, `maintenance_plan_details.created_at` / `pending_reason_updated_at` (detail tidak punya `updated_at`), `maintenance_actuals.updated_at`, `maintenance_failures.updated_at`, `hm.updated_at` di scope site. COUNT_ZERO sekarang memakai `yellow_margin`. Kalau menambah baris target COUNT_ZERO lewat SQL, isi margin 1 (default spec), bukan 0.
- Untuk tes API dev lewat curl, route perlu trailing slash (`/api/.../drilldown/`). Tanpa slash, server membalas 308.

## 2026-10-06 — SOS hour oil / hour unit desimal

- Error "hOil: Invalid input" di Add SOS: kolom `sos.h_oil`/`h_unit` dulu `INT` dan zod `.int()`, padahal lab menulis jam desimal (240,5) dan default Hour Unit diambil dari `hm.hm_unit` `Decimal(12,2)` (4972,9). Sekarang keduanya `DECIMAL(12,2)` (migration `20261006160000_sos_hour_decimal`).
- `prisma generate` gagal EPERM selama `npm run dev` jalan (DLL query engine terkunci) — stop dev server dulu. CLI Prisma tidak membaca `.env.local`; ekspor `DATABASE_URL` manual sebelum `migrate deploy`.

## 2026-10-06 — Filter global dashboard Maintenance Control

- Filter Program memfilter plan di query Prisma (`maintenancePlan.maintenanceTypeId`) dan temuan di memori (`maintenanceActual.maintenancePlan.maintenanceTypeId`; semua 105 temuan lokal punya actual). Repeat failure dihitung dari `allFindings` sebelum difilter agar riwayat lintas program tidak hilang.
- Filter di URL lewat `router.replace(..., { shallow: true })`; state filter `null` sampai `router.isReady` supaya tidak ada fetch ganda dengan nilai default.
- Cek cepat konsistensi: `.tmp/verify-filters.ts` (jumlah per program = total All).
- Data aging lokal: `.tmp/seed-critical-aging.ts` (aman dijalankan ulang) menaikkan 8 temuan ke CRITICAL + atur closure, menambah 2 temuan `[Seed-YTD] … (critical aging)`, memindah 4 plan date / actual ke minggu terakhir Okt–Des (`[Seed-YTD late]` di remarks actual). Kalender seed tidak punya plan date setelah 22 Nov / 23 Des. Tanggal: `occurred_at` temuan = tengah malam lokal (16:00Z hari sebelumnya), `maintenance_date` actual dan `plan_date` = tengah malam UTC.

## 2026-10-06 — PA berbasis jam kalender

- PA dashboard = (hari periode × 24 × unit) − downtime temuan. Unit = `fleet_equipment_cache.unit_status = 'ACTIVE'` di site (dari 992 unit hanya 581 ACTIVE; SOLD/SCRAP/IN-ACTIVE tidak dihitung kecuali punya downtime). Tanpa filter site, semua project ikut (581 unit) sehingga PA "All Sites" mendekati 99%.
- Temuan yang lama terbuka (mis. seed-2 Maret di 017C/025C) menghitung downtime terus sampai cut-off — penyebab PA 025C lebih rendah.

## 2026-10-05 — Dashboard Maintenance Control

- Data hour meter punya lonjakan seperti odometer (dan bacaan nol/reset). Menjumlah selisih HM mentah membuat MTBF YTD ±1,25 juta jam. `operatingHours` di `lib/fms/dashboard/control.ts` hanya menjumlah kenaikan > 0 dan ≤ 24 jam × hari berlalu, untuk unit yang punya plan/temuan di periode.
- ApexCharts di proyek ini fork `apexcharts-clevision` 3.28.5: belum ada `stackedTotals`. Total di atas stacked bar memakai point annotation.
- Login seed `admin`/`admin123` (`prisma/seed.ts`) tidak berlaku di DB lokal sekarang; verifikasi visual halaman terproteksi butuh akun dari user.
- Data skenario dashboard: `.tmp/seed-maintenance-ytd.ts` (tag `[Seed-YTD]` di remarks/description; `--reset` menghapusnya). Lewat fungsi lib (`syncMaintenanceSchedule`, `createMaintenanceActual`, `syncActualFailures`) sehingga register no, follow, dan kode SAP sesuai aturan. Tabel `hm` sengaja tidak di-seed (dipakai PCR forecast) — MTBF bulan tanpa bacaan HM tetap kosong.
- DB lokal berisi data maintenance sampai 31 Des 2026 (tanggal di masa depan). `.env.local` memasang `FMS_DASHBOARD_TODAY=2026-12-31`; hapus baris itu agar dashboard kembali memakai tanggal hari ini. Override diabaikan di production build. Plan 2026 di luar unit seed (021C Inspection, 022C Greasing Sep) ikut diberi actual bertag `[Seed-YTD]`.
- Rumus Repeat Finding (follow > 0) membuat setiap temuan yang tidak ditutup di actual yang sama otomatis dihitung repeat, karena greasing/washing berikutnya pada unit itu menambah follow. Seed pertama memberi 65%; realistis butuh mayoritas temuan minor ditutup di tempat.

## 2026-10-05 — Availability, KPI targets, failure PIC

- Migrasi `20261005140000` juga mengganti nama FK PIC actual `maintenance_actuals_pic_fkey` → `maintenance_actuals_pic_user_id_fkey` (nama default Prisma). FK baru pakai nama default supaya drift `migrate diff` tidak bertambah.
- (2026-10-06) Units → Availability + `unit_availability_days` dihapus; permission `unit-availability.*` tinggal baris nonaktif di tabel `permission` setelah `rbac:seed`. Setelah menghapus route App Router, hapus juga `.next/types/app/api/<route>` lama atau `tsc` gagal.
- Saat menguji project scope, unit `000H` bukan "project lain": user 000H melihat semua. Pakai site nyata (mis. `005P`) untuk uji 403/404.
- KPI target pakai `*` (bukan null) untuk semua site/program agar unique MySQL menolak dobel.
- Ikon menu harus ada di `src/iconify-bundle/icons-bundle-react.js` (cek `'nama-ikon': {`), mis. `clock-check` tidak ada.

## 2026-10-05 — Actual status/QC/PIC + Prisma ops on Windows

- `maintenance_actuals.status` default CLOSED (bukan OPEN seperti draf awal) supaya jalur insert lain (`migrate-fms-data.ts`) tidak menghasilkan OPEN. Edit hanya boleh CLOSED/CANCELLED; CLOSED mengisi `closed_at`, CANCELLED mengosongkannya.
- `prisma generate` gagal `EPERM rename query_engine-windows.dll.node` selama `next dev` jalan. Hentikan proses `next dev` dulu, generate, lalu jalankan lagi.
- `prisma migrate diff` juga mengusulkan rename FK `maintenance_*` dari migrasi tulisan tangan (nama constraint custom). Itu drift lama, bukan bagian perubahan baru — jangan ikut dimasukkan ke migrasi.
- Perintah Prisma butuh `set -a && . ./.env.local && set +a` agar `DATABASE_URL` terbaca.

## 2026-10-01 — Failure code dari SAP

Component `MIS_COMPONENTNO` (`Code`, `U_MIS_ComponentDesc`). Sub component adalah baris `MIS_COMPONENTNOLCollection` (`U_MIS_CompNoLine`, `U_MIS_CompDesLine`), bukan endpoint sendiri. Damage `MIS_DAMAGE` (`Code`, `U_MIS_DamageName`). Status kosong atau `Y` aktif. Nama disalin ke `maintenance_failures` saat simpan supaya list tidak memanggil SAP.

## 2026-09-30 — Maintenance actual register number

Format `PM-{project_code}.yymm-{seq}` (contoh `PM-021C.2609-0001`). `yymm` dari tanggal pelaksanaan, urut per site dan bulan itu, 4 digit. Diberikan sekali saat create dan tidak berubah saat edit. Upload gambar actual sudah ada di halaman view (`MAINTENANCE_ACTUAL`); foto di form add/edit adalah foto temuan (`MAINTENANCE_FAILURE`).

## 2026-09-29 — Approval detail: BA PCR Attachments

- `/approvals/[id]` mirrors forecast detail: `EntityAttachmentsSection` for `PCR_FORECAST` below `ForecastDetailInfo`.
- Read via `forecasts.access`; upload/delete if `forecasts.update|submit|create`.

## 2026-09-28 — Maintenance Actual nav stays active on add/view/edit

- Menu Actual path = `/maintenance-actuals/list`. Prefix match tidak mencakup `/add`, `/view/:id`, `/edit/:id`.
- Alias di `NAV_ACTIVE_ALIASES` (`src/@core/layouts/utils.js`) supaya child Actual + group Maintenance tetap `active`.

## 2026-09-22 — Create forecast: near-term CCR/CBM attachments

- On `/forecasts/create`, after Plan Period: if near-term (0–3 months), show CCR | CBM toggle then `EntityAttachmentsSection` (`allowPending`).
- File names prefixed `CCR_` / `CBM_`; flushed to `PCR_FORECAST` after create succeeds.
- Create blocked until ≥1 pending file when near-term.

## 2026-09-22 — Maintenance ACH Friday cron (production)

- Job: `scripts/notifications/send-maintenance-achievement.ts` (`npm run notify:maint-ach[:docker]`).
- Flag: `MAINT_ACH_EMAIL_ENABLED=true` required for live send; `--dry-run` / `--force` for ops.
- Recipients: TO plant (`maintenance-actual.read` + site); CC HO `000H` via SMTP `cc`.
- Idempotency: `maintenance_achievement/{yyyy}-W{ww}/{siteId}` in `notification_log`.
- Host cron (arka-docker): Friday 07:00 WITA → `docker compose --profile tools run --rm arka-pcr-tools "npm run notify:maint-ach:docker"`.

## 2026-09-22 — Forecast BA PCR: near-term attachment gate

- Rule: Plan Periode ≤3 months ahead of submit date → wajib ≥1 file (CBM Summary / CCR guidance only; no category in DB). Past plans still required; +4 months+ free.
- `AttachmentEntityType.PCR_FORECAST`; `entityId` = string `idForecast`. Migration `20260922120000_attachment_pcr_forecast_entity`.
- Domain: `lib/forecasts/near-term-attachment.ts` → wired in `submitForecastBa` + preview flag `requiresNearTermAttachment`.
- RBAC: read `forecasts.access`; write `forecasts.update` | `forecasts.submit` | `forecasts.create`.
- UI: `SubmitBaPcrDialog` + detail forecast list via `EntityAttachmentsSection`.

## 2026-09-22 — Design: maintenance achievement email (no send)

- Draft locked: Jumat digest; TO plant site + CC HO; ACH thresholds ≥90 / &lt;70.
- Implemented preview: event `maintenance_achievement` on `/admin/email-notifications` (real ACH from DB when available). Cron/SMTP production job not enabled yet.
- Docs: `docs/maintenance-achievement-email-design.md`; helper `lib/fms/dashboard/achievement-digest.ts`.

## 2026-09-22 — activity-logs.access missing on server

- Code on host had the permission (`3cfba8f`), but `arka-pcr-tools` image was stale (catalog `MISSING`) so `rbac:seed:docker` no-oped.
- Fix: upserted row in `arka_pcr_new.permission` (`activity-logs.access`, id 79). Assign via Roles UI; users re-login.
- Future: rebuild tools image after catalog changes, or mount `lib/` when seeding; do not trust seed alone on old tools image.

## 2026-09-22 — 502 /arka-pcr after deploy

- Cause: nginx worker kept stale upstream IP (`172.18.0.10`) after `arka-pcr` recreate (`172.18.0.3`) → `connect() failed (113: Host is unreachable)`.
- Fix: `docker compose restart nginx` (reload alone not enough). Also set `proxy_set_header Connection ""` with upstream keepalive.
- Deploy checklist: after rebuild PCR, always restart nginx; verify `curl http://127.0.0.1/arka-pcr/` → 200.

## 2026-09-22 — Permission `activity-logs.access`

- Katalog: `activity-logs.access` (tier system) — view audit trail tanpa perlu `system.admin`.
- Wired: API `/api/admin/activity-logs`, route guard, menu CASL subject `activity-logs`, page ACL.
- Seed: `npm run rbac:seed` lalu assign permission ke role di UI Roles (administrator tetap via `system.admin` bypass).

## 2026-09-21 — Edit maintenance actual: unit field empty

- Cause: `useEffect` cleared `unitId` when not yet in `unitOptions` while `allUnits` still `[]` (race after load).
- Fix: wait until units loaded before clearing; keep `loadedUnit` snapshot from GET actual so select shows unit immediately.

## 2026-09-21 — Inspection photos Docker-safe URLs

- Preview via `AuthenticatedAttachmentImage` (axios blob + session) so images load under `/arka-pcr` without relying on bare `<img src>`.
- Links use `attachmentDownloadUrl()` → `apiPath` + trailing slash (`trailingSlash: true`).
- Download API guesses image MIME from extension; files stay on `UPLOAD_DIR/attachments` (compose volume).

## 2026-09-21 — Unit tab: Add Maintenance Actual + SearchableSelect unit status

- Tab Maintenance: **Add Actual** opens Vuexy Dialog (`AddMaintenanceActualDialog`) mirroring `/maintenance-actuals/add`; unit locked; plan prefilled when a plan row is selected.
- Add/Edit actual pages: Unit picker → `SearchableSelect` with status **CustomChip** badge (`toUnitSearchOption`).

## 2026-09-21 — Inspection CRUD: photo attachments

- `AttachmentEntityType.INSPECTION`; `entityId` = string `idIns`. Migration `20260921120000_attachment_inspection_entity`.
- RBAC: read `inspections.access`; upload/delete `inspections.create` / `inspections.update` via `lib/fms/attachment-auth.ts` (maintenance permissions unchanged per entity).
- UI: `EntityAttachmentsSection` in `InspectionDrawer` (above Submit). **Add**: stage images (`allowPending`) → create record → `flushPending`. **Edit**: upload immediately to existing `idIns`.
- List table (`/units/.../inspections/[typeSlug]`): **Photos** column → Vuexy customized `Dialog` (`InspectionPhotosDialog`). List API attaches `attachments` + `photoCount`.

## 2026-09-17 — Unit detail tab: FMS → Maintenance

- Tab label **Maintenance** (`?tab=maintenance`; legacy `?tab=fms` still works).
- Content matches arka-fms unit view: plans by project (year/month filter), click plan → actuals for that plan on this unit (`UnitMaintenanceTabPanel.js`).

## 2026-09-17 — Maintenance report

- Reports → **Maintenance** (`/reports/maintenance`): filter project/unit/type/date + search; Excel via `/api/exports/maintenance`.
- List API returns `data`/`allData` for report grid; accepts `projectCode` + `search`. Excel laporan memakai `reports.access` atau `maintenance-actual.read` (`exports.maintenance` dihapus).

## 2026-09-17 — FMS parity port into PCR

- Ported Fundamental Maintenance System (FMS) from arka-fms: schema (`maintenance_*`, `attachments`), App Router APIs under `lib/fms` + `/api/maintenance-*` + `/api/attachments`, UI at `/maintenance-plans|actuals|types` and `/dashboards/maintenance`.
- PCR dashboard clients moved to `/api/dashboard/pcr/stats|achievement`; legacy `/api/dashboard/stats|achievement` = FMS.
- Unit: shared `FleetUnitCache`; actuals use `fleetUnitId`. Unit detail tab **FMS**. Attachments on local disk (`UPLOAD_DIR/attachments`).
- Permissions FMS-style (`maintenance-plan.read` …) on plant_foreman / plant_superintendent / plant_manager (+ administrator via system.admin).
- Migrate: `npm run migrate:import-fms` (needs `FMS_DATABASE_URL`). Docs: `CONTEXT.md`, `docs/adr/0001-fms-parity-in-pcr.md`, `docs/fms-parity-plan.md`.
- FMS source commit: see docs/todo FMS Parity section.

## 2026-09-17 — Nav active: unit replacement detail → Actual

- `/units/:id/replacements…` highlights **Replacements > Actual** (not Units) via `isNavPathActive` aliases in `@core/layouts/utils.js`.

## 2026-09-17 — Nav: Replacements menu + Approvals after Reports

- Units no longer nests Forecast. New **Replacements** group: Forecast (`/forecasts`) + Actual (`/replacements`).
- Actual list: WO grid with View → `/units/{id}/replacements/{idMod}` (same detail UI).
- Approval group moved to the right of Reports.

## 2026-09-15 — Dashboard UI polish

- Section headers, KPI hover/emphasize, mix bars (not plain tables) for oldcore/prediction/supply.
- PCR: Operations vs Strategic split. Cannibal: Pipeline + Link/SLA blocks with clearer hierarchy.

## 2026-09-15 — Dashboard strategic insights

- PCR `/dashboard`: KPI Oldcore 80%, 60%, BER, Other Unit; tables for oldcore status, prediction, PCR type, lifetime, return-to (`stats.strategic`).
- Cannibal `/dashboard/cannibal`: KPI PCR↔cannibal links + SLA ≤24h / stage overdue / expired; table of Other Unit forecasts linked to BA.

## 2026-09-15 — E2E grill flow (local DB)

- `npm run build` OK; skenario penuh via `scripts/dev/e2e-pcr-supply-grill-flow.ts` → `docs/e2e-pcr-supply-grill-flow.md`.
- 7 jalur: warranty, PTA (Out/APS), New (On/Back zero), Repair continue/back zero, Repair Out/Dealer, Repair Other Unit + cannibal (donor E 031 → install E 077, BA `2552023293`, WO baru `id_rep=15034` di unit install).

## 2026-09-15 — Location / Lifetime / Return To / oldcore class

- Non-warranty forecast: Location + Lifetime Mode + Return To on PTA/New/Repair. Out Site destination adds Vendor OEM. APS grade Ex Repair | Used (Used = Continue Life only).
- Return To Other Unit = Repair donor only. Submit BA PCR requires linked cannibal BA (draft OK). Convert WO on Other Unit; `id_rep` = kanibal INSTALL (or new WO, then backfill INSTALL `id_rep`).
- Close Normal (including WO without forecast): Oldcore Status + Prediction Oldcore required; BER may close; labels do not change life/%. Warranty close skips them.
- Legacy `repairLifeMode=RETURN` remapped in migration to Continue Life + Original Unit.
- PTA/New Continue Life now carries `compHour` on spawn (no longer always 0).

## 2026-09-15 — Cannibal BA 5-day SLA + remaining time

- Clock starts at **Plant Submit** (`plantSubmittedAt`), not draft create. Overall expire = 5×24h. Stage: Request By / Logistic / Plant dokumentasi 1×24h; approval (SUBMITTED/OPEN) 2×24h from `approvalSubmittedAt`.
- Failsafe: permission `cannibals.reopen` (assigned to administrator dulu). **Reopen BA** restore last stage + restart 5-day clock. Atau ajukan BA baru.
- UI: kolom **Sisa waktu** (list + approval queue) + banner detail. Lazy expire on list/get + instrumentation tick 15 menit.
- Helper: `lib/cannibal/sla.ts`, `lib/cannibal/expire.ts`. Migration `20260915090000_ba_cannibal_sla_expiry`.

## 2026-09-10 — Close replacement: repair life mode on spawn & closed metrics

- `lib/replacement/close-life-policy.ts` — Repair `RETURN`/`CONTINUE_LIFE`: spawned OPEN `compHour` lanjut; closed row life dihitung normal. `BACK_TO_ZERO`: closed `compLife`/`lifePercent` = 0, spawn `compHour` = 0. Warranty/PTA/New: spawn 0 (unchanged).
- `closeReplacement()` baca `pcrSupplyCategory` + `repairLifeMode` dari forecast ter-link.
- E2E lokal 3 skenario (warranty + Repair CONTINUE + BACK_TO_ZERO): `docs/e2e-repair-life-mode-close.md`, script `scripts/dev/e2e-repair-life-close.ts`.

## 2026-09-10 — Edit Replacement full page

- Edit WO tidak lagi modal: `/units/[fleetId]/replacements/[idMod]/[idRep]/edit` (`?from=list` dari list).
- Form: `ReplacementForm.js` (section style sama dialog lama). `ReplacementDialog` dihapus (create WO tetap dari Forecast).

## 2026-09-10 — Create forecast: path first (Normal vs Warranty)

- Setelah unit + component + preview: pilih **Forecast path** (card Normal PCR vs Warranty jika under policy).
- Under policy: user wajib pilih; Normal → PCR Type + planning; Warranty → skip PCR Type, alert singkat.
- Di atas policy: auto Normal PCR (satu card), PCR Type wajib.
- Satu tombol Create sesuai jalur (bukan dua tombol di footer).

## 2026-09-09 — Model-components select: full list without pageSize

- `GET /api/model-components` selalu `parseListPagination` → default `pageSize: 10`, jadi select Component di create forecast (dll.) terpotong.
- Fix: `parseOptionalPageFromSearchParams` — tanpa `page`/`pageSize` = semua row (filter `fleetModelId` tetap). DataGrid admin tetap kirim pagination.
- Caller select (forecast, SOS, inspection, replacement, report) tidak lagi kirim `pageSize: 100/200` (yang kena `MAX_PAGE_SIZE` 100).

## 2026-09-09 — Hide Auto Generate forecast button

- Tombol **Auto Generate** disembunyikan di `/forecasts` dan tab Forecast unit. **Add Forecast** + **Bulk Refresh** tetap. Endpoint `POST /api/forecasts/generate` tidak dihapus.

## 2026-09-09 — PCR type capture (submit gate, Edit, Update Tipe PCR)

- Kolom `pcr_forecast`: `pcr_supply_category`, `repair_site`, `repair_vendor_kind`, `repair_dealer_name`, `repair_life_mode`. Null pada warranty dan row lama.
- Create non-warranty wajib PTA Reman / Komponen Baru / Repair (nested Repair). Warranty create tidak isi field ini.
- Submit BA (preview + POST) ditolak jika non-warranty dan kategori kosong. List: Submit BA disembunyikan sampai tipe terisi; **Edit** di PENDING/REJECTED.
- BA sudah submit + kategori masih kosong: tombol **Update Tipe PCR** → `POST /api/forecasts/:id/pcr-type` (bukan edit penuh).
- Remark create: cylinder/silinder/suspension/suspensi → Reseal; engine → Top Overhaul; ganti komponen = isi ulang.
- Belum: recount produksi SSH.

## 2026-09-10 — Forecast remark auto-fill (Reseal / Top Overhaul)

- `resolveForecastRemark(remark, compDesc)` — cylinder/silinder/suspension/suspensi → **Reseal**; engine → **Top Overhaul**.
- Dipakai create/update/generate, `flattenForecastBaFields` (list/export/detail), convert WO, form create/edit.

## 2026-09-10 — Repair approval chain stops at Plant Manager

- Normal PCR + `pcrSupplyCategory=REPAIR` → seed/approve/notify/UI pakai rantai pendek PS→PM→PLM (sama warranty), **bukan** `isWarranty`.
- `getForecastApprovalChain({ isWarranty, pcrSupplyCategory })` + `PCR_FORECAST_SHORT_APPROVAL_CHAIN`.
- PTA Reman / New Component tetap full chain sampai PD.

## 2026-09-10 — Edit forecast: forecast path untuk row legacy

- `ForecastEditForm` pakai `ForecastCreatePathPicker` (sama seperti create): Normal PCR vs Warranty.
- Row legacy (`isWarranty=false`, `pcrSupplyCategory=null`): `storedForecastPath` → null; under policy wajib pilih path; di atas policy auto Normal.
- `PUT /forecasts/:id` menerima `isWarranty`; `updateForecast` clears/set PCR fields via `toPcrSupplyPrismaData`.
- Helper: `storedForecastPath`, `resolveForecastPath` di `lib/forecasts/pcr-supply.ts`.

## 2026-09-09 — Forecast list filters follow grid columns

- Toolbar `/forecasts` menambah filter per kolom: Model Unit, Unit No, Component, HM, Policy, Life %, SOS, CBM, Plan Periode, Site, Quarter, Status (termasuk Warranty).
- Parse query di `lib/forecasts/list-query.ts` (grid + export Excel). Angka id-ID `18.000` = 18000; `24.9` tetap desimal. Status `WARRANTY` → `isWarranty`, bukan `forecastStatus`.
- CBM Normal = `NORMAL|GOOD`, Attention = `ATTENTION|MONITOR` (sama seperti chip).

## 2026-09-09 — Forecast create category / Repair nested (domain only, PROPOSED)

- Category **wajib** create: `PTA_REMAN` | `NEW_COMPONENT` | `REPAIR`. Bukan `is_warranty`.
- Repair only: `ON_SITE` | `OUT_SITE`; Out Site → `APS` | `DEALER`; `dealerName` iff Dealer. `APS` tidak dijabarkan.
- `repairLifeMode` semua path Repair: `RETURN` | `CONTINUE_LIFE` | `BACK_TO_ZERO`. RETURN dan CONTINUE_LIFE wording life sama — **open**, jangan collapse.
- Approval: PTA+New `FULL_TO_PD`; Repair `SHORT_TO_PLM`. Close Repair tetap PR–PO. Life reset **bukan** dari approval.
- Remark default (`pcr_forecast.remark`): Cylinder/Suspension → Reseal; Engine → Top Overhaul; else kosong.
- Docs: `docs/pcr-supply-kinds-glossary.md`, ADR di `docs/decisions.md` tetap **PROPOSED**.

## 2026-09-09 — Create forecast console: outlined Card + elevation 7

- Vuexy `MuiCard` default `elevation: 7`. `ForecastComponentPreview` pakai `variant="outlined"` → MUI prop-type warning saat komponen terpilih.
- Fix: `elevation={0}` pada outlined Card. Pesan `unload is not allowed` dari inspector Cursor, bukan app.

## 2026-09-09 — Forecast create/edit are full pages

- Modal `ForecastDialog` / `ForecastEditDialog` diganti halaman `/forecasts/create` dan `/forecasts/[id]/edit`.
- Query create: `fleetUnitId`, `idMod`, `idRep`, `from` (return path in-app). Detail/edit tetap `from=unit|approvals` + `fleetId`.
- Convert / Submit BA PCR tetap dialog.

## 2026-09-07 — Print logo URL missing basePath

- Cetak BA Kanibal + BA PCR pakai `<img src="/images/arka-logo.png">` → di Docker jadi `http://host/images/...` (404). Favicon sudah `withBasePath`.
- Fix: `src={withBasePath('/images/arka-logo.png')}` → `/arka-pcr/images/arka-logo.png`.

## 2026-09-07 — Cannibal list delete confirm

- List `/cannibals` Delete tidak langsung hapus; buka `DeleteConfirmDialog` (sama seperti forecast/HM).
- Confirm baru panggil `DELETE /cannibals/:id`. Hanya DRAFT.

## 2026-09-02 — Double `/arka-pcr/arka-pcr/...` URLs

- **Cause (auth)**: `NEXTAUTH_URL=http://host/arka-pcr` → next-auth `basePath=/arka-pcr` (drops `/api/auth`). Mixed with Next `basePath=/arka-pcr`, already-prefixed paths become `/arka-pcr/arka-pcr/...`.
- **Cause (router)**: Next **13.3.2** `addBasePath` always prefixes (no `hasBasePath` guard). Any `router.push('/arka-pcr/units')` or Link href that already includes basePath doubles. Contaminated `asPath` then looks like `/arka-pcr/units/`.
- **Fix**: `NEXTAUTH_URL=http://host/arka-pcr/api/auth`; `AUTH_URL=http://host/arka-pcr` for emails. `SessionProvider` → `nextAuthBasePath()`. Login `returnUrl`/`callbackUrl` via `toRouterPath`. `patchRouterBasePath()` in `_app` strips before push/replace + self-heals double address bar. `withBasePath` idempotent; hard `window.location` → `withBasePath('/login/')`.
- Rule: Next `Link`/`router.push` **without** basePath; `fetch`/`window.open`/`location` **with** `withBasePath`/`apiPath`.

## 2026-09-01 — Close WO: normal vs warranty forecast requirements

- **Normal forecast** (`is_warranty = false`): wajib MR, PR, PO, oldcore return; **installation report PDF** hanya jika komponen **MAJOR**.
- **Warranty forecast** (`is_warranty = true`): MR/PR/PO tidak wajib; **installation report PDF** hanya jika komponen **MAJOR**.
- Logic: `lib/replacement/close-requirements.ts`, `closeReplacement`, `CloseReplacementDialog`, `linkedForecast.isWarranty`.
- Upload PDF: `POST /api/replacements/[id]/report` → disk `UPLOAD_DIR/replacements/{idRep}/`. Nginx `client_max_body_size 55m` (selaras max 50 MB).

## 2026-09-01 — Submit BA PCR: harga quote tidak boleh di-reset refresh

- Penyebab: `submitForecastBa` memanggil `refreshForecastMetrics` yang menimpa `priceComponent` dengan harga model-component (`commod.price`), sering 0/null.
- Fix: `refreshForecastMetrics` tidak lagi mengubah `priceComponent` — harga quote dari create/edit tetap dipakai saat submit BA dan bulk refresh.

## 2026-09-01 — Warranty Forecast (PS→PM→PLM)

- Flag `pcr_forecast.is_warranty` set at create; eligible only if snapshot `lifePercent < 100`.
- BA seed/fullyApproved/notify/UI print resolve chain via `getForecastApprovalChain(isWarranty)` — warranty stops at PLM (no OD/FD/PD).
- Dual create buttons in `ForecastCreateForm` when under policy; list/detail chip + BA “Pergantian Warranty”.
- Migration `20260901100000_pcr_forecast_is_warranty`. If `prisma generate` EPERM on Windows, stop Next.js then regenerate.

## 2026-08-31 — arka-docker pull = pull + rebuild

- "Pull di arka-docker" (dan semakna) = `git pull` di `/home/skyone/stack/apps/app81/arka-pcr`, lalu `docker compose build arka-pcr` + `up -d --no-deps arka-pcr`.
- Jangan timpa `.env` server. Pastikan container Up/healthy sebelum selesai. Skill: `ssh-arka-docker`.

## 2026-08-31 — Report date format 01 Jan 2000

- Summary report grids pakai `formatDisplayDate` (`src/utils/date-format.js`) → `01 Jan 2000`.
- Excel exports (PCR, forecast, cannibal, condition, inspection, SOS + per-unit) pakai `formatDisplayDate` di `lib/utils/date-only.ts`.
- Plan Periode tetap short label (`Jul-26`).

## 2026-08-31 — Models Add Mapping: component list truncated

- Dialog mapping kirim `pageSize: 500` → `parseOptionalPageFromSearchParams` aktif → `MAX_PAGE_SIZE` **100**. Master `comp` ~400+ baris.
- Fix: GET `/api/components` tanpa page/pageSize (full list), sama seperti forecast matrix. Label opsi sertakan `compType` bila ada.

## 2026-08-31 — Docker build: getCannibalApprovalProjectCode weak type

- `next build` gagal: (1) weak type `getCannibalApprovalProjectCode` vs `mapCannibalRecord`; (2) ESLint padding/newline di approval-labels, CannibalTransferForm, ForecastTableHeader.
- Fix: terima `ba: unknown`; blank line sebelum multiline-const / return / comment. `npm run build` lokal lolos.

## 2026-08-31 — SearchableSelect for remaining PCR dropdowns

- Remaining ARKA PCR `CustomTextField select` / MUI `Select` filters and form dropdowns now use `src/@core/components/mui/searchable-select`.
- Vuexy demo pages (`src/views/forms/**`, `src/pages/forms/**`, invoice/calendar/chat/email, `user/view/**`) were left unchanged.
- `onChange` stays `e.target.value` (same as CustomTextField select). Multiple project scope in Add User uses `multiple` + array value.
- Radios, toggles, date/month inputs, and print views were not converted.

## 2026-08-31 — Export cannibal: HM Component Remove/Install

- Excel `/api/exports/cannibals` menambah kolom `HM Component Remove` dan `HM Component Install` dari `pairs.*.hmComp`.

## 2026-08-31 — Cannibal unit picker terpotong 100

- Form kirim `pageSize: 500` → `parseOptionalPageFromSearchParams` aktif → `MAX_PAGE_SIZE` **100**. Bukan filter status.
- Fix: fetch unscoped tanpa pageSize; `listUnitsByProjectUnscoped` mengembalikan semua unit project.

## 2026-08-31 — Cannibal approval scope = project BA

- Gate PS/PM, antrian `/approvals`, dan email recipient memakai `ba.projectCode` saja (`getCannibalApprovalProjectCode`).
- Project unit REMOVE/INSTALL tidak mempengaruhi siapa yang boleh approve / siapa yang dapat notifikasi.

## 2026-08-31 — Cannibal: project unit unscoped + status form

- REMOVE/INSTALL: daftar project **tidak** di-scope user (`/fleet/projects?unscoped=1`); unit mengikuti project sisi itu (`/fleet/units?unscoped=1`).
- Save BA boleh pakai unit di luar scope user (`ensureEquipmentCache(..., { ignoreProjectScope: true })`).
- Project/unit REMOVE dan INSTALL independen; ganti project BA tidak mengubah transfer.
- Cannibalized Component Status: Good / Damaged / Worn disembunyikan (kecuali BA lama yang sudah memakai).

## 2026-08-31 — `.env` tidak boleh ke GitHub

- `.gitignore` sebelumnya hanya `.env*.local`, jadi `.env` tetap ter-track dan sudah ada di `origin/main`.
- Fix: ignore `.env` + `.env.*`, kecuali template `.env.example` / `.env.*.example`; `git rm --cached .env` (file lokal tetap ada).
- File sudah pernah ter-push: hapus dari tree saja tidak membersihkan history. Rotate secret yang pernah masuk repo setelah commit+push ke GitHub.

## 2026-08-28 — Create forecast: harga quote tidak tersimpan

- Penyebab: (1) auto-fill harga dari model-component bisa menimpa input user saat preview selesai load (race); (2) format `1.500.000` ter-parse `Number()` jadi `1.5` → server pakai `snapshot.priceComponent` (harga lama di WEB).
- Fix: prefill cek `priceTouched` di dalam `setForm`; `parsePriceComponentValue` shared (`lib/utils/price-component.ts`) untuk client + Zod; validasi eksplisit di dialog bila field harga terisi tapi invalid.

## 2026-08-27 — User Manual v2.0

- `docs/user-manual/ARKA-PCR-User-Manual.md` diperbarui (Bahasa Indonesia) + screenshot di `docs/user-manual/images/`.
- Capture: `node scripts/capture-user-manual-screenshots.mjs` (Chrome `channel: 'chrome'`, login seed `admin` / `admin123`).
- Screenshot Forecast/BA PCR detail kosong di dataset remigrasi (forecast = 0); list + Auto Generate tetap didokumentasikan. Cannibal/WO/SOS/Inspection pakai data live.

## 2026-08-27 — SAP Service Layer di Docker (192.168.32.146)

- Container **tidak resolve** `arkasrv2` (`EAI_AGAIN`). Host Docker **bisa** TCP ke Service Layer `192.168.32.26:50000` (cert CN `ARKASRV2`, expired Oct 2025 — `SAP_B1_TLS_REJECT_UNAUTHORIZED=false` tetap perlu).
- Fix DNS: `extra_hosts: arkasrv2:192.168.32.26` pada `arka-pcr` + `arka-pcr-tools` di `/home/skyone/stack/docker-compose.yml` (snippet repo: `deploy/docker-compose.arka-pcr.snippet.yml`). Setelah recreate, lookup `arkasrv2` → `192.168.32.26`.
- CompanyDB **`SBO_ARKA_NEW` → 401 Login failed**; **`SBO_AAP_NEW` → 200 + B1SESSION** (sama `.env.local`). Ping tools: `ok: true`, group Sparepart 114 ada. Recreate wajib setelah ubah `.env`.
- Jangan `npm run sap:ping` di tools (`--env-file=.env.local`). Pakai `npx tsx scripts/ping-sap-b1.ts`.

## 2026-08-27 — Remigrasi dump 26 Aug ke Docker `arka_pcr_new` (192.168.32.146)

- App dihentikan selama impor. Backup pre-legacy: `backup/arka_pcr_new_pre_legacy_20260827-101751.sql.gz`. Staging `arka_pcr_legacy` di MySQL Docker (GRANT user `arka-pcr`).
- Import besar via Prisma `$queryRawUnsafe` (tools image tanpa mysql CLI). Pagination + `DATE_FORMAT` untuk replacement/sos/inspection/ba/kanibal (hindari P2010 full-table).
- HM resume sempat duplikat (419471) karena `createMany skipDuplicates` tanpa unique index. Dedup keep `MIN(id_hm)` per `(id_unit, date_hm, hm_unit)` → **245510** (backup `backup/arka_pcr_new_hm_before_dedup_20260827-105420.sql.gz`).
- Count server = lokal: hm 245510, replacement 12569, sos 8882, inspection 2512, condition 1168, ba 2522, ba_approval 4144, kanibal 4825, commod 4248, user **1** (seed), forecast 0. Mapping 540/991 fleet.
- `arka-pcr` Up lagi; URL `http://192.168.32.146:8081`. Login seed `admin` / `admin123` — ganti password segera.
- Skrip pagination ada di laptop (belum tentu ter-commit). Tools run: mount `scripts/` + `npx tsx scripts/migration/...` (jangan `npm run migrate:*` yang `--env-file=.env.local`).

## 2026-08-27 — Remigrasi dump 26 Aug ke `arka_pcr_new` lokal

- Reset DB v2 → 24 migrasi + seed (`admin` / `admin123`, 1 user; **user legacy tidak diimpor**).
- Fleet sync: 991 unit. Fix `sync-cache.ts`: upsert `fleet_model_cache` dulu dari fetch equipment yang sama (hindari FK `fleet_model_id` kosong).
- Mapping: 540/542 unit, 198 model. Unmapped unit: `T 1`, `DZ 0456`. Unmapped model: `EH1100-3 A`, `Pantera 1101`, `ET 110 PS DUMP/TRUCK`.
- Hasil v2 vs legacy: hm 245510 / 437066 (skip ~191k: duplikat unit+tanggal+hm + 786 tanggal invalid); replacement 12569 / 14949; sos 8882 / 9716; inspection 2512 / 2607; ba 2522 / 2567; kanibal 4825 / 5140; condition 1168 (recompute); commod 4248 (43 remap); forecast 0 (tidak ada di dump).
- CSV mapping gitignored. Target berikutnya: ulang pipeline di server Docker.

## 2026-08-27 — Dump legacy `arka_pcr.sql` (26 Aug 2026) diimpor ke staging

- Sumber: `C:\Users\Frizky Ramadhan\Downloads\arka_pcr.sql` (phpMyAdmin, 24 MB, gen 26 Aug 2026 10:21).
- Salinan kerja: `data/migration/legacy.sql` (gitignored). Impor ke `arka_pcr_legacy` lokal — **semua data operasional utuh**.
- Tabel `user` (54 baris) tetap di staging legacy, **tidak** dipindah ke v2 (RBAC seed terpisah).
- Count exact: ba 2567, kanibal 5140, replacement 14949, hm 437066, sos 9716, inspection 2607, condition 1325, commod 4332, comp 404, unit 542, model 199, project 17.
- Tidak ada `pcr_forecast` di dump (impor Excel opsional).
- Pipeline ke `arka_pcr_new` **belum** dijalankan: DB lokal masih isi staging 4 Jun 2026; butuh mapping CSV baru + target kosong/cutover.

## 2026-08-26 — Replay-safe Prisma migrations (fresh Docker DB)

- Server P3018 `20260623140000`: MySQL 1553 — tidak bisa DROP unique `ba_pcr_id_forecast_key` selama FK `ba_pcr_id_forecast_fkey` masih ada. Fix: DROP FK → DROP unique → restore FK → add `is_active`.
- `20260624120000` pakai `AFTER statement_confirmed_at` padahal kolom itu baru ada di `20260630120000`.
- Folder `20260812050000_notification_log` kosong (P3015); SQL CREATE `notification_log` dipulihkan; `20260812120000` tetap no-op.
- `20260820120000`: `id_caused` nullable harus recreate FK `ON DELETE SET NULL`.
- Unique approval index di SQL disamakan ke `pcr_forecast_approval_id_ba_pcr_level_key` (nama Prisma default, sama dengan DB lokal).
- Verified: `prisma migrate deploy` di DB kosong `arka_pcr_migrate_verify` (24/24) + `migrate diff` kosong vs `schema.prisma` + `npm run build` OK.
- Deploy: pull/rebuild image → DROP/CREATE `arka_pcr_new` di server → `up -d` (jangan hanya hapus baris `_prisma_migrations`).

## 2026-08-26 — Fix migrate P3018/P3009 `20260619100000`

- Root cause: `migration.sql` DROP INDEX `uq_forecast_approval_level` — index itu **belum ada** di DB fresh; nama dari init adalah `pcr_forecast_approval_id_forecast_level_key`.
- Error server: `Can't DROP 'uq_forecast_approval_level'` (1091) → P3018 → restart loop P3009.
- Fix: DROP nama index init; pindahkan `DROP INDEX pcr_forecast_status_ba_pcr_status_idx` sebelum DROP kolom `ba_pcr_status`.
- Deploy: sync file → **rebuild** image `arka-pcr` → DROP/CREATE `arka_pcr_new` → `up -d`.

## 2026-08-21 — Cannibal print checkbox compact

- Record & Documentation / planning print no longer uses bulky MUI `Checkbox`.
- Shared `CannibalPrintCheckbox.js` (`PrintCheckbox` 10×10 + `PrintCheckItem`) used by planning + statements/status print sections.


## 2026-08-26 — Kurangi spam email notifikasi

- Hapus event/cron `due_overdue` (`scripts/notify-due-overdue.ts`, `npm run notify:due-overdue`).
- BA PCR: level PS/PM `projectScoped: true`; penerima email = user project BA **atau** HO `000H`.
- Approve final: hanya `fully_approved` (tanpa `approval_decision` ganda ke submitter).
- Dedupe key handoff/requestor/decision: stabil (tanpa `Date.now()`).

## 2026-08-20 — Cannibal Request By (form Rev 5)

- Kolom baru di `ba`: `cannibal_request_role`, `requested_by`, `requested_confirmed_at`, `requested_reject_remark`. `id_caused` jadi nullable. Tabel `kanibal` tidak berubah.
- Role baru `production_superintendent` (Supt. Production requester) — `cannibals.access` saja, bukan `plant_superintendent`.
- Alur: Plant (`DRAFT`) → `PENDING_REQUESTOR` → Logistics → Documentation → PS–PD. Hanya user `requested_by` yang confirm/reject.
- Reject → `REJECTED` (acuan naikkan order P1, remark wajib). Plant edit + submit ulang selalu masuk `PENDING_REQUESTOR` lagi. BA lama yang sudah `PENDING_LOGISTICS+` tidak dipaksa lewat gerbang baru.
- Form/print baru: sembunyikan Symptom, Failure Cause, RESEAL ONLY. REQUEST BY cetakan = requestor + jabatan. Cetakan Rev 5: layout 3 kolom Plant | Request By | Component Status, baris bawah Logistic; komponen `CannibalPrintFormSections.js`.
- API: `GET /api/cannibals/requestors`, `POST .../submit-to-requestor`, `.../confirm-requestor`, `.../reject-requestor`.
- Email: `cannibal_requestor_pending` → requestor; `cannibal_requestor_confirmed` → plant; `cannibal_requestor_rejected` → plant (+ remark); logistics tetap `cannibal_handoff` TO_LOGISTICS.
- Setelah deploy: `npx prisma migrate deploy` + `npm run rbac:seed`.
- Validasi form (`lib/validations/cannibal.ts`) hanya boleh import `requestor-roles.ts`, bukan `requestor.ts` (Prisma). Kalau tidak, `/cannibals` error `DATABASE_URL tidak diset` di browser.


## 2026-08-20 — Grill form BA Kanibal Rev 5 vs arka-pcr-new

- Tabel `kanibal` tidak perlu kolom baru. Gap ada di header `ba` + RBAC, bukan baris REMOVE/INSTALL.
- Plant/Logistic pilih-satu **sudah ada** (radio + boolean flags). Pertanyaan L1/L2/`user.sign` dari app PHP **tidak berlaku** di sini.
- RESEAL ONLY: sembunyikan di form baru, baris `ba_status` tidak dihapus. Form/kolom grilling tertutup; implementasi belum dimulai.
- REQUEST BY cetakan sekarang = Foreman (`statementRequestedBy`), bukan user dari jabatan form.
- Glossary: `docs/domain/ba-kanibal-glossary.md`.


## 2026-08-19 — Hapus UI RUL Estimate (AI)

- Kolom "RUL Estimate (AI)" dihapus dari list forecast dan riwayat replacement; tile di `ForecastDetailSummary` ikut dihapus.
- Snapshot forecast / auto-generate / refresh tidak lagi menghitung regresi RUL. Helper `lib/calculations/rul.ts` dan kolom DB `pcr_forecast.rul_*` dibiarkan (tidak di-drop).

## 2026-09-21 — Activity log filters + maintenance FMS

- Admin `/admin/activity-logs`: filter advanced — Log, Event, Subject, **Causer**, Project, Date From/To, Clear.
- API meta mengembalikan `causers[]`; list mendukung `causerId`, `projectCode`, `dateFrom`, `dateTo`.
- Hook baru: `maintenance-plans` + `maintenance-actuals` CRUD (+ import plan = 1 ringkasan). Subject cuid disimpan di `properties.entityId` (kolom `subject_id` tetap Int).

## 2026-08-19 — Cannibal list actions = forecast dropdown

- Kolom Action di `/cannibals` memakai `TableRowActionSelect` (dropdown compact) seperti list forecast, bukan deretan icon button.
- Lebar kolom list cannibal & forecast dinormalisasi (`flex` ~0.75–1.5 + minWidth header) agar mengisi lebar card, bukan menyisakan space kosong di kanan.
- Icon meta baru: `submit-to-logistics`, `execution`, `cancel` (`src/@core/components/table-row-actions`).

## 2026-08-13 — Activity log (Spatie-style)

- Tabel `activity_log`: log_name, description, subject_type/id, event, causer_type/id, properties, attribute_changes.
- API fluent: `activity().causedBy(session).performedOn('PcrForecast', id).log('...')` atau `logActivity({...})`.
- Fail-soft; `ACTIVITYLOG_ENABLED=false` menonaktifkan tulis.
- Admin: `/admin/activity-logs` (`system.admin`). Cleanup: `npm run activitylog:clean`.
- Hook: user CRUD; forecast CRUD + submit/approve/reject; cannibal create/delete/submit/approve/reject + edit plant/logistic/execution/planning + handoff TO_LOGISTICS / STATEMENT_CONFIRMED; replacement CRUD/close/reopen/report; SOS/inspection CRUD; hour-meter CRUD + import summary; condition recompute (`POST /api/conditions`).

## 2026-08-13 — MAIL_ENABLED runtime toggle

- Admin switch On/Off di `/admin/email-notifications` (Runtime status).
- Persist `data/runtime-settings.json` (gitignore); override env `MAIL_ENABLED` tanpa restart.
- API: `PATCH /api/admin/email-test` `{ mailEnabled: boolean }` (`system.admin`).
- `isMailEnabled()` baca override dulu, baru fallback env.

## 2026-08-12 — Email notifications (Nodemailer SMTP)

- Transport: **Nodemailer** + SMTP (`SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM`, `MAIL_ENABLED`).
- Dev: Mailpit/smtp4dev `127.0.0.1:1025`; prod: corporate relay (e.g. `mail.arka.co.id`).
- Modul: `lib/notifications/` — fail-soft, audit `notification_log`, recipients via RBAC.
- Admin trial: `/admin/email-notifications` (system.admin).

## 2026-08-10 — Cannibal: documentation before approval

- Alur baru: Plant → Logistics → **Record & Documentation** (`PENDING_DOCUMENT`) → Approval (PS→PD) → Ready to Close (`APPROVED`) → Closed.
- Logistics confirm **tidak** lagi auto-promote ke approval; status jadi `PENDING_DOCUMENT`.
- Di `PENDING_DOCUMENT`: satu dialog **Update Documentation** (planning action + MR/PR + WO + catatan); tombol Planning terpisah disembunyikan.
- Sebelum `POST .../submit`: wajib **MR# + PR#** + WO REMOVE/INSTALL + `executionNotes`. Centang `documentationComplete` tidak lagi dipakai (2026-10-09).
- Close tetap di `APPROVED`.
- Level approval tidak berubah: PS → PM → OGM → PGM → OD → PD.

## 2026-08-06 — Cannibal approval: PLM→PGM + order OGM sebelum PGM

- Chain cannibal: **PS → PM → OGM → PGM → OD → PD** (`lib/approval/registry.ts`).
- `PLM` (Plant Manager) diganti **`PGM` (Plant General Manager)**; posisi ditukar dengan OGM.
- BA PCR tetap memakai level **PLM** (Plant Manager).
- Migrasi: `npx tsx --env-file=.env.local scripts/approval/migrate-cannibal-plm-to-pgm.ts` lalu `npm run rbac:seed`.
- Jika PGM sudah APPROVED sementara OGM belum → PGM (dan OD/PD jika perlu) di-reset ke PENDING.

## 2026-08-06 — Cannibal approval: President Director (PD)

- Chain cannibal menambah **PD** setelah OD.
- Role `president_director` mendapat `cannibals.approve.PD` (+ `cannibals.access`).
- Backfill: `npx tsx scripts/approval/backfill-approval-level.ts --chain=CANNIBAL --level=PD`

## 2026-07-17 — Production Docker packaging (pre-deploy)

- Target produksi: Debian Docker Compose `/home/skyone/stack` (bukan XAMPP).
- App = Next.js container `arka-pcr` di `apps/app81/arka-pcr`; DB host `mysql` di `appnet`.
- Artefak: `Dockerfile` (runner + tools), `deploy/docker-compose.arka-pcr.snippet.yml`, `deploy/nginx/arka-pcr.conf`, `deploy/env.production.example`.
- Belum deploy ke server sampai user kirim akses SSH + bilang "deploy ke server" — lihat `docs/deployment-access-checklist.md`.
- Cutover data: remigrasi penuh dari dump legacy setelah freeze (staging Juni sudah stale).

## 2026-07-17 — Cannibal dashboard KPI recalculation

- Legacy BA often stays `OPEN` after L1–L3 APPROVED; also uses `CLOSE`/`CANCEL` instead of `CLOSED`/`CANCELLED`.
- Dashboard now classifies via `lib/dashboard/cannibal-status.ts`: fully-approved legacy OPEN → closed; CLOSE→closed; CANCEL→cancelled.
- In Approval excludes those legacy-complete OPEN rows so Total/In Approval are not inflated into the thousands.

## 2026-07-17 — Cannibal dashboard

- Route `/dashboard/cannibal` — pipeline KPI, status mix donut, Ach trend, volume chart, achievement table (project × posting month), approval backlog, recent active BA.
- API: `GET /api/dashboard/cannibal-stats?year=`, `GET /api/dashboard/cannibal-achievement?year=`.
- Ach%: Closed / Total BA (CANCELLED excluded); Open = non-closed active statuses.
- Nav: Dashboard group → PCR + Cannibal (`cannibals.access`).

## 2026-07-16 — Auto-generate: unique constraint `pcr_forecast_id_rep_key`

- Penyebab: forecast soft-deleted (sebelum fix unlink) masih menyimpan `id_rep`; auto-generate membuat forecast baru untuk unit+komponen yang sama dan mencoba `id_rep` yang sama → unique violation.
- Fix: `lib/forecasts/id-rep-link.ts` (`resolveLinkableIdRep`) — reclaim `id_rep` dari baris soft-deleted; skip link bila dipakai forecast aktif (mis. CLOSED). Dipakai di `createForecast`, `refreshForecastMetrics`, `generateForecasts`.

## 2026-07-16 — Hapus forecast: putus tautan WO + sembunyikan Delete setelah submit

- Soft-delete forecast (`deleteForecast` / `deleteAllForecastsForUnit`) sekarang juga set `idRep: null` agar replacement tidak lagi menampilkan link PCR Forecast ke forecast terhapus.
- Query replacement memfilter `forecast: { where: { deletedAt: null } }`; `mapReplacementLinkedForecast` mengabaikan baris dengan `deletedAt`.
- UI Delete forecast (grid + halaman detail) memakai `canDeleteForecastRow` — hanya OPEN + BA `PENDING`/`REJECTED`, selaras dengan server `canDeleteForecast`.

## 2026-07-16 — Friendly SAP error messages (Document Chain / drawer)

- Technical Node/network errors (e.g. `getaddrinfo ENOTFOUND arkasrv2`) were shown raw in SAP Document Chain & drawer.
- Added `lib/sap-b1/error-messages.ts` (`toFriendlySapErrorMessage`) — maps DNS, connection refused/reset, timeout, TLS, auth, and config errors to short English UI copy.
- Applied in `fetch.ts` / `session.ts`, API routes (`/api/sap/documents`, `/chain`, `/search`, `/materials`), and client `sap-document-utils.js` + Chain/Drawer catch handlers.
- **Bugfix**: client remapped friendly host message containing "host not found" via broad `includes('not found')` → showed "Document not found in SAP." Fix: exact/idempotent friendly set + narrower document-not-found match; rephrase to "hostname could not be resolved".
- Tests: `tests/lib/sap-b1/error-messages.test.ts`.

## 2026-07-16 — Kombinasi lead-time SAP ke rekomendasi PR — AI #8

- `scripts/capture-sap-lead-time.ts` — sisir `Replacement` dengan `prNo`+`poNo` terisi & belum pernah dicatat (`sapLeadTimeSample: null`), ambil `DocDate` PR/PO via `lib/sap-b1/documents-service.ts`, hitung `leadTimeDays = poDate - prDate`, simpan ke `sap_lead_time_sample` (unique per `idRep`, idempotent). `miDate` best-effort dari `getMisForWo` (tidak menggagalkan sample bila tidak ketemu). `npm run sap:capture-lead-time`.
- Dites terhadap data nyata: 2 replacement kandidat (prNo+poNo terisi), 1 berhasil di-capture (leadTimeDays=14, compType MID LIFE dari SAP asli), 1 skip (PR/PO dummy, tidak ada di SAP). Re-run kedua kali: idempotent (kandidat tersisa 1, tetap skip).
- `lib/sap-b1/lead-time.ts` (`getLeadTimeStatsForCompType`) — agregasi on-demand (avg + count) langsung dari `sap_lead_time_sample` per `compType`, tanpa tabel stat terpisah (sesuai rencana — sample masih sedikit di fase awal).
- `lib/calculations/rul.ts` (`applyLeadTimeRecommendation`) — tempel `recommendedProcurementDate = estimatedDate - avgLeadTimeDays` ke hasil `estimateRulByRegression`, hanya bila `sampleCount >= 5` (default threshold), supaya tidak menyesatkan saat data historis masih sedikit. Fungsi murni (tanpa I/O), dites dengan data sintetis di `tests/lib/calculations/rul.test.ts`.
- **Tidak dipersist** ke `pcr_forecast` (tidak ada migration baru) — dihitung on-the-fly hanya di `getForecastById` (`lib/forecasts/service.ts`, field `rulRecommendedProcurementDate`) untuk halaman detail forecast tunggal saja, supaya tidak menambah N+1 query di list/grid.
- UI: baris kecil "Rekomendasi mulai PR: <tanggal>" di tile "RUL Estimate (AI)" (`ForecastDetailSummary.js`) — hanya muncul jika data lead-time cukup.
- Verifikasi end-to-end lewat script sementara: dengan 5 sample compType (rata-rata 16 hari), `recommendedProcurementDate` terhitung benar (`estimatedDate - 16 hari`); kategori tanpa sample tetap `null`.

## 2026-07-16 — RUL by AI (regresi statistik) — AI #1

- `lib/calculations/rul.ts` (`estimateRulByRegression`) — regresi linear least-squares atas histori HM unit (window 12 bulan, fallback ke semua data jika < 3 titik dalam window). Return `null` bila data < 2 titik, slope <= 0 (HM tidak naik), atau komponen sudah overdue (`currentLife >= policy` — proyeksi mundur hanya menghasilkan tanggal masa lalu yang membingungkan; ditemukan lewat smoke test riil sebelum guard ditambah).
- Confidence range dari standard error slope (bukan interval prediksi penuh) — `n <= 2` → confidence null (variance residual tak terdefinisi).
- **Tidak menggantikan** `lifePercent`/Next Replacement Date — murni info tambahan, ditampilkan berdampingan.
- Kolom baru `pcr_forecast.rul_estimated_date/rul_confidence_low_date/rul_confidence_high_date/rul_method/rul_computed_at` — diisi di `buildForecastSnapshot` (`lib/forecasts/build-snapshot.ts`) via `getUnitHmReadingsForRul` (`lib/hour-meter/service.ts`, shared dengan `lib/replacement/component-detail.ts`); dipersist di `createForecast`/`refreshForecastMetrics`/`generateForecasts` (`lib/forecasts/service.ts`).
- Halaman detail Replacement (`getReplacementComponentDetail`) dan Forecast — field `rulEstimate`/`rul*` dihitung on-the-fly / disimpan, ditampilkan di `ForecastDetailSummary.js` (tile ke-5), `forecastGridColumns.js` (kolom baru setelah Life %), dan halaman detail replacement per unit (kolom setelah Next Replacement Date) — semua dengan tooltip "referensi tambahan, bukan pengganti".
- Verifikasi end-to-end: `refreshForecastMetrics` dites terhadap forecast nyata (`idForecast=11`, unit 104) — kolom `rul_*` tersimpan benar ke DB.

## 2026-08-12 — Debug & SAP admin cleanup

- **Forecast debug purge** dinonaktifkan: tombol Delete All (Debug), `DELETE /api/forecasts/debug/purge-all`, dan `purgeAllForecastsDebug` di-comment di `lib/forecasts/service.ts`.
- **SAP Integration admin** dihapus: `/admin/sap-integration`, `SapHealthBanner`, `scripts/sap-health-check.ts`, `scripts/reconcile-sap-pcr-status.ts`, API `health-status` / `reconciliation`, npm `sap:health-check` & `sap:reconcile`. Tabel `sap_health_check_log` / `sap_reconciliation_log` tetap. Ping manual: `npm run sap:ping` / `GET /api/sap/health`.

## 2026-07-16 — SAP B1 reliability (#1-#3, #5-#6)

- **Health check (#1)** *(UI/script dihapus 2026-08-12)*: dulu `scripts/sap-health-check.ts` → `sap_health_check_log`; banner + halaman admin. Sekarang: `npm run sap:ping` / `GET /api/sap/health`.
- **Cache (#2)**: `lib/sap-b1/cache.ts` — TTL 45s, module-level Map. Diterapkan di `fetchDocumentByDocNum` & `getSummaryForDoc` (`documents-service.ts`).
- **Kurangi N+1 (#3)**: `buildLaneForWo` fetch `getMisForWo` sekali per WO (bukan per MR); `buildPathsForMr` fetch `getPosForMr` sekali per MR (bukan per PR dalam loop). Test baru: `tests/lib/sap-b1/documents-service.test.ts` (call-count assertions), `tests/lib/sap-b1/cache.test.ts`.
- **Rekonsiliasi (#5)** *(UI/script dihapus 2026-08-12)*: dulu `scripts/reconcile-sap-pcr-status.ts` + halaman admin review. Tabel `sap_reconciliation_log` tetap di DB.
- **Stok (#6)**: Diverifikasi via `scripts/debug-sap-item-stock.ts` — `ItemWarehouseInfoCollection` **tidak didukung** di instance SAP ini; field valid: `QuantityOnStock`, `QuantityOrderedFromVendors`, `QuantityOrderedByCustomers` (scalar langsung di `Items`). `SapB1Material.onHand` baru; `SapMaterialAutocomplete` tampilkan stock per option (hijau/merah).
- Migration: `20260715160000_sap_reliability_logs_and_forecast_rul` (juga menyiapkan kolom `pcr_forecast.rul_*` untuk AI #1 — lihat entri terpisah). Diterapkan manual via `prisma db execute` + `migrate resolve --applied` karena shadow-DB `migrate dev` gagal replay pada migration historis `20260619100000` (index drop-before-create) — isu pra-eksisting, bukan dari perubahan ini.

## 2026-07-14 — Self-service change password

- User ganti password sendiri dari header dropdown (item **Change Password** di atas Sign Out).
- API `POST /api/auth/change-password` — `requireSession` saja (tanpa `users.access`); verifikasi `currentPassword` via bcrypt, hash baru cost 10, min 6 karakter.
- UI: `ChangePasswordDialog` + update `UserDropdown`. Admin tetap bisa set password lewat `PUT /api/users/[id]` tanpa current password.

## 2026-07-14 — Removed Cannibal by Posting Periode report

- Dihapus: `/reports/cannibals/period`, API `/api/cannibals/period-matrix`, `listCannibalPeriodMatrix`.
- Summary Cannibal (`/reports/cannibals`) tetap; tombol "By Posting Periode" dihapus.
- Alasan: matrix terlalu besar (~1.6k baris) sehingga halaman hang saat load.

## 2026-07-13 — Dashboard PCR + Achievement tahunan

- `/dashboard` refactored: 6 KPI, year selector, ApexCharts (Ach trend + Total/Close/Open), tabel Achievement PCR (Projek × Kategori × Jan–Dec + Grand Total Ach).
- `GET /api/dashboard/achievement?year=` — `pcr_forecast` groupBy projectCode × planPeriod × forecastStatus; Ach% = Close/Total; Grand Total weighted; YTD di response.
- Warna Ach: ≥80% green, 50–79% amber, &lt;50% red. Widgets di `src/views/pcr/dashboard/`.
- Stats API menambah `year`, `totals.pendingApprovals`; Open WO ditampilkan di KPI. Alias `/dashboards/maintenance` fixed ke dashboard PCR.

## 2026-07-13 — Forecast price matrix + independent model/component filters

- Halaman `/reports/forecasts/price` — pivot sum `priceComponent` (UI sama period matrix).
- Filter Model & Component di period + price berdiri sendiri (master models/components), tidak cascade dari Project.
- API `GET /api/forecasts/price-matrix`; period-matrix juga menerima `modelName` / `compDesc`.
- Hook `useForecastMatrixFilters` dipakai bersama period & price pages.

## 2026-07-13 — Cannibal reports (list)

- Halaman `/reports/cannibals` — summary BA (project, unit, posting month, status); link ke detail BA.
- Filter list diperluas: `postingDate` month, `fleetUnitId`, search unit/component/PN/model.
- Export `/api/exports/cannibals` kolom transfer (remove/install unit, component, PN, MR/PR/PO).
- Menu Reports → Cannibal.
- Period matrix dihapus 2026-07-14 (lihat entri di atas).

## 2026-07-10 — Forecast period matrix report

- Halaman baru `/reports/forecasts/period` — pivot jumlah forecast per Plan Periode (kolom bulan), baris Model Unit → Component.
- Filter: Site/Project + STATUS PCR (forecastStatus); default OPEN.
- API `GET /api/forecasts/period-matrix` via `listForecastPeriodMatrix` (Prisma groupBy).
- Akses dari tombol **By Plan Periode** di `/reports/forecasts` (tanpa item menu terpisah).
- Fix: `toPlanPeriodKey` pakai `toIsoDateOnly` — `String(Date)` bukan YYYY-MM-DD sehingga semua baris ter-skip.
- UI: sticky Model/Component seperti report forecast; layout tombol Detail list di bawah title.

## 2026-07-10 — PCR report aligned with forecast behavior

- **Sticky columns**: Model Unit, No Unit, Component (horizontal scroll + pinned left).
- **Kolom**: HM Component, Rep Date, WO Date, Life Time Component, Project, BA PCR, Status BA PCR, WO, STATUS WO, MR/PR/PO, REMARK, RETURN OLD COMP, SPB/BA RETURN OLD COMP; link ke unit/component, forecast, WO.
- **Filter**: Project, Unit, Component, Rep Date (month), Status; search termasuk model & BA PCR no.
- **Default sort**: `repDate DESC`, `unitNo ASC`.
- Export `/api/exports/pcr` selaras kolom grid (header bold tanpa warna).

## 2026-07-10 — Forecast report headers match spreadsheet

- **Kolom report forecast** mengikuti template Excel: Model Unit, No Unit, Component, HM Component, Policy, Life Time Component, Rating S.O.S, Price Component, Plan Periode (tahun), Bln, Quarter, BA PCR, Status BA PCR, Tanggal Pengajuan BA PCR, STATUS PCR, ACTION DATE PCR (hijau), PO, REMARK, RETURN OLD COMP (biru), SPB/BA RETURN OLD COMP.
- List forecast include `replacement` agar PO / return old core tersedia.
- Export `/api/exports/forecasts` selaras header yang sama.

## 2026-07-10 — Condition report filters & display

- **Kolom dipertahankan**: Project, Unit No, Component, Overall, Basis, SOS, FC, MPS, VI, TA2, ED, Evaluated.
- **Default sort**: `evaluatedAt DESC`, lalu `unitNo ASC`.
- **Filter**: Project, Unit, Component, Evaluated From/To, Overall, SOS Rating; search pada unit/component/overall/ratings.
- Export Excel mengikuti kolom & filter yang sama.

## 2026-07-10 — Inspection report columns & filters

- **Kolom**: Project → Inspection Date → Unit No → Component → Hour Meter → Inspection Type → Rating.
- **Default sort**: `insDate DESC`, lalu `unitNo ASC` (list + paginated + export).
- **Filter**: Project, Unit, Component, Inspection Date From/To, Type, Rating; search pada unit/component/type/rating/project.
- Pola sama dengan SOS report.

## 2026-07-10 — SOS report columns & filters

- **Kolom SOS report**: Project → Sample Date → Unit No → Component → Lab No → Evaluation Code.
- **Default sort**: `sampleDate DESC`, lalu `unitNo ASC` (list + paginated + export).
- **Filter**: Project, Unit, Component, Sample Date From/To, Evaluation Code; search pada unit/component/lab no/eval/project.
- **Export** `/api/exports/sos` mengikuti kolom & filter yang sama.

## 2026-07-10 — Reports API syntax fix

- **Bug**: `src/app/api/sos/route.ts` dan `conditions/route.ts` punya double comma `projectCode: ...,,` → SWC parse error `Unexpected token ','`.
- **Fix**: hapus comma ganda; restore import `getPrismaProjectFilter` di `lib/sos/service.ts` + `lib/condition/service.ts` (masih dipakai di get-by-id).

## 2026-07-09 — Reports refactor (server-side search + full columns)

- **Pattern**: Semua halaman `/reports/*` pakai `useReportPage` + `ReportTableHeader` + `reportGridColumns`.
- **Server-side**: Pagination/sort sudah server-side via `useServerDataGrid`; tambahan `search`/`q` di API list + export (`lib/utils/list-search.ts`, `appendSearchWhere` di tiap domain service).
- **Search fields**: PCR (unit, component, WO/MR/PR/PO), Forecast (unit, component, model, BA PCR no), Inspection (unit, component, type), SOS (unit, component, lab no/name, oil type, eval), Condition (unit, component, condition, SOS rating).
- **Kolom lengkap**: PCR + HM/WO date/MR/PR/PO; Forecast + model/HM/policy/CBM/plan period/BA no; Inspection + HM; SOS + type/lab/oil/hours; Condition full ratings (VI/TA2/ED/evaluatedAt).
- **HO**: filter project di toolbar bila user punya akses semua project (`hasAllProjectsAccess`).

## 2026-07-08 — Cannibal permissions consolidated

- **Plant ops** now use a single `cannibals.update` for: edit plant, send to logistics, execution/WO update, close, cancel.
- **Logistics** uses only `cannibals.update.logistic` (edit statement + promote/submit to approval). Deprecated: `cannibals.confirm.logistic`.
- **Deprecated / deactivated on seed**: `cannibals.submit`, `cannibals.submit.plant`, `cannibals.update.execution`, `cannibals.close`, `cannibals.cancel`, `cannibals.confirm.logistic`.
- **Kept separate**: `cannibals.access`, `cannibals.create`, `cannibals.update`, `cannibals.update.logistic`, `cannibals.approve.*`.
- After `npm run rbac:seed`, users must re-login so JWT permissions refresh.

## 2026-07-03 — Logistic Lead Time Part: total days input

- **Field baru**: `ba.logistic_lead_time_days` (INT NULL) — estimasi hari saat opsi Lead Time Part dipilih.
- **Validasi**: wajib diisi (angka positif) jika `logisticLeadTime` true; UI inline di radio "Lead Time Part (Est ___ days)".

## 2026-07-03 — Cannibal edit: unit no kosong di UI

- **Root cause**: Data unit di DB sudah benar (contoh BA `1927`: REMOVE `E 066`, INSTALL `E 067`), tetapi UI detail memakai `getSingleTransfer()` yang **tidak memetakan `unitNo`**, lalu `CannibalTransferDisplay` memprioritaskan objek `transfer` tanpa `unitNo` → tampil `—`.
- **Edit form**: MUI Select mismatch tipe `fleetUnitId` (number vs string) membuat dropdown unit tampak kosong meski ID ada.
- **Fix**: `mapSideFromLine` + normalisasi string `fleetUnitId`; `groupLinesToPairs` eksplisit sertakan `unitNo`/`fleetUnitId`; display merge `transfer` + `pairs`; Select pakai `String(eq.id)`.

## 2026-07-02 — SAP B1 P/N lookup (cannibal)

- **Integrasi**: SAP Business One 10 Service Layer (`/b1s/v2`) — entity `Items` untuk autocomplete P/N.
- **Modul**: `lib/sap-b1/*` — singleton `sapB1CookieJar` (setara Guzzle CookieJar Laravel), `ensureSession()`, auto re-login on 401; credential di `.env.local` only.
- **Dokumentasi**: [`docs/sap-b1-session-management.md`](docs/sap-b1-session-management.md) — ARKA PCR Next.js (bukan lagi copy Laravel mentah).
- **API**: `GET /api/sap/materials?q=` (auth required), `GET /api/sap/health` (ping + item groups discovery).
- **UI**: `SapMaterialAutocomplete.js` di `CannibalTransferForm` — pilih item → auto-fill `pn` + `compDesc`; freeSolo fallback manual jika SAP down.
- **Filter spare parts**: optional `SAP_B1_ITEM_GROUP_CODES` (comma-separated); kosong = semua item aktif.
- **Smoke test**: `npm run sap:ping` — dari dev PC timeout ke `192.168.32.26:50000` (perlu jaringan ke server SAP).

## 2026-06-24 — Cannibal UI single-component refactor

- **Satu komponen per BA** — hapus multi transfer pair di UI; validasi `pairs.length(1)`.
- **Komponen baru**: `CannibalTransferForm`, `CannibalTransferDisplay`, `CannibalSectionCard`, `cannibal-transfer-form.js`.
- **Dialog create/edit** — section cards, field komponen bersama (desc/PN/SN/POS), REMOVE ↔ INSTALL visual.
- **Detail** — hero komponen, transfer panel, aksi dikelompokkan.


- **Route**: `/dashboard` (`src/pages/dashboard/index.js`) — ringkasan PCR (stats, approval pending, komponen kritis).
- **Home setelah login**: `getHomeRoute`, `AuthContext`, `GuestGuard`, dan `/` redirect ke `/dashboard`.
- **Menu**: item Dashboard top-level (`auth: false`, visible semua user login); PCR Actual tetap di Reports.


- **Skema `ba`**: kolom Plant/Logistic justification (`plant_*`, `logistic_*`), attestation (`statement_requested_by/at`, `statement_confirmed_by/at`), FK ke `user`.
- **`kanibal.pair_index`**: pairing REMOVE+INSTALL per transfer; API payload `pairs[]` (flatten ke lines di service).
- **Workflow**: submit after logistic statement (`PUT .../logistic` or `POST .../confirm-statement` / `POST .../submit`) requires `cannibals.update.logistic` before approval chain PS→OD.
- **UI**: `CannibalDialog` layout form kertas; `CannibalJustificationDisplay`, `CannibalPairDisplay`; list pakai `useServerDataGrid` + modular columns/header/row handlers.
- **Backfill**: `npm run migrate:backfill-ba-justification` — heuristic RFU/NO STOCK + pair_index legacy.
- **List kosong**: API App Router pakai `getToken` (JWT) tanpa refresh jwt callback → `projectCodes`/`permissions` bisa stale. Fix: `hydrateSessionFromDb` di `requireSession` + `autoHeight` di DataGrid list.
- **BA No legacy**: `lib/cannibal/ba-number.ts` — format `{YY}52{projectKey}{seq}` (lanjut urutan migrasi); bukan `BA-{project}-{year}0001`.

## 2026-06-24 — Cannibal BA staged workflow

- **Alur (diperbarui 2026-08-10)**: Plant → Logistics (`PENDING_LOGISTICS`) → Record & Documentation (`PENDING_DOCUMENT`) → Approval PS→PD → Ready to Close (`APPROVED`) → Close.
- **API**: `POST .../submit-to-logistics`, `PUT .../logistic`, `PUT .../execution`, `POST .../submit`.
- **Permissions**: plant actions → `cannibals.update`; logistics → `cannibals.update.logistic`.
- **UI**: `CannibalWorkflowStepper`, dialog plant/logistic/planning/execution di `/cannibals/[id]`.

## 2026-06-24 — Semi-dark navigation theme

- **Mode default** `themeConfig.mode`: `semi-dark` — nav gelap, konten light (vertical & horizontal).
- **`NavThemeProvider`** (`src/@core/layouts/components/shared-components/NavThemeProvider.js`) membungkus sidebar, top app bar (vertical), dan horizontal AppBar + menu dengan `themeOptions(settings, 'dark')` hanya saat `mode === 'semi-dark'`.
- **Mode toggler** berganti `semi-dark` ↔ `dark` (bukan light ↔ dark). Full light/dark tetap lewat Customizer.
- **Catatan**: hapus `localStorage.settings` jika perubahan default mode tidak terlihat.

## 2026-06-19 — PCR Forecast schema redesign

- **Split** `ba_pcr` dari `pcr_forecast`; approval FK ke `id_ba_pcr`.
- **`id_rep`** di forecast nullable sejak create (history WO) atau setelah convert (komponen baru).
- **`converted_at`** mencegah double-convert; convert tidak membuat WO duplikat jika `id_rep` sudah ada.
- **Close forecast** normal: close WO + `replacement.po_no` wajib jika forecast ter-link.
- **Auto-generate**: life ≥ 100% atau CBM CRITICAL / rating X; premature manual via `remark`.
- **Migration**: `20260619100000_pcr_forecast_ba_pcr_redesign` (+ `migration_complete.sql` jika partial).

## 2026-09-02 — Subpath deploy `/arka-pcr`

- **URL produksi**: `http://192.168.32.146/arka-pcr/` (bukan root port 80).
- **Build**: `NEXT_PUBLIC_BASE_PATH=/arka-pcr` (Docker build-arg); `AUTH_URL` harus sama tanpa trailing slash.
- **Nginx**: upstream di `deploy/nginx/arka-pcr.conf`; routing `location /arka-pcr/` di `arka-pcr-site-locations.snippet` → masukkan ke `site.conf` utama agar app lain (`/app81/`, dll.) tetap jalan.
- **Client**: `src/utils/base-path.js` (`withBasePath`, `apiPath`); `fetch`/`window.open` ke API pakai helper ini; Next `Link`/`router` otomatis.
- **Upload**: semua upload pakai `arkaApi` → URL `/arka-pcr/api/.../`; `FormData` tidak boleh set `Content-Type` manual (interceptor `arka-api.js` menghapusnya). Volume `uploads` harus writable oleh uid **1001** (`chown 1001:1001` di host atau `docker compose exec -u root arka-pcr chown -R nextjs:nodejs /app/uploads`).
