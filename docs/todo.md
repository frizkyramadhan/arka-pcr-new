**Purpose**: Track current work and immediate priorities for APMS (ARKA Plant Management System)
**Last Updated**: 2026-12-24

## Working On Next

- _(kosong)_

## Recently Completed (SOS import fill + eval Select Code)

- `[done] P1: Import SOS/Inspection menampilkan error lengkap per baris: row, unit, component, kolom, nilai, pesan [imports/sos; imports/inspections; ConditionImportResultDialog]` (completed: 2026-12-24)
- `[done] P1: Import SOS/Inspection mengisi kolom dari file; duplikat dicek unit+komponen+tanggal+lab/type lalu record yang sudah ada di-update [imports/sos; imports/inspections; import-merge]` (completed: 2026-12-24)
- `[done] P1: Form Add/Edit SOS Evaluation Code mulai dari Select Code, tidak otomatis A [SosDialog]` (completed: 2026-12-24)

## Recently Completed (Dashboard Condition)

- `[done] P1: Edit SOS dan Edit Inspection menampilkan Unit No yang bisa diganti jika unit awal salah [SosDialog; InspectionDrawer; pages/sos; pages/inspections; unit sos/inspection pages]` (completed: 2026-12-22)
- `[done] P1: Dashboard Condition SOS/Inspection — /dashboards/condition, KPI periode, snapshot condition, filter Period/MTD/YTD/Site, auto refresh [lib/condition/dashboard.ts; dashboard-db; /api/dashboard/condition; pages/dashboards/condition]` (completed: 2026-12-22)
- `[done] P1: Buka Inspection All Site dari dashboard tidak lagi overlay Axios 500 — useServerDataGrid menangkap gagal fetch; GET /api/inspections mengembalikan JSON error [useServerDataGrid; api/inspections]` (completed: 2026-12-22)

## Recently Completed (Menu Condition SOS + Inspection)

- `[done] P1: Tabel SOS/Inspection disamakan dengan Forecast/Breakdown — DataGrid selebar card, scroll horizontal di kolom, pagination tidak ikut terpotong [pages/sos; pages/inspections; reports/sos; reports/inspections]` (completed: 2026-12-22)
- `[done] P1: Export SOS/Inspection tanpa kolom `id_mod`; import mencocokkan Component, file lama ber-`id_mod` tetap diterima [sos/excel; inspection/excel; excel-import; imports/sos; imports/inspections]` (completed: 2026-12-22)
- `[done] P1: Filter WO No. di list/report/unit SOS dan Inspection; API `woNo` contains setelah normalisasi digit [pages/sos; pages/inspections; reports; SosFilters; InspectionFilters; sos/inspection service]` (completed: 2026-12-22)
- `[done] P1: Export Excel SOS/Inspection bisa di-import kembali; import menerima semua format tanggal umum dan melewati baris yang sudah ada [imports/sos; imports/inspections; excel-import-date; pages/sos; pages/inspections]` (completed: 2026-12-22)
- `[done] P1: Menu Condition dengan halaman operasional SOS `/sos` dan Inspection `/inspections` — list lintas unit, filter, tambah/ubah/hapus. Laporan tetap di Reports [menuConfig; pages/sos; pages/inspections; acl; route-permissions]` (completed: 2026-12-22)
- `[done] P1: Permission menu Condition — role foreman/PS sudah punya sos.* dan inspections.*; API baca/export dikunci; planner tetap reports.access [condition-record-access; sos/inspections API; exports]` (completed: 2026-12-22)
- `[done] P1: Add SOS / Add Inspection tidak lagi disable saat filter unit kosong — unit dipilih di dialog [pages/sos; pages/inspections; SosDialog; InspectionDrawer]` (completed: 2026-12-22)
- `[done] P1: Pilihan unit SOS/Inspection mengikuti project scope user login; 000H melihat semua [useReportPage; project-scope.js]` (completed: 2026-12-22)
- `[done] P1: Posisi tombol Add SOS / Add Inspection diselaraskan ke baris aksi kanan bawah filter [ReportTableHeader; pages/sos; pages/inspections]` (completed: 2026-12-22)
- `[done] P1: Export Excel SOS menampilkan Evaluation Code utuh (Normal/Attention/Urgent), termasuk sisa import Norma/Atten/Urgen [exports/sos; displaySosEvalCode]` (completed: 2026-12-22)
- `[done] P1: SOS dan Inspection punya nomor WO nullable, terhubung lookup/detail SAP [schema wo_no; SapDocumentPicker; SapDocumentBadge]` (completed: 2026-12-22)
- `[done] P1: Detail WO SAP menampilkan OSCL.Description di paling bawah drawer [documents-service WO_SELECT; mapServiceCall; SapDocumentDetailDrawer]` (completed: 2026-12-22)

## Recently Completed (SOS eval + condition sos_rating)

- `[done] P1: Tab SOS menampilkan semua eval code (Urgent/Attention/Normal), bukan hanya A/B/C. condition.sos_rating VARCHAR(25) supaya recompute tidak gagal "column too long" [pcr-summary; ratings.toSingleLetterSosRating; migration 20261210160000]` (completed: 2026-12-10)

## Recently Completed (PCR Forecast nomor BA PCR)

- `[done] P2: Kolom Nomor BA PCR + filter contains pada BA aktif di list PCR Forecast [forecastGridColumns; ForecastTableHeader; list-query; service.buildListWhere]` (completed: 2026-11-30)

## Recently Completed (Unit BD History tab)

- `[done] P2: Tab BD History di detail unit — list episode breakdown per fleetUnitId [UnitBreakdownTabPanel; UnitDetailTabs]` (completed: 2026-11-04)

## Recently Completed (Rebrand APMS)

- `[done] P0: Deploy PR #49 ke arka-docker: /apms live, redirect /arka-pcr→/apms, BD History unit tab; curl /apms/=200 [3074f7c]` (completed: 2026-11-04)
- `[done] P0: Rename app ARKA PCR → APMS; basePath production /apms; branding login/header/email; auth cover; nginx redirect legacy; upload via apiPath [themeConfig; PageTitleContext; deploy/*]` (completed: 2026-11-04)

## Recently Completed (Deploy BD / SAP Employees)

- `[done] Deploy PR #48 ke arka-docker: pull main 346553e, rebuild, migrate 8 BD migrations, .env SERVICE_CALL_CARD_CODE=CARAPIDR01; curl /arka-pcr/ = 200` (completed: 2026-11-04)

## Recently Completed (RBAC pre-deploy BD / SAP Employees)

- `[done] P1: Cek role/permission live arka-docker; upsert breakdown.* + sap-employees.*; grant aditif (BD↔MA, SAP↔users.update incl. system_admin); script rbac:sync-features [scripts/rbac/sync-feature-permissions.ts]` (completed: 2026-11-03)

## Recently Completed (Breakdown manual PDF)

- `[done] P2: Build hijau (padding multiline-const history-sheet) + screenshot + PDF user manual Breakdown [scripts/capture-breakdown-manual.mjs; docs/user-manual/breakdown/…pdf]` (completed: 2026-11-03)

## Recently Completed (Breakdown delete vs cancel)

- `[done] P1: Tombol Delete BD terpisah dari Cancel; permission breakdown.cancel vs breakdown.delete; kolom Action di list [deleteBreakdown; ACL; user manual]` (completed: 2026-11-03)

## Recently Completed (DMBD public API)

- `[done] P1: API v1 DMBD untuk app lain — meta/kpi/breakdowns/{id}; Bearer API token + breakdown.read [lib/dmbd/api-v1; /api/v1/dmbd; docs/dmbd-api.md]` (completed: 2026-11-03)

## Recently Completed (Breakdown register)

- `[done] P1: Register no BD-{project}.{yymm}-{seq} (create/import/preview/list/detail/print) [migration 20261103120000; register-no.ts]` (completed: 2026-11-03)

## Recently Completed (Breakdown print)

- `[done] P2: Layout cetak detail BD + activity (A4) + tombol Print di detail [breakdowns/print/[id]; BreakdownPrintView]` (completed: 2026-11-03)

## Recently Completed (Breakdown gaps)

- `[done] P1: Cancel open BD (deactivate activity + cancel WO SAP + hapus lokal) [cancelBreakdown; POST /api/breakdowns/[id]/cancel; breakdown.delete]` (completed: 2026-11-02)
- `[done] P1: Edit BD start date/time saat open; UI start di bawah model/serial [updateBreakdown; BreakdownForm]` (completed: 2026-11-02)
- `[done] P1: Audit trail BD (create/update/close/cancel/activity/import) [lib/dmbd/log; activity_log logName breakdowns]` (completed: 2026-11-02)
- `[done] P1: PA Maintenance Control digabung downtime BD (overlap merge per unit) [control.ts downtimeByUnit; control-drilldown]` (completed: 2026-11-02)
- `[done] P2: User manual Breakdown/DMBD [docs/user-manual/breakdown/ARKA-PCR-Breakdown-User-Manual.md]` (completed: 2026-11-02)

## Recently Completed (SAP Employees admin)

- `[done] P1: SAP Employees — Position list/filter; empty-first Search; no UI page-size; /meta cache [employees-service]` (completed: 2026-10-30)
- `[done] P1: SAP Employees Excel export/import (+ template, lookup sheets) [employees-sheet; /api/admin/sap-employees/export|import]` (completed: 2026-10-30)
- `[done] P1: System → SAP Employees — CRUD EmployeesInfo via Service Layer (NIK, status, branch, dept, mechanic) [lib/sap-b1/employees-service; /admin/sap-employees; sap-employees.*]` (completed: 2026-10-30)

## Recently Completed (Breakdown)

- `[done] P1: Filter Status unit + RFU (finish = RFU; open = latest position) [breakdowns/index; list.ts matchesStatusUnitFilter]` (completed: 2026-10-30)
- `[done] P1: UI tanggal BD = wall-clock MySQL (tanpa geser TZ browser) [lib/utils/wall-clock; list/report-board serialize; date-format]` (completed: 2026-10-30)
- `[done] P2: Import history — guide dialog + error Excel download; harden tanggal/WO [ImportGuideDialog breakdownHistory; history-sheet-parse]` (completed: 2026-10-30)
- `[done] P1: Import/export history BD Excel (seed) — daily-report columns; link WO; no SAP create/close [history-sheet; /breakdowns]` (completed: 2026-10-30)
- `[done] P1: Aturan open BD vs AJ + warning form + gate close activity + board BD-only [breakdowns; open-bd; BreakdownForm; report-board]` (completed: 2026-10-30)
- `[done] P1: Grill desain history import BD × activity × WO SAP + aturan BD vs AJ — MEMORY/CONTEXT/ADR 0003` (completed: 2026-10-29)

- `[done] P1: Edit BD dari Summary Breakdown board lewat modal BreakdownForm [EditBreakdownDialog]` (completed: 2026-10-29)
- `[done] P1: ETA RFU IF PART SUPPLIED = estimasi hari (INT), bukan tanggal [eta_rfu_if_part; BreakdownReportBoard]` (completed: 2026-10-29)
- `[done] P1: Summary Breakdown — filter Site/Plant/Plant group/Status + ETA RFU/IF PART editable di board [reports/breakdowns; PATCH /api/breakdowns/[id]/eta]` (completed: 2026-10-29)
- `[done] P1: Report BD = populasi unit per project; BD dapat rincian, RFU tetap tampil tanpa rincian [breakdown-board]` (completed: 2026-10-29)
- `[done] P1: Report BD disusun seperti board Excel — grup plant group, RFU/BD, aging, total [reports/breakdowns; report-layout]` (completed: 2026-10-29)
- `[done] P1: Edit BD yang sudah punya service call memakai Update SAP WO; Save selalu PATCH WO yang sama [BreakdownForm]` (completed: 2026-10-28)
- `[done] P1: Add/edit/delete activity ikut ke SAP bila breakdown punya service call; Refresh WO menarik activity [sap-sync]` (completed: 2026-10-28)
- `[done] P1: Kartu per project di dashboard DMBD untuk unit yang statusnya bukan RFU [dashboards/dmbd]` (completed: 2026-10-26)
- `[done] P1: Dashboard DMBD menampilkan MTTR, MTBF, dan PA dengan target KPI yang sama seperti maintenance [lib/dmbd/dashboard.ts; dashboards/dmbd]` (completed: 2026-10-26)
- `[done] P1: Chart Breakdown by site di dashboard DMBD diganti pie [dashboards/dmbd]` (completed: 2026-10-26)
- `[done] P1: Priority dihapus dari dashboard DMBD — filter, chart, dan kolom tabel [dashboards/dmbd]` (completed: 2026-10-26)
- `[done] P1: Dashboard DMBD punya filter Period + MTD/YTD seperti dashboard maintenance [dashboards/dmbd; lib/dmbd/dashboard.ts]` (completed: 2026-10-26)
- `[done] P1: Report Summary Breakdown di menu Reports — filter, grid, export Excel [reports/breakdowns; GET /api/exports/breakdowns]` (completed: 2026-10-23)
- `[done] P1: Dashboard DMBD disamakan dengan rancangan Daily Monitoring — KPI, tren, site, component, tabel, longest, auto refresh 5 menit [dashboards/dmbd]` (completed: 2026-10-23)
- `[done] P1: Activity jadi langkah sendiri di bawah Breakdown, hanya saat tambah [BreakdownForm]` (completed: 2026-10-23)
- `[done] P1: 12 skenario BD tambahan (batch 2) di unit lain pada project yang sama [.tmp/seed-breakdown-scenarios.ts]` (completed: 2026-10-23)
- `[done] P1: 11 skenario BD di 023C, 022C, 021C, 017C, 011C — unit cache, activity, status WO, dan tanggal bervariasi [.tmp/seed-breakdown-scenarios.ts]` (completed: 2026-10-23)
- `[done] P1: Activity di detail BD memakai timeline berkartu [view/[id].js]` (completed: 2026-10-23)
- `[done] P1: Remark di samping last operator; sub component, damage, dan failure cause satu baris di bawah job category [BreakdownForm]` (completed: 2026-10-23)
- `[done] P1: Last operator pindah ke langkah Breakdown [BreakdownForm]` (completed: 2026-10-23)
- `[done] P1: Build — tipe saveHeader menerima header lokal yang nullable [lib/dmbd/breakdowns.ts]` (completed: 2026-10-23)
- `[done] P1: Filter list BD — BD date, finish date, description [breakdowns/index.js; breakdownListFilter]` (completed: 2026-10-22)
- `[done] P1: List BD menampilkan kolom Project sebelum TYPE [src/pages/breakdowns/index.js]` (completed: 2026-10-22)
- `[done] P1: Tombol Close di detail BD tidak aktif bila belum ada nomor WO [view/[id].js; closeBreakdown]` (completed: 2026-10-22)
- `[done] P1: Form BD tiga langkah — Breakdown, Create SAP WO, Review. Centang mengaktifkan isian SAP; tidak centang hanya nomor WO [BreakdownForm; looseWoHeader]` (completed: 2026-10-22)
- `[done] P1: Detail BD — kartu Unit hanya identitas, kartu Description memuat problem dan failure [view/[id].js]` (completed: 2026-10-22)
- `[done] P1: Centang Create SAP mengosongkan nomor WO dan mengunci field itu readonly [BreakdownForm; SapDocumentPicker readOnly]` (completed: 2026-10-22)
- `[done] P1: Add/edit BD bisa memilih buat/update WO SAP atau simpan lokal; operator dan mechanic leader diketik manual [issueWorkOrder; BreakdownForm]` (completed: 2026-10-22)
- `[done] P1: Last operator dan mechanic leader BD difilter per project dari riwayat WO SAP [listProjectRoleCodes; lookups?projectCode]` (completed: 2026-10-21)
- `[done] P1: Form add/edit BD memakai wizard vertikal berikon (Unit, Problem, Failure, Activity, Review) [BreakdownForm]` (completed: 2026-10-21)
- `[done] P1: Header WO BD — WO date dari created_at, series tahun+project, job/location/operator/component dari SAP [migration 20261021140000; lib/dmbd/wo-header.ts]` (completed: 2026-10-21)

- `[done] P1: Detail BD — Back sejajar Edit/Close, kartu unit di kiri, edit activity lewat modal, hapus activity [view/[id].js; PATCH|DELETE activities/[activityId]]` (completed: 2026-10-20)
- `[done] P1: List dan detail BD memakai kolom laporan harian (TYPE…REMARK tanpa LIST/START DATE), BD DATE lengkap dengan jam, status unit RFU/posisi terakhir, downtime berjalan [lib/dmbd/list.ts; /breakdowns]` (completed: 2026-10-20)
- `[done] P1: Input breakdown sementara lokal saja, tidak menerbitkan WO SAP; WO/SAP id nullable [migration 20261020143000; BREAKDOWN_SAP_SYNC_ENABLED=false]` (completed: 2026-10-20)

- `[done] P1: Menu Breakdowns di kanan Units; form add/edit mengunci project, unit per project, hour meter dari HM, Mechanics, handled by user login [menuConfig; BreakdownForm; /breakdowns/edit]` (completed: 2026-10-19)
- `[done] P1: Breakdown — tabel, SAP work order + activity, list/add/detail, close dengan resolution [migration 20261019140000; lib/dmbd; /breakdowns]` (completed: 2026-10-19)

## Recently Completed (Maintenance user manual)

- `[done] P2: Tombol Cancel / Closed di detail maintenance actual dengan konfirmasi [src/pages/maintenance-actuals/view/[id].js]` (completed: 2026-10-13)
- `[done] P2: Hapus actual ikut menghapus temuan dan foto; dialog konfirmasi menampilkan jumlahnya [maintenance-actuals.ts deleteMaintenanceActual; /api/maintenance-actuals/[id]/delete-impact; DeleteMaintenanceActualDialog]` (completed: 2026-10-13)
- `[done] P2: User manual maintenance ditulis ulang (tambah/lihat/ubah/hapus + catatan kunci) [docs/user-manual/maintenance/ARKA-PCR-Maintenance-User-Manual.md]` (completed: 2026-10-13)
- `[done] P2: Hapus tombol export/import Excel di halaman Failure (Excel temuan lewat daftar Actual) [src/pages/maintenance-failures/index.js]` (completed: 2026-10-13)
- `[done] P2: Modal ketentuan import sebelum pilih file di plan dan actual [ImportGuideDialog; TableHeader plan/actual]` (completed: 2026-10-13)
- `[done] P2: Form actual, kartu temuan, dan Excel — PIC diganti Created By (user login / user yang mengimpor untuk data baru) [MaintenanceActualForm; maintenance-actual-sheet.ts; maintenance-actual-exchange.ts]` (completed: 2026-10-13)
- `[done] P2: Filter Unit di pemilihan plan pada form add/edit actual, unit dari project yang dipilih; tanggal plan dd Mon yyyy [MaintenanceActualForm]` (completed: 2026-10-13)
- `[done] P1: Excel plan Month nama penuh; export actual memakai 6 kolom plan yang sama dan menyertakan plan tanpa actual. Import generate Register No, Hour Meter boleh kosong [month-label.ts; maintenance-actual-sheet.ts; migration 20261012140000]` (completed: 2026-10-12)
- `[done] P1: /cannibals tidak lagi crash DATABASE_URL di browser. Client impor submit-documents, bukan workflow yang menarik Prisma [lib/cannibal/submit-documents.ts]` (completed: 2026-10-09)
- `[done] P1: Cannibal Record & Documentation tanpa centang documentation complete. Save tidak memblokir submit. Submit for Approval mengecek MR, PR, WO, dan catatan dulu [workflow.ts cannibalSubmitDocumentError; CannibalExecutionDialog]` (completed: 2026-10-09)
- `[done] P1: List plan, actual, dan failure di-load server-side seperti Hour Meters (page/pageSize, skip/take). Export dan tab unit tetap daftar penuh tanpa query page [maintenance-plans.ts; maintenance-actuals.ts; maintenance-failures.ts; TableServerSide]` (completed: 2026-10-09)
- `[done] P2: User manual Fundamental Maintenance — Type, Plan, Actual, Failure, Maintenance Control [docs/user-manual/maintenance/]` (completed: 2026-10-08)

## Working On Now

- Lihat **Working On Next (Breakdown)** di atas untuk lanjutan BD/AJ + history import.
- `[done] P1: Fix Add SOS "hOil: Invalid input" — h_oil/h_unit INT → DECIMAL(12,2), zod tanpa .int() [migration 20261006160000; lib/validations/sos.ts]` (completed: 2026-10-06)
- `[done] P1: Approval detail — BA PCR Attachments card [approvals/[id]/index.js; EntityAttachmentsSection PCR_FORECAST]` (completed: 2026-09-29)
- `[done] P2: Navbar Maintenance Actual tetap active di add/view/edit [NAV_ACTIVE_ALIASES; src/@core/layouts/utils.js]` (completed: 2026-09-28)
- `[done] P1: Forecast BA PCR near-term lampiran (0–3 bulan) — PCR_FORECAST attachment gate [near-term-attachment.ts; SubmitBaPcrDialog; migration 20260922120000]` (completed: 2026-09-22)
- `[done] P2: Maintenance ACH email — template + preview + Friday cron job (MAINT_ACH_EMAIL_ENABLED; tools image) [send-maintenance-achievement.ts; events.notifyMaintenanceAchievementDigest]` (completed: 2026-09-22)
- `[done] P2: Maintenance ACH email — template + preview admin (Jumat / TO plant / CC HO); cron belum [types; achievement-digest; templates; sample-data; /admin/email-notifications]` (completed: 2026-09-22)

## FMS Control Dashboard

- `[done] P1: Export/import maintenance plan round-trip — Project, Year, Month, Unit, Plan Date, Maintenance Type [maintenance-plans/index.js; importMaintenancePlans]` (completed: 2026-09-30)
- `[done] P1: Plan list kembali Project/Year/Month/Type/Total Plan, edit saja; tanggal unit di maintenance_plan_details [migration 20260930100000]` (completed: 2026-09-30)
- `[done] P1: Halaman add/edit maintenance plan — grid unit × tanggal bulan [maintenance-plans/add|edit; POST /api/maintenance-plans/schedule]` (completed: 2026-09-30)
- `[done] P1: Maintenance plan per unit + plan date — list, form, import/export Unit / Plan Date / Program [maintenance-plans; migration 20260929160000]` (completed: 2026-09-29)
- `[done] P1: Actual menempel ke plan date — satu actual per detail; form pilih unit + program + plan date [migration 20260930140000; maintenance-actuals]` (completed: 2026-09-30)
- `[done] P1: Form actual baru + failure — follow saat masih terbuka, frequency 1 + follow, foto MAINTENANCE_FAILURE [migration 20260930150000; MaintenanceActualForm]` (completed: 2026-09-30)
- `[done] P1: Form actual kembali dua kartu Maintenance Plan | Detail Actual; daftar tanggal plan tetap; tabel failure tetap [MaintenanceActualForm]` (completed: 2026-09-30)
- `[done] P1: Nomor register actual PM-{project}.yymm-{seq} [migration 20260930160000; maintenance-actuals]` (completed: 2026-09-30)
- `[done] P1: Form actual unggah gambar MAINTENANCE_ACTUAL [MaintenanceActualForm; EntityAttachmentsSection]` (completed: 2026-09-30)
- `[done] P1: Halaman list Failure + urutan menu Type, Plan, Actual, Failure [/maintenance-failures]` (completed: 2026-10-01)
- `[done] P1: Kode failure dari SAP — component, sub component, damage [migration 20261001120000; /api/sap/failure-codes]` (completed: 2026-10-01)
- `[done] P2: List Failure — Frequency sebelum Finding date; Closed on lalu Downtime Hours (finding date s/d closed on, atau s/d sekarang bila open) [src/pages/maintenance-failures/index.js]` (completed: 2026-10-02)
- `[done] P2: Semua filter modul maintenance pakai SearchableSelect (Select2-like) — list Plan, Actual, Failure, periode schedule, tab maintenance di unit detail` (completed: 2026-10-02)
- `[done] P1: Actual status, QC status, PIC, closed_at, updated_at — form, list, detail [migration 20261005100000; GET /api/maintenance-actuals/pic-options]` (completed: 2026-10-05)
- `[done] P2: MTTR dari downtime terhitung (closure_date − occurred_at), semua severity; dokumen dashboard dirapikan ke kondisi terbangun` (completed: 2026-10-05)
- `[done] P2: List actual mudah dibaca — kolom lebar tetap + scroll horizontal, tanggal format dd Mon yyyy, selisih actual vs plan date, kolom PIC, tooltip remarks [src/pages/maintenance-actuals/list/index.js]` (completed: 2026-10-05)
- `[done] P1: Skema sisa dashboard — maintenance_failures.pic_user_id, unit_availability_days, kpi_targets + 12 target awal [migration 20261005140000]` (completed: 2026-10-05)
- `[done] P1: Units → Availability — input harian planned/downtime, edit, hapus, ekspor/impor Excel, ringkasan PA [src/pages/units/availability; /api/unit-availability; lib/fms/unit-availability.ts]` (completed: 2026-10-05)
- `[done] P1: System → KPI Targets — CRUD target per KPI/site/program + resolveKpiTarget/kpiStatusColor [src/pages/admin/kpi-targets; /api/kpi-targets; lib/fms/kpi-targets.ts]` (completed: 2026-10-05)
- `[done] P2: PIC pada temuan — kartu temuan form actual, kolom PIC list Failure, ringkasan temuan di view actual [syncActualFailures; MaintenanceActualForm]` (completed: 2026-10-05)
- `[done] P3: Navbar Administration → System (ikon settings), KPI Targets di System, Availability di Units [menuConfig.js]` (completed: 2026-10-05)
- `[done] P1: Dashboard Maintenance Control (halaman baru, dashboard lama tetap) — 9 kartu KPI, tren YTD, backlog aging, donut program, tabel KPI per kategori, top issues, detail program, critical finding aging, reliability sparkline; tanda status target + kesiapan data; MTD/YTD + site [/dashboards/maintenance-control; lib/fms/dashboard/control.ts; migration 20261005160000 target REPEAT_FINDING]` (completed: 2026-10-05)
- `[ ] Verifikasi visual /dashboards/maintenance-control dengan akun lokal (login seed admin/admin123 ditolak DB lokal)`
- `[done] P2: Data skenario lokal Jan–Okt 2026 — 4 site × 6 unit, 1.200 plan date, ±1.000 actual (on-time/early/late/missed/cancelled), QC, ±76 failure kode SAP nyata (tutup di tempat, follow lalu tutup, repeat, critical terbuka), availability harian [.tmp/seed-maintenance-ytd.ts; --reset untuk hapus]` (completed: 2026-10-05)
- `[done] P2: Seed diperpanjang sampai 31 Des 2026 (--until/--extend-from/--catch-up/--fill-existing) + env lokal FMS_DASHBOARD_TODAY agar dashboard menghitung setahun penuh; produksi tetap dibatasi hari ini [lib/fms/dashboard/control.ts dashboardTodayIso]` (completed: 2026-10-05)
- `[done] P2: PA = jam kalender periode × unit ACTIVE site − downtime temuan failure (bukan unit_availability_days) [lib/fms/dashboard/control.ts availabilityPct]` (completed: 2026-10-06)
- `[done] P2: Hapus Units → Availability — menu, halaman, API, lib, permission unit-availability.* (nonaktif), tabel unit_availability_days [migration 20261006120000]` (completed: 2026-10-06)
- `[done] P1: Filter global dashboard Maintenance Control (spec bagian 5) — filter Program baru (plan, temuan, PA, target per program), filter bar baru (geser bulan, chip program, ringkasan rentang + cut-off, Reset), filter di URL (?period=&view=&site=&program=), klik program di donut/tabel = drill-down [FilterBar.js; getMaintenanceControl programId]` (completed: 2026-10-06)
- `[done] P3: Data lokal aging (spec bagian 10) — temuan CRITICAL open disebar sehingga Critical Finding Aging dan Backlog Aging punya isi di semua bucket (0–7, 8–14, 15–30, >30) pada cut-off 31 Okt, 30 Nov, 31 Des [.tmp/seed-critical-aging.ts]` (completed: 2026-10-06)
- `[ ] QC Pass Rate di DB lokal terisi dari seed; di produksi butuh input qc_status`
- `[done] P1: PA Maintenance digabung downtime BD (finding + breakdown, overlap merge) [control.ts; backlog PA]` (completed: 2026-11-02)
- `[done] P2: Critical Backlog = temuan CRITICAL open yang lewat due date (due = tanggal temuan), aging dari due date ke cut-off; target CRITICAL_BACKLOG = 0 [control.ts criticalBacklog; migration 20261006140000; callout panel Backlog Aging]` (completed: 2026-10-06)
- `[done] P1: Drill-down dashboard control (spec bagian 13) — klik kartu/baris KPI atau tombol Detail → daftar PM (plan vs WO actual), Backlog (+bucket, reason bisa diedit), QC (WO + PIC/mekanik/remarks/temuan, link view actual), temuan (closure/critical/repeat), repeat failure, MTBF/MTTR per unit, program × site; cari, paging, Export CSV [control-drilldown.ts; DrilldownDialog.js; /api/dashboard/maintenance-control/drilldown]` (completed: 2026-10-07)
- `[done] P1: Kolom alasan plan tertunda — maintenance_plan_details.pending_reason (+updated_at/by), PATCH /api/maintenance-plans/details/[id]/reason, activity log [migration 20261007090000; updatePlanDetailReason]` (completed: 2026-10-07)
- `[done] P1: Output dashboard control (spec bagian 14) — Export Excel 10 sheet (Summary KPI + target/status, Monthly Trend, PM, Backlog + reason, QC, Findings, Open Critical, Repeat Failure, MTBF/MTTR, Program × Site) + halaman print/PDF A4 landscape 3 halaman [control-export.ts; /api/exports/maintenance-control; ReportActions.js; /dashboards/maintenance-control/print]` (completed: 2026-10-07)
- `[done] P1: Acceptance spec bagian 15 — timestamp "Data last updated" + "Loaded" (filter bar, print, Excel), drill-down PA per unit (+ sheet PA by Unit), margin kuning COUNT_ZERO dari KPI Targets [control.ts dataUpdatedAt/downtimeByUnit; migration 20261007120000]` (completed: 2026-10-07)
- `[ ] Drill-down: cek visual dialog (login lokal belum bisa) dan putuskan apakah QC butuh tabel checklist item per item`
- `[ ] Cek visual halaman print + hasil Save as PDF (3 halaman A4 landscape) setelah login lokal bisa`
- `[done] P1: API untuk aplikasi lain (spec bagian 17) — GET /api/v1/fms/kpi (9 kunci spec + 19 indikator dengan target/status), /details/{list} (8 daftar drill-down, paging page/page_size ≤ 1000), /meta; auth Bearer API token per user (scope site + permission user, maintenance-plan.read); System → API Tokens (buat, tampil sekali, kedaluwarsa, revoke, last used); dokumentasi docs/fms-api.md + OpenAPI [lib/api-tokens.ts; lib/fms/api-v1.ts; src/app/api/v1/fms; migration 20261007140000_api_tokens]` (completed: 2026-10-07)
- `[done] P2: Permission khusus API token — api-tokens.read/.create/.revoke (tier system) di template administrator; menu, route guard, ACL subject api-tokens, API GET/POST/DELETE dan tombol halaman memakai permission ini (bukan system.admin) [permission-catalog; role-templates; acl.js; rbac:seed]` (completed: 2026-10-07)
- `[done] P1: Role & permission sesuai spec bagian 2 + permission menu System per fitur — maintenance-dashboard.read/.drilldown/.export (Management = view; PM/PLM/foreman/PS/planner = view + drill-down + export); role baru planner; plant_manager & project_manager read-only data FMS; plant_foreman tanpa delete/create plan & master type; system.access (buka menu System) + users/roles/permissions .read/.create/.update/.delete, email-notifications.read/.send/.update, activity-logs.read (ganti *.access lama, dipindah otomatis ke role yang memegangnya saat rbac:seed) [permission-catalog; role-templates; defaults.ts carryOverReplacedPermissions; api-auth requireSystemPermissionOrForbidden; acl.js allOf; route-permissions systemPage]` (completed: 2026-10-07)
- `[done] P2: URL lampiran gambar maintenance — API mengembalikan url absolut AUTH_URL/api/attachments/{id}/download/ (bukan /uploads/...); tautan actual, temuan, dan inspection memakai field itu [lib/fms/attachment-url.ts; mapAttachment]` (completed: 2026-10-08)
- `[done] P3: Dashboard Maintenance lama keluar dari menu — tombol "Old Dashboard" di Maintenance Control dan "Back to Maintenance Control" di /dashboards/maintenance; menu Maintenance Control tetap aktif di halaman lama (NAV_ACTIVE_ALIASES) [menuConfig.js; src/@core/layouts/utils.js; pages/dashboards/*]` (completed: 2026-10-07)
- `[done] Deploy RBAC baru ke production: SHA 54fc0fb, 14 migrasi FMS applied, rbac:seed:docker (lib+scripts di-mount). Auditor dapat system.access + activity-logs.read; user role template perlu login ulang. curl http://127.0.0.1/arka-pcr/ = 200` (completed: 2026-10-08)
- `[done] P1: maintenance-plan.update hanya mengunci tanggal yang sudah ada — tanpa permission itu grid dan POST /schedule menolak ubah/hapus tanggal tersimpan; tambah tanggal tetap maintenance-plan.create [scheduleDatePermissionError; MaintenancePlanSchedulePage]` (completed: 2026-10-09)
- `[done] P1: List Maintenance Plan, Actual, dan Failure mengikuti project scope user — resolveProjectIdFilter di ketiga list API; 000H dan system.admin tetap semua site [project-scope.ts; listMaintenancePlans; listMaintenanceActuals; listFailures]` (completed: 2026-10-09)
- `[done] P1: Export/import Maintenance Actual + Failure — satu sheet, filter list, scope site, import hanya menambah [maintenance-actual-sheet.ts; maintenance-actual-exchange.ts; /api/maintenance-actuals/sheet|import; /api/maintenance-failures/sheet]` (completed: 2026-10-09)
- `[done] P1: Export list Maintenance Plan mengikuti filter yang sedang tampil (project, year, month, type) dan scope site — baris dari maintenancePlans, bukan allData [planListRequestParams; planExportRows; handleExport]` (completed: 2026-10-09)
- `[done] P1: Permission Excel plan dan actual — `exports.maintenance_plans`, `imports.maintenance_plans`, `exports.maintenance_actuals`, `imports.maintenance_actuals` hanya di template planner. `exports.maintenance` dihapus. Belum di-seed ke production [permission-catalog; role-templates; acl.js]` (completed: 2026-10-09)
- `[ ] API v1: cek visual halaman System → API Tokens setelah login lokal bisa; pertimbangkan rate limit di reverse proxy bila API dibuka ke banyak aplikasi`

## FMS Parity Program

- `[done] Phase 0–7 implementation per docs/fms-parity-plan.md + Cursor plan` (completed: 2026-09-17)
- `[done] P1: Maintenance report under Reports (grid + export + menu)` (completed: 2026-09-17)
- `[ ] Operator: prisma migrate deploy + npm run rbac:seed + fleet sync + npm run migrate:import-fms (FMS_DATABASE_URL)
- FMS source commit: `d78836f` (arka-fms)

## Recently Completed (Forecast)

- `[done] P1: Forecast BA PCR near-term lampiran (0–3 bulan) — wajib ≥1 Attachment entity PCR_FORECAST on submit; preview flag; dialog + detail list [near-term-attachment.ts; submitForecastBa; SubmitBaPcrDialog]` (completed: 2026-09-22)
- `[done] P1: Nav — Replacements (Forecast + Actual); Forecast out of Units; Approval after Reports; Actual list /replacements view→unit detail` (completed: 2026-09-17)
- `[done] P1: Dashboard strategic insights — oldcore 80/60/BER + PCR supply/lifetime/return-to on PCR dash; PCR↔cannibal + SLA risk on Cannibal dash [stats.ts; cannibal-stats.ts; DashboardStrategicInsights; CannibalStrategicInsights]` (completed: 2026-09-15)
- `[done] P1: Location semua PCR Type, Lifetime Mode, Return To Other Unit + kanibal, Oldcore Status/Prediction on close [pcr-supply.ts; close-requirements.ts; ForecastPcrTypeFields; CloseReplacementDialog; migration 20260915120000]` (completed: 2026-09-15)

## Recently Completed (Routing)

- `[done] P2: Close replacement — repair life mode (`CONTINUE_LIFE`/`RETURN` carry compHour; `BACK_TO_ZERO` reset closed life) [lib/replacement/close-life-policy.ts; service.ts; docs/e2e-repair-life-mode-close.md]` (completed: 2026-09-10)
- `[done] P1: Edit Replacement — full page (bukan modal); form sama; route /units/[fleetId]/replacements/[idMod]/[idRep]/edit [ReplacementForm; edit.js]` (completed: 2026-09-10)
- `[done] P0: Harden basePath — patch Router.push/replace + self-heal double /arka-pcr/arka-pcr; login also strips callbackUrl [src/utils/patch-router-base-path.js; _app.js; AuthContext]` (completed: 2026-09-02)

## Recently Completed (Forecast)

- `[done] P3: Sembunyikan tombol Auto Generate forecast (list + tab unit); API generate tetap [ForecastTableHeader; UnitForecastTabPanel]` (completed: 2026-09-09)
- `[done] P1: PCR type capture — create wajib PTA/New/Repair; submit BA diblok jika kosong; Edit sebelum submit; tombol Update Tipe PCR setelah submit jika masih kosong [pcr_forecast.pcr_supply_category; ForecastPcrTypeFields; POST /api/forecasts/:id/pcr-type]` (completed: 2026-09-09)
- `[done] P2: Filter list forecast mengikuti kolom grid [ForecastTableHeader; lib/forecasts/list-query.ts; GET /api/forecasts]` (completed: 2026-09-09)
- `[done] P1: Create forecast outlined Card — `elevation={0}` supaya tidak bentrok Vuexy default elevation 7 [ForecastComponentPreview]` (completed: 2026-09-09)
- `[done] P1: Create/edit forecast jadi halaman penuh — `/forecasts/create`, `/forecasts/[id]/edit` [ForecastCreateForm; ForecastEditForm]` (completed: 2026-09-09)
- `[done] P1: Warranty Forecast Flow — is_warranty + chain PS/PM/PLM; dual create; badge/print Pergantian Warranty [lib/approval/registry; lib/forecasts/*; ForecastCreateForm; BaPcrPrintView]` (completed: 2026-09-01)

## Recently Completed (UI)

- `[done] P1: Print BA Kanibal/PCR logo pakai withBasePath (`/arka-pcr/images/arka-logo.png`) [print.js; BaPcrPrintView.js]` (completed: 2026-09-07)
- `[done] P2: Cannibal list Delete buka DeleteConfirmDialog dulu [useCannibalRowHandlers; pages/cannibals/index.js]` (completed: 2026-09-07)
- `[done] P1: Report summary + Excel exports — tanggal tampilan 01 Jan 2000 [formatDisplayDate; reportGridColumns; api/exports/*]` (completed: 2026-08-31)
- `[done] P0: Models Add Mapping — fetch `/api/components` tanpa pageSize agar katalog tidak terpotong MAX_PAGE_SIZE 100 [src/views/pcr/models/ModelComponentsPanel.js]` (completed: 2026-08-31)
- `[done] P0: Fix Docker `next build` type error — `getCannibalApprovalProjectCode` accept unknown mapped BA [lib/cannibal/approval-labels.ts]` (completed: 2026-08-31)
- `[done] P3: Replace remaining PCR MUI/CustomTextField select dropdowns with SearchableSelect (reports, admin, user/role filters, forecast/SOS/inspection/cannibal/replacement forms) [src/@core/components/mui/searchable-select]` (completed: 2026-08-31)

## Recently Completed (Security)

- `[done] P0: arka-pcr di arka-docker ke Node 24.22.1-bookworm. Image lama disimpan sebagai stack-arka-pcr:pre-node24. Tools dan FMS tidak diubah [Dockerfile]` (completed: 2026-10-28)
- `[done] P0: Node lokal + Laragon ke 24.22.1 (rilis keamanan 21 Okt 2026, CVE-2026-111497) [.nvmrc; laragon.ini node-v24]` (completed: 2026-10-26)
- `[done] P0: Stop tracking .env — gitignore .env/.env.* (keep .env.example); untrack via git rm --cached [.gitignore]` (completed: 2026-08-31)

## Recently Completed (User Manual)

- `[done] P2: User Manual v2.0 — seluruh modul + screenshot ulang; alur Cannibal Request By; dashboard Cannibal; admin email/activity log [docs/user-manual/ARKA-PCR-User-Manual.md; scripts/capture-user-manual-screenshots.mjs]` (completed: 2026-08-27)

## Recently Completed (SAP Docker)

- `[done] P0: SAP Service Layer di Docker — extra_hosts arkasrv2; CompanyDB SBO_AAP_NEW; ping ok [deploy/docker-compose.arka-pcr.snippet.yml]` (completed: 2026-08-27)

## Recently Completed (SAP Docker DNS)

- `[done] P0: extra_hosts arkasrv2→192.168.32.26 di compose server + snippet; DNS dari container OK [deploy/docker-compose.arka-pcr.snippet.yml]` (completed: 2026-08-27)

## Recently Completed (Legacy remigration Docker)

- `[done] P0: Remigrasi dump 26 Aug ke server Docker `arka_pcr_new` (skip user); HM dedup 245510; counts match lokal; app Up :8081 [scripts/migration/*]` (completed: 2026-08-27)

## Recently Completed (Legacy remigration local)

- `[done] P0: Reset `arka_pcr_new` lokal + migrate 24/24 + seed admin; fleet sync 991 unit; pipeline dump 26 Aug 2026 (skip user) [scripts/migration/*; lib/fleet-api/sync-cache.ts]` (completed: 2026-08-27)

## Recently Completed (Docker deploy)

- `[done] P0: Replay-safe historical migrations — FK before unique drop, ba column order, notification_log SQL, id_caused SET NULL; verified empty-DB migrate + build [prisma/migrations/*]` (completed: 2026-08-26)
- `[done] P0: Artefak Docker + fix OpenSSL/bookworm + npm legacy-peer-deps + entrypoint prisma path [Dockerfile; docker/entrypoint.sh]` (completed: 2026-08-26)
- `[done] P0: Fix historical migration DROP INDEX wrong name → unblock `migrate deploy` on empty DB [20260619100000 migration.sql]` (completed: 2026-08-26)

## Recently Completed (Cannibal form)

- `[done] P3: Export Excel cannibal — kolom HM Component Remove & Install [exports/cannibals/route.ts]` (completed: 2026-08-31)
- `[done] P2: Picker unit cannibal tidak lagi terpotong 100 (pageSize cap) [equipment-service.ts; CannibalPlantForm.js]` (completed: 2026-08-31)
- `[done] P2: Approval Cannibal BA scoped ke project BA, bukan project unit REMOVE/INSTALL [approval-workflow.ts; service.ts]` (completed: 2026-08-31)
- `[done] P2: Project/unit REMOVE/INSTALL unscoped + independen; hide status Good/Damaged/Worn [CannibalPlantForm.js; fleet projects/units API]` (completed: 2026-08-31)

## Recently Completed (Cannibal Request By)

- `[done] P1: Request By jabatan (Rev 5) — kolom ba requestor, status PENDING_REQUESTOR, role production_superintendent, confirm/reject identity-gated, hide symptom/cause/RESEAL ONLY [lib/cannibal/requestor.ts; prisma/migrations/20260820120000_ba_cannibal_requestor]` (completed: 2026-08-20)
- `[done] P2: Create Cannibal BA jadi halaman /cannibals/create; Request By card di samping Plant Statement [CannibalPlantForm.js; pages/cannibals/create.js]` (completed: 2026-08-20)

## Recently Completed (Forecast UI)

- `[done] P3: Hapus kolom/tile RUL Estimate (AI) dari list forecast, detail forecast, dan riwayat replacement — tidak dipakai [forecastGridColumns.js; ForecastDetailSummary.js; replacements/[idMod]; build-snapshot.ts]` (completed: 2026-08-19)

## Recently Completed (Activity log)

- `[done] P2: Permission activity-logs.access — katalog + ACL/menu/route/API; ganti gate system.admin [permission-catalog; acl.js; route-permissions; /admin/activity-logs]` (completed: 2026-09-22)
- `[done] P2: Activity log filter advanced (causer, project, date range) + hook maintenance-plans/actuals CRUD+import [lib/activity-log/query.ts; lib/fms/*; /admin/activity-logs]` (completed: 2026-09-21)
- `[done] P1: Activity log setara Spatie laravel-activitylog — tabel activity_log, fluent logger, admin list, hook users/forecasts/cannibal/approvals [lib/activity-log/*; /admin/activity-logs; GET /api/admin/activity-logs]` (completed: 2026-08-13)
- `[done] P1: Activity log hook tambahan — cannibal plant/logistic/execution/planning + handoff logistics; replacement CRUD/close/reopen; SOS/inspection CRUD; hour meter CRUD + import summary; condition recompute [lib/*/service.ts]` (completed: 2026-08-13)

## Recently Completed (Email notifications)

- `[done] P2: Kurangi spam email — hapus due_overdue cron; PCR PS/PM projectScoped (+HO 000H); skip approval_decision saat fully_approved; dedupe key stabil [lib/notifications/*; registry; forecasts/cannibal service]` (completed: 2026-08-26)
- `[done] P2: Email events cannibal Request By — pending/confirmed/rejected (`cannibal_requestor_*`) selaras alur PENDING_REQUESTOR [lib/notifications/*; lib/cannibal/service.ts]` (completed: 2026-08-20)
- `[done] P2: Runtime toggle On/Off MAIL_ENABLED di /admin/email-notifications (persist data/runtime-settings.json, PATCH /api/admin/email-test) [lib/notifications/mail-enabled.ts]` (completed: 2026-08-13)
- `[done] P1: Email notifications via Nodemailer SMTP — approval forecast/cannibal + handoff logistics + admin trial page [lib/notifications/*; hooks di forecasts/cannibal service; /admin/email-notifications]` (completed: 2026-08-12)

## Recently Completed (Cannibal list)

- `[done] P3: Lebar kolom list forecast disamakan pola cannibal — flex ~0.75–1.5 + minWidth header [forecastGridColumns.js]` (completed: 2026-08-19)
- `[done] P3: Kolom Action list cannibal samakan dengan list forecast — dropdown TableRowActionSelect + lebar kolom mengisi card [cannibalGridColumns.js]` (completed: 2026-08-19)

## Recently Completed (Cannibal workflow)

- `[done] P1: SLA 5×24h dari Plant Submit + sisa waktu; expire lock; Reopen failsafe restart clock [lib/cannibal/sla.ts; expire.ts; reopen-expired]` (completed: 2026-09-15)
- `[done] P1: Documentation sebelum approval — status PENDING_DOCUMENT; satu dialog Update Documentation (MR/PR/WO/notes); submit diblok tanpa MR/PR [lib/cannibal/types.ts; service.ts; CannibalExecutionDialog; header/list actions]` (completed: 2026-08-13)

## Recently Completed (Cannibal approval)

- `[done] P1: Cannibal PLM→PGM (Plant General Manager) + tukar urutan OGM sebelum PGM; migrasi DB [lib/approval/registry.ts; scripts/approval/migrate-cannibal-plm-to-pgm.ts]` (completed: 2026-08-06)
- `[done] P1: Tambah level President Director (PD) pada approval Cannibal — registry PS→…→OD→PD; role president_director; print box; backfill script [lib/approval/registry.ts; lib/rbac/role-templates.ts]` (completed: 2026-08-06)

## Recently Completed (Production packaging)

- `[done] P0: Dockerfile multi-stage + entrypoint migrate + compose/nginx/env/mysql init snippets untuk /home/skyone/stack [Dockerfile; docker/entrypoint.sh; deploy/; next.config output standalone]` (completed: 2026-07-17)

## In Progress

_(none)_

## Recently Completed (Cannibal Dashboard)

- `[done] P1: Dedicated Cannibal dashboard — /dashboard/cannibal; KPI pipeline; status mix; Ach by project×posting month; GET /api/dashboard/cannibal-stats + cannibal-achievement [lib/dashboard/cannibal-*.ts; src/views/pcr/dashboard/cannibal/*]` (completed: 2026-07-17)

## Recently Completed (AI RUL)

- `[done] P3: Kombinasi lead-time SAP (PR→PO) ke rekomendasi tanggal PR — "Rekomendasi mulai PR" di tile RUL Estimate, hanya jika sample >= 5 per compType [scripts/capture-sap-lead-time.ts; sap_lead_time_sample; lib/sap-b1/lead-time.ts; lib/calculations/rul.ts applyLeadTimeRecommendation; getForecastById]` (completed: 2026-07-16)

- `[done] P2: RUL by AI (regresi linear least-squares atas histori HM) sebagai info tambahan, tidak menggantikan Life %/Next Replacement Date [lib/calculations/rul.ts; pcr_forecast.rul_*; ForecastDetailSummary.js; forecastGridColumns.js; replacement detail page]` (completed: 2026-07-16)

## Recently Completed (Debug / admin cleanup)

- `[done] P3: Nonaktifkan debug forecast Delete All (tombol + API purge-all; fungsi service di-comment) [2026-08-12]`
- `[done] P3: Hapus SAP Integration admin (health check banner, halaman, script terjadwal, API health-status/reconciliation) — tabel log tetap di DB [2026-08-12]`

## Recently Completed (SAP B1 reliability)

- `[done] P1: Health check terjadwal + banner in-app admin [scripts/sap-health-check.ts; SapHealthCheckLog; GET /api/sap/health-status*; SapHealthBanner]` (completed: 2026-07-16)
- `[done] P2: TTL cache dokumen/chain SAP (45s) [lib/sap-b1/cache.ts]` (completed: 2026-07-16)
- `[done] P2: Kurangi N+1 chain-building (getMisForWo per WO, getPosForMr per MR) + test call-count [lib/sap-b1/documents-service.ts]` (completed: 2026-07-16)
- `[done] P1: Job rekonsiliasi status WO/PO SAP vs PCR (read-only) + halaman admin review [scripts/reconcile-sap-pcr-status.ts; SapReconciliationLog; /admin/sap-integration]` (completed: 2026-07-16)
- `[done] P2: Extend lookup P/N dengan on-hand qty (QuantityOnStock) [scripts/debug-sap-item-stock.ts; SapB1Material.onHand; SapMaterialAutocomplete]` (completed: 2026-07-16)
- `[done] P2: Dokumentasi arsitektur SAP B1 + ADR [docs/architecture.md; docs/decisions.md]` (completed: 2026-07-16)

## Recently Completed (Documentation)

- `[done] P2: User Manual ARKA PCR (Bahasa Indonesia + istilah English) — cover, TOC, glossary, alur PCR/Cannibal, matriks role, ~22 screenshot [docs/user-manual/ARKA-PCR-User-Manual.md; docs/user-manual/images/; scripts/capture-user-manual-screenshots.mjs]` (completed: 2026-07-15)

## Recently Completed (Auth)

- `[done] P2: Self-service change password from header user menu (above Sign Out) [POST /api/auth/change-password; ChangePasswordDialog; UserDropdown]` (completed: 2026-07-14)

## Recently Completed (Reports)

- `[done] P1: Remove Cannibal by Posting Periode report (page + API + service); keep Summary Cannibal only` (completed: 2026-07-14)

## Recently Completed (Dashboard PCR + Achievement)

- `[done] P1: Refactor /dashboard — KPI (incl. YTD Ach, Open WO), ApexCharts Ach trend + Kebutuhan/Close/Open, tabel Achievement PCR tahunan per proyek×bulan, year selector; GET /api/dashboard/achievement [lib/dashboard/achievement.ts; src/views/pcr/dashboard/*]` (completed: 2026-07-13)

- `[done] P1: Forecast by Price matrix + Model/Component filters independent of project on period & price reports [src/pages/reports/forecasts/price; useForecastMatrixFilters; listForecastPriceMatrix]` (completed: 2026-07-13)
- `[done] P1: Cannibal reports — summary list; menu Reports → Cannibal [src/pages/reports/cannibals]` (completed: 2026-07-13; period matrix removed 2026-07-14)
- `[done] P1: Forecast period matrix — count by Model×Component×Plan Periode; /reports/forecasts/period + API period-matrix [lib/forecasts/service.ts listForecastPeriodMatrix]` (completed: 2026-07-10)
- `[done] P1: PCR report — behavior selaras forecast (sticky Model/Unit/Component, header warna, filter rep month, BA PCR link, export) [src/pages/reports/pcr; reportGridColumns.js; lib/replacement/service.ts]` (completed: 2026-07-10)
- `[done] P1: Condition report — filter Project/Unit/Component/Evaluated/Overall/SOS; sort evaluatedAt desc + unitNo asc; kolom penuh dipertahankan [lib/condition/service.ts; src/pages/reports/conditions]` (completed: 2026-07-10)
- `[done] P1: Inspection report — kolom Project/Ins Date/Unit/Component/HM/Type/Rating; sort insDate desc + unitNo asc; filter date range [lib/inspection/service.ts; src/pages/reports/inspections]` (completed: 2026-07-10)
- `[done] P1: SOS report — kolom Project/Sample Date/Unit No/Component/Lab No/Evaluation Code; sort sampleDate desc + unitNo asc; filter date range + eval [lib/sos/service.ts; src/pages/reports/sos]` (completed: 2026-07-10)

## Recently Completed (Reports server-side refactor)

- `[done] P1: Reports summary tables — server-side search on key columns, full column set, shared ReportTableHeader + reportGridColumns [lib/utils/list-search.ts; src/hooks/useReportPage.js; src/views/pcr/reports/*; lib/*/service.ts search filter]` (completed: 2026-07-09)

## Recently Completed (SAP B1 document integration)

- `[done] P1: SAP B1 WO/MR/PR/PO lookup — documents-service, /api/sap/documents, SapDocumentBadge/Chain/Picker/DetailDrawer; integrated replacement + cannibal [lib/sap-b1/documents-service.ts; src/views/pcr/sap/*]` (completed: 2026-07-07)

## Recently Completed (SAP B1 P/N lookup)

- `[done] P1: SAP B1 Service Layer — lookup P/N cannibal [lib/sap-b1/*; GET /api/sap/materials; SapMaterialAutocomplete; npm run sap:ping]` (completed: 2026-07-02)

## Recently Completed (Cannibal form fidelity + schema)

- `[done] P1: Cannibal BA — Plant/Logistic justification, statement confirm, pair_index, form-fidelity UI [prisma Ba justification columns; lib/cannibal/pair-helpers.ts; CannibalDialog; confirm-statement API; npm run migrate:backfill-ba-justification]` (completed: 2026-06-30)

## Recently Completed (Multi BA PCR per forecast)

- `[done] P1: Resubmit BA PCR buat row ba_pcr baru + nomor baru; is_active; selector workflow di ForecastApprovalTimeline [migration 20260623140000; lib/forecasts/ba-pcr-helpers.ts; submitForecastBa; BaPcrHistoryList.js]` (completed: 2026-06-23)

## Recently Completed (BA PCR rejection history)

- `[done] P1: Riwayat reject BA PCR di ba_pcr.rejection_history (JSON) + tampilan di ForecastDetailInfo [migration 20260623120000; lib/forecasts/ba-pcr-rejection-history.ts; rejectForecastLevel append; BaPcrRejectionHistory.js]` (completed: 2026-06-23)

## Recently Completed (RBAC simplification)

- `[done] P1: RBAC 9 job roles + cannibal approval PS→PM→PLM→OGM→OD [lib/rbac/*; lib/cannibal/approval-workflow.ts; scripts/rbac/migrate-*]` (completed: 2026-06-22)

## Recently Completed (Hour Meters export/import)

- `[done] P1: Hour Meters export sesuai filter + import selaras format export [GET /api/exports/hour-meters; lib/hour-meter/excel.ts; upsert import by id_hm atau unit+date; HmTableHeader Export Excel + Template]` (completed: 2026-06-12)

## Recently Completed (PCR Forecast schema redesign)

- `[done] P0: Split ba_pcr dari pcr_forecast; procurement di replacement; close forecast via PO di WO [migration 20260619100000; lib/forecasts/service.ts; lib/forecasts/ba-pcr-number.ts]` (completed: 2026-06-19)

## Task Management Guidelines

### Entry Format

Each task entry must follow this format:
`[status] priority: task description [context] (completed: YYYY-MM-DD)`

### Context Information

Include relevant context in brackets to help with future AI-assisted coding:

- **Files**: `[app/api/plans/route.ts]` - specific file and line numbers
- **Functions**: `[createMaintenancePlan(), syncUnits()]` - relevant function names
- **APIs**: `[POST /api/plans, GET /api/units]` - API endpoints
- **Database**: `[maintenance_plans table, units.project_snapshot]` - tables/columns
- **Error Messages**: `["Hour meter validation failed"]` - exact errors
- **Dependencies**: `[blocked by unit sync API, needs MinIO setup]` - blockers

### Status Options

- `[ ]` - pending/not started
- `[WIP]` - work in progress
- `[blocked]` - blocked by dependency
- `[testing]` - testing in progress
- `[done]` - completed (add completion date)

### Priority Levels

- `P0` - Critical (app won't work without this)
- `P1` - Important (significantly impacts user experience)
- `P2` - Nice to have (improvements and polish)
- `P3` - Future (ideas for later)

---

# Current Tasks

## Working On Now

## Recently Completed (Fleet model cache + commod alignment)

- `[done] P1: fleet_model_cache + legacy_model_mapping; sync ARKFleet models; remap commod.id_model via mapping legacy ↔ ARKFleet [prisma/migrations/20260608100000_fleet_model_cache; lib/fleet-api/model-cache.ts; npm run migrate:backfill-models]` (completed: 2026-06-08)

## Recently Completed (Models page)

- `[done] P1: Halaman /models — fleet models + hubungan commod [GET /api/models, GET /api/models/[fleetModelId]/components; lib/models/service.ts; src/pages/models/index.js; sync ARKFleet; menu Units > Models]` (completed: 2026-06-08)

## Backlog pointer

- _(RBAC fase 1–5 selesai; lihat `docs/rbac-migration-draft.md`)_

## Recently Completed (Legacy data migration — staging)

- `[done] P1: Migrasi data legacy db_arka_pcr.sql → arka_pcr_new (tanpa user) [LEGACY_DATABASE_URL=arka_pcr; 531 unit mapping; HM 243944; replacement 12521; SOS 8882; BA 2495; kanibal 3653; docs/legacy-data-migration-plan.md]` (completed: 2026-06-04)

## Recently Completed (User CRUD + permissions)

- `[done] P1: RBAC migration — ganti level/sign/pcr_sign/project_code [lib/rbac/*; prisma/migrations/20260603180000_drop_user_legacy_rbac; src/hooks/useCan.js; API requirePermission; docs/rbac-migration-draft.md fase 1–4]` (completed: 2026-06-03)

- `[done] P2: Roles & Permissions UI selaras Users (TableHeader + DataGrid + drawer) [src/pages/roles/index.js, src/pages/permissions/index.js; AddRoleDrawer dengan PermissionCheckboxGroups per modul; src/utils/permission-groups.js]` (completed: 2026-06-03)

- `[done] P1: Integrasi Fleet API via env terpisah project + unit dan manual sync di /units [PROJECTS_API_URL & ARK_FLEET_UNITS_URL dipakai di lib/fleet-api/fetch.ts; endpoint alias /api/fleet/units* ditambahkan; tombol SYNC TO ARKFLEET memanggil POST /api/fleet/sync]` (completed: 2026-06-02)
- `[done] P1: Refactor internal naming equipment -> unit untuk Fleet cache stack [prisma/schema.prisma: FleetUnitCache + fleetUnitId + relation unit dengan @map kompatibel; lib/src internal rename; API boundary tetap kompatibel via fallback fleetEquipmentId; route contract /fleet/equipments dan /equipments dipertahankan]` (completed: 2026-06-02)

- `[done] P2: Perluas dokumentasi apps-overview untuk domain Unit & Project, User, Role, Permission [alur data, struktur model, behavior endpoint, aturan akses ACL]` (completed: 2026-06-02)
- `[done] P2: Buat dokumentasi komprehensif semua apps ARKA MMS [docs/apps-overview.md; mencakup pages route, API endpoint, navigasi, auth, dashboard, modul pendukung]` (completed: 2026-06-02)
- `[done] P2: Sesuaikan CRUD apps/user dengan permission user.read, user.create, user.update, user.delete — API GET/POST requirePermission; [id] GET/PATCH/DELETE per permission; list page tombol Add & aksi Edit/Delete pakai AbilityContext]` (completed: 2026-03-13)

## Recently Completed (API auth refactor)

- `[done] P2: Refactor src/pages/api/auth/* — src/lib/auth-api.js (JWT, cookie, mapUserData, signAccessToken); logout clear cookie dengan Secure di prod; me parseBearer + cek decoded.id; register mapRegisteredUser + blank line ESLint]` (completed: 2026-03-11)

## Recently Completed (User email & registration)

- `[done] P2: User email nullable + public register [prisma User.email; POST /api/auth/register isActive false; login username/password; register form fullName/username/email/password; admin activation notice]` (completed: 2026-06-03)

## Recently Completed (Nav & Pages cleanup)

- `[done] P2: Bersihkan menu navigasi dari demo Vuexy [src/navigation/menuConfig.js hanya modul PCR; Administration Users/Roles/Permissions; getHomeRoute ke /dashboards/maintenance; shortcut app bar PCR]` (completed: 2026-06-03)
- `[done] P2: Hapus halaman selain Dashboard Maintenance, Plan, Actual, Type, Unit, User, Role, Permission; navigasi vertikal & horizontal hanya menu ARKA MMS; server-side menu (fake-db) dan app-bar search disesuaikan; UserDropdown hanya Dashboard + Sign Out; index redirect ke /dashboards/maintenance; getHomeRoute selalu ke maintenance]` (completed: 2026-03-09)

## Recently Completed (Role & Permission)

- `[done] P2: Role & Permission ala Spatie [Prisma: permissions, roles, role_permissions, user_roles; seed permissions + role-permission mapping + user_roles dari User.role; src/lib/permissions.js getPermissionsForUser, buildAbilityFromPermissions, getAbilityForUser; /api/auth/me & login kembalikan userData.permissions; acl.js buildAbilityFor(user) dari permissions; AclGuard pakai buildAbilityFor(auth.user); middleware tetap role-based]` (completed: 2026-03-06)

## Recently Completed

- `[done] P2: Grafik Achievement per Site (grid PLAN/ACTUAL/ACH) [Tab "Grafik per Site"; AchievementChartsGrid.js — satu chart per Maintenance Type × Site, filter Project/Tahun/Bulan; dual Y-axis, ACH 2 desimal, tooltip, responsive]` (completed: 2026-03-03)
- `[done] P2: Dashboard Maintenance + Achievement table [Route/nav mms→maintenance; GET /api/dashboard/achievement?year=; tabel PLAN/ACTUAL/ACH per site & program CBM, All Program & All Site Ach; pilih tahun]` (completed: 2026-03-03)
- `[done] P2: Dashboard widgets (Total Unit, Due This Month, Compliance, Overdue) [GET /api/dashboard/stats, src/pages/dashboards/maintenance, nav + home → /dashboards/maintenance]` (completed: 2026-03-03)
- `[done] P1: Access control user berdasarkan role [Next.js Middleware (src/middleware.js) + ACL; role di JWT + cookie HttpOnly; /apps/user/* hanya ADMIN_HO; nav subject user-list; API users require ADMIN_HO; POST /api/auth/logout]` (completed: 2026-03-03)
- `[done] P1: Attachment upload via JSON+base64 [POST /api/attachments/upload body JSON, max 3MB/file, 4MB body; view [id].js baca file→base64, satu request per file; menghindari ERR_CONNECTION_ABORTED multipart]` (completed: 2026-02-25)
- `[done] P1: Halaman detail Maintenance Actual [src/pages/apps/maintenance-actual/view/[id].js, GET /api/maintenance-actuals/[id], tampil plan/unit/date/time/hour meter/remarks/mechanics/created by; tombol View di list, link unit ke unit view]` (completed: 2026-02-26)
- `[done] P1: CRUD Maintenance Actual [maintenance_actuals: maintenancePlanId, unitId, maintenanceDate, maintenanceTime?, hourMeter, remarks?, mechanics?, createdById; GET/POST /api/maintenance-actuals, GET/PATCH/DELETE /api/maintenance-actuals/[id], list + filter (Plan, Unit, Date range) + Add/Edit drawer + delete toast confirm, nav Maintenance Actuals]` (completed: 2026-02-26)
- `[done] P1: Maintenance Plan export/import Excel [xlsx; Export dari list → maintenance-plans-YYYYMMDD.xlsx kolom: id, project_id, year, month, maintenance_type_id, maintenance_type_name, sum_plan; Import: POST /api/maintenance-plans/import { plans, createdById } → create/update by id, toast created/updated/errors]` (completed: 2026-02-26)
- `[done] P1: CRUD Maintenance Plan [maintenance_plans: projectId, year, month, maintenanceTypeId, sumPlan, createdById; GET/POST /api/maintenance-plans, GET/PATCH/DELETE /api/maintenance-plans/[id], list + Add/Edit drawer + toast delete confirm, nav]` (completed: 2026-02-26)
- `[done] P1: CRUD Maintenance Type — list, add, edit, delete [GET/POST /api/maintenance-types, GET/PATCH/DELETE /api/maintenance-types/[id], src/pages/apps/maintenance-type/list, store apps/maintenanceType, nav]` (completed: 2026-02-25)
- `[done] P1: Register page — register-v1 layout, only username/email/password; role default ADMIN_HO, status inactive [POST /api/auth/register, src/pages/register/index.js, authConfig.registerEndpoint]` (completed: 2026-02-25)
- `[done] P1: Unit sync from external API [GET /api/units, POST /api/units/sync, src/configs/arkFleetApi.js, ark-fleet equipments → units upsert]` (completed: 2026-02-23)
- `[done] P1: CRUD User (ulang) — template Vuexy + Next.js API + Prisma [src/pages/api/users, src/pages/apps/user/list, AddUserDrawer, EditUserDrawer, store apps/user]` (completed: 2026-02-23)
- `[done] P0: Set up MySQL + Prisma schema & koneksi ke database [prisma/schema.prisma, .env DATABASE_URL, db push, db:seed maintenance_types]` (completed: 2026-02-23)

## Up Next (Implementation Phase)

- `[done] P0: Initialize Next.js project with App Router [create-next-app, TypeScript]` (completed: 2026-02-19)
- `[done] P0: Set up MySQL + Prisma schema [prisma/schema.prisma, docs/maintenance-monitoring-system.md §5]` (completed: 2026-02-23)
- `[done] P0: Implement authentication & role-based access (ADMIN_HO, ADMIN_SITE, MECHANIC) [NextAuth/Auth.js]` (completed: 2026-02-19)
- `[done] P1: CRUD User [users table, API + halaman + nav, hanya ADMIN_HO]` (completed: 2026-02-19)
- `[done] P1: Unit sync from external API [GET /api/units, POST /api/units/sync]`
- `[done] P1: Maintenance Plan CRUD [maintenance_plans]` (completed: 2026-02-26)
- `[done] P1: Maintenance Actual CRUD [maintenance_actuals; mechanics = text field]` (completed: 2026-02-26)
- `[done] P2: Dashboard widgets (Total Unit, Due This Month, Compliance, Overdue) [§9]`
- `[ ] P2: Scheduler (MISSED status, unit sync) [Worker Node / cron]`

## Blocked/Waiting

- None currently

## Recently Completed

- `[done] P1: CRUD User [API GET/POST /api/users, GET/PATCH/DELETE /api/users/[id], halaman list/new/edit, nav Pengguna untuk ADMIN_HO]` (completed: 2026-02-19)
- `[done] P0: Implement authentication & role-based access [NextAuth v5, Credentials, JWT, role in session, /login, /dashboard, middleware]` (completed: 2026-02-19)
- `[done] P0: Set up MySQL + Prisma schema [prisma/schema.prisma, all models per design §5]` (completed: 2026-02-19)
- `[done] P0: Align project documentation with maintenance-monitoring-system.md [AGENTS.md, docs/architecture.md, docs/todo.md, docs/backlog.md]` (completed: 2026-02-19)

## Quick Notes

### Domain Reference

- **Design spec**: `docs/maintenance-monitoring-system.md`
- **Architecture**: `docs/architecture.md`

### Maintenance Types

Inspection, Washing, Greasing, Track Cleaning, PPU/CTS

### Plan Status

OPEN → DONE (when actual linked) | OPEN → MISSED (when past date without actual)

### CRUD User (implementasi saat ini — Pages Router + Vuexy)

1. **API routes** — `src/pages/api/users/index.js` (GET list, POST create), `src/pages/api/users/[id].js` (GET, PATCH, DELETE). Validasi di handler, hash password (bcryptjs) saat create/update.
2. **Store** — `src/store/apps/user/index.js`: fetchData → GET /api/users, addUser → POST /api/users, updateUser → PATCH /api/users/[id], deleteUser → DELETE /api/users/[id].
3. **Halaman list** — `src/pages/apps/user/list/index.js`: DataGrid (username, name, email, role, projectScope, isActive), filter role & status, Tambah/Edit drawer.
4. **Drawer** — `AddUserDrawer.js` (username, name, email, password, role, projectScope, isActive), `EditUserDrawer.js` (load by id, PATCH; password opsional).
5. **Navigasi** — Menu "User" → "List" ke `/apps/user/list` (Vuexy vertical nav). Restrict ke ADMIN_HO bisa ditambah via ACL/guard.

### Unit sync (ark-fleet → units table)

1. **Endpoint eksternal** — `http://192.168.32.15/ark-fleet/api/units` (config: `ARK_FLEET_UNITS_URL` di `.env`).
2. **GET /api/units** — List unit dari DB (query: `q` search code/model/projectName, `project` filter by projectId/projectName).
3. **POST /api/units/sync** — Fetch data unit dari ark-fleet, upsert ke `units` (id, code=unit_no, model, projectId=project_id, projectName=project_code, lastSyncAt). Response: `{ ok, synced, created, updated }`.
4. **Mapping** — Satu item unit: id→id, unit_no→code, model→model, project_id→projectId, project_code→projectName.

### Business Rules

- Hour meter must not be less than previous history
- Actual linked to plan → plan status becomes DONE
- Attachment: optional, multi file, cascade delete

### Documentation Maintenance

After every significant code change:

1. Update `docs/architecture.md` with current state
2. Update progress in `docs/todo.md`
3. Log decisions in `docs/decisions.md`
4. Note important discoveries in `MEMORY.md`
5. Move future ideas to `docs/backlog.md`
