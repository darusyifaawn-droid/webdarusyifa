import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc
} from 'firebase/firestore';
import {
  FileText,
  Upload,
  Printer,
  Search,
  CheckCircle,
  AlertCircle,
  Edit,
  Trash2,
  Plus,
  Download,
  FileSpreadsheet,
  X,
  Loader2,
  BookOpen
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { db } from '../../lib/firebase';
import { SchoolPrintSettings } from '../../lib/printUtils';
import {
  RDM_DECISION_OPTIONS_GANJIL,
  RDM_DECISION_OPTIONS_GENAP,
  RDM_DEFAULT_ELEMENTS,
  RDM_PREDICATE_OPTIONS,
  RDMElement,
  RDMReport,
  RDMSemester,
  buildRdmReportId,
  deleteRdmPdfChunks,
  formatFileSize,
  getAcademicYearOptions,
  hasPopulatedManualGrades,
  readPdfFileAsBase64,
  uploadRdmPdfChunks
} from '../../lib/rdmUtils';
import RdmPrintPreviewModal from './RdmPrintPreviewModal';

interface RdmManagerTabProps {
  role: 'admin' | 'guru';
  currentUserId: string;
  currentUserName: string;
  currentUserClass?: string;
  currentUserNip?: string;
  students: any[];
  schoolClasses: any[];
  schoolSettings?: SchoolPrintSettings & {
    academicYear?: string;
    principalNip?: string;
    foundationName?: string;
  };
}

export default function RdmManagerTab({
  role,
  currentUserId,
  currentUserName,
  currentUserClass,
  currentUserNip,
  students,
  schoolClasses,
  schoolSettings
}: RdmManagerTabProps) {
  const academicYearOptions = useMemo(
    () => getAcademicYearOptions(schoolSettings?.academicYear),
    [schoolSettings?.academicYear]
  );

  const [academicYear, setAcademicYear] = useState<string>(
    schoolSettings?.academicYear || academicYearOptions[0] || '2025/2026'
  );
  const [semester, setSemester] = useState<RDMSemester>('Ganjil');
  const [selectedClass, setSelectedClass] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'semua' | 'sudah' | 'belum'>('semua');

  const [reports, setReports] = useState<RDMReport[]>([]);
  const [loadingReports, setLoadingReports] = useState<boolean>(true);
  const [bannerMsg, setBannerMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal Editor States
  const [editingStudent, setEditingStudent] = useState<any | null>(null);
  const [formElements, setFormElements] = useState<RDMElement[]>([]);
  const [formSakit, setFormSakit] = useState<number>(0);
  const [formIzin, setFormIzin] = useState<number>(0);
  const [formAlpha, setFormAlpha] = useState<number>(0);
  const [formTeacherNote, setFormTeacherNote] = useState<string>('');
  const [formExtracurricular, setFormExtracurricular] = useState<string>('');
  const [formDecision, setFormDecision] = useState<string>('');
  const [formReportDate, setFormReportDate] = useState<string>('');
  const [formWaliName, setFormWaliName] = useState<string>('');
  const [formWaliNip, setFormWaliNip] = useState<string>('');
  const [formPrincipalName, setFormPrincipalName] = useState<string>('');
  const [formPrincipalNip, setFormPrincipalNip] = useState<string>('');

  // PDF Attachment States inside Editor Modal
  const [existingPdfMeta, setExistingPdfMeta] = useState<{
    hasPdf: boolean;
    fileName: string | null;
    fileSize: number;
    chunkCount: number;
  }>({ hasPdf: false, fileName: null, fileSize: 0, chunkCount: 0 });
  const [pendingPdfFile, setPendingPdfFile] = useState<File | null>(null);
  const [removeExistingPdf, setRemoveExistingPdf] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Print / Preview Modal States
  const [previewState, setPreviewState] = useState<{
    open: boolean;
    report: RDMReport | null;
    mode: 'pdf' | 'html';
  }>({ open: false, report: null, mode: 'html' });

  // Delete Confirmation Modal State
  const [deleteTarget, setDeleteTarget] = useState<RDMReport | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Excel Import State
  const excelInputRef = useRef<HTMLInputElement>(null);
  const pdfFileInputRef = useRef<HTMLInputElement>(null);
  const [isImportingExcel, setIsImportingExcel] = useState<boolean>(false);

  // Preselect teacher's assigned class if applicable
  useEffect(() => {
    if (role === 'guru' && currentUserClass) {
      const normalized = currentUserClass.trim();
      const generic = ['semua', 'semua kelas', 'semua tingkat', 'wali kelas', 'guru', 'guru ra', '-'];
      if (normalized && !generic.includes(normalized.toLowerCase())) {
        setSelectedClass(normalized);
      }
    }
  }, [role, currentUserClass]);

  // Listen to RDM reports collection (metadata only; PDF chunks live in subcollection)
  useEffect(() => {
    setLoadingReports(true);
    const unsub = onSnapshot(
      collection(db, 'rdm_reports'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as RDMReport));
        setReports(list);
        setLoadingReports(false);
      },
      (err) => {
        console.error('Error loading RDM reports:', err);
        setLoadingReports(false);
      }
    );
    return () => unsub();
  }, []);

  const showBanner = (type: 'success' | 'error', text: string) => {
    setBannerMsg({ type, text });
    setTimeout(() => {
      setBannerMsg((prev) => (prev?.text === text ? null : prev));
    }, 6000);
  };

  // Unique class options
  const classOptions = useMemo(() => {
    const names = new Set<string>();
    schoolClasses.forEach((c) => {
      if (c?.name) names.add(String(c.name).trim());
    });
    students.forEach((s) => {
      if (s?.kelas) names.add(String(s.kelas).trim());
    });
    return ['Semua', ...Array.from(names).filter(Boolean).sort()];
  }, [schoolClasses, students]);

  // Map reports by studentId for active Academic Year + Semester
  const reportByStudentId = useMemo(() => {
    const map = new Map<string, RDMReport>();
    reports.forEach((r) => {
      if (r.academicYear === academicYear && r.semester === semester) {
        map.set(r.studentId, r);
      }
    });
    return map;
  }, [reports, academicYear, semester]);

  // Filtered students list
  const filteredRows = useMemo(() => {
    const searchLower = searchQuery.trim().toLowerCase();
    const activeStudents = students.filter((s) => {
      const isRoleStudent = !s.role || s.role === 'siswa' || s.role === 'student';
      const st = (s.status || 'Aktif').toString().trim().toLowerCase();
      return isRoleStudent && (st === 'aktif' || st === 'active');
    });

    return activeStudents
      .map((student) => {
        const report = reportByStudentId.get(student.id) || null;
        const hasRdmData = Boolean(report && (report.hasPdf || report.hasManualGrades));
        return { student, report, hasRdmData };
      })
      .filter(({ student, hasRdmData }) => {
        if (selectedClass !== 'Semua') {
          const sCls = String(student.kelas || '').trim().toLowerCase();
          const fCls = selectedClass.trim().toLowerCase();
          if (sCls !== fCls && !sCls.includes(fCls) && !fCls.includes(sCls)) {
            return false;
          }
        }
        if (searchLower) {
          const matchName = String(student.name || '').toLowerCase().includes(searchLower);
          const matchNisn = String(student.nisn || student.nis || '').toLowerCase().includes(searchLower);
          if (!matchName && !matchNisn) return false;
        }
        if (statusFilter === 'sudah' && !hasRdmData) return false;
        if (statusFilter === 'belum' && hasRdmData) return false;
        return true;
      })
      .sort((a, b) => String(a.student.name || '').localeCompare(String(b.student.name || '')));
  }, [students, reportByStudentId, selectedClass, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const baseStudents = filteredRows;
    const total = baseStudents.length;
    const ready = baseStudents.filter((r) => r.hasRdmData).length;
    const withPdf = baseStudents.filter((r) => r.report?.hasPdf).length;
    const pending = total - ready;
    return { total, ready, withPdf, pending };
  }, [filteredRows]);

  const openEditor = (student: any) => {
    const existing = reportByStudentId.get(student.id);
    setEditingStudent(student);
    setModalError(null);
    setPendingPdfFile(null);
    setRemoveExistingPdf(false);
    setUploadProgress(0);

    if (existing) {
      setFormElements(
        Array.isArray(existing.elements) && existing.elements.length > 0
          ? existing.elements.map((el, idx) => ({ ...el, id: el.id || `el_${idx}` }))
          : RDM_DEFAULT_ELEMENTS.map((el, idx) => ({ ...el, id: `el_${idx}` }))
      );
      setFormSakit(Number(existing.attendanceSummary?.sakit || 0));
      setFormIzin(Number(existing.attendanceSummary?.izin || 0));
      setFormAlpha(Number(existing.attendanceSummary?.alpha || 0));
      setFormTeacherNote(existing.teacherNote || '');
      setFormExtracurricular(existing.extracurricular || '');
      setFormDecision(
        existing.decision ||
          (semester === 'Genap' ? RDM_DECISION_OPTIONS_GENAP[0] : RDM_DECISION_OPTIONS_GANJIL[0])
      );
      setFormReportDate(
        existing.reportDate ||
          new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
      );
      setFormWaliName(existing.waliKelasName || currentUserName || 'Wali Kelas');
      setFormWaliNip(existing.waliKelasNip || currentUserNip || '');
      setFormPrincipalName(existing.principalName || schoolSettings?.principalName || 'Kepala Madrasah');
      setFormPrincipalNip(existing.principalNip || schoolSettings?.principalNip || '');
      setExistingPdfMeta({
        hasPdf: Boolean(existing.hasPdf),
        fileName: existing.pdfFileName || null,
        fileSize: Number(existing.pdfFileSize || 0),
        chunkCount: Number(existing.pdfChunkCount || 0)
      });
    } else {
      setFormElements(RDM_DEFAULT_ELEMENTS.map((el, idx) => ({ ...el, id: `el_${idx}` })));
      setFormSakit(0);
      setFormIzin(0);
      setFormAlpha(0);
      setFormTeacherNote('');
      setFormExtracurricular('');
      setFormDecision(semester === 'Genap' ? RDM_DECISION_OPTIONS_GENAP[0] : RDM_DECISION_OPTIONS_GANJIL[0]);
      setFormReportDate(
        new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
      );
      const classObj = schoolClasses.find(
        (c) => String(c.name || '').trim().toLowerCase() === String(student.kelas || '').trim().toLowerCase()
      );
      setFormWaliName(classObj?.waliKelas || currentUserName || 'Wali Kelas');
      setFormWaliNip(currentUserNip || '');
      setFormPrincipalName(schoolSettings?.principalName || 'Kepala Madrasah');
      setFormPrincipalNip(schoolSettings?.principalNip || '');
      setExistingPdfMeta({ hasPdf: false, fileName: null, fileSize: 0, chunkCount: 0 });
    }
  };

  const handleSelectPdfFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setModalError('File harus berformat PDF (.pdf) hasil unduhan dari aplikasi RDM Kemenag.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setModalError(`Ukuran PDF maksimal 6 MB. File yang dipilih berukuran ${formatFileSize(file.size)}.`);
      return;
    }
    setModalError(null);
    setPendingPdfFile(file);
    setRemoveExistingPdf(false);
  };

  const handleSaveRdm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;

    const cleanElements = formElements
      .map((el) => ({
        ...el,
        aspect: el.aspect.trim(),
        description: el.description.trim()
      }))
      .filter((el) => el.aspect.length > 0);

    const hasGrades = hasPopulatedManualGrades(cleanElements, formTeacherNote);
    const willHavePdf = Boolean(pendingPdfFile) || (existingPdfMeta.hasPdf && !removeExistingPdf);

    if (!hasGrades && !willHavePdf) {
      setModalError('Mohon unggah file PDF RDM atau isi minimal satu capaian nilai / catatan wali kelas.');
      return;
    }

    setIsSaving(true);
    setModalError(null);
    setUploadProgress(0);

    try {
      const reportId = buildRdmReportId(editingStudent.id, academicYear, semester);
      const existing = reportByStudentId.get(editingStudent.id);

      let hasPdf = existingPdfMeta.hasPdf && !removeExistingPdf;
      let pdfFileName: string | null = hasPdf ? existingPdfMeta.fileName : null;
      let pdfFileSize = hasPdf ? existingPdfMeta.fileSize : 0;
      let pdfChunkCount = hasPdf ? existingPdfMeta.chunkCount : 0;

      if (removeExistingPdf && !pendingPdfFile) {
        await deleteRdmPdfChunks(reportId);
        hasPdf = false;
        pdfFileName = null;
        pdfFileSize = 0;
        pdfChunkCount = 0;
      }

      if (pendingPdfFile) {
        const base64 = await readPdfFileAsBase64(pendingPdfFile);
        pdfChunkCount = await uploadRdmPdfChunks(
          reportId,
          editingStudent.id,
          base64,
          (pct) => setUploadProgress(pct)
        );
        hasPdf = true;
        pdfFileName = pendingPdfFile.name;
        pdfFileSize = pendingPdfFile.size;
      }

      const payload: Omit<RDMReport, 'id'> = {
        studentId: editingStudent.id,
        studentEmail: editingStudent.email || '',
        studentName: editingStudent.name || 'Siswa',
        nisn: editingStudent.nisn || '',
        nis: editingStudent.nis || '',
        kelas: editingStudent.kelas || '',
        academicYear,
        semester,
        elements: cleanElements,
        attendanceSummary: {
          sakit: Math.max(0, Number(formSakit) || 0),
          izin: Math.max(0, Number(formIzin) || 0),
          alpha: Math.max(0, Number(formAlpha) || 0)
        },
        teacherNote: formTeacherNote.trim(),
        extracurricular: formExtracurricular.trim(),
        decision: formDecision.trim(),
        reportDate: formReportDate.trim(),
        waliKelasName: formWaliName.trim(),
        waliKelasNip: formWaliNip.trim(),
        principalName: formPrincipalName.trim(),
        principalNip: formPrincipalNip.trim(),
        hasPdf,
        pdfFileName,
        pdfFileSize,
        pdfChunkCount,
        hasManualGrades: hasGrades,
        updatedBy: currentUserId,
        updatedByName: currentUserName,
        updatedByRole: role,
        createdAt: existing?.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await setDoc(doc(db, 'rdm_reports', reportId), payload, { merge: true });

      setEditingStudent(null);
      showBanner('success', `Hasil RDM ${editingStudent.name} (${semester} ${academicYear}) berhasil disimpan.`);
    } catch (err: any) {
      console.error('Error saving RDM:', err);
      setModalError(err?.message || 'Gagal menyimpan data RDM. Silakan coba lagi.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDeleteRdm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteRdmPdfChunks(deleteTarget.id);
      await deleteDoc(doc(db, 'rdm_reports', deleteTarget.id));
      showBanner('success', `Data RDM milik ${deleteTarget.studentName} berhasil dihapus.`);
      setDeleteTarget(null);
    } catch (err: any) {
      console.error('Error deleting RDM:', err);
      showBanner('error', err?.message || 'Gagal menghapus data RDM.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDownloadExcelTemplate = () => {
    const rows = filteredRows.map(({ student, report }) => {
      const elMap = new Map<string, RDMElement>();
      (report?.elements || []).forEach((el) => {
        elMap.set(el.aspect.toLowerCase(), el);
      });
      const findEl = (keyword: string) => {
        for (const [k, v] of elMap.entries()) {
          if (k.includes(keyword)) return v;
        }
        return undefined;
      };

      const agama = findEl('agama');
      const jati = findEl('jati diri');
      const literasi = findEl('literasi');
      const p5 = findEl('p5') || findEl('pancasila');
      const mulok = findEl('mulok') || findEl('tahfidz');

      return {
        NISN: student.nisn || student.nis || '',
        'Nama Siswa': student.name || '',
        Kelas: student.kelas || '',
        'Agama & Budi Pekerti (Predikat)': agama?.predicate || 'BSH',
        'Agama & Budi Pekerti (Deskripsi)': agama?.description || '',
        'Jati Diri (Predikat)': jati?.predicate || 'BSH',
        'Jati Diri (Deskripsi)': jati?.description || '',
        'Literasi & STEAM (Predikat)': literasi?.predicate || 'BSH',
        'Literasi & STEAM (Deskripsi)': literasi?.description || '',
        'P5RA (Predikat)': p5?.predicate || 'BSH',
        'P5RA (Deskripsi)': p5?.description || '',
        'Tahfidz / Mulok (Predikat)': mulok?.predicate || 'BSH',
        'Tahfidz / Mulok (Deskripsi)': mulok?.description || '',
        Sakit: report?.attendanceSummary?.sakit ?? 0,
        Izin: report?.attendanceSummary?.izin ?? 0,
        'Tanpa Keterangan': report?.attendanceSummary?.alpha ?? 0,
        'Catatan Wali Kelas': report?.teacherNote || '',
        'Keputusan Semester':
          report?.decision ||
          (semester === 'Genap' ? RDM_DECISION_OPTIONS_GENAP[0] : RDM_DECISION_OPTIONS_GANJIL[0])
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(
      rows.length > 0
        ? rows
        : [
            {
              NISN: '0012345678',
              'Nama Siswa': 'Contoh Siswa',
              Kelas: selectedClass !== 'Semua' ? selectedClass : 'UTSMAN BIN AFFAN',
              'Agama & Budi Pekerti (Predikat)': 'BSB',
              'Agama & Budi Pekerti (Deskripsi)': 'Ananda mampu membaca doa harian dan bersikap santun.',
              'Jati Diri (Predikat)': 'BSH',
              'Jati Diri (Deskripsi)': 'Ananda mandiri dan percaya diri saat berkegiatan.',
              'Literasi & STEAM (Predikat)': 'BSH',
              'Literasi & STEAM (Deskripsi)': 'Ananda mengenal huruf hijaiyah, abjad, dan berhitung dasar.',
              'P5RA (Predikat)': 'BSH',
              'P5RA (Deskripsi)': 'Aktif bekerja sama dalam projek tema sekolah.',
              'Tahfidz / Mulok (Predikat)': 'BSB',
              'Tahfidz / Mulok (Deskripsi)': 'Hafal QS An-Nas sampai Al-Lahab dengan lancar.',
              Sakit: 0,
              Izin: 0,
              'Tanpa Keterangan': 0,
              'Catatan Wali Kelas': 'Pertahankan semangat belajarnya.',
              'Keputusan Semester':
                semester === 'Genap' ? RDM_DECISION_OPTIONS_GENAP[0] : RDM_DECISION_OPTIONS_GANJIL[0]
            }
          ]
    );
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Input_RDM');
    XLSX.writeFile(workbook, `Template_RDM_${semester}_${academicYear.replace('/', '-')}.xlsx`);
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsImportingExcel(true);
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, any>>(firstSheet);

      if (rows.length === 0) {
        showBanner('error', 'File Excel kosong atau tidak memiliki baris data.');
        return;
      }

      let importedCount = 0;
      let skippedCount = 0;

      for (const row of rows) {
        const rowNisn = String(row['NISN'] || row['nisn'] || '').trim();
        const rowName = String(row['Nama Siswa'] || row['Nama'] || row['nama'] || '').trim();

        const matchedStudent = students.find((s) => {
          if (rowNisn && (String(s.nisn || '').trim() === rowNisn || String(s.nis || '').trim() === rowNisn)) {
            return true;
          }
          if (rowName && String(s.name || '').trim().toLowerCase() === rowName.toLowerCase()) {
            return true;
          }
          return false;
        });

        if (!matchedStudent) {
          skippedCount++;
          continue;
        }

        const elements: RDMElement[] = [
          {
            id: 'el_0',
            aspect: 'Nilai Agama dan Budi Pekerti',
            predicate: String(row['Agama & Budi Pekerti (Predikat)'] || 'BSH').trim(),
            score: '',
            description: String(row['Agama & Budi Pekerti (Deskripsi)'] || '').trim()
          },
          {
            id: 'el_1',
            aspect: 'Jati Diri',
            predicate: String(row['Jati Diri (Predikat)'] || 'BSH').trim(),
            score: '',
            description: String(row['Jati Diri (Deskripsi)'] || '').trim()
          },
          {
            id: 'el_2',
            aspect: 'Dasar-Dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni',
            predicate: String(row['Literasi & STEAM (Predikat)'] || 'BSH').trim(),
            score: '',
            description: String(row['Literasi & STEAM (Deskripsi)'] || '').trim()
          },
          {
            id: 'el_3',
            aspect: 'Projek Penguatan Profil Pelajar Pancasila & Rahmatan Lil Alamin (P5RA)',
            predicate: String(row['P5RA (Predikat)'] || 'BSH').trim(),
            score: '',
            description: String(row['P5RA (Deskripsi)'] || '').trim()
          },
          {
            id: 'el_4',
            aspect: 'Muatan Lokal / Tahfidz & Keagamaan Madrasah',
            predicate: String(row['Tahfidz / Mulok (Predikat)'] || 'BSH').trim(),
            score: '',
            description: String(row['Tahfidz / Mulok (Deskripsi)'] || '').trim()
          }
        ];

        const teacherNote = String(row['Catatan Wali Kelas'] || '').trim();
        const decision = String(row['Keputusan Semester'] || '').trim();
        const sakit = Math.max(0, Number(row['Sakit'] || 0) || 0);
        const izin = Math.max(0, Number(row['Izin'] || 0) || 0);
        const alpha = Math.max(0, Number(row['Tanpa Keterangan'] || row['Alpa'] || 0) || 0);

        const reportId = buildRdmReportId(matchedStudent.id, academicYear, semester);
        const existing = reportByStudentId.get(matchedStudent.id);
        const classObj = schoolClasses.find(
          (c) => String(c.name || '').trim().toLowerCase() === String(matchedStudent.kelas || '').trim().toLowerCase()
        );

        await setDoc(
          doc(db, 'rdm_reports', reportId),
          {
            studentId: matchedStudent.id,
            studentEmail: matchedStudent.email || '',
            studentName: matchedStudent.name || rowName,
            nisn: matchedStudent.nisn || rowNisn,
            nis: matchedStudent.nis || '',
            kelas: matchedStudent.kelas || '',
            academicYear,
            semester,
            elements,
            attendanceSummary: { sakit, izin, alpha },
            teacherNote,
            decision:
              decision ||
              existing?.decision ||
              (semester === 'Genap' ? RDM_DECISION_OPTIONS_GENAP[0] : RDM_DECISION_OPTIONS_GANJIL[0]),
            reportDate:
              existing?.reportDate ||
              new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
            waliKelasName: existing?.waliKelasName || classObj?.waliKelas || currentUserName || 'Wali Kelas',
            waliKelasNip: existing?.waliKelasNip || currentUserNip || '',
            principalName: existing?.principalName || schoolSettings?.principalName || 'Kepala Madrasah',
            principalNip: existing?.principalNip || schoolSettings?.principalNip || '',
            hasManualGrades: hasPopulatedManualGrades(elements, teacherNote),
            hasPdf: Boolean(existing?.hasPdf),
            pdfFileName: existing?.pdfFileName || null,
            pdfFileSize: existing?.pdfFileSize || 0,
            pdfChunkCount: existing?.pdfChunkCount || 0,
            updatedBy: currentUserId,
            updatedByName: currentUserName,
            updatedByRole: role,
            createdAt: existing?.createdAt || serverTimestamp(),
            updatedAt: serverTimestamp()
          },
          { merge: true }
        );
        importedCount++;
      }

      showBanner(
        'success',
        `Impor Excel RDM selesai: ${importedCount} siswa berhasil diperbarui${skippedCount > 0 ? `, ${skippedCount} baris tidak cocok dengan data siswa.` : '.'}`
      );
    } catch (err: any) {
      console.error('Excel import RDM error:', err);
      showBanner('error', err?.message || 'Gagal membaca file Excel RDM.');
    } finally {
      setIsImportingExcel(false);
      if (excelInputRef.current) excelInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Header Card */}
      <div className="skeuo-card-raised p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="text-xs font-bold text-[#16834B] flex items-center gap-2">
            <BookOpen size={15} />
            <span>Rapot Digital Madrasah · Kemenag RI</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-[#24352B] tracking-tight">
            Input & Kelola Rapot RDM
          </h2>
          <p className="text-xs sm:text-sm text-[#718078] font-medium max-w-2xl">
            Unggah file PDF resmi dari aplikasi RDM Kemenag atau input rincian nilai RDM per Tahun Ajaran dan Semester agar siswa dapat mencetak langsung di Portal Siswa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <input
            ref={excelInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleImportExcel}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleDownloadExcelTemplate}
            className="btn-skeuo-secondary px-4 py-2.5 text-xs flex items-center gap-2"
          >
            <Download size={15} />
            <span>Template Excel RDM</span>
          </button>
          <button
            type="button"
            onClick={() => excelInputRef.current?.click()}
            disabled={isImportingExcel}
            className="btn-skeuo-primary px-4 py-2.5 text-xs flex items-center gap-2 disabled:opacity-60"
          >
            {isImportingExcel ? <Loader2 size={15} className="animate-spin" /> : <FileSpreadsheet size={15} />}
            <span>{isImportingExcel ? 'Mengimpor...' : 'Impor Nilai Excel'}</span>
          </button>
        </div>
      </div>

      {/* Inline Notification Banner */}
      {bannerMsg && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-bold ${
            bannerMsg.type === 'success'
              ? 'bg-[#E8F4EC] border-[#16834B]/30 text-[#105C38]'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {bannerMsg.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
            <span>{bannerMsg.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="p-1 hover:bg-black/5 rounded-lg cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="skeuo-card-raised p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
        <div className="lg:col-span-2 space-y-1.5">
          <label className="text-[11px] font-bold text-[#718078] block">Tahun Ajaran</label>
          <select
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            className="input-skeuo py-2.5 px-3 text-xs font-bold"
          >
            {academicYearOptions.map((yr) => (
              <option key={yr} value={yr}>{yr}</option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3 space-y-1.5">
          <label className="text-[11px] font-bold text-[#718078] block">Semester RDM</label>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F1F5F1] rounded-xl border border-[#DFE8E0]">
            {(['Ganjil', 'Genap'] as RDMSemester[]).map((sem) => (
              <button
                key={sem}
                type="button"
                onClick={() => setSemester(sem)}
                className={`py-2 px-3 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  semester === sem
                    ? 'bg-[#16834B] text-white shadow-sm'
                    : 'text-[#718078] hover:text-[#24352B]'
                }`}
              >
                Semester {sem}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 space-y-1.5">
          <label className="text-[11px] font-bold text-[#718078] block">Kelas / Rombel</label>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="input-skeuo py-2.5 px-3 text-xs font-bold"
          >
            {classOptions.map((cls) => (
              <option key={cls} value={cls}>
                {cls === 'Semua' ? 'Semua Kelas' : cls}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2 space-y-1.5">
          <label className="text-[11px] font-bold text-[#718078] block">Status Input</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="input-skeuo py-2.5 px-3 text-xs font-bold"
          >
            <option value="semua">Semua Siswa</option>
            <option value="sudah">Sudah Diinput</option>
            <option value="belum">Belum Diinput</option>
          </select>
        </div>

        <div className="lg:col-span-2 space-y-1.5">
          <label className="text-[11px] font-bold text-[#718078] block">Cari Siswa</label>
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#718078]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Nama atau NISN..."
              className="input-skeuo py-2.5 pl-9 pr-3 text-xs font-semibold"
            />
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="skeuo-card-raised p-4 sm:p-5">
          <p className="text-[11px] font-bold text-[#718078]">Total Siswa</p>
          <p className="text-2xl sm:text-3xl font-black text-[#24352B] tabular-nums mt-1">{stats.total}</p>
          <p className="text-[11px] text-[#718078] mt-1">
            {selectedClass === 'Semua' ? 'Seluruh kelas aktif' : selectedClass}
          </p>
        </div>
        <div className="skeuo-card-raised p-4 sm:p-5">
          <p className="text-[11px] font-bold text-[#718078]">RDM Siap Cetak</p>
          <p className="text-2xl sm:text-3xl font-black text-[#16834B] tabular-nums mt-1">{stats.ready}</p>
          <p className="text-[11px] text-[#16834B] font-semibold mt-1">
            TA {academicYear} · {semester}
          </p>
        </div>
        <div className="skeuo-card-raised p-4 sm:p-5">
          <p className="text-[11px] font-bold text-[#718078]">PDF Asli Kemenag</p>
          <p className="text-2xl sm:text-3xl font-black text-[#24352B] tabular-nums mt-1">{stats.withPdf}</p>
          <p className="text-[11px] text-[#718078] mt-1">File PDF terlampir</p>
        </div>
        <div className="skeuo-card-raised p-4 sm:p-5">
          <p className="text-[11px] font-bold text-[#718078]">Belum Diinput</p>
          <p className="text-2xl sm:text-3xl font-black text-amber-600 tabular-nums mt-1">{stats.pending}</p>
          <p className="text-[11px] text-[#718078] mt-1">Menunggu input/upload</p>
        </div>
      </div>

      {/* Data Table (Desktop) & Cards (Mobile) */}
      <div className="skeuo-card-raised overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DFE8E0] flex flex-wrap items-center justify-between gap-2 bg-[#F8FBF9]">
          <h3 className="text-sm sm:text-base font-black text-[#24352B]">
            Daftar Rapot RDM · Semester {semester} ({academicYear})
          </h3>
          <span className="text-xs font-bold text-[#718078] tabular-nums">
            {filteredRows.length} siswa ditampilkan
          </span>
        </div>

        {loadingReports ? (
          <div className="p-16 flex flex-col items-center justify-center gap-3 text-[#718078]">
            <Loader2 size={28} className="animate-spin text-[#16834B]" />
            <p className="text-xs font-bold">Memuat data RDM siswa...</p>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-14 text-center space-y-2">
            <FileText size={38} className="mx-auto text-slate-300" />
            <p className="text-sm font-black text-[#24352B]">Tidak ada siswa ditemukan</p>
            <p className="text-xs text-[#718078]">Coba ubah filter kelas atau kata kunci pencarian.</p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F1F5F1] border-b border-[#DFE8E0] text-[11px] font-extrabold text-[#718078] uppercase tracking-wider">
                    <th className="px-6 py-3.5 w-14">No</th>
                    <th className="px-4 py-3.5">Nama Siswa & NISN</th>
                    <th className="px-4 py-3.5">Kelas</th>
                    <th className="px-4 py-3.5">Kelengkapan RDM</th>
                    <th className="px-4 py-3.5">Pembaruan Terakhir</th>
                    <th className="px-6 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFE8E0] text-sm">
                  {filteredRows.map(({ student, report, hasRdmData }, idx) => (
                    <tr key={student.id} className="hover:bg-[#F8FBF9] transition-colors">
                      <td className="px-6 py-4 text-xs font-bold text-[#718078] tabular-nums">{idx + 1}</td>
                      <td className="px-4 py-4">
                        <div className="font-bold text-[#24352B]">{student.name}</div>
                        <div className="text-xs text-[#718078] tabular-nums">
                          NISN: {student.nisn || student.nis || '-'}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs font-bold text-[#24352B]">
                        {student.kelas || '-'}
                      </td>
                      <td className="px-4 py-4">
                        {hasRdmData && report ? (
                          <div className="space-y-0.5 text-xs">
                            <div className="font-bold text-[#16834B] flex items-center gap-1.5">
                              <CheckCircle size={14} />
                              <span>Tersedia untuk Siswa</span>
                            </div>
                            <div className="text-[#718078]">
                              {report.hasPdf ? `PDF: ${report.pdfFileName || 'Terlampir'}` : 'Tanpa PDF'}
                              {' · '}
                              {report.hasManualGrades ? 'Nilai RDM terisi' : 'Hanya PDF'}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs font-semibold text-amber-700">Belum diinput</span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs text-[#718078]">
                        {report ? (
                          <div>
                            <div className="font-semibold text-[#24352B]">{report.updatedByName || 'Admin/Guru'}</div>
                            <div>
                              {report.updatedAt?.toDate
                                ? report.updatedAt.toDate().toLocaleDateString('id-ID', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric'
                                  })
                                : report.reportDate || '-'}
                            </div>
                          </div>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditor(student)}
                            className="btn-skeuo-primary px-3 py-1.5 text-xs flex items-center gap-1.5"
                          >
                            {hasRdmData ? <Edit size={13} /> : <Plus size={13} />}
                            <span>{hasRdmData ? 'Edit RDM' : 'Input RDM'}</span>
                          </button>

                          {report?.hasPdf && (
                            <button
                              type="button"
                              onClick={() => setPreviewState({ open: true, report, mode: 'pdf' })}
                              className="btn-skeuo-secondary px-3 py-1.5 text-xs flex items-center gap-1.5"
                              title="Pratinjau / Cetak PDF RDM Kemenag"
                            >
                              <Printer size={13} />
                              <span>PDF</span>
                            </button>
                          )}

                          {report?.hasManualGrades && (
                            <button
                              type="button"
                              onClick={() => setPreviewState({ open: true, report, mode: 'html' })}
                              className="btn-skeuo-secondary px-3 py-1.5 text-xs flex items-center gap-1.5"
                              title="Cetak Format RDM Portal"
                            >
                              <Printer size={13} />
                              <span>Cetak</span>
                            </button>
                          )}

                          {report && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(report)}
                              className="p-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                              title="Hapus Data RDM"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile List */}
            <div className="md:hidden divide-y divide-[#DFE8E0]">
              {filteredRows.map(({ student, report, hasRdmData }) => (
                <div key={student.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-black text-sm text-[#24352B]">{student.name}</p>
                      <p className="text-xs text-[#718078] tabular-nums">
                        {student.kelas || '-'} · NISN: {student.nisn || student.nis || '-'}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold ${
                        hasRdmData ? 'text-[#16834B]' : 'text-amber-700'
                      }`}
                    >
                      {hasRdmData ? 'Tersedia' : 'Belum Input'}
                    </span>
                  </div>

                  {report && (
                    <p className="text-xs text-[#718078]">
                      {report.hasPdf ? `PDF: ${report.pdfFileName}` : 'Tanpa PDF'} ·{' '}
                      {report.hasManualGrades ? 'Nilai RDM terisi' : 'Hanya PDF'}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditor(student)}
                      className="btn-skeuo-primary px-3.5 py-2 text-xs flex items-center gap-1.5 flex-1 justify-center"
                    >
                      {hasRdmData ? <Edit size={13} /> : <Plus size={13} />}
                      <span>{hasRdmData ? 'Edit RDM' : 'Input RDM'}</span>
                    </button>

                    {report?.hasPdf && (
                      <button
                        type="button"
                        onClick={() => setPreviewState({ open: true, report, mode: 'pdf' })}
                        className="btn-skeuo-secondary px-3 py-2 text-xs flex items-center gap-1.5"
                      >
                        <Printer size={13} />
                        <span>PDF</span>
                      </button>
                    )}

                    {report?.hasManualGrades && (
                      <button
                        type="button"
                        onClick={() => setPreviewState({ open: true, report, mode: 'html' })}
                        className="btn-skeuo-secondary px-3 py-2 text-xs flex items-center gap-1.5"
                      >
                        <Printer size={13} />
                        <span>Cetak</span>
                      </button>
                    )}

                    {report && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(report)}
                        className="p-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Editor Modal */}
      {editingStudent && (
        <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs z-[230] flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white w-full max-w-4xl max-h-[92vh] rounded-3xl shadow-2xl border border-[#DFE8E0] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#F8FBF9] border-b border-[#DFE8E0] flex items-center justify-between gap-3 shrink-0">
              <div>
                <h3 className="text-base sm:text-lg font-black text-[#24352B]">
                  Input Rapot Digital Madrasah (RDM)
                </h3>
                <p className="text-xs text-[#718078] font-medium">
                  {editingStudent.name} · {editingStudent.kelas || '-'} · Semester {semester} · TA {academicYear}
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isSaving && setEditingStudent(null)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSaveRdm} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 custom-scrollbar">
              {modalError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              {/* Section 1: Upload Official RDM Kemenag PDF */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#F8FBF9] border border-[#DFE8E0] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-[#24352B] flex items-center gap-2">
                      <Upload size={16} className="text-[#16834B]" />
                      <span>1. Lampiran PDF Asli RDM Kemenag (Opsional)</span>
                    </h4>
                    <p className="text-xs text-[#718078] mt-0.5">
                      Unggah file PDF rapot langsung dari aplikasi RDM Kemenag (maksimal 6 MB).
                    </p>
                  </div>
                  <input
                    ref={pdfFileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleSelectPdfFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => pdfFileInputRef.current?.click()}
                    className="btn-skeuo-secondary px-4 py-2 text-xs flex items-center gap-1.5 self-start sm:self-auto"
                  >
                    <Upload size={14} />
                    <span>{pendingPdfFile || existingPdfMeta.hasPdf ? 'Ganti File PDF' : 'Pilih File PDF'}</span>
                  </button>
                </div>

                {pendingPdfFile && (
                  <div className="p-3 rounded-xl bg-[#E8F4EC] border border-[#16834B]/30 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText size={18} className="text-[#16834B] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#105C38] truncate">{pendingPdfFile.name}</p>
                        <p className="text-[11px] text-[#16834B] tabular-nums">
                          Siap diunggah · {formatFileSize(pendingPdfFile.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPendingPdfFile(null);
                        if (pdfFileInputRef.current) pdfFileInputRef.current.value = '';
                      }}
                      className="text-xs font-bold text-rose-600 hover:underline cursor-pointer shrink-0"
                    >
                      Batal Pilih
                    </button>
                  </div>
                )}

                {!pendingPdfFile && existingPdfMeta.hasPdf && !removeExistingPdf && (
                  <div className="p-3 rounded-xl bg-white border border-[#DFE8E0] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText size={18} className="text-[#16834B] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#24352B] truncate">
                          {existingPdfMeta.fileName || 'RDM_Kemenag.pdf'}
                        </p>
                        <p className="text-[11px] text-[#718078] tabular-nums">
                          PDF Tersimpan · {formatFileSize(existingPdfMeta.fileSize)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRemoveExistingPdf(true)}
                      className="text-xs font-bold text-rose-600 hover:underline cursor-pointer shrink-0"
                    >
                      Hapus PDF
                    </button>
                  </div>
                )}

                {removeExistingPdf && (
                  <p className="text-xs font-semibold text-rose-600">
                    Lampiran PDF sebelumnya akan dihapus saat Anda klik Simpan.
                  </p>
                )}

                {isSaving && pendingPdfFile && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-bold text-[#16834B] tabular-nums">
                      <span>Mengunggah dokumen PDF RDM...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#16834B] transition-all"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Section 2: Manual RDM Capaian & Values */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-[#24352B]">
                      2. Input Nilai & Deskripsi Capaian RDM (Opsional jika sudah unggah PDF)
                    </h4>
                    <p className="text-xs text-[#718078]">
                      Data di bawah akan dicetak pada format Rapot RDM portal untuk siswa.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setFormElements((prev) => [
                        ...prev,
                        {
                          id: `el_${Date.now()}`,
                          aspect: '',
                          predicate: 'BSH',
                          score: '',
                          description: ''
                        }
                      ])
                    }
                    className="btn-skeuo-secondary px-3 py-1.5 text-xs flex items-center gap-1"
                  >
                    <Plus size={13} />
                    <span>Tambah Aspek / Mapel</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {formElements.map((el, index) => (
                    <div
                      key={el.id}
                      className="p-4 rounded-2xl border border-[#DFE8E0] bg-white space-y-3"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                        <div className="md:col-span-6 space-y-1">
                          <label className="text-[11px] font-bold text-[#718078]">
                            Aspek / Elemen Capaian #{index + 1}
                          </label>
                          <input
                            type="text"
                            value={el.aspect}
                            onChange={(e) =>
                              setFormElements((prev) =>
                                prev.map((item, i) => (i === index ? { ...item, aspect: e.target.value } : item))
                              )
                            }
                            placeholder="Contoh: Nilai Agama dan Budi Pekerti"
                            className="input-skeuo py-2 px-3 text-xs font-bold"
                          />
                        </div>

                        <div className="md:col-span-3 space-y-1">
                          <label className="text-[11px] font-bold text-[#718078]">Predikat</label>
                          <select
                            value={el.predicate}
                            onChange={(e) =>
                              setFormElements((prev) =>
                                prev.map((item, i) => (i === index ? { ...item, predicate: e.target.value } : item))
                              )
                            }
                            className="input-skeuo py-2 px-3 text-xs font-bold"
                          >
                            {RDM_PREDICATE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-2 space-y-1">
                          <label className="text-[11px] font-bold text-[#718078]">Skor (Opsional)</label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={el.score ?? ''}
                            onChange={(e) =>
                              setFormElements((prev) =>
                                prev.map((item, i) =>
                                  i === index
                                    ? { ...item, score: e.target.value === '' ? '' : Number(e.target.value) }
                                    : item
                                )
                              )
                            }
                            placeholder="0-100"
                            className="input-skeuo py-2 px-3 text-xs font-bold tabular-nums"
                          />
                        </div>

                        <div className="md:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              setFormElements((prev) => prev.filter((_, i) => i !== index))
                            }
                            disabled={formElements.length <= 1}
                            className="p-2 rounded-xl border border-rose-200 text-rose-500 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                            title="Hapus Baris"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#718078]">
                          Deskripsi Capaian Pembelajaran (RDM)
                        </label>
                        <textarea
                          rows={2}
                          value={el.description}
                          onChange={(e) =>
                            setFormElements((prev) =>
                              prev.map((item, i) => (i === index ? { ...item, description: e.target.value } : item))
                            )
                          }
                          placeholder="Tuliskan deskripsi capaian ananda sesuai RDM Kemenag..."
                          className="input-skeuo py-2 px-3 text-xs font-medium resize-y"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 3: Attendance, Teacher Notes & Decision */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl border border-[#DFE8E0] bg-[#F8FBF9] space-y-3">
                  <h5 className="text-xs font-black text-[#24352B]">Rekap Ketidakhadiran (Hari)</h5>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#718078]">Sakit</label>
                      <input
                        type="number"
                        min={0}
                        value={formSakit}
                        onChange={(e) => setFormSakit(Number(e.target.value) || 0)}
                        className="input-skeuo py-2 px-2.5 text-xs font-bold tabular-nums text-center"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#718078]">Izin</label>
                      <input
                        type="number"
                        min={0}
                        value={formIzin}
                        onChange={(e) => setFormIzin(Number(e.target.value) || 0)}
                        className="input-skeuo py-2 px-2.5 text-xs font-bold tabular-nums text-center"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#718078]">Alpa</label>
                      <input
                        type="number"
                        min={0}
                        value={formAlpha}
                        onChange={(e) => setFormAlpha(Number(e.target.value) || 0)}
                        className="input-skeuo py-2 px-2.5 text-xs font-bold tabular-nums text-center"
                      />
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2 space-y-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-[#718078]">Catatan Wali Kelas</label>
                    <textarea
                      rows={2}
                      value={formTeacherNote}
                      onChange={(e) => setFormTeacherNote(e.target.value)}
                      placeholder="Catatan motivasi dan perkembangan ananda..."
                      className="input-skeuo py-2 px-3 text-xs font-medium"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#718078]">Kegiatan / Ekstrakurikuler</label>
                      <input
                        type="text"
                        value={formExtracurricular}
                        onChange={(e) => setFormExtracurricular(e.target.value)}
                        placeholder="Contoh: Tahfidz, Mewarnai (Baik)"
                        className="input-skeuo py-2 px-3 text-xs font-medium"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#718078]">Keputusan Semester</label>
                      <select
                        value={formDecision}
                        onChange={(e) => setFormDecision(e.target.value)}
                        className="input-skeuo py-2 px-3 text-xs font-bold"
                      >
                        {(semester === 'Genap' ? RDM_DECISION_OPTIONS_GENAP : RDM_DECISION_OPTIONS_GANJIL).map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 4: Signatures */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 rounded-2xl border border-[#DFE8E0] bg-white">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#718078]">Tanggal Rapot</label>
                  <input
                    type="text"
                    value={formReportDate}
                    onChange={(e) => setFormReportDate(e.target.value)}
                    placeholder="20 Desember 2025"
                    className="input-skeuo py-2 px-3 text-xs font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#718078]">Nama Wali Kelas</label>
                  <input
                    type="text"
                    value={formWaliName}
                    onChange={(e) => setFormWaliName(e.target.value)}
                    className="input-skeuo py-2 px-3 text-xs font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#718078]">NIP/NUPTK Wali</label>
                  <input
                    type="text"
                    value={formWaliNip}
                    onChange={(e) => setFormWaliNip(e.target.value)}
                    placeholder="-"
                    className="input-skeuo py-2 px-3 text-xs font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#718078]">Nama Kepala RA</label>
                  <input
                    type="text"
                    value={formPrincipalName}
                    onChange={(e) => setFormPrincipalName(e.target.value)}
                    className="input-skeuo py-2 px-3 text-xs font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#718078]">NIP/NUPTK Kepala</label>
                  <input
                    type="text"
                    value={formPrincipalNip}
                    onChange={(e) => setFormPrincipalNip(e.target.value)}
                    placeholder="-"
                    className="input-skeuo py-2 px-3 text-xs font-semibold"
                  />
                </div>
              </div>

              {/* Footer Actions */}
              <div className="pt-2 flex flex-wrap items-center justify-end gap-3 border-t border-[#DFE8E0]">
                <button
                  type="button"
                  onClick={() => !isSaving && setEditingStudent(null)}
                  disabled={isSaving}
                  className="btn-skeuo-secondary px-5 py-2.5 text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="btn-skeuo-primary px-6 py-2.5 text-xs flex items-center gap-2 disabled:opacity-60"
                >
                  {isSaving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                  <span>{isSaving ? 'Menyimpan...' : 'Simpan Rapot RDM'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[240] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-[#DFE8E0] space-y-4">
            <h4 className="text-base font-black text-[#24352B]">Hapus Data Rapot RDM?</h4>
            <p className="text-xs text-[#718078] leading-relaxed">
              Anda akan menghapus hasil RDM milik <strong>{deleteTarget.studentName}</strong> untuk Semester{' '}
              <strong>{deleteTarget.semester}</strong> TA <strong>{deleteTarget.academicYear}</strong> beserta lampiran PDF-nya secara permanen.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => !isDeleting && setDeleteTarget(null)}
                disabled={isDeleting}
                className="btn-skeuo-secondary px-4 py-2 text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteRdm}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isDeleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                <span>{isDeleting ? 'Menghapus...' : 'Ya, Hapus RDM'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview & Print Modal */}
      <RdmPrintPreviewModal
        isOpen={previewState.open}
        onClose={() => setPreviewState((prev) => ({ ...prev, open: false }))}
        report={previewState.report}
        mode={previewState.mode}
        schoolSettings={schoolSettings}
      />
    </div>
  );
}
