export type ZoneKey = 'z1' | 'z2' | 'z3' | 'z4' | 'z5';

export type AuditStationKey = 'arm_hub' | 'stratum_vault' | 'sampling_lab' | 'eval_gate';

export type BuildingKind =
  | 'zone_office'
  | 'zone_warehouse'
  | 'zone_dock'
  | 'zone_retail'
  | 'zone_finance'
  | 'arm_hub'
  | 'stratum_vault'
  | 'sampling_lab'
  | 'eval_gate'
  | 'data_tower'
  | 'road_tile'
  | 'conveyor_tile'
  | 'checkpoint'
  | 'weighbridge'
  | 'solar_canopy'
  | 'fountain_plaza'
  | 'truck'
  | 'forklift'
  | 'rack_bay'
  | 'shipping_container'
  | 'street_lamp'
  | 'plaza_tree'
  | 'auditor_team'
  | 'warehouse_crew'
  | 'office_staff';

export interface BuildableCatalogItem {
  kind: BuildingKind;
  label: string;
  shortLabel: string;
  category: 'zona' | 'audit' | 'infrastruktur' | 'armada' | 'personel';
  zoneKey?: ZoneKey;
  stationKey?: AuditStationKey;
  colorHex: string;
  description: string;
}

export interface PlacedItem {
  id: string;
  kind: BuildingKind;
  gx: number; // 0..13
  gz: number; // 0..13
  rotation: number; // 0, 1, 2, 3 (90 deg steps)
  label?: string;
}

export const GRID_SIZE = 14;
export const TILE_SIZE = 2.65;

export const BUILDABLE_CATALOG: BuildableCatalogItem[] = [
  {
    kind: 'zone_office',
    label: 'Zona 1 · Head Office & ERP',
    shortLabel: 'Z1 Office',
    category: 'zona',
    zoneKey: 'z1',
    colorHex: '#59c8d8',
    description: 'Order Processing & Credit Limit Check ERP (Sales & Collection Cycle).',
  },
  {
    kind: 'zone_warehouse',
    label: 'Zona 2 · Gudang Pusat FMCG',
    shortLabel: 'Z2 Gudang',
    category: 'zona',
    zoneKey: 'z2',
    colorHex: '#6bd490',
    description: 'High-Bay Racking System, Forklift & Perpetual Inventory Barcode.',
  },
  {
    kind: 'zone_dock',
    label: 'Zona 3 · Shipping Dock',
    shortLabel: 'Z3 Dock',
    category: 'zona',
    zoneKey: 'z3',
    colorHex: '#e6b44c',
    description: 'Loading Apron, Bill of Lading & Titik Uji Pisah Batas (FOB Cutoff).',
  },
  {
    kind: 'zone_retail',
    label: 'Zona 4 · Outlet Ritel',
    shortLabel: 'Z4 Ritel',
    category: 'zona',
    zoneKey: 'z4',
    colorHex: '#ee8466',
    description: 'Penyerahan Barang, Signed BOL, Retur Penjualan & Promo Diskon.',
  },
  {
    kind: 'zone_finance',
    label: 'Zona 5 · Keuangan & AR',
    shortLabel: 'Z5 Finance',
    category: 'zona',
    zoneKey: 'z5',
    colorHex: '#9d8df1',
    description: 'Penagihan Invoice, Buku Pembantu Piutang & Konfirmasi Positif AR.',
  },
  {
    kind: 'arm_hub',
    label: 'Lane 1 · Hub ARM & Materialitas',
    shortLabel: 'Hub ARM',
    category: 'audit',
    stationKey: 'arm_hub',
    colorHex: '#b49ef7',
    description: 'Paviliun Model Risiko Audit (AAR, IR, CR -> PDR), ARIA & Tolerable Misstatement.',
  },
  {
    kind: 'stratum_vault',
    label: 'Tabel 17-1 · Menara Stratifikasi',
    shortLabel: 'Strata S1-S3',
    category: 'audit',
    stationKey: 'stratum_vault',
    colorHex: '#59c8d8',
    description: 'Monumen 3 Pilar Stratum 1 ($88.955), Stratum 2 ($71.235) & Stratum 3 ($47.105).',
  },
  {
    kind: 'sampling_lab',
    label: 'Fase I–II · Pos Seleksi & Konfirmasi',
    shortLabel: 'Pos Fase II',
    category: 'audit',
    stationKey: 'sampling_lab',
    colorHex: '#6bd490',
    description: 'Stasiun Langkah 9–11: Penarikan n=16 / PPS & Konfirmasi Positif ($389 salah saji).',
  },
  {
    kind: 'eval_gate',
    label: 'Fase III · Gerbang Evaluasi L14',
    shortLabel: 'Gerbang L14',
    category: 'audit',
    stationKey: 'eval_gate',
    colorHex: '#f06565',
    description: 'Gerbang Keputusan Akseptabilitas Populasi vs TM serta pemicu Feedback Loop.',
  },
  {
    kind: 'data_tower',
    label: 'Menara Server & Audit Log ERP',
    shortLabel: 'Server Log',
    category: 'audit',
    colorHex: '#38b6d1',
    description: 'Node penyimpanan audit trail ERP, telemetri real-time, dan relai konfirmasi AR.',
  },
  {
    kind: 'road_tile',
    label: 'Jalur Logistik (Aspal)',
    shortLabel: 'Jalan',
    category: 'infrastruktur',
    colorHex: '#526370',
    description: 'Segmen jalur distribusi fisik armada truk antar zona.',
  },
  {
    kind: 'conveyor_tile',
    label: 'Jembatan Data ERP',
    shortLabel: 'Data Link',
    category: 'infrastruktur',
    colorHex: '#3aa8ba',
    description: 'Koneksi transfer data transaksi real-time antar departemen.',
  },
  {
    kind: 'checkpoint',
    label: 'Gerbang Audit & Cutoff',
    shortLabel: 'Gate Audit',
    category: 'infrastruktur',
    colorHex: '#e6b44c',
    description: 'Pos verifikasi Bill of Lading, timestamp FOB & pemindai audit.',
  },
  {
    kind: 'weighbridge',
    label: 'Jembatan Timbang Muatan',
    shortLabel: 'Timbangan',
    category: 'infrastruktur',
    colorHex: '#e6b44c',
    description: 'Stasiun penimbangan tonase truk sebelum penerbitan surat jalan FOB.',
  },
  {
    kind: 'solar_canopy',
    label: 'Kanopi Surya Area Muat',
    shortLabel: 'Panel Surya',
    category: 'infrastruktur',
    colorHex: '#4ca3c4',
    description: 'Atap rangka baja berpanel surya untuk area parkir & transit armada.',
  },
  {
    kind: 'fountain_plaza',
    label: 'Monumen Plaza NDU',
    shortLabel: 'Plaza Pusat',
    category: 'infrastruktur',
    colorHex: '#59c8d8',
    description: 'Taman air mancur & obelisk tata kelola di pusat kompleks PT NDU.',
  },
  {
    kind: 'truck',
    label: 'Truk Logistik NDU',
    shortLabel: 'Truk',
    category: 'armada',
    colorHex: '#e8a845',
    description: 'Unit truk distribusi bersegel prenumbered Bill of Lading.',
  },
  {
    kind: 'forklift',
    label: 'Unit Forklift Gudang',
    shortLabel: 'Forklift',
    category: 'armada',
    colorHex: '#f0b93c',
    description: 'Armada angkut palet barang di koridor rak gudang pusat.',
  },
  {
    kind: 'rack_bay',
    label: 'Rak High-Bay Tambahan',
    shortLabel: 'Rak Palet',
    category: 'armada',
    colorHex: '#57a885',
    description: 'Modul rak persediaan bertingkat dengan kode SKU barang.',
  },
  {
    kind: 'shipping_container',
    label: 'Kontainer Kargo FMCG',
    shortLabel: 'Kontainer',
    category: 'armada',
    colorHex: '#3b8294',
    description: 'Peti kemas logistik siap muat di halaman dock pengiriman.',
  },
  {
    kind: 'street_lamp',
    label: 'Lampu Jalan Kompleks',
    shortLabel: 'Lampu',
    category: 'infrastruktur',
    colorHex: '#ffd98a',
    description: 'Penerangan jalan area logistik & zona operasi malam hari.',
  },
  {
    kind: 'plaza_tree',
    label: 'Taman & Pohon Plaza',
    shortLabel: 'Taman',
    category: 'infrastruktur',
    colorHex: '#4f9e69',
    description: 'Penghijauan area kompleks distribusi & plaza kantor.',
  },
  {
    kind: 'auditor_team',
    label: 'Tim Auditor Lapangan (KAP)',
    shortLabel: 'Tim Auditor',
    category: 'personel',
    colorHex: '#59c8d8',
    description: 'Pasangan Auditor Senior & Junior membawa tablet sampling Bab 17 & berkas konfirmasi AR.',
  },
  {
    kind: 'warehouse_crew',
    label: 'Petugas Gudang & Cutoff Dock',
    shortLabel: 'Kru Logistik',
    category: 'personel',
    colorHex: '#e6b44c',
    description: 'Operator berseragam rompi keselamatan dengan pemindai barcode & ceklist FOB Surat Jalan.',
  },
  {
    kind: 'office_staff',
    label: 'Staf ERP, Ritel & Keuangan',
    shortLabel: 'Staf NDU',
    category: 'personel',
    colorHex: '#9d8df1',
    description: 'Analis Sales Order ERP, petugas retur ritel & akuntan subledger piutang.',
  },
];

export const DEFAULT_NDU_BLUEPRINT: PlacedItem[] = [
  // 5 Zona Utama Operasional PT NDU (Kompleks 14x14)
  { id: 'ndu-z1', kind: 'zone_office', gx: 1, gz: 1, rotation: 0 },
  { id: 'ndu-z2', kind: 'zone_warehouse', gx: 11, gz: 1, rotation: 0 },
  { id: 'ndu-z3', kind: 'zone_dock', gx: 12, gz: 8, rotation: 1 },
  { id: 'ndu-z4', kind: 'zone_retail', gx: 7, gz: 12, rotation: 2 },
  { id: 'ndu-z5', kind: 'zone_finance', gx: 1, gz: 8, rotation: 3 },

  // 4 Stasiun Arsitektur Audit Sampling Bab 17 + Menara Server + Monumen Pusat
  { id: 'ch17-arm', kind: 'arm_hub', gx: 5, gz: 5, rotation: 0 },
  { id: 'ch17-strata', kind: 'stratum_vault', gx: 8, gz: 5, rotation: 0 },
  { id: 'ch17-fase2', kind: 'sampling_lab', gx: 8, gz: 8, rotation: 0 },
  { id: 'ch17-eval', kind: 'eval_gate', gx: 5, gz: 8, rotation: 0 },
  { id: 'ndu-plaza-core', kind: 'fountain_plaza', gx: 6, gz: 6, rotation: 0 },
  { id: 'ndu-srv-1', kind: 'data_tower', gx: 4, gz: 4, rotation: 0 },
  { id: 'ndu-srv-2', kind: 'data_tower', gx: 9, gz: 4, rotation: 2 },

  // Jaringan Jembatan Data Optik ERP (Z1 <-> Z2 & Plaza Tengah)
  { id: 'ndu-link-1', kind: 'conveyor_tile', gx: 3, gz: 1, rotation: 0 },
  { id: 'ndu-link-2', kind: 'conveyor_tile', gx: 4, gz: 1, rotation: 0 },
  { id: 'ndu-link-3', kind: 'conveyor_tile', gx: 5, gz: 1, rotation: 0 },
  { id: 'ndu-link-4', kind: 'conveyor_tile', gx: 6, gz: 1, rotation: 0 },
  { id: 'ndu-link-5', kind: 'conveyor_tile', gx: 7, gz: 1, rotation: 0 },
  { id: 'ndu-link-6', kind: 'conveyor_tile', gx: 8, gz: 1, rotation: 0 },
  { id: 'ndu-link-7', kind: 'conveyor_tile', gx: 9, gz: 1, rotation: 0 },
  { id: 'ndu-link-8', kind: 'conveyor_tile', gx: 6, gz: 5, rotation: 0 },
  { id: 'ndu-link-9', kind: 'conveyor_tile', gx: 7, gz: 5, rotation: 0 },
  { id: 'ndu-link-10', kind: 'conveyor_tile', gx: 6, gz: 8, rotation: 0 },
  { id: 'ndu-link-11', kind: 'conveyor_tile', gx: 7, gz: 8, rotation: 0 },
  { id: 'ndu-link-12', kind: 'conveyor_tile', gx: 3, gz: 8, rotation: 0 },
  { id: 'ndu-link-13', kind: 'conveyor_tile', gx: 4, gz: 8, rotation: 0 },

  // Sirkuit Jalan Aspal Logistik, Jembatan Timbang & Gerbang FOB Cutoff
  { id: 'ndu-rd-1', kind: 'road_tile', gx: 12, gz: 3, rotation: 1 },
  { id: 'ndu-rd-2', kind: 'road_tile', gx: 12, gz: 4, rotation: 1 },
  { id: 'ndu-wb-1', kind: 'weighbridge', gx: 12, gz: 5, rotation: 1 },
  { id: 'ndu-gate-1', kind: 'checkpoint', gx: 12, gz: 6, rotation: 1 },
  { id: 'ndu-rd-3', kind: 'road_tile', gx: 12, gz: 7, rotation: 1 },

  { id: 'ndu-rd-4', kind: 'road_tile', gx: 12, gz: 10, rotation: 1 },
  { id: 'ndu-rd-5', kind: 'road_tile', gx: 12, gz: 11, rotation: 1 },
  { id: 'ndu-rd-6', kind: 'road_tile', gx: 11, gz: 12, rotation: 0 },
  { id: 'ndu-rd-7', kind: 'road_tile', gx: 10, gz: 12, rotation: 0 },
  { id: 'ndu-rd-8', kind: 'road_tile', gx: 9, gz: 12, rotation: 0 },
  { id: 'ndu-rd-9', kind: 'road_tile', gx: 5, gz: 12, rotation: 0 },
  { id: 'ndu-rd-10', kind: 'road_tile', gx: 4, gz: 12, rotation: 0 },
  { id: 'ndu-rd-11', kind: 'road_tile', gx: 3, gz: 12, rotation: 0 },
  { id: 'ndu-rd-12', kind: 'road_tile', gx: 2, gz: 12, rotation: 0 },

  { id: 'ndu-rd-13', kind: 'road_tile', gx: 1, gz: 6, rotation: 1 },
  { id: 'ndu-rd-14', kind: 'road_tile', gx: 1, gz: 5, rotation: 1 },
  { id: 'ndu-rd-15', kind: 'road_tile', gx: 1, gz: 4, rotation: 1 },
  { id: 'ndu-rd-16', kind: 'road_tile', gx: 1, gz: 3, rotation: 1 },

  // Fasilitas Kanopi Surya, Gudang Rak, Kontainer & Armada Logistik
  { id: 'ndu-solar-1', kind: 'solar_canopy', gx: 10, gz: 3, rotation: 0 },
  { id: 'ndu-solar-2', kind: 'solar_canopy', gx: 10, gz: 4, rotation: 0 },
  { id: 'ndu-rack-1', kind: 'rack_bay', gx: 9, gz: 2, rotation: 0 },
  { id: 'ndu-rack-2', kind: 'rack_bay', gx: 10, gz: 2, rotation: 0 },
  { id: 'ndu-fork-1', kind: 'forklift', gx: 8, gz: 2, rotation: 0 },
  { id: 'ndu-fork-2', kind: 'forklift', gx: 11, gz: 6, rotation: 1 },
  { id: 'ndu-cont-1', kind: 'shipping_container', gx: 10, gz: 9, rotation: 0 },
  { id: 'ndu-cont-2', kind: 'shipping_container', gx: 10, gz: 10, rotation: 0 },
  { id: 'ndu-cont-3', kind: 'shipping_container', gx: 11, gz: 10, rotation: 1 },
  { id: 'ndu-truck-1', kind: 'truck', gx: 11, gz: 8, rotation: 2 },
  { id: 'ndu-truck-2', kind: 'truck', gx: 9, gz: 11, rotation: 2 },

  // Penerangan Jalan Kompleks & Taman Lanskap
  { id: 'ndu-lamp-1', kind: 'street_lamp', gx: 2, gz: 3, rotation: 0 },
  { id: 'ndu-lamp-2', kind: 'street_lamp', gx: 11, gz: 5, rotation: 2 },
  { id: 'ndu-lamp-3', kind: 'street_lamp', gx: 8, gz: 11, rotation: 1 },
  { id: 'ndu-lamp-4', kind: 'street_lamp', gx: 3, gz: 6, rotation: 3 },
  { id: 'ndu-lamp-5', kind: 'street_lamp', gx: 6, gz: 3, rotation: 1 },
  { id: 'ndu-tree-1', kind: 'plaza_tree', gx: 0, gz: 0, rotation: 0 },
  { id: 'ndu-tree-2', kind: 'plaza_tree', gx: 0, gz: 5, rotation: 0 },
  { id: 'ndu-tree-3', kind: 'plaza_tree', gx: 13, gz: 0, rotation: 0 },
  { id: 'ndu-tree-4', kind: 'plaza_tree', gx: 13, gz: 4, rotation: 0 },
  { id: 'ndu-tree-5', kind: 'plaza_tree', gx: 13, gz: 13, rotation: 0 },
  { id: 'ndu-tree-6', kind: 'plaza_tree', gx: 0, gz: 13, rotation: 0 },
  { id: 'ndu-tree-7', kind: 'plaza_tree', gx: 4, gz: 10, rotation: 0 },
  { id: 'ndu-tree-8', kind: 'plaza_tree', gx: 9, gz: 7, rotation: 0 },

  // Personel Aktif Lapangan (Auditor KAP, Kru Gudang/Dock & Staf NDU)
  { id: 'ndu-crew-aud1', kind: 'auditor_team', gx: 6, gz: 4, rotation: 0 },
  { id: 'ndu-crew-aud2', kind: 'auditor_team', gx: 6, gz: 9, rotation: 2 },
  { id: 'ndu-crew-wh1', kind: 'warehouse_crew', gx: 11, gz: 2, rotation: 1 },
  { id: 'ndu-crew-dock', kind: 'warehouse_crew', gx: 11, gz: 7, rotation: 1 },
  { id: 'ndu-crew-off', kind: 'office_staff', gx: 2, gz: 2, rotation: 0 },
  { id: 'ndu-crew-ret', kind: 'office_staff', gx: 6, gz: 11, rotation: 2 },
];

export type PersonnelKind = 'auditor_team' | 'warehouse_crew' | 'office_staff';

export interface PersonnelProfile {
  kind: PersonnelKind;
  badgeCode: string;
  roleTitle: string;
  department: string;
  activeDuty: string;
  targetZone: ZoneKey;
  labTab: 'lane1' | 'fase1' | 'fase2' | 'fase3';
  outfitHex: string;
  vestHex?: string;
}

export const PERSONNEL_PROFILES: Record<PersonnelKind, PersonnelProfile> = {
  auditor_team: {
    kind: 'auditor_team',
    badgeCode: 'TIM KAP · BAB 17',
    roleTitle: 'Tim Auditor Eksternal (Senior & Asisten)',
    department: 'Perikatan Audit Saldo Piutang PT NDU',
    activeDuty:
      'Memverifikasi konfirmasi positif pelanggan, menelusuri salah saji netto $389, dan menguji cut-off Bill of Lading 31 Desember.',
    targetZone: 'z5',
    labTab: 'fase2',
    outfitHex: '#233b54',
  },
  warehouse_crew: {
    kind: 'warehouse_crew',
    badgeCode: 'KRU LOGISTIK · K3',
    roleTitle: 'Petugas Gudang & Pemeriksa FOB Dock',
    department: 'Divisi Persediaan & Pengiriman FMCG',
    activeDuty:
      'Mendampingi physical inventory observation (test counts) pada rak high-bay dan memverifikasi segel prenumbered Surat Jalan.',
    targetZone: 'z3',
    labTab: 'fase1',
    outfitHex: '#334857',
    vestHex: '#e6b44c',
  },
  office_staff: {
    kind: 'office_staff',
    badgeCode: 'STAF NDU · ERP/AR',
    roleTitle: 'Analis Sales Order ERP & Rekonsiliasi AR',
    department: 'Head Office, Outlet Ritel & Keuangan',
    activeDuty:
      'Menjalankan otorisasi batas kredit ERP, menerbitkan Credit Memo retur ritel, dan rekonsiliasi buku pembantu piutang.',
    targetZone: 'z1',
    labTab: 'lane1',
    outfitHex: '#295763',
  },
};

export interface RoamingPersonDef {
  id: string;
  name: string;
  kind: PersonnelKind;
  roleLabel: string;
  statusMsg: string;
  targetZone: ZoneKey;
  labTab: 'lane1' | 'fase1' | 'fase2' | 'fase3';
  outfitHex: string;
  vestHex?: string;
  hatHex?: string;
  propType: 'tablet' | 'scanner' | 'clipboard' | 'folder';
  phaseOffset: number;
  speed: number;
  waypoints: [number, number][];
}

export const ROAMING_PERSONNEL_DEFS: RoamingPersonDef[] = [
  {
    id: 'roam-auditor-senior',
    name: 'Raka Pratama, CPA',
    kind: 'auditor_team',
    roleLabel: 'Auditor Senior KAP (Bab 17)',
    statusMsg: 'Berpatroli antar Hub ARM, Menara Strata, dan Gerbang Evaluasi L14 membawa tablet audit.',
    targetZone: 'z5',
    labTab: 'fase3',
    outfitHex: '#1f364d',
    propType: 'tablet',
    phaseOffset: 0.0,
    speed: 0.032,
    waypoints: [
      [4.2, 5.2],
      [6.4, 4.4],
      [8.6, 5.2],
      [8.6, 8.6],
      [6.4, 9.4],
      [4.2, 8.4],
    ],
  },
  {
    id: 'roam-dock-inspector',
    name: 'Bima Wijaya',
    kind: 'warehouse_crew',
    roleLabel: 'Inspektur Cutoff & Gudang Z2–Z3',
    statusMsg: 'Memeriksa kesesuaian fisik palet Gudang FMCG menuju Timbangan & Shipping Dock.',
    targetZone: 'z3',
    labTab: 'fase2',
    outfitHex: '#2c414f',
    vestHex: '#e6b44c',
    hatHex: '#f0b93c',
    propType: 'scanner',
    phaseOffset: 0.25,
    speed: 0.028,
    waypoints: [
      [10.4, 2.2],
      [11.3, 4.4],
      [11.2, 7.2],
      [10.2, 8.4],
      [9.4, 6.2],
      [9.4, 3.0],
    ],
  },
  {
    id: 'roam-erp-analyst',
    name: 'Nadia Kusuma',
    kind: 'office_staff',
    roleLabel: 'Analis ERP & AR Subledger Z1–Z5',
    statusMsg: 'Mengantarkan otorisasi Sales Order dari Head Office menuju Departemen Keuangan & AR.',
    targetZone: 'z1',
    labTab: 'lane1',
    outfitHex: '#275966',
    propType: 'folder',
    phaseOffset: 0.5,
    speed: 0.026,
    waypoints: [
      [2.2, 2.0],
      [3.5, 3.6],
      [3.5, 6.8],
      [2.3, 8.6],
      [3.2, 10.6],
      [6.0, 11.1],
      [3.6, 8.4],
      [2.6, 4.5],
    ],
  },
  {
    id: 'roam-field-assistant',
    name: 'Tari Anggraini',
    kind: 'auditor_team',
    roleLabel: 'Auditor Junior · Vouching Retur Z4',
    statusMsg: 'Melakukan vouching Credit Memo CV Mart Sejahtera & konfirmasi saldo piutang di Ritel.',
    targetZone: 'z4',
    labTab: 'fase2',
    outfitHex: '#2c3d59',
    propType: 'clipboard',
    phaseOffset: 0.72,
    speed: 0.03,
    waypoints: [
      [5.4, 10.8],
      [7.4, 10.6],
      [9.4, 10.6],
      [8.2, 9.2],
      [5.2, 9.2],
      [3.6, 10.4],
    ],
  },
];

export interface AuditStationDetail {
  stationKey: AuditStationKey;
  code: string;
  name: string;
  phaseRef: string;
  labTab: 'lane1' | 'fase1' | 'fase2' | 'fase3';
  summary: string;
  keyMetrics: string[];
}

export const AUDIT_STATION_DETAILS: Record<AuditStationKey, AuditStationDetail> = {
  arm_hub: {
    stationKey: 'arm_hub',
    code: 'LANE 1 · HUB ARM',
    name: 'Hub Model Risiko Audit & Materialitas',
    phaseRef: 'Bab 9 & Bab 17 (Langkah 6–7)',
    labTab: 'lane1',
    summary:
      'Menyatukan AAR, Inherent Risk (IR), Control Risk (CR), serta hasil SAP/STOT menjadi Planned Detection Risk (PDR), ARIA/CF, dan Tolerable Misstatement (TM).',
    keyMetrics: [
      'PDR = AAR / (IR × CR)',
      'Tiga pilar 3D merepresentasikan tinggi risiko AAR, IR, dan CR secara langsung.',
      'Menerima sinyal Feedback Loop C apabila pengendalian internal gagal mendukung.',
    ],
  },
  stratum_vault: {
    stationKey: 'stratum_vault',
    code: 'TABEL 17-1 · STRATA',
    name: 'Menara Stratifikasi Populasi ($207.295)',
    phaseRef: 'Fase I (Langkah 1–5 & Tabel 17-1)',
    labTab: 'fase1',
    summary:
      'Memvisualisasikan 40 akun piutang usaha yang terbagi menjadi Stratum 1 (Pos > TM uji 100%), Stratum 2 ($5.000–TM), dan Stratum 3 (< $5.000).',
    keyMetrics: [
      'Tinggi 3 pilar berubah dinamis saat nilai Tolerable Misstatement (TM) digeser.',
      'Stratum 1 memisahkan pos material besar agar tidak membebani varians sampel.',
    ],
  },
  sampling_lab: {
    stationKey: 'sampling_lab',
    code: 'FASE I–II · EKSEKUSI',
    name: 'Pos Seleksi Sampel & Konfirmasi (L9–L11)',
    phaseRef: 'Langkah 9, 10 (PPS) & 11 ($389)',
    labTab: 'fase2',
    summary:
      'Menghitung ukuran sampel awal n = (Populasi / TM) × CF, mengeksekusi penarikan Acak Terstratifikasi/PPS, serta mencatat salah saji sampel $389 netto.',
    keyMetrics: [
      'Mencakup simulator PPS Tabel 17-4 ($7.376, interval $1.844).',
      'Menerima sinyal Feedback Loop B saat ukuran sampel n perlu diperluas.',
    ],
  },
  eval_gate: {
    stationKey: 'eval_gate',
    code: 'FASE III · GERBANG L14',
    name: 'Gerbang Evaluasi Hasil & Feedback Loop',
    phaseRef: 'Langkah 12–14 & Jalur Eskalasi',
    labTab: 'fase3',
    summary:
      'Membandingkan Point Estimate + Allowance for Sampling Risk terhadap batas TM dan menilai sifat salah saji (Sistemik vs Non-Sistemik).',
    keyMetrics: [
      'Menyala Hijau Zamrud jika estimasi ≤ TM (Populasi Diterima).',
      'Menyala Merah Koral & menembakkan busur Feedback Loop ke 3D saat > TM (Ditolak).',
    ],
  },
};

export interface DioramaTourStop {
  id: string;
  label: string;
  preset:
    | 'iso'
    | 'top'
    | 'z1'
    | 'z2'
    | 'z3'
    | 'z4'
    | 'z5'
    | 'arm_hub'
    | 'stratum_vault'
    | 'sampling_lab'
    | 'eval_gate';
  itemId: string | null;
  caption: string;
}

export const DIORAMA_TOUR_STOPS: DioramaTourStop[] = [
  { id: 'overview', label: 'Panorama Diorama', preset: 'iso', itemId: null, caption: 'Gambaran utuh 5 Zona PT NDU + 4 Stasiun Audit Bab 17.' },
  { id: 'z1', label: 'Zona 1: Head Office', preset: 'z1', itemId: 'ndu-z1', caption: 'Sales Order & Validasi Limit Kredit ERP (TOC).' },
  { id: 'z2', label: 'Zona 2: Gudang FMCG', preset: 'z2', itemId: 'ndu-z2', caption: 'High-Bay Racks, Forklift & Physical Inventory Observation.' },
  { id: 'z3', label: 'Zona 3: Shipping Dock', preset: 'z3', itemId: 'ndu-z3', caption: 'FOB Cutoff Point & Anomali Rp 500jt PT Retail Wholesale Mega.' },
  { id: 'z4', label: 'Zona 4: Outlet Ritel', preset: 'z4', itemId: 'ndu-z4', caption: 'Retur CV Mart Sejahtera (Rp 30jt) & Diskon PT Grosir Utama Jaya (Rp 40jt).' },
  { id: 'z5', label: 'Zona 5: Keuangan & AR', preset: 'z5', itemId: 'ndu-z5', caption: 'Invoice, AR Subledger, Konfirmasi Positif & Cash Receipts.' },
  { id: 'arm', label: 'Lane 1: Hub ARM', preset: 'arm_hub', itemId: 'ch17-arm', caption: 'Model Risiko Audit PDR = AAR / (IR × CR) & Penetapan ARIA.' },
  { id: 'strata', label: 'Tabel 17-1 Strata', preset: 'stratum_vault', itemId: 'ch17-strata', caption: 'Partisi 40 Akun ($207.295) ke Stratum 1, 2, dan 3.' },
  { id: 'f2', label: 'Fase II: Seleksi & Uji', preset: 'sampling_lab', itemId: 'ch17-fase2', caption: 'Penarikan n=16 / PPS & Skedul Salah Saji $389 Netto.' },
  { id: 'f3', label: 'Fase III: Gerbang L14', preset: 'eval_gate', itemId: 'ch17-eval', caption: 'Uji Akseptabilitas vs TM & Pemicu Feedback Loop B/C.' },
];

export interface ZoneAuditDetail {
  zoneKey: ZoneKey;
  code: string;
  name: string;
  dept: string;
  cycle: string;
  documents: string[];
  assertions: string[];
  auditProcedure: string;
  activities: string;
  color: string;
  anomalyIds: string[];
}

export const NDU_ZONES: Record<ZoneKey, ZoneAuditDetail> = {
  z1: {
    zoneKey: 'z1',
    code: 'ZONA 1',
    name: 'Head Office & Order Processing',
    dept: 'Sales & Credit Department',
    cycle: 'Sales & Collection — Processing Orders & Granting Credit',
    documents: ['Customer Purchase Order', 'Approved Sales Order', 'Credit Limit Database ERP'],
    assertions: ['Occurrence (Keberadaan)', 'Authorization (Otorisasi)'],
    auditProcedure:
      'Tests of Controls (TOC) menggunakan test data pada ERP PT NDU untuk memastikan sistem menolak pesanan kredit melampaui limit.',
    activities:
      'Tim Sales Account Manager menerima PO pelanggan jaringan ritel dan memvalidasi batas kredit otomatis via ERP sebelum menyetujui Sales Order.',
    color: '#59c8d8',
    anomalyIds: [],
  },
  z2: {
    zoneKey: 'z2',
    code: 'ZONA 2',
    name: 'Central FMCG Warehouse',
    dept: 'Inventory & High-Bay Racked Storage',
    cycle: 'Inventory & Warehousing — Storing Goods & Internal Transfers',
    documents: ['Perpetual Inventory Records', 'Handheld Barcode Scanning Log', 'Picking List'],
    assertions: ['Existence (Keberadaan)', 'Accuracy (Ketelitian)', 'Realizable Value'],
    auditProcedure:
      'Physical Inventory Observation & Uji Petik (Test Counts) atas rak gudang serta inspeksi produk kedaluwarsa/usang.',
    activities:
      'Gudang pusat dengan high-bay racking dan armada forklift melakukan picking barang FMCG serta pembaruan perpetual real-time.',
    color: '#6bd490',
    anomalyIds: [],
  },
  z3: {
    zoneKey: 'z3',
    code: 'ZONA 3',
    name: 'Shipping Dock & Logistics Fleet',
    dept: 'Cutoff & Distribution Point',
    cycle: 'Sales & Collection — Shipping Goods (FOB Cutoff)',
    documents: ['Prenumbered Bill of Lading (Surat Jalan)', 'Shipping Register', 'FOB Delivery Log'],
    assertions: ['Cutoff / Timing (Pisah Batas)', 'Completeness (Kelengkapan)'],
    auditProcedure:
      'Sales & Inventory Cutoff Testing pada transaksi sekitar 31 Desember untuk memverifikasi peralihan hak milik FOB Shipping vs FOB Destination.',
    activities:
      'Muatan dimasukkan ke armada truk logistik PT NDU di loading dock dengan surat jalan berurut cetak (prenumbered).',
    color: '#e6b44c',
    anomalyIds: ['anom-z3-cutoff'],
  },
  z4: {
    zoneKey: 'z4',
    code: 'ZONA 4',
    name: 'Retail & Wholesale Outlets',
    dept: 'Delivery Acceptance & Sales Returns',
    cycle: 'Sales Returns and Allowances Business Function',
    documents: ['Signed Bill of Lading', 'Credit Memo', 'Promo Discount Voucher'],
    assertions: ['Completeness (Kelengkapan)', 'Accuracy (Ketelitian)'],
    auditProcedure:
      'Vouching Credit Memo, inspeksi penerimaan barang retur rusak/kedaluwarsa, serta uji skema potongan diskon promosi FMCG.',
    activities:
      'Truk menyerahkan barang ke peritel/grosir, menerima tanda tangan BOL, dan memproses pengajuan retur maupun diskon promosi.',
    color: '#ee8466',
    anomalyIds: ['anom-z4-return', 'anom-z4-promo'],
  },
  z5: {
    zoneKey: 'z5',
    code: 'ZONA 5',
    name: 'Finance, Invoicing & AR Dept',
    dept: 'Billing, Subledger & Collection',
    cycle: 'Sales & Collection — Billing, Cash Receipts & Bad Debts',
    documents: ['Sales Invoice', 'Aged AR Subledger Trial Balance', 'Remittance Advice & Rekening Koran'],
    assertions: ['Detail Tie-in', 'Accuracy (Ketelitian)', 'Realizable Value'],
    auditProcedure:
      'Pengiriman Konfirmasi Positif Piutang Usaha (Bab 16/17) dan pengujian Penerimaan Kas Kemudian (Subsequent Cash Receipts).',
    activities:
      'Mencetak Sales Invoice dari BOL bertandatangan, memposting jurnal penjualan/AR subledger, dan merekonsiliasi transfer bank.',
    color: '#9d8df1',
    anomalyIds: [],
  },
};

export interface NduAnomaly {
  id: string;
  zoneKey: ZoneKey;
  title: string;
  customer: string;
  amountIdr: number;
  usdEquivalent: number;
  assertion: string;
  detail: string;
  recommendedAction: string;
}

export const NDU_ANOMALIES: NduAnomaly[] = [
  {
    id: 'anom-z3-cutoff',
    zoneKey: 'z3',
    title: 'Kesalahan Pisah Batas (FOB Destination Cutoff)',
    customer: 'PT Retail Wholesale Mega',
    amountIdr: 500_000_000,
    usdEquivalent: 31_250,
    assertion: 'Cutoff / Timing & Occurrence',
    detail:
      'Barang baru dikirim pada 3 Januari 2024 dengan syarat FOB Destination, namun penjualan dan piutang sudah diakui pada 30 Desember 2023.',
    recommendedAction: 'Koreksi jurnal balik penjualan/piutang 2023 sebesar Rp 500.000.000 & reklasifikasi ke persediaan.',
  },
  {
    id: 'anom-z4-return',
    zoneKey: 'z4',
    title: 'Retur Penjualan Belum Dicatat (Unrecorded Return)',
    customer: 'CV Mart Sejahtera',
    amountIdr: 30_000_000,
    usdEquivalent: 1_875,
    assertion: 'Completeness & Accuracy',
    detail:
      'Barang FMCG rusak/kedaluwarsa telah dikembalikan peritel sebelum akhir tahun namun Credit Memo belum dikreditkan ke kartu piutang.',
    recommendedAction: 'Terbitkan & posting Credit Memo Rp 30.000.000 untuk mengurangi saldo piutang CV Mart Sejahtera.',
  },
  {
    id: 'anom-z4-promo',
    zoneKey: 'z4',
    title: 'Diskon Promosi Belum Dikreditkan',
    customer: 'PT Grosir Utama Jaya',
    amountIdr: 40_000_000,
    usdEquivalent: 2_500,
    assertion: 'Accuracy & Valuation',
    detail:
      'Skema potongan harga promosi akhir tahun yang telah disetujui belum dikurangkan dari saldo piutang pelanggan.',
    recommendedAction: 'Catat akrual/kredit Sales Discounts & Allowances Rp 40.000.000 ke akun PT Grosir Utama Jaya.',
  },
];

// Complete verified 40-item Population from Arens 18e Table 17-1 (Sum = $207,295)
export interface Table171Account {
  id: number;
  amount: number;
}

export const TABLE_17_1: Table171Account[] = [
  { id: 1, amount: 1410 },
  { id: 2, amount: 9130 },
  { id: 3, amount: 660 },
  { id: 4, amount: 3355 },
  { id: 5, amount: 5725 },
  { id: 6, amount: 8210 },
  { id: 7, amount: 580 },
  { id: 8, amount: 44110 },
  { id: 9, amount: 825 },
  { id: 10, amount: 1155 },
  { id: 11, amount: 2270 },
  { id: 12, amount: 50 },
  { id: 13, amount: 5785 },
  { id: 14, amount: 940 },
  { id: 15, amount: 1820 },
  { id: 16, amount: 3380 },
  { id: 17, amount: 530 },
  { id: 18, amount: 955 },
  { id: 19, amount: 4490 },
  { id: 20, amount: 17140 },
  { id: 21, amount: 4865 },
  { id: 22, amount: 770 },
  { id: 23, amount: 2305 },
  { id: 24, amount: 2665 },
  { id: 25, amount: 1000 },
  { id: 26, amount: 6225 },
  { id: 27, amount: 3675 },
  { id: 28, amount: 6250 },
  { id: 29, amount: 1890 },
  { id: 30, amount: 27705 },
  { id: 31, amount: 935 },
  { id: 32, amount: 5595 },
  { id: 33, amount: 930 },
  { id: 34, amount: 4045 },
  { id: 35, amount: 9480 },
  { id: 36, amount: 360 },
  { id: 37, amount: 1145 },
  { id: 38, amount: 6400 },
  { id: 39, amount: 100 },
  { id: 40, amount: 8435 },
];

// Table 17-4 PPS Dataset (12 Accounts = $7,376, Interval = $1,844, n = 4)
export const TABLE_17_4_PPS: { id: number; amount: number }[] = [
  { id: 1, amount: 357 },
  { id: 2, amount: 1281 },
  { id: 3, amount: 60 },
  { id: 4, amount: 573 },
  { id: 5, amount: 691 },
  { id: 6, amount: 143 },
  { id: 7, amount: 2125 },
  { id: 8, amount: 278 },
  { id: 9, amount: 242 },
  { id: 10, amount: 826 },
  { id: 11, amount: 404 },
  { id: 12, amount: 396 },
];

export const SAMPLE_MISSTATEMENT_SCHEDULE = [
  { stratum: 'Stratum 1 (> TM · Uji 100%)', nTested: 3, recorded: 88955, audited: 91695, misstatement: -2740 },
  { stratum: 'Stratum 2 ($5.000 – TM)', nTested: 9, recorded: 43995, audited: 43024, misstatement: 971 },
  { stratum: 'Stratum 3 (< $5.000)', nTested: 7, recorded: 13105, audited: 10947, misstatement: 2158 },
];

export type SapLevel = 'good' | 'moderate' | 'poor';
export type EvalMethod = 'nonstat' | 'stratified' | 'mus' | 'variables';
export type AuditScenarioPreset = 'normal' | 'strata' | 'reject_sys' | 'reject_mus';

export interface AuditParams {
  preset: AuditScenarioPreset;
  aar: number; // 1..10 (%)
  ir: number; // 20..100 (%)
  cr: number; // 20..100 (%)
  sap: SapLevel;
  autoAria: boolean;
  manualAria: 5 | 10 | 14 | 20 | 30 | 50;
  arir: 5 | 10 | 20 | 25 | 30;
  pm: number; // Performance Materiality ($)
  tm: number; // Tolerable Misstatement ($)
  epm: number; // Expected Population Misstatement ($)
  samplingMode: 'nonstat' | 'mus';
  evalMethod: EvalMethod;
  pointEstimateOverride: number | null;
  samplingRiskAllowance: number;
  isSystemicError: boolean;
  sampleSeed: number;
  ppsStart: number; // 1..1844
}

export const DEFAULT_AUDIT_PARAMS: AuditParams = {
  preset: 'normal',
  aar: 5,
  ir: 50,
  cr: 50,
  sap: 'moderate',
  autoAria: true,
  manualAria: 14,
  arir: 20,
  pm: 20000,
  tm: 15000,
  epm: 0,
  samplingMode: 'nonstat',
  evalMethod: 'nonstat',
  pointEstimateOverride: 2140,
  samplingRiskAllowance: 4200,
  isSystemicError: false,
  sampleSeed: 42,
  ppsStart: 822,
};

const ARIA_TO_CF: Record<number, number> = {
  5: 3.0,
  10: 2.31,
  14: 2.0,
  20: 1.61,
  30: 1.21,
  50: 0.7,
};

const ARIR_TO_ZR: Record<number, number> = {
  5: 1.96,
  10: 1.64,
  20: 1.28,
  25: 1.15,
  30: 1.04,
};

export interface PartitionedAccount extends Table171Account {
  stratum: 1 | 2 | 3;
  isSelected: boolean;
}

export interface ComputedAuditModel {
  pdr: number; // 0..100 (%)
  aria: 5 | 10 | 14 | 20 | 30 | 50;
  cf: number;
  zr: number;
  totalPop: number;
  s1Count: number;
  s1Total: number;
  s2Count: number;
  s2Total: number;
  s3Count: number;
  s3Total: number;
  sampledPop: number;
  sampledCount: number;
  n: number;
  nS2: number;
  nS3: number;
  musInterval: number;
  accounts: PartitionedAccount[];
  pointEstimate: number;
  samplingRisk: number;
  upperBound: number;
  isAccepted: boolean;
  feedbackMode: 'none' | 'expand_f2' | 'revise_arm';
  margin: number;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function computeAuditModel(
  params: AuditParams,
  unresolvedAnomalies: NduAnomaly[]
): ComputedAuditModel {
  const aarFrac = Math.max(0.01, Math.min(0.1, params.aar / 100));
  const irFrac = Math.max(0.2, Math.min(1, params.ir / 100));
  const crFrac = Math.max(0.2, Math.min(1, params.cr / 100));

  const pdrRaw = (aarFrac / (irFrac * crFrac)) * 100;
  const pdr = Math.min(100, Math.max(1, Number(pdrRaw.toFixed(1))));

  // Derive ARIA automatically from PDR & SAP/STOT or take manual
  let aria: 5 | 10 | 14 | 20 | 30 | 50 = params.manualAria;
  if (params.autoAria) {
    let adjustedPdr = pdr;
    if (params.sap === 'poor') adjustedPdr *= 0.45;
    else if (params.sap === 'moderate') adjustedPdr *= 0.72;
    else adjustedPdr *= 1.05;

    if (adjustedPdr <= 8) aria = 5;
    else if (adjustedPdr <= 12) aria = 10;
    else if (adjustedPdr <= 18) aria = 14;
    else if (adjustedPdr <= 28) aria = 20;
    else if (adjustedPdr <= 45) aria = 30;
    else aria = 50;
  }

  const baseCf = ARIA_TO_CF[aria] ?? 2.0;
  const epmRatio = params.tm > 0 ? params.epm / params.tm : 0;
  const cf = params.epm > 0 ? Number((baseCf * (1 + epmRatio * 2.0)).toFixed(2)) : baseCf;
  const zr = ARIR_TO_ZR[params.arir] ?? 1.28;

  // Partition Table 17-1 based on TM
  const s1: Table171Account[] = [];
  const s2: Table171Account[] = [];
  const s3: Table171Account[] = [];
  let totalPop = 0;
  let s1Total = 0;
  let s2Total = 0;
  let s3Total = 0;

  for (const item of TABLE_17_1) {
    totalPop += item.amount;
    if (item.amount > params.tm) {
      s1.push(item);
      s1Total += item.amount;
    } else if (item.amount >= 5000) {
      s2.push(item);
      s2Total += item.amount;
    } else {
      s3.push(item);
      s3Total += item.amount;
    }
  }

  const sampledPop = s2Total + s3Total;
  const sampledCount = s2.length + s3.length;

  const rawN = params.tm > 0 ? (sampledPop / params.tm) * cf : 16;
  let n = Math.max(4, Math.ceil(rawN));
  if (params.samplingMode === 'nonstat' && sampledCount > 0) {
    n = Math.min(sampledCount, n);
  }

  let nS2 = 0;
  let nS3 = 0;
  if (sampledCount > 0) {
    if (n === 16 && s2.length === 10 && s3.length === 27 && params.samplingMode === 'nonstat') {
      nS2 = 9;
      nS3 = 7;
    } else {
      const s2Share = sampledPop > 0 ? s2Total / sampledPop : 0.6;
      nS2 = Math.min(s2.length, Math.max(0, Math.round(n * s2Share)));
      nS3 = Math.min(s3.length, Math.max(0, n - nS2));
      if (nS2 + nS3 < n && nS2 < s2.length) {
        nS2 = Math.min(s2.length, n - nS3);
      }
    }
  }

  const musInterval = n > 0 ? Math.round(sampledPop / n) : 0;

  // Deterministic sample selection from S2 & S3
  const rng = seededRandom(params.sampleSeed);
  const pickIds = (pool: Table171Account[], count: number): Set<number> => {
    const copy = [...pool];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return new Set(copy.slice(0, count).map((a) => a.id));
  };
  const s2Picked = pickIds(s2, nS2);
  const s3Picked = pickIds(s3, nS3);

  const accounts: PartitionedAccount[] = TABLE_17_1.map((item) => {
    if (item.amount > params.tm) {
      return { ...item, stratum: 1, isSelected: true };
    }
    if (item.amount >= 5000) {
      return { ...item, stratum: 2, isSelected: s2Picked.has(item.id) };
    }
    return { ...item, stratum: 3, isSelected: s3Picked.has(item.id) };
  });

  // Base Point Estimate per EvalMethod + live NDU anomaly uplift if unresolved
  let basePointEstimate = 2140;
  let samplingRisk = params.samplingRiskAllowance;
  if (params.evalMethod === 'stratified') {
    basePointEstimate = 6589;
    samplingRisk = 5000;
  } else if (params.evalMethod === 'mus') {
    basePointEstimate = 2140;
    samplingRisk = 49159; // UMB $51,299
  } else if (params.evalMethod === 'variables') {
    basePointEstimate = 5820;
    samplingRisk = 5600;
  }

  if (params.pointEstimateOverride !== null) {
    basePointEstimate = params.pointEstimateOverride;
  }

  // If user selected reject_sys or has unresolved NDU systemic anomalies in reject test, reflect impact
  const anomalyBoost =
    params.preset === 'reject_sys' ? Math.max(0, unresolvedAnomalies.length * 4200) : 0;
  const pointEstimate = Math.round(basePointEstimate + anomalyBoost);
  const upperBound = pointEstimate + samplingRisk;
  const isAccepted = upperBound <= params.tm && !params.isSystemicError && params.preset !== 'reject_sys' && params.preset !== 'reject_mus';

  let feedbackMode: 'none' | 'expand_f2' | 'revise_arm' = 'none';
  if (!isAccepted) {
    feedbackMode = params.isSystemicError || params.cr >= 75 || params.preset === 'reject_sys' ? 'revise_arm' : 'expand_f2';
  }

  return {
    pdr,
    aria,
    cf,
    zr,
    totalPop,
    s1Count: s1.length,
    s1Total,
    s2Count: s2.length,
    s2Total,
    s3Count: s3.length,
    s3Total,
    sampledPop,
    sampledCount,
    n,
    nS2,
    nS3,
    musInterval,
    accounts,
    pointEstimate,
    samplingRisk,
    upperBound,
    isAccepted,
    feedbackMode,
    margin: params.tm - upperBound,
  };
}

export function computePpsSelection(randomStart: number) {
  const interval = 1844;
  const clampedStart = Math.max(1, Math.min(interval, Math.round(randomStart) || 822));
  const picks = [
    clampedStart,
    clampedStart + interval,
    clampedStart + interval * 2,
    clampedStart + interval * 3,
  ];

  let cum = 0;
  const rows = TABLE_17_4_PPS.map((item) => {
    const startDollar = cum + 1;
    cum += item.amount;
    const endDollar = cum;
    const matchedDollars = picks.filter((p) => p >= startDollar && p <= endDollar);
    return {
      ...item,
      startDollar,
      endDollar,
      matchedDollars,
      isSelected: matchedDollars.length > 0,
      isAlwaysSelected: item.amount >= interval,
    };
  });

  return {
    interval,
    clampedStart,
    picks,
    rows,
  };
}

export function formatUsd(n: number): string {
  const abs = Math.abs(Math.round(n));
  const str = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return n < 0 ? `-$${str}` : `$${str}`;
}

export function formatIdr(n: number): string {
  return `Rp ${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export function buildAuditCsv(
  params: AuditParams,
  model: ComputedAuditModel,
  resolvedAnomalies: string[]
): string {
  const lines = [
    'RINGKASAN AUDIT SAMPLING BAB 17 & OPERASIONAL PT NDU',
    `Skenario Aktif,${params.preset}`,
    `AAR (%),${params.aar}`,
    `Inherent Risk (%),${params.ir}`,
    `Control Risk (%),${params.cr}`,
    `Planned Detection Risk PDR (%),${model.pdr}`,
    `ARIA (%),${model.aria}`,
    `Confidence Factor (CF),${model.cf}`,
    `ARIR (%),${params.arir}`,
    `Performance Materiality ($),${params.pm}`,
    `Tolerable Misstatement TM ($),${params.tm}`,
    `Total Populasi Piutang ($),${model.totalPop}`,
    `Stratum 1 Uji 100% ($),${model.s1Total} (${model.s1Count} akun)`,
    `Populasi Tersampel S2+S3 ($),${model.sampledPop} (${model.sampledCount} akun)`,
    `Ukuran Sampel Awal n,${model.n} (${model.nS2} S2 + ${model.nS3} S3)`,
    `Point Estimate ($),${model.pointEstimate}`,
    `Upper Misstatement Bound UMB ($),${model.upperBound}`,
    `Putusan Langkah 14,${model.isAccepted ? 'DITERIMA (Wajar)' : 'DITOLAK (Aktivasi Feedback Loop)'}`,
    `Anomali NDU Terselesaikan,${resolvedAnomalies.length} dari ${NDU_ANOMALIES.length}`,
    '',
    'NO AKUN,STRATUM,SALDO ($),STATUS SAMPEL',
    ...model.accounts.map(
      (a) =>
        `${a.id},Stratum ${a.stratum},${a.amount},${
          a.stratum === 1 ? 'Uji 100%' : a.isSelected ? 'Terpilih Sampel' : 'Populasi'
        }`
    ),
  ];
  return lines.join('\n');
}
