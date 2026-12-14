import { collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { SchoolPrintSettings } from './printUtils';

export type RDMSemester = 'Ganjil' | 'Genap';

export interface RDMElement {
  id: string;
  aspect: string;
  predicate: string;
  score?: number | '';
  description: string;
}

export interface RDMAttendanceSummary {
  sakit: number;
  izin: number;
  alpha: number;
}

export interface RDMReport {
  id: string;
  studentId: string;
  studentEmail?: string;
  studentName: string;
  nisn?: string;
  nis?: string;
  kelas: string;
  academicYear: string;
  semester: RDMSemester;
  elements: RDMElement[];
  attendanceSummary: RDMAttendanceSummary;
  teacherNote?: string;
  extracurricular?: string;
  decision?: string;
  reportDate?: string;
  waliKelasName?: string;
  waliKelasNip?: string;
  principalName?: string;
  principalNip?: string;
  hasPdf?: boolean;
  pdfFileName?: string | null;
  pdfFileSize?: number;
  pdfChunkCount?: number;
  hasManualGrades?: boolean;
  updatedBy?: string;
  updatedByName?: string;
  updatedByRole?: 'admin' | 'guru';
  createdAt?: any;
  updatedAt?: any;
}

export const RDM_DEFAULT_ELEMENTS: Omit<RDMElement, 'id'>[] = [
  {
    aspect: 'Nilai Agama dan Budi Pekerti',
    predicate: 'BSH',
    score: '',
    description: ''
  },
  {
    aspect: 'Jati Diri',
    predicate: 'BSH',
    score: '',
    description: ''
  },
  {
    aspect: 'Dasar-Dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni',
    predicate: 'BSH',
    score: '',
    description: ''
  },
  {
    aspect: 'Projek Penguatan Profil Pelajar Pancasila & Rahmatan Lil Alamin (P5RA)',
    predicate: 'BSH',
    score: '',
    description: ''
  },
  {
    aspect: 'Muatan Lokal / Tahfidz & Keagamaan Madrasah',
    predicate: 'BSH',
    score: '',
    description: ''
  }
];

export const RDM_PREDICATE_OPTIONS = [
  { value: 'BSB', label: 'BSB (Berkembang Sangat Baik)' },
  { value: 'BSH', label: 'BSH (Berkembang Sesuai Harapan)' },
  { value: 'MB', label: 'MB (Mulai Berkembang)' },
  { value: 'BB', label: 'BB (Belum Berkembang)' },
  { value: 'A', label: 'A (Sangat Baik)' },
  { value: 'B', label: 'B (Baik)' },
  { value: 'C', label: 'C (Cukup)' },
  { value: 'D', label: 'D (Perlu Bimbingan)' }
];

export const RDM_DECISION_OPTIONS_GANJIL = [
  'Aktif / Melanjutkan Pembelajaran Semester Genap',
  'Lulus Evaluasi Semester Ganjil dengan Baik',
  'Perlu Pendampingan Belajar Tambahan'
];

export const RDM_DECISION_OPTIONS_GENAP = [
  'Naik ke Kelompok / Tingkat Berikutnya',
  'Tamat / Lulus Pendidikan Raudhatul Athfal (RA)',
  'Melanjutkan Pembelajaran dengan Pendampingan Khusus'
];

export const MAX_RDM_PDF_BYTES = 6 * 1024 * 1024; // 6 MB
const PDF_CHUNK_CHAR_SIZE = 500_000;

export function buildRdmReportId(studentId: string, academicYear: string, semester: RDMSemester): string {
  const safeStudent = String(studentId || 'student').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  const safeYear = String(academicYear || '2025-2026').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 24);
  const safeSem = semester === 'Genap' ? 'Genap' : 'Ganjil';
  return `${safeStudent}__${safeYear}__${safeSem}`.slice(0, 128);
}

export function getAcademicYearOptions(currentYear?: string): string[] {
  const nowYear = new Date().getFullYear();
  const defaults = [
    `${nowYear - 1}/${nowYear}`,
    `${nowYear}/${nowYear + 1}`,
    `${nowYear + 1}/${nowYear + 2}`,
    '2024/2025',
    '2025/2026',
    '2026/2027'
  ];
  if (currentYear && currentYear.trim()) {
    defaults.unshift(currentYear.trim());
  }
  return Array.from(new Set(defaults)).sort().reverse();
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function readPdfFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      reject(new Error('Format file harus PDF (.pdf) resmi hasil ekspor RDM Kemenag.'));
      return;
    }
    if (file.size > MAX_RDM_PDF_BYTES) {
      reject(new Error(`Ukuran file PDF maksimal ${formatFileSize(MAX_RDM_PDF_BYTES)}. File Anda berukuran ${formatFileSize(file.size)}.`));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
      if (!base64) {
        reject(new Error('File PDF kosong atau gagal dibaca.'));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file PDF.'));
    reader.readAsDataURL(file);
  });
}

export async function deleteRdmPdfChunks(reportId: string): Promise<void> {
  const chunksCol = collection(db, 'rdm_reports', reportId, 'pdf_chunks');
  const existing = await getDocs(chunksCol);
  if (existing.empty) return;
  await Promise.all(existing.docs.map((d) => deleteDoc(d.ref)));
}

export async function uploadRdmPdfChunks(
  reportId: string,
  studentId: string,
  base64Data: string,
  onProgress?: (pct: number) => void
): Promise<number> {
  await deleteRdmPdfChunks(reportId);
  const totalChunks = Math.max(1, Math.ceil(base64Data.length / PDF_CHUNK_CHAR_SIZE));

  for (let i = 0; i < totalChunks; i++) {
    const start = i * PDF_CHUNK_CHAR_SIZE;
    const slice = base64Data.slice(start, start + PDF_CHUNK_CHAR_SIZE);
    await setDoc(doc(db, 'rdm_reports', reportId, 'pdf_chunks', String(i).padStart(4, '0')), {
      reportId,
      studentId,
      chunkIndex: i,
      data: slice,
      createdAt: serverTimestamp()
    });
    if (onProgress) {
      onProgress(Math.round(((i + 1) / totalChunks) * 100));
    }
  }

  return totalChunks;
}

export async function fetchRdmPdfBlob(reportId: string): Promise<Blob> {
  const chunksCol = collection(db, 'rdm_reports', reportId, 'pdf_chunks');
  const snap = await getDocs(chunksCol);
  if (snap.empty) {
    throw new Error('Berkas PDF RDM tidak ditemukan atau belum diunggah.');
  }

  const ordered = snap.docs
    .map((d) => d.data() as { chunkIndex: number; data: string })
    .sort((a, b) => (a.chunkIndex ?? 0) - (b.chunkIndex ?? 0));

  const fullBase64 = ordered.map((c) => c.data || '').join('');
  const binaryStr = atob(fullBase64);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return new Blob([bytes], { type: 'application/pdf' });
}

export async function downloadRdmPdfFile(reportId: string, fileName?: string | null): Promise<void> {
  const blob = await fetchRdmPdfBlob(reportId);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName || `Rapot_RDM_${reportId}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function hasPopulatedManualGrades(elements?: RDMElement[], teacherNote?: string): boolean {
  const hasElemContent = Array.isArray(elements) && elements.some(
    (el) => (el.description && el.description.trim().length > 0) || (el.score !== undefined && el.score !== '')
  );
  const hasNote = Boolean(teacherNote && teacherNote.trim().length > 0);
  return hasElemContent || hasNote;
}

function escapeHtml(text?: string | number | null): string {
  if (text === undefined || text === null) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function buildRdmPrintableHtml(
  report: RDMReport,
  settings?: SchoolPrintSettings & {
    principalNip?: string;
    kabupaten?: string;
    nsm?: string;
    npsn?: string;
    foundationName?: string;
  }
): string {
  const schoolName = settings?.schoolName || 'RA DARUSYIFA ARJAWINANGUN';
  const foundationName = settings?.foundationName || 'KEMENTERIAN AGAMA REPUBLIK INDONESIA · YAYASAN DARUSYIFA AL ISLAMIYAH';
  const nsraNpsn = settings?.nsraNpsn || 'NSM / NSRA : 101232090331 · NPSN : 69993923';
  const address = settings?.address || 'Blok Telar Baru RT.004 RW.014 Desa/Kecamatan Arjawinangun Kabupaten Cirebon';
  const city = settings?.city || 'Arjawinangun';
  const logoUrl = settings?.logoUrl || '/logo_ra.jpeg';
  const principalName = report.principalName || settings?.principalName || 'Kepala Madrasah / RA';
  const principalNip = report.principalNip || settings?.principalNip || '-';
  const waliName = report.waliKelasName || 'Wali Kelas';
  const waliNip = report.waliKelasNip || '-';
  const reportDate = report.reportDate || new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const activeElements = (report.elements || []).filter(
    (el) => el.aspect?.trim() && (el.description?.trim() || el.predicate?.trim() || (el.score !== undefined && el.score !== ''))
  );

  const elementRows = activeElements.length > 0
    ? activeElements.map((el, idx) => `
      <tr>
        <td style="text-align:center;font-weight:700;vertical-align:top;">${idx + 1}</td>
        <td style="font-weight:700;vertical-align:top;">${escapeHtml(el.aspect)}</td>
        <td style="text-align:center;font-weight:800;vertical-align:top;white-space:nowrap;">
          ${escapeHtml(el.predicate || '-')}${el.score !== undefined && el.score !== '' ? `<div style="font-size:10px;color:#475569;margin-top:2px;">Skor: ${escapeHtml(el.score)}</div>` : ''}
        </td>
        <td style="line-height:1.55;vertical-align:top;">${escapeHtml(el.description || '-').replace(/\n/g, '<br/>')}</td>
      </tr>
    `).join('')
    : `<tr><td colspan="4" style="text-align:center;color:#64748b;padding:18px;">Belum ada rincian capaian nilai yang diinput.</td></tr>`;

  const sakit = Number(report.attendanceSummary?.sakit || 0);
  const izin = Number(report.attendanceSummary?.izin || 0);
  const alpha = Number(report.attendanceSummary?.alpha || 0);

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Rapot RDM - ${escapeHtml(report.studentName)} (${escapeHtml(report.semester)} ${escapeHtml(report.academicYear)})</title>
  <style>
    @page { size: A4; margin: 14mm 15mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 18px 24px;
      font-size: 12px;
      line-height: 1.45;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .rdm-kop {
      display: flex;
      align-items: center;
      gap: 16px;
      border-bottom: 3px double #065f46;
      padding-bottom: 12px;
      margin-bottom: 14px;
    }
    .rdm-kop img {
      width: 68px;
      height: 68px;
      object-fit: contain;
    }
    .rdm-kop-text {
      flex: 1;
      text-align: center;
    }
    .rdm-kop-text .sub {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.6px;
      color: #065f46;
      text-transform: uppercase;
    }
    .rdm-kop-text h1 {
      margin: 3px 0;
      font-size: 17px;
      font-weight: 900;
      text-transform: uppercase;
      color: #0f172a;
    }
    .rdm-kop-text .meta {
      font-size: 10px;
      color: #334155;
      font-weight: 600;
    }
    .rdm-badge {
      text-align: center;
      margin-bottom: 14px;
    }
    .rdm-badge h2 {
      margin: 0;
      font-size: 14px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: #064e3b;
    }
    .rdm-badge p {
      margin: 3px 0 0;
      font-size: 11px;
      font-weight: 700;
      color: #475569;
    }
    .ident-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 24px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 14px;
      font-size: 11px;
    }
    .ident-row {
      display: flex;
      gap: 6px;
    }
    .ident-label {
      width: 118px;
      color: #475569;
      font-weight: 600;
      flex-shrink: 0;
    }
    .ident-val {
      font-weight: 800;
      color: #0f172a;
    }
    table.rdm-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
    }
    table.rdm-table th {
      background: #ecfdf5;
      color: #065f46;
      border: 1px solid #94a3b8;
      padding: 8px 9px;
      font-size: 10.5px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      font-weight: 800;
    }
    table.rdm-table td {
      border: 1px solid #cbd5e1;
      padding: 8px 9px;
      font-size: 11.5px;
    }
    .two-col {
      display: grid;
      grid-template-columns: 1fr 1.5fr;
      gap: 12px;
      margin-bottom: 14px;
    }
    .box {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 10px 12px;
      background: #ffffff;
    }
    .box-title {
      font-size: 10.5px;
      font-weight: 800;
      text-transform: uppercase;
      color: #065f46;
      margin: 0 0 6px;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 4px;
    }
    .decision-box {
      border: 1px solid #10b981;
      background: #ecfdf5;
      border-radius: 6px;
      padding: 9px 12px;
      margin-bottom: 18px;
      font-size: 11.5px;
    }
    .sig-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 16px;
      margin-top: 16px;
      text-align: center;
      font-size: 11px;
      page-break-inside: avoid;
    }
    .sig-space {
      height: 54px;
    }
    .sig-name {
      font-weight: 800;
      text-decoration: underline;
    }
    .sig-nip {
      font-size: 10px;
      color: #475569;
    }
    @media print {
      body { padding: 0; }
    }
  </style>
</head>
<body>
  <div class="rdm-kop">
    <img src="${escapeHtml(logoUrl)}" alt="Logo Madrasah" />
    <div class="rdm-kop-text">
      <div class="sub">${escapeHtml(foundationName)}</div>
      <h1>${escapeHtml(schoolName)}</h1>
      <div class="meta">${escapeHtml(nsraNpsn)}</div>
      <div class="meta" style="font-weight:400;">${escapeHtml(address)}</div>
    </div>
  </div>

  <div class="rdm-badge">
    <h2>LAPORAN HASIL CAPAIAN PEMBELAJARAN (RDM KEMENAG)</h2>
    <p>Semester ${escapeHtml(report.semester)} · Tahun Ajaran ${escapeHtml(report.academicYear)}</p>
  </div>

  <div class="ident-grid">
    <div class="ident-row"><span class="ident-label">Nama Peserta Didik</span><span class="ident-val">: ${escapeHtml(report.studentName)}</span></div>
    <div class="ident-row"><span class="ident-label">Kelompok / Kelas</span><span class="ident-val">: ${escapeHtml(report.kelas)}</span></div>
    <div class="ident-row"><span class="ident-label">NISN / NIS</span><span class="ident-val">: ${escapeHtml(report.nisn || report.nis || '-')}</span></div>
    <div class="ident-row"><span class="ident-label">Tahun Pelajaran</span><span class="ident-val">: ${escapeHtml(report.academicYear)}</span></div>
    <div class="ident-row"><span class="ident-label">Madrasah / RA</span><span class="ident-val">: ${escapeHtml(schoolName)}</span></div>
    <div class="ident-row"><span class="ident-label">Semester</span><span class="ident-val">: ${escapeHtml(report.semester)}</span></div>
  </div>

  <table class="rdm-table">
    <thead>
      <tr>
        <th style="width:36px;">No</th>
        <th style="width:28%;">Aspek / Elemen Capaian</th>
        <th style="width:88px;">Predikat</th>
        <th>Deskripsi Capaian Pembelajaran (RDM)</th>
      </tr>
    </thead>
    <tbody>
      ${elementRows}
    </tbody>
  </table>

  <div class="two-col">
    <div class="box">
      <h3 class="box-title">Ketidakhadiran</h3>
      <table style="width:100%;font-size:11px;border-collapse:collapse;">
        <tr><td style="padding:3px 0;">Sakit</td><td style="text-align:right;font-weight:800;">${sakit} hari</td></tr>
        <tr><td style="padding:3px 0;">Izin</td><td style="text-align:right;font-weight:800;">${izin} hari</td></tr>
        <tr><td style="padding:3px 0;">Tanpa Keterangan</td><td style="text-align:right;font-weight:800;">${alpha} hari</td></tr>
      </table>
    </div>
    <div class="box">
      <h3 class="box-title">Catatan Guru / Wali Kelas</h3>
      <p style="margin:0;font-size:11px;line-height:1.5;">${escapeHtml(report.teacherNote || 'Ananda menunjukkan perkembangan belajar dan akhlak yang baik selama semester ini.').replace(/\n/g, '<br/>')}</p>
      ${report.extracurricular ? `<p style="margin:6px 0 0;font-size:10.5px;color:#334155;"><strong>Kegiatan / Ekstrakurikuler:</strong> ${escapeHtml(report.extracurricular)}</p>` : ''}
    </div>
  </div>

  ${report.decision ? `
  <div class="decision-box">
    <strong style="color:#065f46;text-transform:uppercase;font-size:10.5px;">Keputusan Semester:</strong>
    <span style="font-weight:800;margin-left:6px;">${escapeHtml(report.decision)}</span>
  </div>` : ''}

  <div style="text-align:right;font-size:11px;margin-bottom:8px;">
    ${escapeHtml(city)}, ${escapeHtml(reportDate)}
  </div>

  <div class="sig-grid">
    <div>
      <div>Mengetahui,</div>
      <div>Orang Tua / Wali Murid</div>
      <div class="sig-space"></div>
      <div class="sig-name">_______________________</div>
    </div>
    <div>
      <div>Mengetahui,</div>
      <div>Kepala Madrasah / RA</div>
      <div class="sig-space"></div>
      <div class="sig-name">${escapeHtml(principalName)}</div>
      ${principalNip && principalNip !== '-' ? `<div class="sig-nip">NIP/NUPTK. ${escapeHtml(principalNip)}</div>` : ''}
    </div>
    <div>
      <div>&nbsp;</div>
      <div>Wali Kelas</div>
      <div class="sig-space"></div>
      <div class="sig-name">${escapeHtml(waliName)}</div>
      ${waliNip && waliNip !== '-' ? `<div class="sig-nip">NUPTK. ${escapeHtml(waliNip)}</div>` : ''}
    </div>
  </div>
</body>
</html>`;
}
