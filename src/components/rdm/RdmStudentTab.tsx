import React, { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  FileText,
  Printer,
  Download,
  Calendar,
  BookOpen,
  CheckCircle,
  Loader2,
  AlertCircle,
  Award,
  Clock
} from 'lucide-react';
import { db } from '../../lib/firebase';
import { SchoolPrintSettings } from '../../lib/printUtils';
import {
  RDMReport,
  RDMSemester,
  downloadRdmPdfFile,
  formatFileSize,
  getAcademicYearOptions
} from '../../lib/rdmUtils';
import RdmPrintPreviewModal from './RdmPrintPreviewModal';

interface RdmStudentTabProps {
  user: { uid: string; email?: string | null } | null;
  userData: any;
  schoolSettings?: SchoolPrintSettings & {
    academicYear?: string;
    principalNip?: string;
    foundationName?: string;
  };
}

export default function RdmStudentTab({
  user,
  userData,
  schoolSettings
}: RdmStudentTabProps) {
  const [reportsByUid, setReportsByUid] = useState<RDMReport[]>([]);
  const [reportsByEmail, setReportsByEmail] = useState<RDMReport[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const academicYearOptions = useMemo(
    () => getAcademicYearOptions(schoolSettings?.academicYear),
    [schoolSettings?.academicYear]
  );

  const [selectedYear, setSelectedYear] = useState<string>(
    schoolSettings?.academicYear || academicYearOptions[0] || '2025/2026'
  );
  const [selectedSemester, setSelectedSemester] = useState<RDMSemester>('Ganjil');
  const [hasManuallySwitchedPeriod, setHasManuallySwitchedPeriod] = useState<boolean>(false);

  const [downloadingPdf, setDownloadingPdf] = useState<boolean>(false);
  const [previewState, setPreviewState] = useState<{
    open: boolean;
    report: RDMReport | null;
    mode: 'pdf' | 'html';
  }>({ open: false, report: null, mode: 'html' });

  // Subscribe to student's RDM reports via UID and Email (both permitted by Firestore rules)
  useEffect(() => {
    if (!user?.uid) {
      setReportsByUid([]);
      setReportsByEmail([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    const uidQuery = query(
      collection(db, 'rdm_reports'),
      where('studentId', '==', user.uid)
    );
    const unsubUid = onSnapshot(
      uidQuery,
      (snap) => {
        setReportsByUid(snap.docs.map((d) => ({ id: d.id, ...d.data() } as RDMReport)));
        setLoading(false);
      },
      (err) => {
        console.error('Error fetching student RDM by UID:', err);
        setLoading(false);
      }
    );

    let unsubEmail: (() => void) | null = null;
    if (user.email) {
      const emailQuery = query(
        collection(db, 'rdm_reports'),
        where('studentEmail', '==', user.email)
      );
      unsubEmail = onSnapshot(
        emailQuery,
        (snap) => {
          setReportsByEmail(snap.docs.map((d) => ({ id: d.id, ...d.data() } as RDMReport)));
          setLoading(false);
        },
        (err) => {
          console.error('Error fetching student RDM by Email:', err);
          setLoading(false);
        }
      );
    } else {
      setReportsByEmail([]);
    }

    return () => {
      unsubUid();
      if (unsubEmail) unsubEmail();
    };
  }, [user?.uid, user?.email]);

  // Merge unique reports across UID & Email listeners, sorted newest first
  const allReports = useMemo(() => {
    const map = new Map<string, RDMReport>();
    [...reportsByUid, ...reportsByEmail].forEach((r) => {
      if (r && (r.hasPdf || r.hasManualGrades)) {
        map.set(r.id, r);
      }
    });
    return Array.from(map.values()).sort((a, b) => {
      const yearCmp = String(b.academicYear || '').localeCompare(String(a.academicYear || ''));
      if (yearCmp !== 0) return yearCmp;
      if (a.semester === b.semester) return 0;
      return a.semester === 'Genap' ? -1 : 1;
    });
  }, [reportsByUid, reportsByEmail]);

  const yearChoices = useMemo(() => {
    const set = new Set<string>(academicYearOptions);
    allReports.forEach((r) => {
      if (r.academicYear) set.add(r.academicYear);
    });
    return Array.from(set).sort().reverse();
  }, [academicYearOptions, allReports]);

  // Auto-select latest available period if user hasn't explicitly picked another one
  useEffect(() => {
    if (hasManuallySwitchedPeriod || allReports.length === 0) return;
    const matchCurrent = allReports.find(
      (r) => r.academicYear === selectedYear && r.semester === selectedSemester
    );
    if (!matchCurrent) {
      setSelectedYear(allReports[0].academicYear);
      setSelectedSemester(allReports[0].semester);
    }
  }, [allReports, hasManuallySwitchedPeriod, selectedYear, selectedSemester]);

  const activeReport = useMemo(() => {
    return (
      allReports.find(
        (r) => r.academicYear === selectedYear && r.semester === selectedSemester
      ) || null
    );
  }, [allReports, selectedYear, selectedSemester]);

  const handleDownloadPdf = async (report: RDMReport) => {
    setDownloadingPdf(true);
    setErrorMsg(null);
    try {
      await downloadRdmPdfFile(
        report.id,
        report.pdfFileName || `Rapot_RDM_${report.studentName}_${report.semester}_${report.academicYear}.pdf`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal mengunduh file PDF RDM.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const activeElements = useMemo(() => {
    if (!activeReport?.elements) return [];
    return activeReport.elements.filter(
      (el) =>
        el.aspect?.trim() &&
        (el.description?.trim() || el.predicate?.trim() || (el.score !== undefined && el.score !== ''))
    );
  }, [activeReport]);

  return (
    <div className="space-y-6 pb-20 text-left">
      {/* Header Banner - Khusus Cetak Rapot RDM */}
      <div className="skeuo-card-raised p-5 sm:p-7 bg-gradient-to-br from-[#16834B] via-[#137241] to-[#105C38] text-white border-[#105C38] relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#F4C542]">
              <FileText size={15} />
              <span>Rapot Digital Madrasah · Kementerian Agama RI</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Cetak Rapot RDM Resmi
            </h2>
            <p className="text-xs sm:text-sm text-emerald-50 font-medium leading-relaxed">
              {userData?.name || 'Peserta Didik'} · Kelas {userData?.kelas || '-'} · NISN/NIS: {userData?.nisn || userData?.nis || '-'}
            </p>
            <p className="text-[11px] font-bold text-emerald-100 flex items-center gap-1.5 pt-0.5">
              <CheckCircle size={13} className="text-[#F4C542] shrink-0" />
              <span>Hasil RDM yang telah diinput Guru atau Admin langsung siap dicetak &amp; diunduh.</span>
            </p>
          </div>

          {/* Primary Action Buttons */}
          {activeReport && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {activeReport.hasPdf && (
                <>
                  <button
                    type="button"
                    onClick={() => setPreviewState({ open: true, report: activeReport, mode: 'pdf' })}
                    className="px-4 py-2.5 rounded-xl bg-[#F4C542] hover:bg-[#eab832] text-[#24352B] font-black text-xs uppercase tracking-wider shadow-md flex items-center gap-2 transition-all cursor-pointer active:scale-95"
                  >
                    <Printer size={15} />
                    <span>Cetak PDF RDM</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadPdf(activeReport)}
                    disabled={downloadingPdf}
                    className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                  >
                    {downloadingPdf ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
                    <span>Unduh PDF</span>
                  </button>
                </>
              )}
              {activeReport.hasManualGrades && (
                <button
                  type="button"
                  onClick={() => setPreviewState({ open: true, report: activeReport, mode: 'html' })}
                  className={
                    activeReport.hasPdf
                      ? 'px-4 py-2.5 rounded-xl bg-white text-[#105C38] hover:bg-emerald-50 font-black text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer'
                      : 'px-5 py-2.5 rounded-xl bg-[#F4C542] hover:bg-[#eab832] text-[#24352B] font-black text-xs uppercase tracking-wider shadow-md flex items-center gap-2 transition-all cursor-pointer active:scale-95'
                  }
                >
                  <Printer size={15} />
                  <span>Cetak Rapot RDM</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Period Filter & Available Reports Switcher */}
      <div className="skeuo-card-raised p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-xl">
            <div>
              <label className="block text-[11px] font-extrabold text-[#718078] uppercase tracking-wider mb-1.5">
                Tahun Ajaran
              </label>
              <select
                value={selectedYear}
                onChange={(e) => {
                  setHasManuallySwitchedPeriod(true);
                  setSelectedYear(e.target.value);
                }}
                className="input-skeuo w-full px-3.5 py-2.5 text-sm font-bold text-[#24352B] cursor-pointer"
              >
                {yearChoices.map((yr) => (
                  <option key={yr} value={yr}>
                    TA {yr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-extrabold text-[#718078] uppercase tracking-wider mb-1.5">
                Semester
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F1F5F1] border border-[#DFE8E0]">
                {(['Ganjil', 'Genap'] as RDMSemester[]).map((sem) => {
                  const active = selectedSemester === sem;
                  return (
                    <button
                      key={sem}
                      type="button"
                      onClick={() => {
                        setHasManuallySwitchedPeriod(true);
                        setSelectedSemester(sem);
                      }}
                      className={`py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#16834B] text-white shadow-sm'
                          : 'text-[#718078] hover:text-[#24352B]'
                      }`}
                    >
                      Semester {sem}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="text-xs text-[#718078] font-semibold flex items-center gap-1.5 tabular-nums">
            <Calendar size={14} className="text-[#16834B]" />
            <span>{allReports.length} Periode RDM Tersedia</span>
          </div>
        </div>

        {/* Quick Switcher for Available RDM Periods */}
        {allReports.length > 0 && (
          <div className="pt-3 border-t border-[#DFE8E0]">
            <p className="text-[11px] font-extrabold text-[#718078] uppercase tracking-wider mb-2">
              Arsip Rapot RDM Tersedia
            </p>
            <div className="flex flex-wrap gap-2">
              {allReports.map((rep) => {
                const isSelected =
                  rep.academicYear === selectedYear && rep.semester === selectedSemester;
                return (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => {
                      setHasManuallySwitchedPeriod(true);
                      setSelectedYear(rep.academicYear);
                      setSelectedSemester(rep.semester);
                    }}
                    className={`px-3.5 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#E8F4EC] border-[#16834B] text-[#105C38] shadow-xs'
                        : 'bg-[#F8FBF9] border-[#DFE8E0] text-[#24352B] hover:border-[#16834B]/50'
                    }`}
                  >
                    <div className="text-xs font-black">
                      Semester {rep.semester} · {rep.academicYear}
                    </div>
                    <div className="text-[11px] font-semibold text-[#718078] mt-0.5">
                      {rep.hasPdf && rep.hasManualGrades
                        ? 'PDF Asli + Nilai RDM'
                        : rep.hasPdf
                        ? 'PDF Resmi Kemenag'
                        : 'Nilai & Deskripsi RDM'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Content */}
      {loading ? (
        <div className="skeuo-card-raised p-12 flex flex-col items-center justify-center gap-3 text-[#718078]">
          <Loader2 size={30} className="animate-spin text-[#16834B]" />
          <p className="text-xs font-bold">Memuat data Rapot RDM Anda...</p>
        </div>
      ) : !activeReport ? (
        <div className="skeuo-card-raised p-10 text-center space-y-3 border-dashed">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#E8F4EC] text-[#16834B] flex items-center justify-center">
            <FileText size={26} />
          </div>
          <h3 className="text-base font-black text-[#24352B]">
            Rapot RDM Semester {selectedSemester} TA {selectedYear} Belum Tersedia
          </h3>
          <p className="text-xs text-[#718078] max-w-md mx-auto leading-relaxed">
            Wali Kelas atau Admin belum mengunggah file PDF RDM maupun menginput nilai RDM untuk periode ini.
            {allReports.length > 0
              ? ' Anda dapat memilih periode lain yang tersedia pada daftar Arsip Rapot RDM di atas.'
              : ''}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Official RDM PDF Card (if uploaded) */}
          {activeReport.hasPdf && (
            <div className="skeuo-card-raised p-5 border-[#16834B]/30 bg-[#F8FBF9]">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#E8F4EC] border border-[#DFE8E0] text-[#16834B] flex items-center justify-center shrink-0">
                    <FileText size={24} />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <p className="text-[11px] font-extrabold text-[#16834B] uppercase tracking-wider">
                      Dokumen PDF Resmi RDM Kemenag
                    </p>
                    <h3 className="text-sm sm:text-base font-black text-[#24352B] truncate">
                      {activeReport.pdfFileName || `Rapot_RDM_${activeReport.semester}_${activeReport.academicYear}.pdf`}
                    </h3>
                    <p className="text-xs text-[#718078] font-semibold">
                      Ukuran {formatFileSize(activeReport.pdfFileSize)} · Diunggah oleh {activeReport.updatedByName || 'Guru / Admin'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDownloadPdf(activeReport)}
                    disabled={downloadingPdf}
                    className="btn-skeuo-secondary px-4 py-2.5 text-xs flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {downloadingPdf ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                    <span>Unduh PDF Asli</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewState({ open: true, report: activeReport, mode: 'pdf' })}
                    className="btn-skeuo-primary px-4 py-2.5 text-xs flex items-center gap-1.5"
                  >
                    <Printer size={14} />
                    <span>Pratinjau &amp; Cetak PDF</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Manual RDM Grades & Description Preview (if inputted) */}
          {activeReport.hasManualGrades && (
            <div className="skeuo-card-raised overflow-hidden">
              <div className="px-5 py-4 bg-[#F8FBF9] border-b border-[#DFE8E0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm sm:text-base font-black text-[#24352B] flex items-center gap-2">
                    <BookOpen size={17} className="text-[#16834B]" />
                    <span>Rincian Nilai &amp; Capaian Pembelajaran RDM</span>
                  </h3>
                  <p className="text-xs text-[#718078] font-medium mt-0.5">
                    Semester {activeReport.semester} · TA {activeReport.academicYear} · Wali Kelas: {activeReport.waliKelasName || '-'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewState({ open: true, report: activeReport, mode: 'html' })}
                  className="btn-skeuo-primary px-4 py-2 text-xs flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <Printer size={14} />
                  <span>Cetak Rapot RDM</span>
                </button>
              </div>

              <div className="p-5 space-y-5">
                {/* Identity Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-2xl bg-[#F8FBF9] border border-[#DFE8E0] text-xs">
                  <div>
                    <span className="text-[11px] font-bold text-[#718078] block">Nama Siswa</span>
                    <span className="font-black text-[#24352B]">{activeReport.studentName}</span>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-[#718078] block">NISN / NIS</span>
                    <span className="font-black text-[#24352B] tabular-nums">
                      {activeReport.nisn || activeReport.nis || '-'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-[#718078] block">Kelompok / Kelas</span>
                    <span className="font-black text-[#24352B]">{activeReport.kelas}</span>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-[#718078] block">Tanggal Rapor</span>
                    <span className="font-black text-[#24352B]">{activeReport.reportDate || '-'}</span>
                  </div>
                </div>

                {/* Elements Table (Desktop) / Cards (Mobile) */}
                {activeElements.length > 0 ? (
                  <>
                    <div className="hidden md:block overflow-x-auto rounded-2xl border border-[#DFE8E0]">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#E8F4EC] text-[#105C38] text-[11px] font-black uppercase tracking-wider border-b border-[#DFE8E0]">
                            <th className="py-3 px-4 w-12 text-center">No</th>
                            <th className="py-3 px-4 w-1/4">Aspek / Elemen Capaian</th>
                            <th className="py-3 px-4 w-28 text-center">Predikat</th>
                            <th className="py-3 px-4">Deskripsi Capaian Pembelajaran</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#DFE8E0] text-xs">
                          {activeElements.map((el, idx) => (
                            <tr key={el.id || idx} className="hover:bg-[#F8FBF9]">
                              <td className="py-3.5 px-4 text-center font-bold text-[#718078] tabular-nums align-top">
                                {idx + 1}
                              </td>
                              <td className="py-3.5 px-4 font-extrabold text-[#24352B] align-top">
                                {el.aspect}
                              </td>
                              <td className="py-3.5 px-4 text-center align-top">
                                <span className="inline-block font-black text-[#105C38] bg-[#E8F4EC] px-2.5 py-1 rounded-lg border border-[#16834B]/20">
                                  {el.predicate || '-'}
                                </span>
                                {el.score !== undefined && el.score !== '' && (
                                  <div className="text-[11px] font-bold text-[#718078] mt-1 tabular-nums">
                                    Skor: {el.score}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-[#24352B] leading-relaxed whitespace-pre-line align-top">
                                {el.description || '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="md:hidden space-y-3">
                      {activeElements.map((el, idx) => (
                        <div
                          key={el.id || idx}
                          className="p-4 rounded-2xl bg-[#F8FBF9] border border-[#DFE8E0] space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-xs font-black text-[#24352B]">
                              {idx + 1}. {el.aspect}
                            </h4>
                            <span className="shrink-0 text-xs font-black text-[#105C38] bg-[#E8F4EC] px-2.5 py-0.5 rounded-lg border border-[#16834B]/20 tabular-nums">
                              {el.predicate || '-'}
                              {el.score !== undefined && el.score !== '' ? ` · ${el.score}` : ''}
                            </span>
                          </div>
                          <p className="text-xs text-[#24352B] leading-relaxed whitespace-pre-line">
                            {el.description || '-'}
                          </p>
                        </div>
                      ))}
                    </div>
                  </>
                ) : null}

                {/* Attendance, Teacher Note & Decision */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-[#F8FBF9] border border-[#DFE8E0] space-y-2">
                    <h4 className="text-[11px] font-extrabold text-[#105C38] uppercase tracking-wider flex items-center gap-1.5">
                      <Clock size={14} />
                      <span>Ketidakhadiran</span>
                    </h4>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#718078] font-medium">Sakit</span>
                        <span className="font-black text-[#24352B] tabular-nums">
                          {Number(activeReport.attendanceSummary?.sakit || 0)} hari
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#718078] font-medium">Izin</span>
                        <span className="font-black text-[#24352B] tabular-nums">
                          {Number(activeReport.attendanceSummary?.izin || 0)} hari
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#718078] font-medium">Tanpa Keterangan</span>
                        <span className="font-black text-[#24352B] tabular-nums">
                          {Number(activeReport.attendanceSummary?.alpha || 0)} hari
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-2 p-4 rounded-2xl bg-[#F8FBF9] border border-[#DFE8E0] space-y-2">
                    <h4 className="text-[11px] font-extrabold text-[#105C38] uppercase tracking-wider">
                      Catatan Guru &amp; Ekstrakurikuler
                    </h4>
                    <p className="text-xs text-[#24352B] leading-relaxed whitespace-pre-line">
                      {activeReport.teacherNote ||
                        'Ananda menunjukkan perkembangan belajar dan akhlak yang baik selama semester ini.'}
                    </p>
                    {activeReport.extracurricular && (
                      <p className="text-xs text-[#718078] pt-1 border-t border-[#DFE8E0]">
                        <strong className="text-[#24352B]">Kegiatan / Ekstrakurikuler:</strong>{' '}
                        {activeReport.extracurricular}
                      </p>
                    )}
                  </div>
                </div>

                {activeReport.decision && (
                  <div className="p-4 rounded-2xl bg-[#E8F4EC] border border-[#16834B]/30 flex flex-wrap items-center gap-2 text-xs">
                    <Award size={16} className="text-[#16834B] shrink-0" />
                    <span className="font-extrabold uppercase tracking-wider text-[#105C38]">
                      Keputusan Semester:
                    </span>
                    <span className="font-black text-[#24352B]">{activeReport.decision}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Print / PDF Preview Modal */}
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
