export type ZoneId =
  | 'overview'
  | 'sales_erp'
  | 'billing_core'
  | 'warehouse_dock'
  | 'treasury_cashier'
  | 'financial_atrium';

export type FlowMode = 'full' | 'vouching' | 'tracing' | 'phase3';

export type LightingPreset = 'daylight' | 'sunset' | 'night_audit';

export type AuditMethod = 'Vouching' | 'Tracing';

export interface AnomalyItem {
  id: string;
  code: string;
  title: string;
  zoneId: ZoneId;
  refTransaksi: string;
  clientName: string;
  nilaiTransaksi: number;
  asersiMelanggar: string;
  defisiensiErp: string;
  metodologiAudit: AuditMethod;
  arahUji: string;
  dampakMoneter: number;
  dampakKeterangan: string;
  rekomendasi: string;
  jurnalKoreksi: {
    debit: string;
    kredit: string;
    nominal: number;
    keterangan: string;
  };
  position: [number, number, number];
  accentColor: string;
}

export interface ZoneMeta {
  id: ZoneId;
  code: string;
  name: string;
  subtitle: string;
  description: string;
  cameraOffset: [number, number, number];
  target: [number, number, number];
  zoom: number;
  anomalyIds: string[];
}

export interface ClientNode {
  id: string;
  name: string;
  role: string;
  position: [number, number, number];
  relatedAnomalies: string[];
  confirmationType: string;
  outstandingNote: string;
}

export const AUDIT_HEADER = {
  entitas: 'PT Nusantara Distribusi Utama (NDU)',
  periode: 'Tahun Buku 31 Desember 2023',
  standar: 'SA 240, SA 315, SA 330, SA 505 & Arens 18th Ed. Ch. 14',
  auditor: 'Tim Audit KAP Profesional & Rekan',
  tanggalKkp: '15 November 2026',
  totalPotensiSalahSaji: 480050000,
  controlRisk: 'HIGH',
  plannedDetectionRisk: 'LOW',
};

export const ANOMALIES: AnomalyItem[] = [
  {
    id: 'anomali-1',
    code: 'ANOMALI 1',
    title: 'Penagihan Tanpa Pengiriman Fisik (Sham Sales)',
    zoneId: 'billing_core',
    refTransaksi: 'Faktur INV-2023-1150 (PT Toko Bersama)',
    clientName: 'PT Toko Bersama',
    nilaiTransaksi: 210000000,
    asersiMelanggar: 'Keberadaan / Keterjadian (Occurrence)',
    defisiensiErp:
      'Bypass otorisasi ERP memuat penagihan tanpa pengiriman fisik (Bill of Lading Kosong / Potensi Sham Sales).',
    metodologiAudit: 'Vouching',
    arahUji: 'Jurnal Penjualan → Faktur INV-2023-1150 → Bill of Lading (Kosong) → Sales Order',
    dampakMoneter: 210000000,
    dampakKeterangan: 'Overstatement Pendapatan & Piutang',
    rekomendasi:
      'Jurnal Koreksi Penjualan Fiktif Rp210 Juta dan perluasan sampel Konfirmasi Positif Piutang.',
    jurnalKoreksi: {
      debit: 'Pendapatan Penjualan Kredit',
      kredit: 'Piutang Usaha — PT Toko Bersama',
      nominal: 210000000,
      keterangan: 'Eliminasi pengakuan pendapatan fiktif tanpa bukti pengiriman (BL Kosong).',
    },
    position: [5.4, 2.35, -4.4],
    accentColor: '#ef4444',
  },
  {
    id: 'anomali-2',
    code: 'ANOMALI 2',
    title: 'Diskon Manual 15% Tanpa Otorisasi Manager',
    zoneId: 'sales_erp',
    refTransaksi: 'Faktur INV-2023-1202 (UD Sentosa Abadi)',
    clientName: 'UD Sentosa Abadi',
    nilaiTransaksi: 67000000,
    asersiMelanggar: 'Akurasi (Accuracy)',
    defisiensiErp:
      'Pemberian diskon manual 15% di luar Master Price List tanpa kontrol otorisasi persetujuan Sales Manager.',
    metodologiAudit: 'Vouching',
    arahUji: 'Faktur INV-2023-1202 → Master Price List ERP (Otorisasi Sales Manager)',
    dampakMoneter: 10050000,
    dampakKeterangan: 'Selisih Nilai Penjualan (15% × Rp67.000.000)',
    rekomendasi:
      'Jurnal Koreksi Pendapatan Penjualan Rp10,05 Juta & perbaikan modul otorisasi diskon ERP.',
    jurnalKoreksi: {
      debit: 'Piutang Usaha / Retur & Potongan Penjualan',
      kredit: 'Pendapatan Penjualan (Koreksi Selisih Diskon)',
      nominal: 10050000,
      keterangan: 'Koreksi selisih harga diskon manual 15% di luar otorisasi Master Price List.',
    },
    position: [-5.6, 2.35, -4.6],
    accentColor: '#f59e0b',
  },
  {
    id: 'anomali-3',
    code: 'ANOMALI 3',
    title: 'Pengiriman Akhir Tahun Belum Difakturkan (Cutoff)',
    zoneId: 'warehouse_dock',
    refTransaksi: 'Pengiriman BL-7995 (CV Mitra Baru)',
    clientName: 'CV Mitra Baru',
    nilaiTransaksi: 115000000,
    asersiMelanggar: 'Kelengkapan (Completeness) & Cutoff',
    defisiensiErp:
      'Pengiriman tanggal 31 Desember 2023 baru difakturkan tanggal 5 Januari 2024. Pemeriksaan sequence gap harian pengiriman akhir tahun tidak berjalan.',
    metodologiAudit: 'Tracing',
    arahUji: 'Dokumen Pengiriman BL-7995 (31 Des 2023) → Faktur (5 Jan 2024) → Jurnal Penjualan',
    dampakMoneter: 115000000,
    dampakKeterangan: 'Understatement Pendapatan 2023',
    rekomendasi:
      'Jurnal Penyesuaian Cutoff Penjualan (Adjusting Journal Entry) per 31 Desember 2023.',
    jurnalKoreksi: {
      debit: 'Piutang Usaha — CV Mitra Baru',
      kredit: 'Pendapatan Penjualan Kredit (Cutoff 2023)',
      nominal: 115000000,
      keterangan: 'Pengakuan penjualan periode 2023 atas barang terkirim 31 Desember 2023 (BL-7995).',
    },
    position: [-5.4, 2.4, 4.6],
    accentColor: '#06b6d4',
  },
  {
    id: 'anomali-4',
    code: 'ANOMALI 4',
    title: 'Penahanan Cek Kasir 7 Hari (Risiko Lapping)',
    zoneId: 'treasury_cashier',
    refTransaksi: 'Cek Penerimaan Kas CR-2023-1012 (PT Indah Permai)',
    clientName: 'PT Indah Permai',
    nilaiTransaksi: 95000000,
    asersiMelanggar: 'Timing / Cash Receipts',
    defisiensiErp:
      'Kasir memegang cek selama 7 hari sebelum disetor ke bank tanpa pengawasan langsung dan prelisting kas harian (Indikasi Risiko Lapping).',
    metodologiAudit: 'Tracing',
    arahUji: 'Prelisting Kas Harian → Cek CR-2023-1012 (Hold 7 Hari) → Deposit Slip Bank',
    dampakMoneter: 95000000,
    dampakKeterangan: 'Risiko Keterlambatan Deposit / Lapping',
    rekomendasi:
      'Audit khusus Pembuktian Kas (Proof of Cash) dan evaluasi pemisahan fungsi kasir.',
    jurnalKoreksi: {
      debit: 'Kas di Bank (Rekonsiliasi Setoran Dalam Perjalanan)',
      kredit: 'Kas di Tangan / Penerimaan Belum Disetor',
      nominal: 95000000,
      keterangan: 'Rekonsiliasi Proof of Cash dan percepatan penyetoran cek CR-2023-1012.',
    },
    position: [5.4, 2.35, 3.8],
    accentColor: '#a855f7',
  },
  {
    id: 'anomali-5',
    code: 'ANOMALI 5',
    title: 'Pelunasan Kas Tanpa Remittance Advice',
    zoneId: 'treasury_cashier',
    refTransaksi: 'Pelunasan Kas CR-2023-1105 (UD Sentosa Abadi)',
    clientName: 'UD Sentosa Abadi',
    nilaiTransaksi: 50000000,
    asersiMelanggar: 'Klasifikasi & Akurasi',
    defisiensiErp:
      'Input pelunasan kas diproses tanpa verifikasi dokumen pendukung Remittance Advice.',
    metodologiAudit: 'Vouching',
    arahUji: 'Jurnal Penerimaan Kas (CR-2023-1105) → Dokumen Pendukung Remittance Advice',
    dampakMoneter: 50000000,
    dampakKeterangan: 'Risiko Misklasifikasi Pelunasan Faktur',
    rekomendasi:
      'Konfirmasi rincian faktur terutang ke UD Sentosa Abadi.',
    jurnalKoreksi: {
      debit: 'Piutang Usaha — Suspense / Identifikasi Faktur',
      kredit: 'Piutang Usaha — UD Sentosa Abadi (Terverifikasi)',
      nominal: 50000000,
      keterangan: 'Reklasifikasi pelunasan CR-2023-1105 setelah konfirmasi Remittance Advice.',
    },
    position: [6.8, 2.35, 5.4],
    accentColor: '#ec4899',
  },
];

export const ZONES: Record<ZoneId, ZoneMeta> = {
  overview: {
    id: 'overview',
    code: 'DIORAMA UTAMA',
    name: 'Siklus Penjualan & Penagihan PT NDU',
    subtitle: 'Tinjauan Menyeluruh 5 Zona Operasional & Jaringan Pelanggan',
    description:
      'Peta isometrik terpadu atas pengujian TOC/STOT PT Nusantara Distribusi Utama (Periode 31 Des 2023) mencakup Sales ERP, Billing Core, Gudang BL-7995, Loket Kasir, dan Atrium Piutang Phase III.',
    cameraOffset: [21, 17, 21],
    target: [0, 0.8, 0],
    zoom: 1,
    anomalyIds: ['anomali-1', 'anomali-2', 'anomali-3', 'anomali-4', 'anomali-5'],
  },
  sales_erp: {
    id: 'sales_erp',
    code: 'ZONA 01',
    name: 'Divisi Sales Order & Master Price List ERP',
    subtitle: 'Kantor Sales Manager · Terminal Harga & Otorisasi Diskon',
    description:
      'Titik awal pembuatan Sales Order dan validasi harga terhadap Master Price List ERP. Ditemukan Anomali 2 berupa input diskon manual 15% (Rp10.050.000) tanpa persetujuan Sales Manager.',
    cameraOffset: [12, 11, 12],
    target: [-5.6, 1.0, -4.6],
    zoom: 1.85,
    anomalyIds: ['anomali-2'],
  },
  billing_core: {
    id: 'billing_core',
    code: 'ZONA 02',
    name: 'Pusat Server ERP & Jurnal Penjualan',
    subtitle: 'Billing Core · General Ledger · Pengendalian Otorisasi',
    description:
      'Inti pemrosesan faktur penjualan dan pencatatan Jurnal Penjualan. Ditemukan Anomali 1 berupa bypass otorisasi ERP yang menerbitkan INV-2023-1150 (Rp210 Juta) tanpa bukti pengiriman fisik.',
    cameraOffset: [12, 11, 12],
    target: [5.4, 1.0, -4.4],
    zoom: 1.85,
    anomalyIds: ['anomali-1'],
  },
  warehouse_dock: {
    id: 'warehouse_dock',
    code: 'ZONA 03',
    name: 'Gudang Logistik & Dermaga Pengiriman',
    subtitle: 'Rak Palet · Forklift · Konveyor · Truk Pengiriman BL-7995',
    description:
      'Area pengeluaran barang dan penerbitan dokumen Bill of Lading (BL). Ditemukan Anomali 3 (BL-7995 Rp115 Juta terkirim 31 Des 2023 namun difakturkan 5 Jan 2024) dan ketiadaan pengiriman untuk INV-2023-1150.',
    cameraOffset: [13, 11, 13],
    target: [-5.4, 1.0, 4.6],
    zoom: 1.75,
    anomalyIds: ['anomali-3'],
  },
  treasury_cashier: {
    id: 'treasury_cashier',
    code: 'ZONA 04',
    name: 'Loket Kasir & Brankas Penerimaan Kas',
    subtitle: 'Prelisting Kas · Cek Tertahan · Remittance Advice · Setoran Bank',
    description:
      'Pusat penerimaan pelunasan piutang dan penyetoran ke bank. Ditemukan Anomali 4 (cek CR-2023-1012 Rp95 Juta ditahan kasir 7 hari, indikasi Lapping) dan Anomali 5 (CR-2023-1105 Rp50 Juta tanpa Remittance Advice).',
    cameraOffset: [12, 11, 12],
    target: [5.8, 1.0, 4.5],
    zoom: 1.85,
    anomalyIds: ['anomali-4', 'anomali-5'],
  },
  financial_atrium: {
    id: 'financial_atrium',
    code: 'ZONA 05',
    name: 'Atrium Finansial & Hub Konfirmasi Phase III',
    subtitle: 'Neraca & Laba Rugi 2023 · Konfirmasi Positif · Cutoff 15 Hari',
    description:
      'Pusat visualisasi metrik keuangan audited PT NDU (Total Aset Rp17,855 M, Pendapatan Bersih Rp16,450 M, Laba Bersih Rp2,0787 M) serta menara pengiriman Konfirmasi Positif Piutang ke 4 entitas pelanggan.',
    cameraOffset: [13, 11.5, 13],
    target: [0, 1.3, 0],
    zoom: 1.7,
    anomalyIds: [],
  },
};

export const CLIENT_NODES: ClientNode[] = [
  {
    id: 'client-toko-bersama',
    name: 'PT Toko Bersama',
    role: 'Pelanggan Kredit · Sampel Konfirmasi Positif Prioritas',
    position: [11.2, 0.25, -7.2],
    relatedAnomalies: ['anomali-1'],
    confirmationType: 'Konfirmasi Positif Diperluas (SA 505)',
    outstandingNote: 'Terdapat tagihan INV-2023-1150 Rp210.000.000 tanpa BL fisik.',
  },
  {
    id: 'client-sentosa-abadi',
    name: 'UD Sentosa Abadi',
    role: 'Pelanggan Kredit · Verifikasi Saldo & Remittance',
    position: [-11.2, 0.25, -7.2],
    relatedAnomalies: ['anomali-2', 'anomali-5'],
    confirmationType: 'Konfirmasi Positif + Rekonsiliasi Faktur',
    outstandingNote: 'Diskon manual 15% (INV-2023-1202) & pelunasan CR-2023-1105 Rp50 Juta.',
  },
  {
    id: 'client-mitra-baru',
    name: 'CV Mitra Baru',
    role: 'Pelanggan Kredit · Uji Cutoff 15 Hari',
    position: [-11.2, 0.25, 7.2],
    relatedAnomalies: ['anomali-3'],
    confirmationType: 'Konfirmasi Positif + Verifikasi BL-7995',
    outstandingNote: 'Barang dikirim 31 Des 2023 (Rp115 Juta), difakturkan 5 Jan 2024.',
  },
  {
    id: 'client-indah-permai',
    name: 'PT Indah Permai',
    role: 'Pelanggan Kredit · Subsequent Cash Receipts',
    position: [11.2, 0.25, 7.2],
    relatedAnomalies: ['anomali-4'],
    confirmationType: 'Konfirmasi Positif + Proof of Cash',
    outstandingNote: 'Cek CR-2023-1012 Rp95.000.000 tertahan 7 hari sebelum setor bank.',
  },
];

export const FINANCIAL_STATEMENT = {
  labaRugi: [
    { label: 'Pendapatan Penjualan Kredit', value: 14500000000, type: 'normal' as const },
    { label: 'Pendapatan Penjualan Tunai', value: 2300000000, type: 'normal' as const },
    { label: 'Total Pendapatan Bruto', value: 16800000000, type: 'subtotal' as const },
    { label: 'Retur & Pengurangan Harga', value: -350000000, type: 'deduction' as const },
    { label: 'Pendapatan Penjualan Bersih', value: 16450000000, type: 'subtotal' as const },
    { label: 'Beban Pokok Penjualan (HPP)', value: -11200000000, type: 'deduction' as const },
    { label: 'Laba Kotor', value: 5250000000, type: 'subtotal' as const },
    { label: 'Total Beban Operasional', value: -2585000000, type: 'deduction' as const },
    { label: 'Laba Operasional (EBIT)', value: 2665000000, type: 'subtotal' as const },
    { label: 'Beban Pajak Penghasilan (22%)', value: -586300000, type: 'deduction' as const },
    { label: 'Laba Bersih Setelah Pajak', value: 2078700000, type: 'total' as const },
  ],
  neracaAsetLancar: [
    { label: 'Kas dan Setara Kas', value: 1850000000, type: 'normal' as const },
    { label: 'Piutang Usaha Bruto', value: 3420000000, type: 'normal' as const },
    { label: 'Penyisihan Piutang Ragu-Ragu', value: -245000000, type: 'deduction' as const },
    { label: 'Piutang Usaha Bersih', value: 3175000000, type: 'subtotal' as const },
    { label: 'Persediaan Barang Dagangan', value: 4120000000, type: 'normal' as const },
    { label: 'Biaya Dibayar Di Muka', value: 210000000, type: 'normal' as const },
    { label: 'TOTAL ASET LANCAR', value: 9355000000, type: 'total' as const },
    { label: 'TOTAL ASET', value: 17855000000, type: 'grand_total' as const },
  ],
};

export const PHASE3_IMPLICATIONS = [
  {
    code: '01',
    title: 'Konfirmasi Piutang Usaha (SA 505)',
    detail:
      'Memperluas sampel konfirmasi positif per 31 Desember 2023 dan meniadakan penggunaan konfirmasi negatif karena Control Risk dinilai HIGH.',
  },
  {
    code: '02',
    title: 'Pengujian Cutoff Penjualan (15 Hari)',
    detail:
      'Memperluas rentang uji Bill of Lading dari 5 hari menjadi 15 hari sebelum dan sesudah tanggal neraca 31 Desember 2023.',
  },
  {
    code: '03',
    title: 'Evaluasi Cadangan Kerugian Piutang',
    detail:
      'Melakukan pengujian rincian umur piutang (Aged Trial Balance) serta memverifikasi penerimaan kas setelah tanggal neraca (subsequent cash receipts).',
  },
];

export interface StaffInquiry {
  id: string;
  question: string;
  answer: string;
  clueTag: string;
}

export interface StaffNpc {
  id: string;
  name: string;
  role: string;
  zoneId: ZoneId;
  relatedAnomalyIds: string[];
  position: [number, number, number];
  facingY: number;
  shirtColor: number;
  pantsColor: number;
  hairColor: number;
  skinColor: number;
  accessory: 'glasses' | 'helmet' | 'headset' | 'clipboard' | 'portfolio';
  greeting: string;
  resolvedGreeting: string;
  inquiries: StaffInquiry[];
}

export const STAFF_NPCS: StaffNpc[] = [
  {
    id: 'npc-sales-mgr',
    name: 'Bapak Hendra Wijaya',
    role: 'Sales Manager · Zona 01',
    zoneId: 'sales_erp',
    relatedAnomalyIds: ['anomali-2'],
    position: [-5.8, 0.16, -3.5],
    facingY: 0.35,
    shirtColor: 0x1e3a5f,
    pantsColor: 0x1e293b,
    hairColor: 0x27272a,
    skinColor: 0xe0ac8b,
    accessory: 'glasses',
    greeting:
      'Saya sedang memeriksa selisih harga di modul Sales Order. Memang ada permintaan diskon mendadak dari UD Sentosa Abadi.',
    resolvedGreeting:
      'Kunci otorisasi diskon Master Price List kini aktif. Setiap potongan di luar daftar wajib persetujuan saya.',
    inquiries: [
      {
        id: 'inq-sales-1',
        question: 'Mengapa diskon manual 15% pada INV-2023-1202 bisa lolos tanpa otorisasi?',
        answer:
          'Staf penjualan menimpa kolom harga secara manual saat promo akhir tahun karena sistem ERP belum mengunci batas maksimal diskon tanpa PIN manajer.',
        clueTag: 'Temuan Akurasi · Rp10.050.000',
      },
      {
        id: 'inq-sales-2',
        question: 'Apakah UD Sentosa Abadi memiliki kontrak khusus untuk diskon 15%?',
        answer:
          'Tidak ada adendum kontrak tertulis. Sesuai Master Price List resmi PT NDU, pelanggan tersebut hanya berhak atas harga standar.',
        clueTag: 'Perlu Jurnal Koreksi AJE',
      },
    ],
  },
  {
    id: 'npc-billing',
    name: 'Ibu Rina Kartika',
    role: 'Supervisor Billing & ERP · Zona 02',
    zoneId: 'billing_core',
    relatedAnomalyIds: ['anomali-1'],
    position: [4.2, 0.16, -3.1],
    facingY: -0.45,
    shirtColor: 0x0f766e,
    pantsColor: 0x1e293b,
    hairColor: 0x18181b,
    skinColor: 0xe8b89a,
    accessory: 'headset',
    greeting:
      'Server billing akhir tahun cukup padat. Faktur INV-2023-1150 diterbitkan lebih dulu sebelum konfirmasi dari gudang.',
    resolvedGreeting:
      'Gerbang otorisasi ERP sudah terkunci. Penagihan tidak dapat diterbitkan tanpa nomor Bill of Lading yang valid.',
    inquiries: [
      {
        id: 'inq-bill-1',
        question: 'Di mana bukti pengiriman fisik untuk faktur PT Toko Bersama Rp210 Juta?',
        answer:
          'Setelah kami cek ulang, nomor Bill of Lading pada INV-2023-1150 masih kosong karena ada bypass otorisasi admin untuk mengejar target Desember.',
        clueTag: 'Indikasi Sham Sales · Rp210.000.000',
      },
      {
        id: 'inq-bill-2',
        question: 'Apakah PT Toko Bersama sudah mengakui tagihan tersebut?',
        answer:
          'Belum ada konfirmasi penerimaan barang. Saya siap mendukung pengiriman Konfirmasi Positif SA 505 yang diperluas.',
        clueTag: 'Asersi Occurrence Melanggar',
      },
    ],
  },
  {
    id: 'npc-warehouse-chief',
    name: 'Bapak Dodi Prasetyo',
    role: 'Kepala Gudang Logistik · Zona 03',
    zoneId: 'warehouse_dock',
    relatedAnomalyIds: ['anomali-3', 'anomali-1'],
    position: [-3.4, 0.16, 6.2],
    facingY: 0.9,
    shirtColor: 0xd97706,
    pantsColor: 0x334155,
    hairColor: 0x1c1917,
    skinColor: 0xd69e7e,
    accessory: 'helmet',
    greeting:
      'Truk BL-7995 sudah memuat barang CV Mitra Baru tepat tanggal 31 Desember 2023 sore, namun bagian faktur baru memprosesnya Januari.',
    resolvedGreeting:
      'Penyesuaian Cutoff BL-7995 per 31 Desember 2023 telah dicatat dan pengiriman berangkat sesuai urutan dokumen.',
    inquiries: [
      {
        id: 'inq-wh-1',
        question: 'Kapan tepatnya barang BL-7995 keluar dari gerbang gudang?',
        answer:
          'Truk keluar 31 Desember 2023 pukul 16.40 WIB lengkap dengan tanda terima supir, namun faktur baru terbit 5 Januari 2024 karena libur tutup buku.',
        clueTag: 'Understatement Cutoff · Rp115.000.000',
      },
      {
        id: 'inq-wh-2',
        question: 'Apakah ada pengeluaran barang untuk INV-2023-1150 (PT Toko Bersama)?',
        answer:
          'Nihil, Pak/Bu Auditor. Di buku logistik harian dan rekaman konveyor Desember 2023 tidak ada barang keluar untuk faktur tersebut.',
        clueTag: 'Validasi Fisik Vouching',
      },
    ],
  },
  {
    id: 'npc-cashier',
    name: 'Saudari Maya Lestari',
    role: 'Kasir Penerimaan Kas · Zona 04',
    zoneId: 'treasury_cashier',
    relatedAnomalyIds: ['anomali-4', 'anomali-5'],
    position: [4.6, 0.16, 4.9],
    facingY: -0.65,
    shirtColor: 0x6d28d9,
    pantsColor: 0x1e293b,
    hairColor: 0x292524,
    skinColor: 0xeac0a6,
    accessory: 'clipboard',
    greeting:
      'Cek dari PT Indah Permai memang masih tersimpan di laci meja kasir, dan beberapa pelunasan masuk tanpa rincian faktur.',
    resolvedGreeting:
      'Semua cek telah disetor sesuai prelisting harian dan Remittance Advice UD Sentosa Abadi sudah terverifikasi.',
    inquiries: [
      {
        id: 'inq-cash-1',
        question: 'Mengapa cek CR-2023-1012 Rp95 Juta ditahan 7 hari sebelum disetor ke bank?',
        answer:
          'Karena saya merangkap pencatatan dan belum ada prelisting kas harian yang diperiksa atasan, cek saya gabung dulu menunggu setoran minggu berikutnya.',
        clueTag: 'Risiko Lapping · Rp95.000.000',
      },
      {
        id: 'inq-cash-2',
        question: 'Bagaimana dengan pelunasan CR-2023-1105 Rp50 Juta dari UD Sentosa Abadi?',
        answer:
          'Transfer masuk tanpa lampiran Remittance Advice sehingga kami alokasikan langsung ke saldo piutang terlama tanpa konfirmasi.',
        clueTag: 'Klasifikasi & Akurasi · Rp50.000.000',
      },
    ],
  },
  {
    id: 'npc-cfo',
    name: 'Ibu Nadia Kusuma, CPA',
    role: 'Direktur Keuangan · Zona 05 Atrium',
    zoneId: 'financial_atrium',
    relatedAnomalyIds: ['anomali-1', 'anomali-2', 'anomali-3', 'anomali-4', 'anomali-5'],
    position: [1.65, 0.16, 1.55],
    facingY: -0.8,
    shirtColor: 0x0f172a,
    pantsColor: 0x0f172a,
    hairColor: 0x3f2e21,
    skinColor: 0xe8b89a,
    accessory: 'portfolio',
    greeting:
      'Selamat datang di Atrium Finansial PT NDU. Kami berkomitmen menindaklanjuti seluruh AJE dan perluasan konfirmasi Phase III.',
    resolvedGreeting:
      'Seluruh 5 jurnal koreksi telah dibukukan. Laporan Keuangan Audited 2023 kini mencerminkan posisi wajar.',
    inquiries: [
      {
        id: 'inq-cfo-1',
        question: 'Apa langkah manajemen atas penilaian Control Risk HIGH pada siklus penjualan?',
        answer:
          'Kami menyetujui perluasan sampel Konfirmasi Positif SA 505 ke 4 pelanggan utama dan perluasan uji cutoff Bill of Lading menjadi 15 hari.',
        clueTag: 'Implikasi Phase III Disetujui',
      },
      {
        id: 'inq-cfo-2',
        question: 'Berapa posisi Laba Bersih & Total Aset PT NDU pada tahun buku 2023?',
        answer:
          'Pendapatan Bersih tercatat Rp16,450 Miliar, Laba Bersih Rp2,0787 Miliar, Piutang Bersih Rp3,175 Miliar, dan Total Aset Rp17,855 Miliar.',
        clueTag: 'Metrik Audited 2023',
      },
    ],
  },
];

export function formatIDR(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(abs);
  return amount < 0 ? `(${formatted})` : formatted;
}

export function formatShortIDR(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= 1_000_000_000) {
    return `Rp${(amount / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  }
  if (abs >= 1_000_000) {
    return `Rp${(amount / 1_000_000).toFixed(2).replace(/\.00$/, '').replace('.', ',')} Jt`;
  }
  return formatIDR(amount);
}
