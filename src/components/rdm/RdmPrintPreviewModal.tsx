import React, { useEffect, useRef, useState } from 'react';
import { X, Printer, Download, FileText, Loader2, AlertCircle } from 'lucide-react';
import {
  RDMReport,
  buildRdmPrintableHtml,
  downloadRdmPdfFile,
  fetchRdmPdfBlob
} from '../../lib/rdmUtils';
import { SchoolPrintSettings } from '../../lib/printUtils';

interface RdmPrintPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: RDMReport | null;
  mode: 'pdf' | 'html';
  schoolSettings?: SchoolPrintSettings & {
    principalNip?: string;
    foundationName?: string;
  };
}

export default function RdmPrintPreviewModal({
  isOpen,
  onClose,
  report,
  mode,
  schoolSettings
}: RdmPrintPreviewModalProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    const loadPdf = async () => {
      if (!isOpen || !report || mode !== 'pdf') {
        setPdfBlobUrl(null);
        setErrorMsg(null);
        return;
      }
      setLoadingPdf(true);
      setErrorMsg(null);
      try {
        const blob = await fetchRdmPdfBlob(report.id);
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setPdfBlobUrl(createdUrl);
      } catch (err: any) {
        if (!active) return;
        setErrorMsg(err?.message || 'Gagal memuat file PDF RDM.');
      } finally {
        if (active) setLoadingPdf(false);
      }
    };

    loadPdf();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [isOpen, report?.id, mode]);

  if (!isOpen || !report) return null;

  const htmlContent = mode === 'html' ? buildRdmPrintableHtml(report, schoolSettings) : '';

  const handlePrint = () => {
    try {
      const win = iframeRef.current?.contentWindow;
      if (win) {
        win.focus();
        win.print();
      }
    } catch (err) {
      console.error('Print frame error:', err);
      setErrorMsg('Browser membatasi cetak langsung pratinjau PDF. Silakan gunakan tombol Unduh PDF lalu cetak dari aplikasi pembaca PDF Anda.');
    }
  };

  const handleDownloadPdf = async () => {
    if (!report) return;
    setDownloadingPdf(true);
    setErrorMsg(null);
    try {
      await downloadRdmPdfFile(
        report.id,
        report.pdfFileName || `RDM_${report.studentName}_${report.semester}_${report.academicYear}.pdf`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal mengunduh berkas PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadPrintableHtml = () => {
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `RDM_${report.studentName.replace(/\s+/g, '_')}_${report.semester}_${report.academicYear.replace('/', '-')}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-[260] flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white w-full max-w-5xl h-[92vh] rounded-3xl shadow-2xl border border-[#DFE8E0] flex flex-col overflow-hidden">
        {/* Header Bar */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#DFE8E0] bg-[#F8FBF9] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#E8F4EC] text-[#16834B] flex items-center justify-center shrink-0 border border-[#DFE8E0]">
              <FileText size={20} />
            </div>
            <div className="min-w-0 text-left">
              <h3 className="text-sm sm:text-base font-black text-[#24352B] truncate">
                {mode === 'pdf' ? 'Pratinjau PDF Resmi RDM Kemenag' : 'Pratinjau Cetak Rapot RDM'}
              </h3>
              <p className="text-xs text-[#718078] font-medium truncate">
                {report.studentName} · {report.kelas} · Semester {report.semester} · TA {report.academicYear}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {mode === 'pdf' ? (
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf || loadingPdf || !pdfBlobUrl}
                className="btn-skeuo-secondary px-3.5 py-2 text-xs flex items-center gap-1.5 disabled:opacity-50"
              >
                {downloadingPdf ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                <span>Unduh PDF</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleDownloadPrintableHtml}
                className="btn-skeuo-secondary px-3.5 py-2 text-xs flex items-center gap-1.5"
              >
                <Download size={14} />
                <span>Simpan Salinan</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrint}
              disabled={mode === 'pdf' && (!pdfBlobUrl || loadingPdf)}
              className="btn-skeuo-primary px-4 py-2 text-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              <Printer size={14} />
              <span>Cetak RDM</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
              aria-label="Tutup Pratinjau"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mx-4 mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2 shrink-0">
            <AlertCircle size={16} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Preview Canvas */}
        <div className="flex-1 bg-slate-100 p-2 sm:p-4 overflow-hidden">
          {mode === 'pdf' ? (
            loadingPdf ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-[#718078]">
                <Loader2 size={32} className="animate-spin text-[#16834B]" />
                <p className="text-xs font-bold">Memuat dokumen PDF RDM Kemenag...</p>
              </div>
            ) : pdfBlobUrl ? (
              <iframe
                ref={iframeRef}
                src={pdfBlobUrl}
                title="Pratinjau PDF RDM Kemenag"
                className="w-full h-full rounded-2xl border border-[#DFE8E0] bg-white shadow-inner"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-500">
                <FileText size={36} className="text-slate-300" />
                <p className="text-xs font-bold">Dokumen PDF RDM tidak tersedia.</p>
              </div>
            )
          ) : (
            <iframe
              ref={iframeRef}
              srcDoc={htmlContent}
              title="Pratinjau Cetak Rapot RDM"
              className="w-full h-full rounded-2xl border border-[#DFE8E0] bg-white shadow-sm"
            />
          )}
        </div>
      </div>
    </div>
  );
}
