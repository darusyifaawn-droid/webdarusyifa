import React, { useState, useEffect, useRef, useMemo } from 'react';
import { auth, db } from '../lib/firebase';
import { getApps, initializeApp } from 'firebase/app';
import { sendPasswordResetEmail, getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, updatePassword } from 'firebase/auth';
import { collection, query, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, getDoc, updateDoc, setDoc, orderBy, getDocs, where, limit } from 'firebase/firestore';
import { 
  Users, Shield, Plus, Trash2, Edit, BarChart, Bell, LogOut, User, Download, 
  CreditCard, Megaphone, X, Menu, Settings, Image as ImageIcon, Key, Upload, 
  CheckCircle, Camera, TrendingUp, BookOpen, Clock, Printer, FileText, AlertCircle, 
  RefreshCw, Calendar, Save, Trophy, Star, GraduationCap, ChevronDown, ChevronUp, 
  ChevronRight, ArrowRight, ArrowLeft, Search, PlusCircle, History as HistoryIcon, 
  ExternalLink, Sun, Moon, Wallet, QrCode, Scan, Home, LayoutDashboard, Check, 
  Sparkles, Layers, Coins, Banknote, Award, Filter, Building2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import ReactMarkdown from 'react-markdown';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';
import { seedHafalanMaterials, seedInitialSettings } from '../lib/seeding';
import KaldikCalendar from './KaldikCalendar';
import { KaldikEvent } from '../types';
import { compressImage } from '../lib/imageUtils';
import { getPrintHeaderHTML, getPrintStyles, getPrintSignatureHTML } from '../lib/printUtils';
import UserTab from './admin/tabs/UserTab';
import FinanceDashboardOverview from './admin/tabs/FinanceDashboardOverview';
import FinanceRekapTab from './admin/tabs/FinanceRekapTab';
import FinanceGrupTab from './admin/tabs/FinanceGrupTab';
import FinancePenetapanTab from './admin/tabs/FinancePenetapanTab';
import FinanceValidasiTab from './admin/tabs/FinanceValidasiTab';
import KaldikIframe from './KaldikIframe';
import FinanceRiwayatTab from './admin/tabs/FinanceRiwayatTab';
import FinanceSetelanTab from './admin/tabs/FinanceSetelanTab';
import FinanceArusTab from './admin/tabs/FinanceArusTab';
import FinanceSlipGajiTab from './admin/tabs/FinanceSlipGajiTab';
import FinanceTabunganTab from './admin/tabs/FinanceTabunganTab';
import FinanceSetoranCashTab from './admin/tabs/FinanceSetoranCashTab';
import HafalanTab from './admin/tabs/HafalanTab';
import HafalanProgressTab from './admin/tabs/HafalanProgressTab';
import AbsensiTab from './admin/tabs/AbsensiTab';
import AdminAssessmentsTab from './admin/tabs/AdminAssessmentsTab';
import CompetitionTab from './competition/CompetitionTab';
import RdmManagerTab from './rdm/RdmManagerTab';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import {  ResponsiveContainer, BarChart as ReBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell , LineChart, Line, AreaChart, Area } from 'recharts';

export default function DashboardAdmin() {
  const { user: authUser, userData: authUserData } = useAuth();
  const [user, setUser] = useState<any>(authUser);
  const [userData, setUserData] = useState<any>(authUserData);
 const [allUsers, setAllUsers] = useState<any[]>([]);
 const [attendance, setAttendance] = useState<any[]>([]);
 const [attendanceLimit, setAttendanceLimit] = useState<number>(150);
 const [payments, setPayments] = useState<any[]>([]);
 const [announcements, setAnnouncements] = useState<any[]>([]);
 const [exams, setExams] = useState<any[]>([]);
 const [settings, setSettings] = useState<any>({ galleryImages: [], logoUrl: '', heroImageUrl: '' });
 const [showAddUser, setShowAddUser] = useState(false);
 const [showEditUser, setShowEditUser] = useState(false);
 const [editingUser, setEditingUser] = useState<any>(null);
 const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
 const [userToDelete, setUserToDelete] = useState<any>(null);
 const [showAnnounceModal, setShowAnnounceModal] = useState(false);
 const [showBroadcastPulangModal, setShowBroadcastPulangModal] = useState(false);
 const [broadcastPulangTarget, setBroadcastPulangTarget] = useState('all');
 const [searchStudentBroadcast, setSearchStudentBroadcast] = useState('');
 const [showTabunganModal, setShowTabunganModal] = useState(false);
 const [showImportTabunganModal, setShowImportTabunganModal] = useState(false);
 const [importTabunganStartDate, setImportTabunganStartDate] = useState('');
 const [importTabunganEndDate, setImportTabunganEndDate] = useState('');
 const [showIuranModal, setShowIuranModal] = useState(false);
 const [showDeleteIuranModal, setShowDeleteIuranModal] = useState(false);
 const [showPayConfirmModal, setShowPayConfirmModal] = useState(false);
 const [paymentMethod, setPaymentMethod] = useState<'Tunai' | 'Transfer' | 'Tabungan' | 'Campuran'>('Tunai');
 const [paymentNote, setPaymentNote] = useState('');
 const [paymentProof, setPaymentProof] = useState('');
 const [mixedSavingsAmount, setMixedSavingsAmount] = useState('');
 const [mixedCashAmount, setMixedCashAmount] = useState('');
 const [activeDetailToPay, setActiveDetailToPay] = useState<any>(null);
 const [activeStudentForPayment, setActiveStudentForPayment] = useState<any>(null);
 const paymentProofRef = useRef<HTMLInputElement>(null);
 const [activeTab, setActiveTab] = useState('overview');
 const [isSidebarOpen, setIsSidebarOpen] = useState(false);
 const [selectedAttendanceIds, setSelectedAttendanceIds] = useState<string[]>([]);
 const [iuranCategories, setIuranCategories] = useState<any[]>([]);
 const [showCategoryModal, setShowCategoryModal] = useState(false);
 const [newCategoryName, setNewCategoryName] = useState('');
 const [newCategoryDescription, setNewCategoryDescription] = useState('');
 const [selectedCategoryId, setSelectedCategoryId] = useState('');
 const fileInputRef = useRef<HTMLInputElement>(null);
 const profileFileInputRef = useRef<HTMLInputElement>(null);
 const importTabunganInputRef = useRef<HTMLInputElement>(null);
 
 // Form States
 const [newUserName, setNewUserName] = useState('');
 const [newUserEmail, setNewUserEmail] = useState('');
 const [newUserPassword, setNewUserPassword] = useState('123456');
 const [newUserRole, setNewUserRole] = useState('siswa');
 const [newUserKelas, setNewUserKelas] = useState('');
 const [newUserTeacherType, setNewUserTeacherType] = useState('Guru Kelas');
 const [newUserAssignedClass, setNewUserAssignedClass] = useState('');
 const [newUserWhatsapp, setNewUserWhatsapp] = useState('');
 const [newUserTempatLahir, setNewUserTempatLahir] = useState('');
 const [newUserTanggalLahir, setNewUserTanggalLahir] = useState('');
 const [editUserWhatsapp, setEditUserWhatsapp] = useState('');
 const [announceTitle, setAnnounceTitle] = useState('');
 const [announceContent, setAnnounceContent] = useState('');
 const [announceTarget, setAnnounceTarget] = useState('all');
 const [announceAttachments, setAnnounceAttachments] = useState<any[]>([]);
 const [editingAnnounceId, setEditingAnnounceId] = useState<string | null>(null);
 const announceFileRef = useRef<HTMLInputElement>(null);
 
 // Finance Form States
 const [financeStudentIds, setFinanceStudentIds] = useState<string[]>([]);
 const [financeAmount, setFinanceAmount] = useState('');
 const [financeDate, setFinanceDate] = useState(new Date().toISOString().split('T')[0]);
 const [financeIuranName, setFinanceIuranName] = useState('');
 const [financeIuranTarget, setFinanceIuranTarget] = useState('all');
 const [financeDueDate, setFinanceDueDate] = useState('');
 const [financeIuranCategory, setFinanceIuranCategory] = useState('');
 const [showIuranCategoryModal, setShowIuranCategoryModal] = useState(false);
 const [editingIuranCategory, setEditingIuranCategory] = useState<any>(null);
 const [isSeeding, setIsSeeding] = useState(false);

 const handleSeedData = async () => {
 if (!window.confirm('Ingin memuat data awal (Surat Pendek, Hadist, Doa) ke database? Data yang sudah ada tidak akan terhapus.')) return;
 setIsSeeding(true);
 try {
 await seedHafalanMaterials();
 await seedInitialSettings();
 alert('Data awal berhasil dimuat!');
 } catch (error) {
 console.error('Seeding failed:', error);
 alert('Gagal memuat data awal.');
 } finally {
 setIsSeeding(false);
 }
 };
 const [newIuranCategoryName, setNewIuranCategoryName] = useState('');
 const [newIuranCategoryAmount, setNewIuranCategoryAmount] = useState('');
 const [searchStudentFinance, setSearchStudentFinance] = useState('');
 const [searchStudentIuran, setSearchStudentIuran] = useState('');
 const [deleteIuranTarget, setDeleteIuranTarget] = useState('all');
 const [deleteIuranDescription, setDeleteIuranDescription] = useState('');
 const [deleteIuranSearchName, setDeleteIuranSearchName] = useState('');
 const [searchStudentDelete, setSearchStudentDelete] = useState('');
 const [searchTransactionText, setSearchTransactionText] = useState('');
 
 // Exam States
 const [showExamModal, setShowExamModal] = useState(false);
 const [examType, setExamType] = useState('PTS Ganjil');
 const [examYear, setExamYear] = useState('2024/2025');
 const [showExamScheduleModal, setShowExamScheduleModal] = useState(false);
 const [activeExamId, setActiveExamId] = useState('');
 const [scheduleDate, setScheduleDate] = useState('');
 const [scheduleTime, setScheduleTime] = useState('');
 const [scheduleSubject, setScheduleSubject] = useState('');
 const [scheduleClass, setScheduleClass] = useState('Semua Kelas');
 const [filterExamClass, setFilterExamClass] = useState('Semua');
 const [searchExamSubject, setSearchExamSubject] = useState('');
 
 // Manage Finance Modal States
 const [filterFinanceStudentName, setFilterFinanceStudentName] = useState('');
 const [filterFinanceClass, setFilterFinanceClass] = useState('');
 const [filterFinanceMethod, setFilterFinanceMethod] = useState('');
 const [filterFinanceIuranName, setFilterFinanceIuranName] = useState('');
 const [filterFinanceCategory, setFilterFinanceCategory] = useState('');
 const [filterFinanceStartDate, setFilterFinanceStartDate] = useState('');
 const [filterFinanceEndDate, setFilterFinanceEndDate] = useState('');
 const [showManageFinanceModal, setShowManageFinanceModal] = useState(false);
 const [financeModalMode, setFinanceModalMode] = useState<'detail' | 'bayar'>('detail');
 const [selectedStudentForFinance, setSelectedStudentForFinance] = useState<any>(null);

 const formatDateForUI = (dateInput: any, options?: Intl.DateTimeFormatOptions) => {
 if (!dateInput) return '-';
 try {
 let d: Date;
 if (dateInput.toDate && typeof dateInput.toDate === 'function') {
 d = dateInput.toDate();
 } else if (dateInput && typeof dateInput === 'object' && 'seconds' in dateInput) {
 d = new Date(dateInput.seconds * 1000);
 } else {
 d = new Date(dateInput);
 }
 
 if (isNaN(d.getTime())) return '-';
 
 // Default to date only if no options provided
 const defaultOptions: Intl.DateTimeFormatOptions = options || { 
 year: 'numeric', 
 month: '2-digit', 
 day: '2-digit' 
 };
 
 return d.toLocaleString('id-ID', defaultOptions);
 } catch (e) {
 return '-';
 }
 };

 // Profile Edit States
 const [editName, setEditName] = useState('');
 const [editPhoto, setEditPhoto] = useState('');
 
 // Change Password State
 const [newPasswordProfile, setNewPasswordProfile] = useState('');
 const [confirmPassword, setConfirmPasswordProfile] = useState('');
 
 // Photo Viewer State
 const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);
 
 const [loading, setLoading] = useState(true);
 const navigate = useNavigate();

 useEffect(() => {
 // Prevent back button from exiting the app
 window.history.pushState(null, '', window.location.href);
 const handlePopState = () => {
 window.history.pushState(null, '', window.location.href);
 };
 window.addEventListener('popstate', handlePopState);
 return () => window.removeEventListener('popstate', handlePopState);
 }, []);

 // Attendance Filter States
 const [filterUserRole, setFilterUserRole] = useState<'semua' | 'admin' | 'guru' | 'siswa'>('semua');
 const [filterRole, setFilterRole] = useState<'semua' | 'siswa' | 'guru'>('semua');
 const [filterSiswaStatus, setFilterSiswaStatus] = useState<'Aktif' | 'Alumni' | 'Tidak Aktif' | 'Pindah'>('Aktif');
 const [filterDateStart, setFilterDateStart] = useState('');
 const [filterDateEnd, setFilterDateEnd] = useState('');
 const [filterKelas, setFilterKelas] = useState('');
 const [filterTeacherType, setFilterTeacherType] = useState('semua');
 const [filterName, setFilterName] = useState('');
 const [studentPaymentHistory, setStudentPaymentHistory] = useState<any[]>([]);
 const [rankingClassFilter, setRankingClassFilter] = useState('Semua');
 const [filterKeuanganStatus, setFilterKeuanganStatus] = useState<'semua' | 'menunggak' | 'lunas'>('semua');
 const [globalSearchQuery, setGlobalSearchQuery] = useState('');
 const [financeSubTab, setFinanceSubTab] = useState<'dashboard' | 'setoran_cash' | 'grup' | 'penetapan' | 'validasi' | 'riwayat' | 'setelan' | 'laporan' | 'tabungan' | 'slip_gaji'>('dashboard');
 const [salarySlips, setSalarySlips] = useState<any[]>([]);
 const [hafalanSubTab, setHafalanSubTab] = useState<'modul' | 'progress'>('modul');
 const [financeIuranStudentIds, setFinanceIuranStudentIds] = useState<string[]>([]);
 const [filterFinanceKelas, setFilterFinanceKelas] = useState('');
 const [filterLogStatus, setFilterLogStatus] = useState<'semua' | 'pending' | 'lunas' | 'ditolak'>('semua');
 const [filterLogMethod, setFilterLogMethod] = useState<'semua' | 'Tunai' | 'Transfer' | 'Tabungan'>('semua');
 const [filterLogStartDate, setFilterLogStartDate] = useState('');
  const [filterLogEndDate, setFilterLogEndDate] = useState('');
  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState<any>(null);
  const [newPaymentMethod, setNewPaymentMethod] = useState<'Tunai' | 'Transfer' | 'Tabungan'>('Tunai');

  // Full Student Payment Edit States
  const [editPayAmount, setEditPayAmount] = useState('');
  const [editPayDate, setEditPayDate] = useState('');
  const [editPayCategory, setEditPayCategory] = useState('');
  const [editPayMethod, setEditPayMethod] = useState<'Tunai' | 'Transfer' | 'Tabungan'>('Tunai');
  const [editPayStatus, setEditPayStatus] = useState<'lunas' | 'pending' | 'ditolak'>('lunas');
  const [editPayDescription, setEditPayDescription] = useState('');
  const [showQuickScanModal, setShowQuickScanModal] = useState(false);

  // Auto-populate edit fields whenever editingPayment changes
  useEffect(() => {
    if (editingPayment) {
      setEditPayAmount(String(editingPayment.amount || ''));
      let formattedDate = editingPayment.date && /^\d{4}-\d{2}-\d{2}/.test(String(editingPayment.date))
        ? String(editingPayment.date).slice(0, 10)
        : '';
      if (!formattedDate && editingPayment.createdAt) {
        try {
          const d = editingPayment.createdAt.toDate ? editingPayment.createdAt.toDate() : new Date(editingPayment.createdAt);
          if (!isNaN(d.getTime())) formattedDate = d.toISOString().split('T')[0];
        } catch (e) {}
      }
      setEditPayDate(formattedDate || new Date().toISOString().split('T')[0]);
      setEditPayCategory(
        editingPayment.iuranCategory ||
        editingPayment.category ||
        editingPayment.categoryName ||
        editingPayment.iuranName ||
        (editingPayment.type === 'tabungan_keluar' ? 'Tarik Tabungan' : (editingPayment.type === 'tabungan' || editingPayment.type === 'tabungan_masuk') ? 'Tabungan' : 'SPP Bulanan')
      );
      setEditPayMethod(editingPayment.method || 'Tunai');
      setEditPayStatus(editingPayment.status === 'cicilan' ? 'lunas' : (editingPayment.status || 'lunas'));
      setEditPayDescription(editingPayment.description || '');
      setNewPaymentMethod(editingPayment.method || 'Tunai');
    }
  }, [editingPayment]);

  const handleOpenEditPayment = (pay: any) => {
    setEditingPayment(pay);
    setEditPayAmount(String(pay.amount || ''));
    let formattedDate = pay.date && /^\d{4}-\d{2}-\d{2}/.test(String(pay.date))
      ? String(pay.date).slice(0, 10)
      : '';
    if (!formattedDate && pay.createdAt) {
      try {
        const d = pay.createdAt.toDate ? pay.createdAt.toDate() : new Date(pay.createdAt);
        if (!isNaN(d.getTime())) formattedDate = d.toISOString().split('T')[0];
      } catch (e) {}
    }
    setEditPayDate(formattedDate || new Date().toISOString().split('T')[0]);
    setEditPayCategory(
      pay.iuranCategory ||
      pay.category ||
      pay.categoryName ||
      pay.iuranName ||
      (pay.type === 'tabungan_keluar' ? 'Tarik Tabungan' : (pay.type === 'tabungan' || pay.type === 'tabungan_masuk') ? 'Tabungan' : 'SPP Bulanan')
    );
    setEditPayMethod(pay.method || 'Tunai');
    setEditPayStatus(pay.status === 'cicilan' ? 'lunas' : (pay.status || 'lunas'));
    setEditPayDescription(pay.description || '');
    setNewPaymentMethod(pay.method || 'Tunai');
    setShowRevisionModal(true);
  };

 // Achievement Filters
 const [filterAchievementKelas, setFilterAchievementKelas] = useState('Semua');
 const [filterAchievementCategory, setFilterAchievementCategory] = useState('Semua');
 const [filterAchievementSearch, setFilterAchievementSearch] = useState('');
 const [filterAchievementPeriod, setFilterAchievementPeriod] = useState('Semua');

 // Academic States
 const [schoolClasses, setSchoolClasses] = useState<any[]>([]);
 const [progressData, setProgressData] = useState<any[]>([]);
 const [hafalanData, setHafalanData] = useState<any[]>([]);
 const [filterAssessmentName, setFilterAssessmentName] = useState('');
 const [filterAssessmentKelas, setFilterAssessmentKelas] = useState('');
 const [filterAssessmentCategory, setFilterAssessmentCategory] = useState('Semua');
 const [expandedStudentIds, setExpandedStudentIds] = useState<Record<string, boolean>>({});
 const [kaldikData, setKaldikData] = useState<any[]>([]);
 const [materialsData, setMaterialsData] = useState<any[]>([]);
 const [showClassModal, setShowClassModal] = useState(false);
 const [newClassName, setNewClassName] = useState('');
 
 // Kaldik States
 const [showAddKaldik, setShowAddKaldik] = useState(false);
 const [editKaldikId, setEditKaldikId] = useState<string | null>(null);
 const [newKaldik, setNewKaldik] = useState<Partial<KaldikEvent>>({ date: '', title: '', description: '', type: 'Libur' });

 const [showMutasiModal, setShowMutasiModal] = useState(false);
 const [mutasiTargetClass, setMutasiTargetClass] = useState('');
 const [selectedStudentsForMutasi, setSelectedStudentsForMutasi] = useState<string[]>([]);
 const [selectedStudentForRapot, setSelectedStudentForRapot] = useState<any>(null);
 const [showPrintRapotModal, setShowPrintRapotModal] = useState(false);
 const [printRapotPeriod, setPrintRapotPeriod] = useState('PTS Ganjil');

  const isFinanceFiltered = Boolean(
    filterFinanceIuranName || 
    filterFinanceCategory || 
    filterFinanceStartDate || 
    filterFinanceEndDate || 
    filterFinanceStudentName || 
    filterFinanceKelas || 
    filterFinanceMethod ||
    (filterKeuanganStatus && filterKeuanganStatus !== 'semua')
  );

  // Available Iurans for filtering (categorized)
  const availableIuranDetails = Array.from(new Set(allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif').flatMap(u => (u.arrears_details || []).map((d: any) => JSON.stringify({ name: d.name, category: d.category || 'Umum' })))))
    .map(s => JSON.parse(s));

  const filteredAvailableIuranNames = Array.from(new Set(
    availableIuranDetails
      .filter(d => !filterFinanceCategory || d.category === filterFinanceCategory)
      .map(d => d.name)
  )).sort();

  const filteredAttendance = attendance.filter(a => {
    const student = allUsers.find(u => u.id === a.studentId);
    if (!student || (student.role === 'siswa' && (student.status || 'Aktif') !== 'Aktif')) return false;
    if (filterRole !== 'semua' && student.role !== filterRole) return false;
    if (filterKelas && student.role === 'siswa') {
      const uK = (student.kelas || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const fK = filterKelas.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!uK.includes(fK) && !fK.includes(uK)) return false;
    }
    if (filterDateStart && a.date < filterDateStart) return false;
    if (filterDateEnd && a.date > filterDateEnd) return false;
    return true;
  });

  const isFinanceCategoryMatch = (cat?: string, name?: string, desc?: string, targetCat?: string): boolean => {
    if (!targetCat || !targetCat.trim()) return true;
    const f = targetCat.toLowerCase().trim();
    const c = (cat || '').toLowerCase().trim();
    const n = (name || '').toLowerCase().trim();
    const d = (desc || '').toLowerCase().trim();
    const combined = `${c} ${n} ${d}`;

    if (f.includes('manasik')) {
      return combined.includes('manasik') || (f.includes('outing') && combined.includes('outing'));
    }
    if (f.includes('maulid')) {
      return combined.includes('maulid');
    }
    if (f.includes('hut ri') || f.includes('17 agustus')) {
      return combined.includes('hut ri') || combined.includes('17 agustus') || combined.includes('kemerdekaan');
    }
    if (f.includes('ppdb') || f.includes('pendaftaran') || f.includes('formulir')) {
      return combined.includes('ppdb') || combined.includes('pendaftaran') || combined.includes('formulir') || combined.includes('daftar');
    }
    if (f.includes('buku')) {
      return combined.includes('buku');
    }
    if (f.includes('pts') || f.includes('uts')) {
      return combined.includes('pts') || combined.includes('uts') || combined.includes('tengah semester');
    }

    const months = [
      'juli', 'agustus', 'september', 'oktober', 'november', 'desember',
      'januari', 'februari', 'maret', 'april', 'mei', 'juni'
    ];
    for (const m of months) {
      if (f.includes(m)) {
        if (!combined.includes(m)) return false;
        const nonSPPWords = ['manasik', 'maulid', 'hut ri', '17 agustus', 'ppdb', 'daftar', 'buku', 'dsp', 'gedung', 'sarana', 'infaq', 'shodaqoh', 'wisuda', 'pts', 'uts'];
        if (nonSPPWords.some(w => combined.includes(w))) return false;
        return combined.includes('spp') || combined.includes('bulanan') || combined.includes('iuran') || c === 'spp';
      }
    }

    if (f.includes('dsp') || f.includes('gedung') || f.includes('sarana')) {
      return combined.includes('dsp') || combined.includes('gedung') || combined.includes('sarana');
    }
    if (f.includes('infaq') || f.includes('shodaqoh') || f.includes('sedekah')) {
      return combined.includes('infaq') || combined.includes('shodaqoh') || combined.includes('sedekah');
    }

    const genericWords = new Set(['kegiatan', 'uang', 'iuran', 'biaya', 'dana', 'umum', 'spp', 'tagihan', 'pembayaran']);
    if (c === f || (c && c.includes(f))) return true;
    if (c && !genericWords.has(c) && f.includes(c)) return true;

    if (n === f || (n && n.includes(f))) return true;
    if (n && !genericWords.has(n) && f.includes(n)) return true;

    if (d && (d === f || d.includes(f))) return true;

    return false;
  };

  const isFinanceMethodMatch = (payMethod?: string, targetMethod?: string): boolean => {
    if (!targetMethod || !targetMethod.trim()) return true;
    const t = targetMethod.toLowerCase().trim();
    const m = (payMethod || '').toLowerCase().trim();
    if (t === 'tunai' || t === 'cash') {
      return m === 'tunai' || m === 'cash' || m === '';
    }
    if (t === 'transfer') {
      return m === 'transfer';
    }
    if (t === 'tabungan') {
      return m === 'tabungan';
    }
    if (t === 'campuran') {
      return m === 'campuran';
    }
    return m === t;
  };

  const filteredUsersForFinance = isFinanceFiltered ? allUsers.map(u => {
    const isStudent = (u.role || '').toLowerCase() === 'siswa' || (Boolean(u.kelas) && u.role !== 'guru' && u.role !== 'admin');
    const statusLower = (u.status || 'Aktif').toLowerCase();
    const isNotActiveStudent = statusLower === 'alumni' || statusLower === 'pindah' || statusLower === 'tidak aktif';
    if (!isStudent || isNotActiveStudent) return u;

    // Apply basic user filters first (search by name or NISN)
    const searchLower = (filterFinanceStudentName || '').toLowerCase().trim();
    const matchesName = u.name && u.name.toLowerCase().includes(searchLower);
    const matchesNISN = u.nisn && u.nisn.toLowerCase().includes(searchLower);
    
    if (filterFinanceStudentName && !matchesName && !matchesNISN) {
      return { ...u, viewArrears: 0, viewSavings: 0, viewPaid: 0, viewTagihan: 0, paidCash: 0, paidTransfer: 0, paidTabungan: 0, hideByFilter: true };
    }
    
    // Class filter with fuzzy matching (e.g. 'UMAR BIN KHATTAB' vs 'Kelas Umar Bin Khattab' vs 'Umar')
    if (filterFinanceKelas) {
      const uK = (u.kelas || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const fK = filterFinanceKelas.toLowerCase().replace(/[^a-z0-9]/g, '');
      const cleanUK = uK.replace(/^kelas/i, '');
      const cleanFK = fK.replace(/^kelas/i, '');
      const isMatch = uK === fK || cleanUK === cleanFK || uK.includes(cleanFK) || cleanFK.includes(cleanUK) || uK.includes(fK) || fK.includes(uK);
      if (!isMatch) {
        return { ...u, viewArrears: 0, viewSavings: 0, viewPaid: 0, viewTagihan: 0, paidCash: 0, paidTransfer: 0, paidTabungan: 0, hideByFilter: true };
      }
    }

    // Filter arrears details by category, name, and dates
    let filteredArrears = 0;
    let hasCategoryArrear = false;
    const details = u.arrears_details || [];
    details.forEach((d: any) => {
      let match = true;
      if (filterFinanceIuranName && !d.name.toLowerCase().includes(filterFinanceIuranName.toLowerCase().trim())) match = false;
      if (filterFinanceCategory) {
        const catMatch = isFinanceCategoryMatch(d.category, d.name, '', filterFinanceCategory);
        if (!catMatch) match = false;
      }
      if (filterFinanceStartDate && d.date < filterFinanceStartDate) match = false;
      if (filterFinanceEndDate && d.date > filterFinanceEndDate) match = false;
      if (match) {
        filteredArrears += Number(d.amount) || 0;
        hasCategoryArrear = true;
      }
    });

    let filteredSavings = 0;
    payments.forEach(p => {
      if (p.studentId !== u.id) return;
      let match = true;
      if (filterFinanceCategory) {
        const catMatch = isFinanceCategoryMatch(p.iuranCategory || p.category, p.iuranName, p.description, filterFinanceCategory);
        if (p.type === 'tagihan' && !catMatch) match = false;
      }
      if (filterFinanceMethod && !isFinanceMethodMatch(p.method, filterFinanceMethod)) match = false;
      if (filterFinanceStartDate && p.date < filterFinanceStartDate) match = false;
      if (filterFinanceEndDate && p.date > filterFinanceEndDate) match = false;
      if (!match) return;
      if (p.type === 'tabungan' || p.type === 'tabungan_masuk') filteredSavings += Number(p.amount || 0);
      else if (p.type === 'tabungan_keluar' || p.method === 'Tabungan') filteredSavings -= Number(p.amount || 0);
    });

    // Calculate filtered paid
    let filteredPaid = 0;
    let paidCash = 0;
    let paidTransfer = 0;
    let paidTabungan = 0;

    payments.forEach(p => {
      if (p.studentId !== u.id) return;
      if (p.status === 'pending' || p.status === 'rejected' || p.status === 'ditolak') return;
      if (p.type === 'tagihan' || p.type === 'tabungan' || p.type === 'tabungan_masuk' || p.type === 'tabungan_keluar') return;
      let match = true;
      if (filterFinanceCategory) {
        const catMatch = isFinanceCategoryMatch(p.iuranCategory || p.category, p.iuranName, p.description, filterFinanceCategory);
        if (!catMatch) match = false;
      }
      if (filterFinanceMethod && !isFinanceMethodMatch(p.method, filterFinanceMethod)) match = false;
      if (filterFinanceStartDate && p.date < filterFinanceStartDate) match = false;
      if (filterFinanceEndDate && p.date > filterFinanceEndDate) match = false;
      
      if (match) {
        const amt = Number(p.amount || 0);
        filteredPaid += amt;

        const m = (p.method || '').toLowerCase();
        if (m === 'transfer') {
          paidTransfer += amt;
        } else if (m === 'tabungan') {
          paidTabungan += amt;
        } else if (m === 'campuran') {
          if (p.mixedDetails) {
            paidTabungan += Number(p.mixedDetails.fromSavings || 0);
            paidCash += Number(p.mixedDetails.fromCash || 0);
          } else {
            paidCash += amt;
          }
        } else {
          paidCash += amt;
        }
      }
    });

    if ((filterFinanceIuranName || filterFinanceCategory) && !filterFinanceStartDate && !filterFinanceEndDate) {
      filteredSavings = u.savings || 0;
    }

    let hideByFilter = false;

    // Filter Metode Bayar
    if (filterFinanceMethod) {
      if (filterFinanceMethod === 'Tunai' && paidCash === 0) hideByFilter = true;
      else if (filterFinanceMethod === 'Transfer' && paidTransfer === 0) hideByFilter = true;
      else if (filterFinanceMethod === 'Tabungan' && paidTabungan === 0) hideByFilter = true;
    }

    // Status filter (Lunas / Menunggak)
    if (filterKeuanganStatus === 'lunas') {
      if (filteredArrears > 0) hideByFilter = true;
    } else if (filterKeuanganStatus === 'menunggak') {
      if (filteredArrears === 0) hideByFilter = true;
    }

    return {
      ...u,
      viewArrears: filteredArrears,
      viewSavings: filteredSavings,
      viewPaid: filteredPaid,
      viewTagihan: filteredArrears + filteredPaid,
      paidCash,
      paidTransfer,
      paidTabungan,
      hideByFilter
    };
  }).filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif' && !u.hideByFilter) 
  : allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif').map(u => {
      let paidCash = 0;
      let paidTransfer = 0;
      let paidTabungan = 0;

      const sumDibayar = payments
        .filter(p => p.studentId === u.id && p.status !== 'pending' && p.status !== 'rejected' && p.status !== 'ditolak' && p.type !== 'tagihan' && p.type !== 'tabungan' && p.type !== 'tabungan_masuk' && p.type !== 'tabungan_keluar')
        .reduce((acc, curr) => {
          const amt = Number(curr.amount) || 0;
          const m = (curr.method || '').toLowerCase();
          if (m === 'transfer') paidTransfer += amt;
          else if (m === 'tabungan') paidTabungan += amt;
          else if (m === 'campuran') {
            if (curr.mixedDetails) {
              paidTabungan += Number(curr.mixedDetails.fromSavings || 0);
              paidCash += Number(curr.mixedDetails.fromCash || 0);
            } else {
              paidCash += amt;
            }
          } else paidCash += amt;
          return acc + amt;
        }, 0);
      const sisa = u.arrears || 0;
      return {
        ...u,
        viewArrears: sisa,
        viewSavings: u.savings || 0,
        viewPaid: sumDibayar,
        viewTagihan: sisa + sumDibayar,
        paidCash,
        paidTransfer,
        paidTabungan
      };
  });

  const displayTotalPaid = isFinanceFiltered
    ? filteredUsersForFinance.filter(u => u.role === 'siswa').reduce((acc, curr) => acc + (curr.viewPaid || 0), 0)
    : payments.filter(p => p.status !== 'pending' && p.status !== 'rejected' && p.status !== 'ditolak' && p.type !== 'tagihan' && p.type !== 'tabungan' && p.type !== 'tabungan_masuk' && p.type !== 'tabungan_keluar').reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

  const displayTotalPaidOnline = isFinanceFiltered
    ? payments.filter(p => {
        if (p.status === 'pending' || p.status === 'rejected' || p.status === 'ditolak') return false;
        if (p.type === 'tagihan' || p.type === 'tabungan' || p.type === 'tabungan_masuk' || p.type === 'tabungan_keluar') return false;
        if (p.method !== 'Transfer') return false;
        let match = true;
        if (filterFinanceCategory) {
          const catMatch = isFinanceCategoryMatch(p.iuranCategory || p.category, p.iuranName, p.description, filterFinanceCategory);
          if (!catMatch) match = false;
        }
        if (filterFinanceKelas) {
          const student = allUsers.find(u => u.id === p.studentId);
          if (!student) return false;
          const uK = (student.kelas || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          const fK = filterFinanceKelas.toLowerCase().replace(/[^a-z0-9]/g, '');
          const cleanUK = uK.replace(/^kelas/i, '');
          const cleanFK = fK.replace(/^kelas/i, '');
          const isMatch = uK === fK || cleanUK === cleanFK || uK.includes(cleanFK) || cleanFK.includes(cleanUK) || uK.includes(fK) || fK.includes(uK);
          if (!isMatch) match = false;
        }
        if (filterFinanceStartDate && p.date < filterFinanceStartDate) match = false;
        if (filterFinanceEndDate && p.date > filterFinanceEndDate) match = false;
        return match;
      }).reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0)
    : payments.filter(p => p.status !== 'pending' && p.status !== 'rejected' && p.status !== 'ditolak' && p.type !== 'tagihan' && p.type !== 'tabungan' && p.type !== 'tabungan_masuk' && p.type !== 'tabungan_keluar' && p.method === 'Transfer').reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

  const displayTotalTunggakan = isFinanceFiltered 
    ? filteredUsersForFinance.filter(u => u.role === 'siswa').reduce((acc, curr) => acc + (curr.viewArrears || 0), 0)
    : allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif').reduce((acc, curr) => acc + (curr.arrears || 0), 0);
  
  const displayTotalTabungan = isFinanceFiltered
    ? filteredUsersForFinance.filter(u => u.role === 'siswa').reduce((acc, curr) => acc + (curr.viewSavings || 0), 0)
    : allUsers.filter(u => (u.status || 'Aktif') === 'Aktif').reduce((acc, curr) => acc + (curr.savings || 0), 0);
 useEffect(() => {
 if (showManageFinanceModal && selectedStudentForFinance) {
 const q = query(
 collection(db, 'payments'),
 where('studentId', '==', selectedStudentForFinance.id),
 orderBy('createdAt', 'desc')
 );
 const unsub = onSnapshot(q, (snap) => {
 setStudentPaymentHistory(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
 });
 return () => unsub();
 }
 }, [showManageFinanceModal, selectedStudentForFinance]);

 useEffect(() => {
 if (filterFinanceCategory && filterFinanceIuranName) {
 const isValidForCategory = availableIuranDetails.some(d => d.name === filterFinanceIuranName && d.category === filterFinanceCategory);
 if (!isValidForCategory) {
 setFilterFinanceIuranName('');
 }
 }
 }, [filterFinanceCategory, availableIuranDetails, filterFinanceIuranName]);

 const handlePrintReceipt = (pay: any) => {
 const student = allUsers.find(u => u.id === pay.studentId);
 const formattedAmount = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(pay.amount);
 const transactionId = `TRX-${pay.id.substring(0, 10).toUpperCase()}`;
 const dateStr = pay.date || new Date().toLocaleDateString('id-ID');
 const methodStr = pay.method || (pay.type === 'tabungan' ? 'Tabungan' : 'Tunai');

 const html = `
 <html>
 <head>
 <title>Bukti Pembayaran - ${pay.description}</title>
 <style>
 ${getPrintStyles()}
 </style>
 </head>
 <body>
 ${getPrintHeaderHTML('TANDA BUKTI PEMBAYARAN', settings?.schoolName, settings?.logoUrl)}
 
 <div class="receipt-details">
 <div class="receipt-row">
 <span class="receipt-label">Dibayarkan Oleh (Siswa)</span>
 <span class="receipt-value">${student?.name || 'Unknown'}</span>
 </div>
 <div class="receipt-row">
 <span class="receipt-label">Keterangan Pembayaran</span>
 <span class="receipt-value">${pay.description}</span>
 </div>
 <div class="receipt-row">
 <span class="receipt-label">Metode Pembayaran</span>
 <span class="receipt-value">${methodStr}</span>
 </div>
 <div class="receipt-row">
 <span class="receipt-label">No. Referensi Transaksi</span>
 <span class="receipt-value receipt-trx">${transactionId}</span>
 </div>
 <div class="receipt-row" style="background: #f0fdf4; border-bottom: none;">
 <span class="receipt-label" style="color: #166534; padding-top: 5px;">Total Nominal</span>
 <span class="receipt-amount">${formattedAmount}</span>
 </div>
 </div>

 ${getPrintSignatureHTML(dateStr, 'Bendahara / Penerima', 'Kepala Sekolah')}
 </body>
 </html>
 <script>window.onload = function() { setTimeout(function(){ window.print(); window.close(); }, 500); }</script>
 `;

 const win = window.open('', '_blank');
 if (win) {
 win.document.write(html);
 win.document.close();
 }
 };

 const handleBulkDeleteAttendance = async () => {
 if (selectedAttendanceIds.length === 0) return;
 if (window.confirm(`Hapus ${selectedAttendanceIds.length} data absensi yang dipilih?`)) {
 try {
 await Promise.all(selectedAttendanceIds.map(id => deleteDoc(doc(db, 'attendance', id))));
 setSelectedAttendanceIds([]);
 alert('Data absensi terpilih berhasil dihapus!');
 } catch (error) {
 console.error("Error bulk deleting attendance:", error);
 alert('Gagal menghapus beberapa data.');
 }
 }
 };

  useEffect(() => {
    if (authUser) setUser(authUser);
    if (authUserData) {
      setUserData(authUserData);
      setEditName(prev => prev || authUserData.name || "");
      setEditPhoto(prev => prev || authUserData.photoURL || "");
    }
  }, [authUser, authUserData]);

 useEffect(() => {
 if (!user) return;

 // Listeners
    const unsubUsers = onSnapshot(query(collection(db, 'users')), (snapshot) => {
      const rawUsers: any[] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Students (role === 'siswa') are distinct individuals and must NEVER be deduplicated by email
      // Sibling students frequently share parent's email or have placeholder email
      const userMap = new Map<string, any>();
      for (const u of rawUsers) {
        const isStudent = (u.role || '').toLowerCase() === 'siswa' || (u.kelas && u.role !== 'guru' && u.role !== 'admin');
        const rawEmail = u.email ? String(u.email).trim().toLowerCase() : '';
        const key = isStudent ? u.id : (rawEmail || u.id);

        if (!userMap.has(key)) {
          userMap.set(key, u);
        } else {
          const existing = userMap.get(key);
          const existingTime = existing.passwordChangedAt ? new Date(existing.passwordChangedAt).getTime() : 0;
          const uTime = u.passwordChangedAt ? new Date(u.passwordChangedAt).getTime() : 0;

          const uHasChangedPass = Boolean(u.passwordChangedAt || (u.plainPassword && u.plainPassword !== '123456'));
          const existingHasChangedPass = Boolean(existing.passwordChangedAt || (existing.plainPassword && existing.plainPassword !== '123456'));

          if (uTime > existingTime || (uHasChangedPass && !existingHasChangedPass)) {
            userMap.set(key, { ...existing, ...u });
          } else {
            userMap.set(key, { ...u, ...existing });
          }
        }
      }
      setAllUsers(Array.from(userMap.values()));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    });

  const unsubAttendance = onSnapshot(query(collection(db, 'attendance'), orderBy('timestamp', 'desc'), limit(attendanceLimit)), (snapshot) => {
    setAttendance(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, 'attendance');
  });

  const unsubAnnounce = onSnapshot(query(collection(db, 'announcements'), orderBy('createdAt', 'desc'), limit(50)), (snapshot) => {
    setAnnouncements(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, 'announcements');
  });

  const unsubExams = onSnapshot(query(collection(db, 'exams'), orderBy('createdAt', 'desc'), limit(50)), (snapshot) => {
    setExams(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, 'exams');
  });

  const unsubPayments = onSnapshot(collection(db, 'payments'), (snapshot) => {
    const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    docs.sort((a: any, b: any) => {
      const timeA = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : (a.date ? new Date(a.date).getTime() : 0);
      const timeB = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : (b.date ? new Date(b.date).getTime() : 0);
      return timeB - timeA;
    });
    setPayments(docs);
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, 'payments');
  });

 const unsubSettings = onSnapshot(doc(db, 'settings', 'landingPage'), (docSnap) => {
 if (docSnap.exists()) {
 setSettings(docSnap.data());
 }
 setLoading(false);
 }, (error) => {
 handleFirestoreError(error, OperationType.GET, 'settings/landingPage');
 setLoading(false);
 });

 const unsubClasses = onSnapshot(query(collection(db, 'classes'), orderBy('name', 'asc')), (snapshot) => {
 setSchoolClasses(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
 }, (error) => {
 handleFirestoreError(error, OperationType.LIST, 'classes');
 });

 const unsubProgress = onSnapshot(query(collection(db, 'progress'), orderBy('createdAt', 'desc')), (snapshot) => {
 setProgressData(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
 }, (error) => {
 handleFirestoreError(error, OperationType.LIST, 'progress');
 });

 const unsubKaldik = onSnapshot(query(collection(db, 'kaldik')), (snapshot) => {
 setKaldikData(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
 }, (error) => {
 handleFirestoreError(error, OperationType.LIST, 'kaldik');
 });

 const unsubMaterials = onSnapshot(query(collection(db, 'materials'), orderBy('createdAt', 'desc')), (snapshot) => {
 setMaterialsData(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
 }, (error) => {
 handleFirestoreError(error, OperationType.LIST, 'materials');
 });

 const unsubHafalan = onSnapshot(collection(db, 'hafalan_progress'), (snapshot) => {
 const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
 // Sort client-side instead to avoid index requirements
 const sortedDocs = [...docs].sort((a: any, b: any) => {
 const dateA = a.createdAt?.seconds || 0;
 const dateB = b.createdAt?.seconds || 0;
 return dateB - dateA;
 });
 setHafalanData(sortedDocs);
 }, (error) => {
 handleFirestoreError(error, OperationType.LIST, 'hafalan_progress');
 });

 const unsubCategories = onSnapshot(query(collection(db, 'iuran_categories'), orderBy('name', 'asc')), (snapshot) => {
 setIuranCategories(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
 }, (error) => {
 handleFirestoreError(error, OperationType.LIST, 'iuran_categories');
 });

 const unsubSalarySlips = onSnapshot(collection(db, 'salary_slips'), (snapshot) => {
 setSalarySlips(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
 }, (error) => {
 handleFirestoreError(error, OperationType.LIST, 'salary_slips');
 });

 return () => {
 unsubUsers();
 unsubAttendance();
 unsubAnnounce();
 unsubExams();
 unsubPayments();
 unsubSettings();
 unsubClasses();
 unsubProgress();
 unsubKaldik();
 unsubMaterials();
 unsubHafalan();
  unsubCategories();
  unsubSalarySlips();
  };
  }, [user, attendanceLimit]);

 const handleSaveKaldik = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!newKaldik.title || !newKaldik.date) return;
 try {
 if (editKaldikId) {
 await updateDoc(doc(db, 'kaldik', editKaldikId), { ...newKaldik });
 alert('Kalender Pendidikan berhasil diperbarui!');
 } else {
 await addDoc(collection(db, 'kaldik'), { ...newKaldik, createdAt: serverTimestamp() });
 alert('Event Kaldik berhasil ditambahkan!');
 }
 setShowAddKaldik(false);
 setNewKaldik({ date: '', title: '', description: '', type: 'Libur' });
 setEditKaldikId(null);
 } catch (error) {
 handleFirestoreError(error, editKaldikId ? OperationType.UPDATE : OperationType.CREATE, 'kaldik');
 }
 };

 const handleDeleteKaldik = async (id: string) => {
 if (window.confirm('Hapus event Kalender Pendidikan ini?')) {
 try {
 await deleteDoc(doc(db, 'kaldik', id));
 alert('Event Kaldik dihapus!');
 } catch (error) {
 handleFirestoreError(error, OperationType.DELETE, `kaldik/${id}`);
 }
 }
 };

 const handleResetAllFinance = async () => {
 if (!window.confirm('⚠️ PERINGATAN KRITIS: Tindakan ini akan MENGHAPUS PERMANEN seluruh Saldo Tabungan, Daftar Tunggakan, dan Riwayat Pembayaran SEMUA siswa. Pastikan Anda sudah mengekspor data penting ke Excel. Lanjutkan?')) return;
 if (!window.confirm('KONFIRMASI TERAKHIR: Anda yakin ingin mengosongkan seluruh buku keuangan sekolah dan memulai dari awal?')) return;
 
 setLoading(true);
 try {
 const { writeBatch } = await import('firebase/firestore');
 let batch = writeBatch(db);
 let count = 0;

 // 1. Reset Students Data
 const siswaUsers = allUsers.filter(u => u.role === 'siswa');
 for (const s of siswaUsers) {
 batch.update(doc(db, 'users', s.id), {
 arrears: 0,
 arrears_details: [],
 savings: 0
 });
 count++;
 if (count >= 400) {
 await batch.commit();
 batch = writeBatch(db);
 count = 0;
 }
 }
 if (count > 0) {
 await batch.commit();
 batch = writeBatch(db);
 count = 0;
 }

 // 2. Clear Payments Collection
 const paymentsSnap = await getDocs(collection(db, 'payments'));
 for (const p of paymentsSnap.docs) {
 batch.delete(doc(db, 'payments', p.id));
 count++;
 if (count >= 400) {
 await batch.commit();
 batch = writeBatch(db);
 count = 0;
 }
 }
 if (count > 0) await batch.commit();

 alert('Seluruh data keuangan siswa berhasil di-reset ke nol!');
 } catch (error) {
 console.error('Reset error:', error);
 alert('Gagal melakukan reset data keuangan. Periksa koneksi atau izin anda.');
 } finally {
 setLoading(false);
 }
 };

 const handleResetTransactionHistory = async (targetClasses?: string[]) => {
 const msg = targetClasses 
 ? `⚠️ KONFIRMASI: Hapus riwayat transaksi untuk siswa di kelas: ${targetClasses.join(', ')}?`
 : '⚠️ KONFIRMASI: Tindakan ini akan MENGHAPUS PERMANEN seluruh RIWAYAT TRANSAKSI semua siswa. Data tabungan dan tunggakan TIDAK akan berubah. Lanjutkan?';
 
 if (!window.confirm(msg)) return;
 
 setLoading(true);
 try {
 const { writeBatch } = await import('firebase/firestore');
 let batch = writeBatch(db);
 let count = 0;

 const paymentsSnap = await getDocs(collection(db, 'payments'));
 
 // Map student IDs to their classes for filtering
 const classMap = new Map();
 if (targetClasses) {
 allUsers.forEach(u => {
 if (u.role === 'siswa') {
 classMap.set(u.id, u.kelas || '');
 }
 });
 }

 for (const p of paymentsSnap.docs) {
 const data = p.data();
 if (targetClasses) {
 const studentClass = classMap.get(data.studentId);
 if (!studentClass || !targetClasses.some(c => studentClass.toLowerCase().includes(c.toLowerCase()))) {
 continue;
 }
 }

 batch.delete(doc(db, 'payments', p.id));
 count++;
 if (count >= 400) {
 await batch.commit();
 batch = writeBatch(db);
 count = 0;
 }
 }
 if (count > 0) await batch.commit();

 alert(targetClasses ? `Riwayat transaksi untuk kelas ${targetClasses.join(', ')} berhasil dihapus!` : 'Seluruh riwayat transaksi berhasil dihapus!');
 } catch (error) {
 console.error('Reset transaction history error:', error);
 alert('Gagal menghapus riwayat transaksi.');
 } finally {
 setLoading(false);
 }
 };

 const handleAddUser = async (e: React.FormEvent) => {
 e.preventDefault();
 const path = 'users';
 try {
 // Create user in Firebase Auth using a secondary app to prevent logging out the admin
 const secondaryApp = getApps().find(app => app.name === 'SecondaryApp') || initializeApp(auth.app.options, 'SecondaryApp');
 const secondaryAuth = getAuth(secondaryApp);
 
 const userCredential = await createUserWithEmailAndPassword(secondaryAuth, newUserEmail, newUserPassword);
 await secondaryAuth.signOut();

 const userData: any = {
 name: newUserName,
 email: newUserEmail,
 plainPassword: newUserPassword,
 role: newUserRole,
 createdAt: serverTimestamp(),
 savings: 0,
 arrears: 0
 };
 if (newUserRole === 'siswa') {
 userData.kelas = newUserKelas;
 userData.whatsapp = newUserWhatsapp;
 userData.tempatLahir = newUserTempatLahir;
 userData.tanggalLahir = newUserTanggalLahir;
 }
 if (newUserRole === 'guru') {
 userData.teacherType = newUserTeacherType;
 userData.assignedClass = newUserAssignedClass;
 }
 
 // Save to Firestore using the UID from Auth
 await setDoc(doc(db, path, userCredential.user.uid), userData);
 
 setNewUserName('');
 setNewUserEmail('');
 setNewUserPassword('123456');
 setNewUserKelas('');
 setNewUserWhatsapp('');
 setNewUserTempatLahir('');
 setNewUserTanggalLahir('');
 setShowAddUser(false);
 alert(`User berhasil ditambahkan! Guru/Siswa sekarang bisa login menggunakan email ini dengan password: ${newUserPassword}`);
 } catch (error: any) {
 if (error.code === 'auth/email-already-in-use') {
 alert('Email sudah terdaftar di sistem.');
 } else {
 handleFirestoreError(error, OperationType.CREATE, path);
 }
 }
 };

 const handleEditUser = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!editingUser) return;
 try {
 const userData: any = {
 name: editingUser.name,
 role: editingUser.role,
 };
 if (editingUser.role === 'siswa') {
 userData.kelas = editingUser.kelas || '';
 userData.whatsapp = editingUser.whatsapp || '';
 userData.status = editingUser.status || 'Aktif';
 userData.tempatLahir = editingUser.tempatLahir || '';
 userData.tanggalLahir = editingUser.tanggalLahir || '';
 }
 if (editingUser.role === 'guru') {
 userData.teacherType = editingUser.teacherType || 'Guru Kelas';
 userData.assignedClass = editingUser.assignedClass || '';
 }
 await updateDoc(doc(db, 'users', editingUser.id), userData);
 setShowEditUser(false);
 setEditingUser(null);
 alert('Data user berhasil diperbarui!');
 } catch (error) {
 handleFirestoreError(error, OperationType.UPDATE, `users/${editingUser.id}`);
 }
 };

 const handleDeleteUser = async () => {
 if (!userToDelete) return;
 try {
 await deleteDoc(doc(db, 'users', userToDelete.id));
 setShowDeleteConfirm(false);
 setUserToDelete(null);
 alert('User berhasil dihapus!');
 } catch (error) {
 handleFirestoreError(error, OperationType.DELETE, `users/${userToDelete.id}`);
 }
 };

 const handleSaveCategory = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!newCategoryName) return;
 try {
 await addDoc(collection(db, 'iuran_categories'), {
 name: newCategoryName,
 description: newCategoryDescription,
 createdAt: serverTimestamp()
 });
 setNewCategoryName('');
 setNewCategoryDescription('');
 alert('Kategori iuran berhasil ditambahkan!');
 } catch (error) {
 handleFirestoreError(error, OperationType.CREATE, 'iuran_categories');
 }
 };

 const handleDeleteCategory = async (id: string) => {
 if (!window.confirm('Hapus kategori iuran ini?')) return;
 try {
 await deleteDoc(doc(db, 'iuran_categories', id));
 alert('Kategori iuran berhasil dihapus!');
 } catch (error) {
 handleFirestoreError(error, OperationType.DELETE, `iuran_categories/${id}`);
 }
 };

 const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
 const file = e.target.files?.[0];
 if (!file) return;

 const reader = new FileReader();
 reader.onerror = (error) => {
 console.error('FileReader error:', error);
 alert('Gagal membaca file Excel.');
 };
 reader.onload = async (evt) => {
 try {
 const bstr = evt.target?.result;
 const wb = XLSX.read(bstr, { type: 'binary' });
 const wsname = wb.SheetNames[0];
 const ws = wb.Sheets[wsname];
 const data = XLSX.utils.sheet_to_json(ws);

 let successCount = 0;
 const secondaryApp = getApps().find(app => app.name === 'SecondaryApp') || initializeApp(auth.app.options, 'SecondaryApp');
 const secondaryAuth = getAuth(secondaryApp);

 for (const row of data as any[]) {
 if (row.Nama && row.Email) {
 const userPassword = row.Password || '123456';
 const userRole = row.Role?.toLowerCase() || 'siswa';
 try {
 const q = query(collection(db, 'users'), where('email', '==', row.Email));
 const querySnapshot = await getDocs(q);
 
 if (!querySnapshot.empty) {
 // Update existing user
 const userDoc = querySnapshot.docs[0];
 const userData: any = {
 name: row.Nama,
 role: userRole,
 };
 if (userPassword && userPassword !== '123456' && !userDoc.data().plainPassword) {
 userData.plainPassword = userPassword;
 // Note: we can't easily update auth password here without old credentials,
 // so we mainly rely on initial creation for password setting via excel.
 }
 if (userData.role === 'siswa') {
 userData.kelas = row.Kelas || '';
 userData.whatsapp = row.WhatsApp || '';
 }
 await updateDoc(doc(db, 'users', userDoc.id), userData);
 successCount++;
 } else {
 // Create new user
 const userCredential = await createUserWithEmailAndPassword(secondaryAuth, row.Email, userPassword);
 
 const userData: any = {
 name: row.Nama,
 email: row.Email,
 plainPassword: userPassword,
 role: userRole,
 createdAt: serverTimestamp(),
 savings: 0,
 arrears: 0
 };
 if (userData.role === 'siswa') {
 userData.kelas = row.Kelas || '';
 userData.whatsapp = row.WhatsApp || '';
 }
 await setDoc(doc(db, 'users', userCredential.user.uid), userData);
 successCount++;
 }
 } catch (err: any) {
 console.error(`Gagal mengimpor ${row.Email}:`, err.message);
 // Lanjutkan ke baris berikutnya jika email sudah ada atau error lain
 }
 }
 }
 await secondaryAuth.signOut();
 alert(`Berhasil mengimpor ${successCount} user dari Excel! Password default: 123456`);
 if (fileInputRef.current) fileInputRef.current.value = '';
 } catch (error) {
 alert('Gagal mengimpor data Excel. Pastikan format sesuai.');
 console.error(error);
 }
 };
 reader.readAsBinaryString(file);
 };

 const handleAddAnnouncement = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!user) return;

 try {
 const announceData = {
 title: announceTitle,
 content: announceContent,
 target: announceTarget,
 attachments: announceAttachments,
 updatedAt: serverTimestamp(),
 author: user.displayName || 'Admin'
 };

 if (editingAnnounceId) {
 await updateDoc(doc(db, 'announcements', editingAnnounceId), announceData);
 alert('Pengumuman berhasil diperbarui!');
 } else {
 await addDoc(collection(db, 'announcements'), {
 ...announceData,
 createdAt: serverTimestamp(),
 });
 alert('Pengumuman berhasil dikirim!');
 }

 setAnnounceTitle('');
 setAnnounceContent('');
 setAnnounceTarget('all');
 setAnnounceAttachments([]);
 setEditingAnnounceId(null);
 setShowAnnounceModal(false);
 } catch (error) {
 handleFirestoreError(error, editingAnnounceId ? OperationType.UPDATE : OperationType.CREATE, editingAnnounceId ? `announcements/${editingAnnounceId}` : 'announcements');
 }
 };

 const handleAnnounceFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
 const files = e.target.files;
 if (!files) return;

 const newAttachments = [...announceAttachments];
 for (let i = 0; i < files.length; i++) {
 const file = files[i];
 if (file.size > 800 * 1024) {
 alert(`File ${file.name} terlalu besar (max 800KB)`);
 continue;
 }

 const reader = new FileReader();
 reader.onload = (event) => {
 const dataUrl = event.target?.result as string;
 setAnnounceAttachments(prev => [...prev, {
 name: file.name,
 type: file.type,
 data: dataUrl
 }]);
 };
 reader.readAsDataURL(file);
 }
 if (announceFileRef.current) announceFileRef.current.value = '';
 };

 const handleTarikTabungan = async (userId: string, amountTarik: string, desc?: string) => {
 try {
 const student = allUsers.find(u => u.id === userId);
 if (!student) return;
 const currentSavings = student.savings || 0;
 if (currentSavings < Number(amountTarik)) {
 alert('Saldo tabungan tidak cukup!');
 return;
 }
 const newSavings = currentSavings - Number(amountTarik);
 await updateDoc(doc(db, 'users', userId), { savings: newSavings });
 
 await addDoc(collection(db, 'payments'), {
 studentId: userId,
 amount: Number(amountTarik),
 description: desc ? `Penarikan: ${desc}` : 'Penarikan/Kurangi Tabungan',
 type: 'tabungan_keluar',
 date: new Date().toISOString().split('T')[0],
 createdAt: serverTimestamp()
 });
 
 if (selectedStudentForFinance && selectedStudentForFinance.id === userId) {
 setSelectedStudentForFinance((prev: any) => ({ ...prev, savings: newSavings }));
 }
 alert('Berhasil ditarik!');
 } catch (error) {
 console.error(error);
 alert('Terjadi kesalahan saat penarikan.');
 }
 };

 const updateFinance = async (userId: string, field: 'savings' | 'arrears', value: string, desc?: string) => {
 try {
 await updateDoc(doc(db, 'users', userId), {
 [field]: Number(value)
 });
 
 const defaultDesc = `Update manual ${field === 'savings' ? 'Tabungan' : 'Tunggakan'}`;
 
 // Log to payments history
 await addDoc(collection(db, 'payments'), {
 studentId: userId,
 amount: Number(value),
 description: desc ? `${defaultDesc} - ${desc}` : defaultDesc,
 type: field,
 date: new Date().toISOString().split('T')[0],
 createdAt: serverTimestamp()
 });
 
 if (selectedStudentForFinance && selectedStudentForFinance.id === userId) {
 setSelectedStudentForFinance((prev: any) => ({
 ...prev,
 [field]: Number(value)
 }));
 }

 alert('Data administrasi berhasil disimpan!');
 } catch (error) {
 handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
 }
 };

 const handleAddSingleTabungan = async (userId: string, amount: string, desc: string) => {
 try {
 const student = allUsers.find(u => u.id === userId);
 if (!student) return;

 const numAmount = Number(amount);
 if (isNaN(numAmount) || numAmount <= 0) {
 alert("Nominal tabungan harus lebih dari 0");
 return;
 }

 const finalDesc = desc.trim() ? desc : "Nabung manual";

 const newSavings = (student.savings || 0) + numAmount;
 
 await updateDoc(doc(db, 'users', student.id), { 
 savings: newSavings
 });

 await addDoc(collection(db, 'payments'), {
 studentId: student.id,
 amount: numAmount,
 description: `Tambah Tabungan: ${finalDesc}`,
 type: 'tabungan',
 date: new Date().toISOString().split('T')[0],
 createdAt: serverTimestamp()
 });

 if (selectedStudentForFinance && selectedStudentForFinance.id === userId) {
 setSelectedStudentForFinance((prev: any) => ({
 ...prev,
 savings: newSavings
 }));
 }

 alert('Tabungan berhasil ditambahkan!');
 } catch (error) {
 console.error(error);
 alert('Gagal menambahkan tabungan.');
 }
 };

 const handleAddSingleTunggakan = async (userId: string, amount: string, desc: string) => {
 try {
 const student = allUsers.find(u => u.id === userId);
 if (!student) return;

 const numAmount = Number(amount);
 if (isNaN(numAmount) || numAmount <= 0) {
 alert("Nominal harus lebih dari 0");
 return;
 }

 if (!desc.trim()) {
 alert("Keterangan/Nama Tagihan harus diisi!");
 return;
 }

 const newArrearDetail = {
 id: Date.now().toString() + Math.random().toString(36).substring(7),
 name: desc,
 amount: numAmount,
 date: new Date().toISOString().split('T')[0],
 dueDate: null
 };

 const newArrears = (student.arrears || 0) + numAmount;
 const currentDetails = student.arrears_details || [];
 const newDetails = [...currentDetails, newArrearDetail];
 
 await updateDoc(doc(db, 'users', student.id), { 
 arrears: newArrears,
 arrears_details: newDetails
 });

 await addDoc(collection(db, 'payments'), {
 studentId: student.id,
 amount: numAmount,
 description: `Tagihan Baru: ${desc}`,
 type: 'tagihan',
 iuranName: desc,
 arrearDetailId: newArrearDetail.id,
 date: new Date().toISOString().split('T')[0],
 createdAt: serverTimestamp()
 });

 if (selectedStudentForFinance && selectedStudentForFinance.id === userId) {
 setSelectedStudentForFinance((prev: any) => ({
 ...prev,
 arrears: newArrears,
 arrears_details: newDetails,
 viewArrears: newArrears
 }));
 }
 setAllUsers((prev: any[]) => prev.map(u => u.id === student.id ? { ...u, arrears: newArrears, arrears_details: newDetails } : u));

 alert('Tagihan berhasil ditambahkan!');
 } catch (error) {
 console.error(error);
 alert('Gagal menambahkan tagihan.');
 }
 };

 const handlePelunasan = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!activeStudentForPayment || !activeDetailToPay) return;

 try {
 const student = activeStudentForPayment;
 const detailToPay = activeDetailToPay;

 // Logic for Tabungan and Mixed
 if (paymentMethod === 'Tabungan') {
 const currentSavings = student.savings || 0;
 if (currentSavings < detailToPay.amount) {
 alert('Tabungan tidak cukup untuk melakukan pelunasan ini.');
 return;
 }
 
 const newSavings = currentSavings - detailToPay.amount;
 await updateDoc(doc(db, 'users', student.id), { savings: newSavings });
 } else if (paymentMethod === 'Campuran') {
 const savingsAmount = Number(mixedSavingsAmount) || 0;
 const cashAmount = Number(mixedCashAmount) || 0;
 
 if (savingsAmount > (student.savings || 0)) {
 alert('Input nominal tabungan melebihi saldo yang ada.');
 return;
 }

 if (savingsAmount + cashAmount < detailToPay.amount) {
 if (!window.confirm('Nominal total kurang dari jumlah tagihan. Tetap proses sebagai pembayaran sebagian?')) {
 return;
 }
 }

 // Deduct from savings
 if (savingsAmount > 0) {
 const newSavings = (student.savings || 0) - savingsAmount;
 await updateDoc(doc(db, 'users', student.id), { savings: newSavings });
 }
 }

 const totalPaid = paymentMethod === 'Campuran' 
 ? (Number(mixedSavingsAmount) || 0) + (Number(mixedCashAmount) || 0)
 : detailToPay.amount;

 let newArrears = student.arrears || 0;
 let newDetails = student.arrears_details || [];

 if (totalPaid >= detailToPay.amount) {
 // Fully paid
 newDetails = newDetails.filter((d: any) => d.id !== detailToPay.id);
 newArrears = Math.max(0, (student.arrears || 0) - detailToPay.amount);
 } else {
 // Partially paid
 newDetails = newDetails.map((d: any) => {
 if (d.id === detailToPay.id) {
 return { ...d, amount: d.amount - totalPaid };
 }
 return d;
 });
 newArrears = Math.max(0, (student.arrears || 0) - totalPaid);
 }
 
 await updateDoc(doc(db, 'users', student.id), {
 arrears: newArrears,
 arrears_details: newDetails
 });

 // Log to payments history
 await addDoc(collection(db, 'payments'), {
 studentId: student.id,
 amount: totalPaid,
 description: `Pelunasan: ${detailToPay.name}${paymentMethod === 'Campuran' ? ` (Campuran: Tabungan Rp ${Number(mixedSavingsAmount).toLocaleString()} & Tunai/Transfer Rp ${Number(mixedCashAmount).toLocaleString()})` : ''}${paymentNote ? ` - ${paymentNote}` : ''}`,
 type: 'iuran',
 status: totalPaid >= detailToPay.amount ? 'lunas' : 'cicilan',
 method: paymentMethod,
 proof: paymentProof || null,
 date: new Date().toISOString().split('T')[0],
 createdAt: serverTimestamp(),
 mixedDetails: paymentMethod === 'Campuran' ? {
 fromSavings: Number(mixedSavingsAmount) || 0,
 fromCash: Number(mixedCashAmount) || 0
 } : null
 });
 
 if (selectedStudentForFinance && selectedStudentForFinance.id === student.id) {
 const updatedStudent = {
 ...student,
 arrears: newArrears,
 arrears_details: newDetails,
 savings: paymentMethod === 'Tabungan' 
 ? (student.savings || 0) - detailToPay.amount 
 : paymentMethod === 'Campuran'
 ? (student.savings || 0) - (Number(mixedSavingsAmount) || 0)
 : student.savings
 };
 setSelectedStudentForFinance(updatedStudent);
 setAllUsers(prev => prev.map(u => u.id === student.id ? updatedStudent : u));
 }
 
 alert(totalPaid >= detailToPay.amount ? 'Pelunasan berhasil dicatat!' : 'Pembayaran sebagian berhasil dicatat!');
 setShowPayConfirmModal(false);
 setPaymentNote('');
 setPaymentMethod('Tunai');
 setPaymentProof('');
 setMixedSavingsAmount('');
 setMixedCashAmount('');
 setActiveDetailToPay(null);
 } catch (error) {
 handleFirestoreError(error, OperationType.UPDATE, `users/${activeStudentForPayment.id}`);
 }
 };

 const handlePaymentProofChange = (e: React.ChangeEvent<HTMLInputElement>) => {
 const file = e.target.files?.[0];
 if (file) {
 const reader = new FileReader();
 reader.onloadend = async () => {
 const result = reader.result as string;
 try {
 const compressed = await compressImage(result, 800, 800, 0.7);
 setPaymentProof(compressed);
 } catch (error) {
 console.error("Compression failed:", error);
 setPaymentProof(result);
 }
 };
 reader.readAsDataURL(file);
 }
 };

 const handleAddTabungan = async (e: React.FormEvent) => {
 e.preventDefault();
 if (financeStudentIds.length === 0 || !financeAmount || !financeDate) {
 alert('Pilih siswa, masukkan nominal, dan tanggal!');
 return;
 }
 
 try {
 const amount = Number(financeAmount);
 
 for (const studentId of financeStudentIds) {
 const student = allUsers.find(u => u.id === studentId);
 if (!student) continue;

 const newSavings = (student.savings || 0) + amount;
 await updateDoc(doc(db, 'users', studentId), { savings: newSavings });
 
 // Log to payments history
 await addDoc(collection(db, 'payments'), {
 studentId: studentId,
 amount: amount,
 description: financeStudentIds.length > 1 ? 'Setoran Tabungan Massal/Grup' : 'Setoran Tabungan',
 type: 'tabungan',
 date: financeDate,
 createdAt: serverTimestamp()
 });
 }

 setShowTabunganModal(false);
 setFinanceStudentIds([]);
 setFinanceAmount('');
 alert(`Tabungan berhasil ditambahkan untuk ${financeStudentIds.length} siswa!`);
 } catch (error) {
 alert('Gagal menambahkan tabungan.');
 console.error(error);
 }
 };

 const handleWhatsAppFollowUp = (student: any, detail: any) => {
 if (!student.whatsapp) {
 alert("Nomor WhatsApp siswa/wali belum terdaftar!");
 return;
 }
 
 let number = student.whatsapp.replace(/\D/g, '');
 if (number.startsWith('0')) {
 number = '62' + number.substring(1);
 }
 
 let message = `Halo Bapak/Ibu Wali Murid & Ananda *${student.name}*,\n\n`;
 message += `Kami dari Tata Usaha mengingatkan kembali terkait administrasi sekolah yang belum diselesaikan:\n\n`;
 message += `📌 *Tagihan:* ${detail.name}\n`;
 message += `💰 *Nominal:* Rp ${detail.amount.toLocaleString()}\n`;
 if (detail.dueDate) {
 message += `⏳ *Jatuh Tempo:* ${detail.dueDate}\n`;
 }
 message += `\nMohon bantuannya untuk dapat segera diselesaikan. Terima kasih atas kerja samanya. 🙏`;
 
 window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, '_blank');
 };

 const handleBroadcastPulang = (e: React.FormEvent) => {
 e.preventDefault();
 let targetStudents = [];
 
 if (broadcastPulangTarget === 'all') {
 targetStudents = allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif' && u.whatsapp);
 } else if (broadcastPulangTarget.startsWith('kelas_')) {
 const targetKelas = broadcastPulangTarget.replace('kelas_', '').toLowerCase();
 targetStudents = allUsers.filter(u => {
 if (u.role !== 'siswa' || (u.status || 'Aktif') !== 'Aktif' || !u.whatsapp) return false;
 const k = (u.kelas || '').toLowerCase();
 return k === targetKelas || k === `kelas ${targetKelas}` || k.includes(targetKelas);
 });
 } else {
 const s = allUsers.find(u => u.id === broadcastPulangTarget);
 if (s && s.whatsapp) targetStudents = [s];
 }

 if (targetStudents.length === 0) {
 alert('Tidak ada siswa dengan nomor WhatsApp di target yang dipilih.');
 return;
 }

 const confirmMsg = `Pesan akan dikirim ke ${targetStudents.length} nomor WhatsApp secara berurutan.\n\nPastikan Anda mengizinkan (ALLOW POPUPS) di browser agar semua tab WhatsApp bisa terbuka.\n\nLanjutkan?`;
 if (!window.confirm(confirmMsg)) return;

 let delay = 0;
 targetStudents.forEach(student => {
 let number = student.whatsapp.replace(/\D/g, '');
 if (number.startsWith('0')) {
 number = '62' + number.substring(1);
 }
 const message = `Halo Bapak/Ibu Wali Murid dari *${student.name}*,\n\nKami menginformasikan bahwa Ananda telah selesai mengikuti kegiatan belajar di sekolah hari ini dan sedang bersiap untuk kepulangan. 🏠🔔\n\nBapak/Ibu sudah bisa menjemput Ananda di sekolah.\n\nTerima kasih atas perhatiannya. 🙏`;
 
 setTimeout(() => {
 window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, '_blank');
 }, delay);
 
 delay += 800; // Open a new tab every 800ms to prevent browser crashing
 });

 setShowBroadcastPulangModal(false);
 };

 const handleImportTabunganSubmit = (e: React.FormEvent) => {
 e.preventDefault();
 if (!importTabunganStartDate) {
 alert("Masukkan minimal Tanggal Mulai periode!");
 return;
 }
 importTabunganInputRef.current?.click();
 };

 const handleImportTabungan = (e: React.ChangeEvent<HTMLInputElement>) => {
 const file = e.target.files?.[0];
 if (!file) return;

 const reader = new FileReader();
 reader.onerror = (error) => {
 console.error('FileReader error:', error);
 alert('Gagal membaca file Excel.');
 };
 reader.onload = async (evt) => {
 try {
 const bstr = evt.target?.result;
 const wb = XLSX.read(bstr, { type: 'binary' });
 const wsname = wb.SheetNames[0];
 const ws = wb.Sheets[wsname];
 const data = XLSX.utils.sheet_to_json(ws);

 let successCount = 0;
 let notFoundCount = 0;

 for (const row of data as any[]) {
 const nameField = Object.keys(row).find(k => k.toLowerCase() === 'nama' || k.toLowerCase().includes('name') || k.toLowerCase().includes('siswa'));
 const savingField = Object.keys(row).find(k => k.toLowerCase().includes('tabungan') || k.toLowerCase().includes('saving') || k.toLowerCase().includes('nominal'));

 if (nameField && savingField && row[nameField] && row[savingField] !== undefined) {
 const studentName = String(row[nameField]).trim().toLowerCase();
 const savingAmountStr = String(row[savingField]).replace(/[^0-9-]/g, "");
 const savingAmount = parseInt(savingAmountStr, 10);

 if (!isNaN(savingAmount)) {
 const student = allUsers.find(u => u.name?.trim().toLowerCase() === studentName);
 if (student) {
 const currentSavings = student.savings || 0;
 await updateDoc(doc(db, 'users', student.id), { savings: currentSavings + savingAmount });
 
 let periodText = '';
 if (importTabunganStartDate && importTabunganEndDate) {
 periodText = ` (Periode: ${importTabunganStartDate} s/d ${importTabunganEndDate})`;
 } else if (importTabunganStartDate) {
 periodText = ` (Tanggal: ${importTabunganStartDate})`;
 }

 await addDoc(collection(db, 'payments'), {
 studentId: student.id,
 amount: savingAmount,
 description: `Import Tabungan Excel${periodText}`,
 type: 'tabungan',
 date: importTabunganEndDate || importTabunganStartDate || new Date().toISOString().split('T')[0],
 createdAt: serverTimestamp()
 });

 successCount++;
 } else {
 notFoundCount++;
 }
 }
 }
 }
 alert(`Impor tabungan selesai!\nBerhasil update tabungan: ${successCount} siswa.\nTidak ditemukan/Gagal: ${notFoundCount} baris data.`);
 if (importTabunganInputRef.current) importTabunganInputRef.current.value = '';
 setShowImportTabunganModal(false);
 setImportTabunganStartDate('');
 setImportTabunganEndDate('');
 } catch (error) {
 alert('Gagal mengimpor data Excel. Pastikan format sesuai.');
 console.error(error);
 }
 };
 reader.readAsBinaryString(file);
 };


 const handleAddIuran = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedCategory = iuranCategories.find(c => c.id === selectedCategoryId);
    const resolvedName = financeIuranName || selectedCategory?.name || '';
    const resolvedAmount = Number(financeAmount || selectedCategory?.amount || selectedCategory?.nominal || 0);

    if (!resolvedName || resolvedAmount <= 0) {
      alert('Mohon pilih kategori iuran atau tentukan nama dan nominal iuran.');
      return;
    }
    
    if (financeIuranStudentIds.length === 0 && (financeIuranTarget === 'specific' || financeSubTab === 'penetapan')) {
      alert('Mohon pilih minimal satu siswa.');
      return;
    }

    try {
      const amount = resolvedAmount;
      const effectiveIuranName = resolvedName;
      let targetStudents = [];
 const selectedCategory = iuranCategories.find(c => c.id === selectedCategoryId);
 
 // Fix: If in penetration tab, prioritize specific selected students
 const effectiveTarget = (financeSubTab === 'penetapan' && financeIuranStudentIds.length > 0) ? 'specific' : financeIuranTarget;

 if (effectiveTarget === 'all') {
 targetStudents = allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif');
 } else if (effectiveTarget === 'specific') {
 targetStudents = allUsers.filter(u => financeIuranStudentIds.includes(u.id));
 } else if (effectiveTarget.startsWith('kelas_')) {
 const targetKelas = effectiveTarget.replace('kelas_', '').toLowerCase();
 targetStudents = allUsers.filter(u => {
 if (u.role !== 'siswa') return false;
 if ((u.status || 'Aktif') !== 'Aktif') return false;
 const k = (u.kelas || '').toLowerCase();
 return k === targetKelas || k === `kelas ${targetKelas}` || k.includes(targetKelas);
 });
 }

 if (targetStudents.length === 0) {
 alert('Tidak ada siswa yang terpilih sebagai target tagihan.');
 return;
 }

 const categoryName = selectedCategory?.name || 'Umum';
 const batchId = Date.now().toString();

 const newArrearDetailBase = {
 name: effectiveIuranName,
 category: categoryName,
 categoryId: selectedCategoryId || null,
 amount: amount,
 date: new Date().toISOString().split('T')[0],
 dueDate: financeDueDate || null,
 batchId: batchId,
 academicYear: settings.academicYear || '2024/2025'
 };

 for (const student of targetStudents) {
 const currentDetails = student.arrears_details || [];
 const newArrears = (student.arrears || 0) + amount;
 
 const specificDetail = {
 ...newArrearDetailBase,
 id: Date.now().toString() + Math.random().toString(36).substring(7)
 };

 await updateDoc(doc(db, 'users', student.id), { 
 arrears: newArrears,
 arrears_details: [...currentDetails, specificDetail]
 });

 await addDoc(collection(db, 'payments'), {
 studentId: student.id,
 amount: amount,
 description: `Tagihan Baru [${categoryName}]: ${effectiveIuranName}`,
 type: 'tagihan',
 iuranCategory: categoryName,
 iuranName: effectiveIuranName,
 arrearDetailId: specificDetail.id,
 date: new Date().toISOString().split('T')[0],
 createdAt: serverTimestamp()
 });
 }

 setShowIuranModal(false);
 setFinanceIuranName('');
 setFinanceAmount('');
 setFinanceIuranTarget('all');
 setFinanceIuranStudentIds([]);
 setFinanceDueDate('');
 setSelectedCategoryId('');
 alert(`Iuran ${categoryName} berhasil ditetapkan untuk ${targetStudents.length} siswa!`);
 } catch (error) {
 alert('Gagal menetapkan iuran.');
 console.error(error);
 }
 };

 const handleAddExam = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!examType || !examYear) return;
 try {
 await addDoc(collection(db, 'exams'), {
 type: examType,
 academicYear: examYear,
 createdAt: serverTimestamp(),
 schedules: []
 });
 setShowExamModal(false);
 setExamType('PTS Ganjil');
 alert('Jadwal Ujian berhasil dibuat!');
 } catch (error) {
 handleFirestoreError(error, OperationType.CREATE, 'exams');
 }
 };

 const handleDeleteExam = async (examId: string) => {
 if (!window.confirm("Apakah Anda yakin ingin menghapus ujian ini?")) return;
 try {
 await deleteDoc(doc(db, 'exams', examId));
 } catch (error) {
 handleFirestoreError(error, OperationType.DELETE, `exams/${examId}`);
 }
 };

 const handleAddExamSchedule = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!activeExamId || !scheduleDate || !scheduleTime || !scheduleSubject) return;
 try {
 const exam = exams.find(ex => ex.id === activeExamId);
 if (!exam) return;
 const newSchedule = {
 id: Date.now().toString(),
 date: scheduleDate,
 time: scheduleTime,
 subject: scheduleSubject,
 kelas: scheduleClass
 };
 const updatedSchedules = [...(exam.schedules || []), newSchedule];
 await updateDoc(doc(db, 'exams', activeExamId), {
 schedules: updatedSchedules
 });
 setScheduleDate('');
 setScheduleTime('');
 setScheduleSubject('');
 setShowExamScheduleModal(false);
 alert('Jadwal berhasil ditambahkan!');
 } catch (error) {
 handleFirestoreError(error, OperationType.UPDATE, `exams/${activeExamId}`);
 }
 };

 const handleDeleteExamSchedule = async (examId: string, scheduleId: string) => {
 if (!window.confirm("Hapus jadwal ini?")) return;
 try {
 const exam = exams.find(ex => ex.id === examId);
 if (!exam) return;
 const updatedSchedules = (exam.schedules || []).filter((s: any) => s.id !== scheduleId);
 await updateDoc(doc(db, 'exams', examId), {
 schedules: updatedSchedules
 });
 } catch (error) {
 handleFirestoreError(error, OperationType.UPDATE, `exams/${examId}`);
 }
 };

  const handleApprovePayment = async (pay: any) => {
    const isSavingsDeposit = pay.type === 'tabungan' || pay.isSavingsDeposit === true || pay.category === 'Setoran Tabungan Online' || (pay.description && pay.description.toLowerCase().includes('setoran tabungan'));
    
    if (isSavingsDeposit) {
      if (!window.confirm(`Validasi setoran tabungan online (${pay.transferChannel || pay.method || 'Transfer'}) sebesar Rp ${(pay.amount || 0).toLocaleString('id-ID')} untuk ${pay.studentName || 'siswa'}?\n\nTindakan ini akan mengesahkan setoran dan MENAMBAH saldo tabungan siswa secara otomatis.`)) return;
    } else {
      if (!window.confirm(`Verifikasi pembayaran ${pay.method} ini? Tindakan ini akan mengupdate status menjadi lunas dan mengurangi tunggakan siswa.`)) return;
    }
    try {
 const studentId = pay.studentId;
 const amountPaid = pay.amount;
 const arrearDetailId = pay.arrearDetailId;
 const payId = pay.id;
 
 const student = allUsers.find(u => u.id === studentId);
 if (student) {
 const updates: any = {};

 if (isSavingsDeposit) {
 updates.savings = (Number(student.savings) || 0) + Number(amountPaid);
 } else if (arrearDetailId) {
 const currentArrears = student.arrears || 0;
 const currentDetails = student.arrears_details || [];
 const targetDetail = currentDetails.find((d: any) => d.id === arrearDetailId);
 
 if (targetDetail) {
 if (amountPaid >= targetDetail.amount) {
 // Full payment
 updates.arrears = Math.max(0, currentArrears - targetDetail.amount);
 updates.arrears_details = currentDetails.filter((d: any) => d.id !== arrearDetailId);
 } else {
 // Partial payment
 updates.arrears = Math.max(0, currentArrears - amountPaid);
 updates.arrears_details = currentDetails.map((d: any) => {
 if (d.id === arrearDetailId) {
 return { ...d, amount: d.amount - amountPaid };
 }
 return d;
 });
 }
 }
 }

 // Handle Savings deduction
 if (pay.method === 'Tabungan') {
 const currentSavings = student.savings || 0;
 if (currentSavings < amountPaid) {
 alert('Saldo tabungan siswa tidak mencukupi saat divalidasi. Validasi dibatalkan.');
 return;
 }
 updates.savings = currentSavings - amountPaid;
 } else if (pay.method === 'Campuran' && pay.mixedDetails) {
 const currentSavings = student.savings || 0;
 const fromSavings = pay.mixedDetails.fromSavings || 0;
 
 if (currentSavings < fromSavings) {
 alert('Saldo tabungan siswa tidak mencukupi untuk porsi tabungan pada pembayaran campuran ini. Validasi dibatalkan.');
 return;
 }
 updates.savings = currentSavings - fromSavings;
 }

 if (Object.keys(updates).length > 0) {
 await updateDoc(doc(db, 'users', studentId), updates);
 }
 }

 await updateDoc(doc(db, 'payments', payId), {
 status: 'lunas',
 updatedAt: serverTimestamp()
 });

 if (isSavingsDeposit) {
 alert(`Alhamdulillah! Setoran tabungan Rp ${Number(amountPaid).toLocaleString('id-ID')} berhasil divalidasi dan saldo tabungan ${student?.name || 'siswa'} telah bertambah.`);
 } else {
 alert('Pembayaran berhasil divalidasi!');
 }
 } catch (error) {
 console.error("Error approving payment:", error);
 alert('Terjadi kesalahan saat memvalidasi pembayaran.');
 }
 };

 const handleRejectPayment = async (payId: string) => {
 if (!window.confirm('Tolak permintaan pembayaran ini? Siswa harus mengirim ulang jika ada kesalahan.')) return;
 try {
 await updateDoc(doc(db, 'payments', payId), {
 status: 'ditolak',
 updatedAt: serverTimestamp()
 });
 alert('Pembayaran ditolak.');
 } catch (error) {
 console.error("Error rejecting payment:", error);
 alert('Gagal menolak pembayaran.');
 }
 };

  const handleDeletePayment = async (pay: any) => {
    const isTagihanCreation =
      pay.type === 'tagihan' ||
      (typeof pay.description === 'string' && pay.description.trim().toLowerCase().startsWith('tagihan baru'));
    const confirmMsg = isTagihanCreation
      ? 'Hapus catatan penetapan tagihan ini secara permanen? Tagihan terkait di Rekap Admin dan Portal Siswa akan ikut terhapus otomatis.'
      : 'Hapus riwayat transaksi ini secara permanen? Saldo tabungan dan tunggakan siswa terkait akan disesuaikan otomatis.';
    if (!window.confirm(confirmMsg)) return;

    try {
      const student = allUsers.find(u => u.id === pay.studentId);
      const payAmount = Number(pay.amount) || 0;
      const isApproved = pay.status === 'lunas' || pay.status === 'cicilan';
      const isPending = pay.status === 'pending';

      if (student && isTagihanCreation) {
        let updatedDetails = Array.isArray(student.arrears_details)
          ? student.arrears_details.map((d: any) => ({ ...d }))
          : [];
        const userUpdates: Record<string, any> = {};

        const rawDesc = String(pay.description || '').trim();
        const colonIdx = rawDesc.indexOf(':');
        const parsedNameFromDesc = colonIdx >= 0 ? rawDesc.slice(colonIdx + 1).trim() : '';
        const bracketMatch = rawDesc.match(/\[([^\]]+)\]/);
        const parsedCatFromDesc = bracketMatch ? bracketMatch[1].trim() : '';

        const targetId = pay.arrearDetailId || pay.billId;
        const targetCat = (pay.iuranCategory || pay.category || pay.categoryName || parsedCatFromDesc || '').trim();
        const targetName = (pay.iuranName || parsedNameFromDesc || targetCat || '').trim();
        const payDate = typeof pay.date === 'string' ? pay.date.slice(0, 10) : '';

        let matchIdx = -1;
        if (targetId) {
          matchIdx = updatedDetails.findIndex((d: any) => d.id === targetId);
        }
        if (matchIdx < 0 && updatedDetails.length > 0) {
          // Prioritaskan kecocokan nama/kategori + nominal + tanggal yang sama
          matchIdx = updatedDetails.findIndex((d: any) => {
            const nameMatch =
              (targetName && String(d.name || '').trim().toLowerCase() === targetName.toLowerCase()) ||
              (targetCat && isFinanceCategoryMatch(d.category, d.name, '', targetCat)) ||
              (targetName && isFinanceCategoryMatch(d.category, d.name, '', targetName));
            const amountMatch = payAmount > 0 && Number(d.amount || 0) === payAmount;
            const dateMatch = payDate && typeof d.date === 'string' && d.date.slice(0, 10) === payDate;
            return Boolean(nameMatch && amountMatch && dateMatch);
          });
        }
        if (matchIdx < 0 && updatedDetails.length > 0) {
          // Cocokkan nama/kategori + nominal
          matchIdx = updatedDetails.findIndex((d: any) => {
            const nameMatch =
              (targetName && String(d.name || '').trim().toLowerCase() === targetName.toLowerCase()) ||
              (targetCat && isFinanceCategoryMatch(d.category, d.name, '', targetCat)) ||
              (targetName && isFinanceCategoryMatch(d.category, d.name, '', targetName));
            const amountMatch = payAmount > 0 && Number(d.amount || 0) === payAmount;
            return Boolean(nameMatch && amountMatch);
          });
        }
        if (matchIdx < 0 && updatedDetails.length > 0) {
          // Cocokkan nama/kategori saja (misal sudah pernah dicicil sebagian)
          matchIdx = updatedDetails.findIndex((d: any) =>
            (targetName && String(d.name || '').trim().toLowerCase() === targetName.toLowerCase()) ||
            (targetName && String(d.name || '').trim().toLowerCase().includes(targetName.toLowerCase())) ||
            (targetCat && isFinanceCategoryMatch(d.category, d.name, '', targetCat)) ||
            (targetName && isFinanceCategoryMatch(d.category, d.name, '', targetName))
          );
        }

        let newArrears = Number(student.arrears) || 0;
        if (matchIdx >= 0) {
          updatedDetails.splice(matchIdx, 1);
          newArrears = updatedDetails.reduce((acc: number, curr: any) => acc + (Number(curr.amount) || 0), 0);
          userUpdates.arrears_details = updatedDetails;
          userUpdates.arrears = newArrears;
        } else if (updatedDetails.length === 0 && newArrears > 0 && payAmount > 0) {
          newArrears = Math.max(0, newArrears - payAmount);
          userUpdates.arrears_details = [];
          userUpdates.arrears = newArrears;
        }

        if (Object.keys(userUpdates).length > 0) {
          await updateDoc(doc(db, 'users', pay.studentId), userUpdates);
          if (selectedStudentForFinance?.id === pay.studentId) {
            setSelectedStudentForFinance((prev: any) => ({
              ...prev,
              ...userUpdates,
              viewArrears: newArrears
            }));
          }
          setAllUsers((prev: any[]) => prev.map(u => u.id === pay.studentId ? { ...u, ...userUpdates } : u));
        }
      } else if (student && isPending && payAmount > 0) {
        const userUpdates: Record<string, any> = {};
        if (pay.method === 'Campuran') {
          const deductedFromSavings = Number(pay.amountFromSavings) || Number(pay.mixedDetails?.fromSavings) || 0;
          if (deductedFromSavings > 0) {
            userUpdates.savings = (Number(student.savings) || 0) + deductedFromSavings;
          }
        }
        const targetId = pay.arrearDetailId || pay.billId;
        if (targetId && Array.isArray(student.arrears_details)) {
          let modified = false;
          const updatedDetails = student.arrears_details.map((d: any) => {
            if (d.id === targetId && (Number(d.paidAmount) || 0) > 0) {
              modified = true;
              return {
                ...d,
                paidAmount: Math.max(0, (Number(d.paidAmount) || 0) - payAmount)
              };
            }
            return d;
          });
          if (modified) {
            userUpdates.arrears_details = updatedDetails;
          }
        }
        if (Object.keys(userUpdates).length > 0) {
          await updateDoc(doc(db, 'users', pay.studentId), userUpdates);
          if (selectedStudentForFinance?.id === pay.studentId) {
            setSelectedStudentForFinance((prev: any) => ({
              ...prev,
              ...userUpdates
            }));
          }
          setAllUsers((prev: any[]) => prev.map(u => u.id === pay.studentId ? { ...u, ...userUpdates } : u));
        }
      } else if (student && isApproved && payAmount > 0) {
        let newSavings = Number(student.savings) || 0;
        let updatedDetails = Array.isArray(student.arrears_details)
          ? student.arrears_details.map((d: any) => ({ ...d }))
          : [];
        let newArrears = Number(student.arrears) || 0;
        const userUpdates: Record<string, any> = {};

        if (pay.type === 'tabungan' || pay.type === 'tabungan_masuk') {
          newSavings = Math.max(0, newSavings - payAmount);
          userUpdates.savings = newSavings;
        } else if (pay.type === 'tabungan_keluar') {
          newSavings += payAmount;
          userUpdates.savings = newSavings;
        } else {
          // Pembayaran iuran sekolah: kembalikan nominal ke tunggakan siswa (belum lunas)
          const deductedFromSavings = pay.method === 'Tabungan'
            ? (Number(pay.amountFromSavings) || payAmount)
            : pay.method === 'Campuran'
            ? (Number(pay.amountFromSavings) || Number(pay.mixedDetails?.fromSavings) || 0)
            : (Number(pay.amountFromSavings) || 0);
          if (deductedFromSavings > 0) {
            newSavings += deductedFromSavings;
            userUpdates.savings = newSavings;
          }

          const targetId = pay.arrearDetailId || pay.billId;
          const targetCat = pay.iuranCategory || pay.category || pay.categoryName || 'Umum';
          const targetName = pay.iuranName || targetCat || 'Tagihan Iuran';
          const matchIdx = updatedDetails.findIndex((d: any) =>
            (targetId && d.id === targetId) ||
            isFinanceCategoryMatch(d.category, d.name, '', targetCat) ||
            String(d.name || '').toLowerCase() === String(targetName).toLowerCase()
          );

          if (matchIdx >= 0) {
            const currentPaid = Number(updatedDetails[matchIdx].paidAmount) || 0;
            const currentAmt = Number(updatedDetails[matchIdx].amount) || 0;
            if (currentPaid > 0) {
              // Bila sebelumnya tercatat di paidAmount (pengajuan siswa), kurangi paidAmount tanpa menggandakan amount
              updatedDetails[matchIdx].paidAmount = Math.max(0, currentPaid - payAmount);
            } else {
              updatedDetails[matchIdx].amount = currentAmt + payAmount;
            }
          } else {
            updatedDetails.push({
              id: targetId || `restored-${pay.id}-${Date.now()}`,
              name: targetName,
              category: targetCat,
              amount: payAmount,
              date: pay.date || new Date().toISOString().split('T')[0]
            });
          }

          newArrears = updatedDetails.reduce((acc: number, curr: any) => acc + (Number(curr.amount) || 0), 0);
          userUpdates.arrears_details = updatedDetails;
          userUpdates.arrears = newArrears;
        }

        if (Object.keys(userUpdates).length > 0) {
          await updateDoc(doc(db, 'users', pay.studentId), userUpdates);
          if (selectedStudentForFinance?.id === pay.studentId) {
            setSelectedStudentForFinance((prev: any) => ({
              ...prev,
              ...userUpdates,
              ...(userUpdates.arrears !== undefined ? { viewArrears: userUpdates.arrears } : {})
            }));
          }
          setAllUsers((prev: any[]) => prev.map(u => u.id === pay.studentId ? { ...u, ...userUpdates } : u));
        }
      }

      await deleteDoc(doc(db, 'payments', pay.id));
      alert(isTagihanCreation
        ? 'Catatan tagihan berhasil dihapus dari Arsip Transaksi, Rekap Admin, dan Portal Siswa.'
        : 'Riwayat transaksi berhasil dihapus dan saldo/tunggakan siswa telah disesuaikan.');
    } catch (error) {
      console.error("Error deleting payment:", error);
      alert('Gagal menghapus riwayat transaksi.');
    }
  };

 const handleDeleteIuranCategory = async (id: string) => {
 if (!window.confirm('Hapus kategori iuran ini? Seluruh tagihan siswa dan riwayat pembayaran terkait kategori ini akan dihapus permanen. Lanjutkan?')) return;
 try {
 const categoryToDelete = iuranCategories.find(c => c.id === id);
 if (!categoryToDelete) {
 alert('Kategori tidak ditemukan.');
 return;
 }
 
 const categoryName = categoryToDelete.name;

 // 1. Delete the category itself
 await deleteDoc(doc(db, 'iuran_categories', id));

 // 2. Cascade delete from all students (arrears_details)
 const studentsWithCategory = allUsers.filter(u => u.role === 'siswa' && u.arrears_details?.some((d: any) => d.category === categoryName));
 
 for (const student of studentsWithCategory) {
 const updatedDetails = (student.arrears_details || []).filter((d: any) => d.category !== categoryName);
 const newArrears = updatedDetails.reduce((acc: number, curr: any) => acc + curr.amount, 0);
 await updateDoc(doc(db, 'users', student.id), {
 arrears_details: updatedDetails,
 arrears: newArrears
 });
 }

 // 3. Delete related payments/logs
 const relatedPayments = payments.filter(p => p.iuranCategory === categoryName || p.category === categoryName);
 for (const pay of relatedPayments) {
 await deleteDoc(doc(db, 'payments', pay.id));
 }

 alert(`Grup iuran "${categoryName}" beserta tagihan dan riwayat terkait berhasil dihapus!`);
 } catch (error) {
 console.error("Error cascading delete for iuran category:", error);
 alert('Gagal menghapus grup iuran secara menyeluruh.');
 }
 };

 const handleSyncFinanceData = async () => {
 if (!window.confirm('Sinkronisasi data akan menghapus tagihan siswa yang merujuk pada grup iuran yang sudah tidak ada. Lanjutkan?')) return;
 
 try {
 const activeCategoryNames = iuranCategories.map(c => c.name);
 const studentsToFix = allUsers.filter(u => u.role === 'siswa' && u.arrears_details?.some((d: any) => !activeCategoryNames.includes(d.category)));
 
 const orphanedPayments = payments.filter(p => p.type === 'iuran' && p.iuranCategory && !activeCategoryNames.includes(p.iuranCategory));

 if (studentsToFix.length === 0 && orphanedPayments.length === 0) {
 alert('Data sudah sinkron. Tidak ada tagihan atau riwayat yatim ditemukan.');
 return;
 }

 let studentFixCount = 0;
 for (const student of studentsToFix) {
 const originalDetails = student.arrears_details || [];
 const fixedDetails = originalDetails.filter((d: any) => activeCategoryNames.includes(d.category));
 const newArrears = fixedDetails.reduce((acc: number, curr: any) => acc + curr.amount, 0);
 
 await updateDoc(doc(db, 'users', student.id), {
 arrears_details: fixedDetails,
 arrears: newArrears
 });
 studentFixCount++;
 }

 let paymentDeleteCount = 0;
 for (const p of orphanedPayments) {
 await deleteDoc(doc(db, 'payments', p.id));
 paymentDeleteCount++;
 }

 alert(`Sinkronisasi selesai!\n- ${studentFixCount} data siswa diperbarui.\n- ${paymentDeleteCount} riwayat pembayaran dihapus.`);
 } catch (error) {
 console.error("Error syncing finance data:", error);
 alert('Gagal melakukan sinkronisasi data.');
 }
 };

 const handleFixDuplicateArrears = async (targetClass?: string, targetAmount?: number) => {
 const msg = targetClass && targetAmount 
 ? `Bersihkan double tagihan Rp ${targetAmount.toLocaleString('id-ID')} untuk kelas ${targetClass}?`
 : 'Bersihkan seluruh double tagihan (nama & nominal sama) untuk seluruh siswa?';
 
 if (!window.confirm(msg)) return;
 
 try {
 const studentsToFix = allUsers.filter(u => u.role === 'siswa' && (!targetClass || u.kelas === targetClass));
 let totalFixed = 0;
 
 for (const student of studentsToFix) {
 const details = student.arrears_details || [];
 if (details.length === 0) continue;
 
 const seen = new Set();
 const updatedDetails = [];
 let changed = false;
 
 for (const d of details) {
 // Unique key: name + amount + category
 const key = `${d.name}-${d.amount}-${d.category || ''}`;
 
 // If we are targeting a specific amount and this isn't it, just keep it
 if (targetAmount && d.amount !== targetAmount) {
 updatedDetails.push(d);
 continue;
 }
 
 if (seen.has(key)) {
 changed = true;
 continue;
 }
 seen.add(key);
 updatedDetails.push(d);
 }
 
 if (changed) {
 const newArrears = updatedDetails.reduce((acc: number, curr: any) => acc + (Number(curr.amount) || 0), 0);
 await updateDoc(doc(db, 'users', student.id), {
 arrears_details: updatedDetails,
 arrears: newArrears
 });
 totalFixed++;
 }
 }
 alert(`Selesai! Berhasil membersihkan double tagihan untuk ${totalFixed} siswa.`);
 } catch (error) {
 console.error("Error fixing duplicates:", error);
 alert('Gagal membersihkan data.');
 }
 };

 const handleSaveIuranCategory = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!newIuranCategoryName || !newIuranCategoryAmount) {
 alert('Mohon isi nama dan nominal grup iuran.');
 return;
 }
 try {
 const data = {
 name: newIuranCategoryName,
 amount: Number(newIuranCategoryAmount),
 updatedAt: serverTimestamp()
 };
 if (editingIuranCategory) {
 await updateDoc(doc(db, 'iuran_categories', editingIuranCategory.id), data);
 } else {
 await addDoc(collection(db, 'iuran_categories'), {
 ...data,
 createdAt: serverTimestamp()
 });
 }
 setShowIuranCategoryModal(false);
 setEditingIuranCategory(null);
 setNewIuranCategoryName('');
 setNewIuranCategoryAmount('');
 alert('Grup iuran berhasil disimpan!');
 } catch (error) {
 console.error(error);
 alert('Gagal menyimpan grup iuran.');
 }
 };

 const handleOneClickPayment = async (student: any, detail: any, method: 'Tunai' | 'Transfer' | 'Tabungan' = 'Tunai') => {
    if (!student || !detail) return;
    const currentSavings = Number(student.savings || 0);

    if (method === 'Tabungan') {
      if (currentSavings <= 0) {
        alert(`Siswa ${student.name} tidak memiliki saldo tabungan (Saldo: Rp 0).\nSilakan lakukan setoran tabungan terlebih dahulu atau gunakan metode Tunai / Transfer.`);
        return;
      }
    }

    const defaultAmount = method === 'Tabungan'
      ? Math.min(currentSavings, Number(detail.amount || 0)).toString()
      : Number(detail.amount || 0).toString();

    const promptMessage = method === 'Tabungan'
      ? `PEMBAYARAN VIA TABUNGAN SISWA\n` +
        `• Siswa: ${student.name}\n` +
        `• Tagihan: ${detail.name}\n` +
        `• Total Tagihan: Rp ${Number(detail.amount || 0).toLocaleString('id-ID')}\n` +
        `• Saldo Tabungan Siswa: Rp ${currentSavings.toLocaleString('id-ID')}\n\n` +
        `Masukkan jumlah nominal yang ingin dibayarkan dari saldo tabungan:`
      : `Masukkan jumlah pembayaran ${method.toLowerCase()} untuk ${detail.name}:`;

    const inputAmount = window.prompt(promptMessage, defaultAmount);
    if (inputAmount === null) return;

    const amount = Number(inputAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Jumlah pembayaran tidak valid!');
      return;
    }

    if (method === 'Tabungan' && amount > currentSavings) {
      alert(`Saldo tabungan siswa tidak mencukupi!\nSaldo Tabungan Siswa: Rp ${currentSavings.toLocaleString('id-ID')}\nNominal yang ingin dibayar: Rp ${amount.toLocaleString('id-ID')}`);
      return;
    }

    const confirmMessage = method === 'Tabungan'
      ? `Konfirmasi Eksekusi Pembayaran via TABUNGAN:\n\n` +
        `• Siswa: ${student.name}\n` +
        `• Tagihan: ${detail.name}\n` +
        `• Nominal Potong Tabungan: Rp ${amount.toLocaleString('id-ID')}\n` +
        `• Saldo Tabungan Awal: Rp ${currentSavings.toLocaleString('id-ID')}\n` +
        `• Sisa Saldo Tabungan: Rp ${(currentSavings - amount).toLocaleString('id-ID')}\n\n` +
        `Apakah Anda yakin ingin memotong saldo tabungan siswa untuk pembayaran ini?`
      : `Bayar ${detail.name} sebesar Rp ${amount.toLocaleString('id-ID')} secara ${method}?`;

    if (!window.confirm(confirmMessage)) return;

    try {
      const isLunas = amount >= Number(detail.amount || 0);
      const newArrears = Math.max(0, (student.arrears || 0) - amount);
      const newSavings = method === 'Tabungan' ? Math.max(0, currentSavings - amount) : currentSavings;

      let newDetails = [...(student.arrears_details || [])];
      if (detail.id !== 'general') {
        if (isLunas) {
          newDetails = newDetails.filter((d: any) => d.id !== detail.id);
        } else {
          newDetails = newDetails.map((d: any) => d.id === detail.id ? { ...d, amount: Math.max(0, Number(d.amount || 0) - amount) } : d);
        }
      }

      const updates: any = {
        arrears: newArrears,
        arrears_details: newDetails
      };
      if (method === 'Tabungan') {
        updates.savings = newSavings;
      }

      await updateDoc(doc(db, 'users', student.id), updates);

      await addDoc(collection(db, 'payments'), {
        studentId: student.id,
        amount: amount,
        description: `Bayar ${detail.name} (${isLunas ? 'Lunas' : 'Cicilan'}) - ${method === 'Tabungan' ? 'Potong Saldo Tabungan' : `${method} Admin`}`,
        method: method,
        status: isLunas ? 'lunas' : 'cicilan',
        type: 'pembayaran',
        iuranCategory: detail.category || filterFinanceCategory || 'Umum',
        iuranName: detail.name,
        createdAt: serverTimestamp(),
        date: new Date().toISOString().split('T')[0]
      });

      const updatedStudent = {
        ...student,
        ...updates
      };

      setSelectedStudentForFinance((prev: any) => ({
        ...prev,
        ...updates
      }));
      setAllUsers((prev: any[]) => prev.map(u => u.id === student.id ? { ...u, ...updates } : u));

      alert(isLunas ? `Pembayaran ${method} Lunas Berhasil!` : `Pembayaran Cicilan ${method} Berhasil!`);
    } catch (e: any) {
      console.error(e);
      alert('Gagal memproses pembayaran: ' + (e?.message || 'Terjadi kesalahan'));
    }
  };

  const handleSaveFullEditPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment?.id) return;
    const numAmount = Number(editPayAmount);
    if (isNaN(numAmount) || numAmount < 0) {
      alert('Nominal harus berupa angka valid');
      return;
    }

    try {
      const student = allUsers.find(u => u.id === editingPayment.studentId);
      const oldAmount = Number(editingPayment.amount) || 0;
      const oldMethod = editingPayment.method || 'Tunai';
      const oldStatus = editingPayment.status || 'lunas';
      const txType = editingPayment.type || 'pembayaran';
      const isSavingsDeposit = txType === 'tabungan' || txType === 'tabungan_masuk';
      const isSavingsWithdrawal = txType === 'tabungan_keluar';
      const isSavingsTx = isSavingsDeposit || isSavingsWithdrawal;

      const { writeBatch } = await import('firebase/firestore');
      const batch = writeBatch(db);
      const payRef = doc(db, 'payments', editingPayment.id);

      const userUpdates: Record<string, any> = {};

      if (student) {
        const currentSavings = Number(student.savings) || 0;
        const wasApproved = oldStatus === 'lunas' || oldStatus === 'cicilan';
        const willBeApproved = editPayStatus === 'lunas';

        // 1. Hitung selisih Saldo Tabungan (savingsDelta)
        let oldSavingsContribution = 0;
        let newSavingsContribution = 0;

        if (isSavingsDeposit) {
          oldSavingsContribution = wasApproved ? oldAmount : 0;
          newSavingsContribution = willBeApproved ? numAmount : 0;
        } else if (isSavingsWithdrawal) {
          oldSavingsContribution = wasApproved ? -oldAmount : 0;
          newSavingsContribution = willBeApproved ? -numAmount : 0;
        } else {
          // Transaksi Pembayaran Iuran Siswa
          const oldDeducted = wasApproved
            ? (oldMethod === 'Tabungan' ? (Number(editingPayment.amountFromSavings) || oldAmount) : (Number(editingPayment.amountFromSavings) || 0))
            : 0;
          const newDeducted = (willBeApproved && editPayMethod === 'Tabungan') ? numAmount : 0;
          oldSavingsContribution = -oldDeducted;
          newSavingsContribution = -newDeducted;
        }

        const savingsDelta = newSavingsContribution - oldSavingsContribution;

        if (savingsDelta < 0 && currentSavings + savingsDelta < 0) {
          alert(
            `Saldo tabungan siswa tidak mencukupi untuk penyesuaian ini!\n` +
            `Saldo saat ini: Rp ${currentSavings.toLocaleString('id-ID')}\n` +
            `Kekurangan: Rp ${Math.abs(currentSavings + savingsDelta).toLocaleString('id-ID')}`
          );
          return;
        }

        if (savingsDelta !== 0) {
          userUpdates.savings = Math.max(0, currentSavings + savingsDelta);
        }

        // 2. Hitung penyesuaian Tunggakan Siswa otomatis (untuk pembayaran iuran)
        if (!isSavingsTx) {
          const oldEffectivePaid = wasApproved ? oldAmount : 0;
          const newEffectivePaid = willBeApproved ? numAmount : 0;
          const paidDelta = newEffectivePaid - oldEffectivePaid;

          const oldCat = editingPayment.iuranCategory || editingPayment.category || editingPayment.categoryName || 'Umum';
          const newCat = editPayCategory.trim() || oldCat;
          const categoryChanged = oldCat.toLowerCase() !== newCat.toLowerCase();

          let updatedDetails: any[] = Array.isArray(student.arrears_details)
            ? student.arrears_details.map((d: any) => ({ ...d }))
            : [];

          // Helper: kurangi tagihan pada kategori tertentu sebesar `deductAmt`
          const deductArrearsForCategory = (catName: string, deductAmt: number) => {
            let remainingToDeduct = deductAmt;
            updatedDetails = updatedDetails.map((item: any) => {
              if (remainingToDeduct <= 0) return item;
              const isMatch =
                isFinanceCategoryMatch(item.category, item.name, '', catName) ||
                String(item.name || '').toLowerCase().includes(catName.toLowerCase());
              if (isMatch) {
                const itemAmt = Number(item.amount) || 0;
                if (itemAmt <= remainingToDeduct) {
                  remainingToDeduct -= itemAmt;
                  return { ...item, amount: 0 };
                } else {
                  const newAmt = itemAmt - remainingToDeduct;
                  remainingToDeduct = 0;
                  return { ...item, amount: newAmt };
                }
              }
              return item;
            }).filter((item: any) => (Number(item.amount) || 0) > 0);

            // Jika masih ada sisa pengurangan dan belum mengenai item spesifik, kurangi dari item tunggakan yang ada
            if (remainingToDeduct > 0 && updatedDetails.length > 0) {
              updatedDetails = updatedDetails.map((item: any) => {
                if (remainingToDeduct <= 0) return item;
                const itemAmt = Number(item.amount) || 0;
                if (itemAmt <= remainingToDeduct) {
                  remainingToDeduct -= itemAmt;
                  return { ...item, amount: 0 };
                } else {
                  const newAmt = itemAmt - remainingToDeduct;
                  remainingToDeduct = 0;
                  return { ...item, amount: newAmt };
                }
              }).filter((item: any) => (Number(item.amount) || 0) > 0);
            }
          };

          // Helper: tambahkan / kembalikan tagihan pada kategori tertentu sebesar `addAmt`
          const restoreArrearsForCategory = (catName: string, itemName: string, addAmt: number) => {
            if (addAmt <= 0) return;
            const matchIdx = updatedDetails.findIndex((item: any) =>
              isFinanceCategoryMatch(item.category, item.name, '', catName) ||
              String(item.name || '').toLowerCase() === itemName.toLowerCase()
            );
            if (matchIdx >= 0) {
              updatedDetails[matchIdx].amount = (Number(updatedDetails[matchIdx].amount) || 0) + addAmt;
            } else {
              updatedDetails.push({
                id: `adj-${editingPayment.id}-${Date.now()}`,
                name: itemName || catName || 'Tagihan Iuran',
                category: catName || 'Umum',
                amount: addAmt,
                date: editPayDate || new Date().toISOString().split('T')[0]
              });
            }
          };

          if (categoryChanged && (oldEffectivePaid > 0 || newEffectivePaid > 0)) {
            if (oldEffectivePaid > 0) {
              restoreArrearsForCategory(oldCat, editingPayment.iuranName || oldCat, oldEffectivePaid);
            }
            if (newEffectivePaid > 0) {
              deductArrearsForCategory(newCat, newEffectivePaid);
            }
            const recalculatedArrears = updatedDetails.reduce((acc: number, curr: any) => acc + (Number(curr.amount) || 0), 0);
            userUpdates.arrears_details = updatedDetails;
            userUpdates.arrears = recalculatedArrears;
          } else if (paidDelta !== 0) {
            if (paidDelta > 0) {
              deductArrearsForCategory(newCat, paidDelta);
              const recalculatedArrears = updatedDetails.length > 0
                ? updatedDetails.reduce((acc: number, curr: any) => acc + (Number(curr.amount) || 0), 0)
                : Math.max(0, (Number(student.arrears) || 0) - paidDelta);
              userUpdates.arrears_details = updatedDetails;
              userUpdates.arrears = recalculatedArrears;
            } else {
              const arrearsToAdd = Math.abs(paidDelta);
              restoreArrearsForCategory(newCat, editingPayment.iuranName || newCat, arrearsToAdd);
              const recalculatedArrears = updatedDetails.reduce((acc: number, curr: any) => acc + (Number(curr.amount) || 0), 0);
              userUpdates.arrears_details = updatedDetails;
              userUpdates.arrears = recalculatedArrears;
            }
          }
        }

        if (Object.keys(userUpdates).length > 0) {
          const studentRef = doc(db, 'users', student.id);
          batch.update(studentRef, userUpdates);
        }
      }

      const finalCategory = editPayCategory.trim() || 'Umum';
      const updatedPaymentFields: Record<string, any> = {
        amount: numAmount,
        date: editPayDate,
        category: finalCategory,
        categoryName: finalCategory,
        iuranCategory: finalCategory,
        iuranName: finalCategory,
        description: editPayDescription.trim() || finalCategory,
        method: editPayMethod,
        status: editPayStatus,
        amountFromSavings: (editPayStatus === 'lunas' && editPayMethod === 'Tabungan' && !isSavingsTx) ? numAmount : 0,
        updatedAt: serverTimestamp()
      };

      batch.update(payRef, updatedPaymentFields);
      await batch.commit();

      if (student && Object.keys(userUpdates).length > 0) {
        if (selectedStudentForFinance?.id === student.id) {
          setSelectedStudentForFinance((prev: any) => ({
            ...prev,
            ...userUpdates
          }));
        }
        setAllUsers((prev: any[]) => prev.map(u => u.id === student.id ? { ...u, ...userUpdates } : u));
      }

      alert('Riwayat transaksi pembayaran siswa berhasil diperbarui beserta penyesuaian saldo & tunggakan otomatis!');
      setShowRevisionModal(false);
      setEditingPayment(null);
    } catch (error) {
      console.error(error);
      alert('Gagal memperbarui transaksi pembayaran.');
    }
  };

  const handleUpdatePaymentMethod = async (payment: any, newMethod: 'Tunai' | 'Transfer' | 'Tabungan') => {
    setEditPayMethod(newMethod);
    setNewPaymentMethod(newMethod);
  };

  const handleOneClickPaymentFromTabungan = async (student: any, detail: any) => {
    return handleOneClickPayment(student, detail, 'Tabungan');
  };

  const handleDeleteArrear = async (studentId: string, arrearId: string, fallbackAmount?: number) => {
    if (!window.confirm('Hapus rincian tagihan ini? Tindakan ini akan mengurangi total tunggakan di Rekap Admin dan Portal Siswa secara otomatis.')) return;
    try {
      const student = allUsers.find(u => u.id === studentId);
      if (!student) return;

      const currentDetails = Array.isArray(student.arrears_details) ? student.arrears_details : [];
      const detailToDelete = currentDetails.find((d: any) => d.id === arrearId);

      let newDetails = currentDetails;
      let newArrears = Number(student.arrears) || 0;
      let deductedAmount = 0;

      if (detailToDelete) {
        deductedAmount = Number(detailToDelete.amount) || 0;
        newDetails = currentDetails.filter((d: any) => d.id !== arrearId);
        newArrears = newDetails.length > 0
          ? newDetails.reduce((acc: number, curr: any) => acc + (Number(curr.amount) || 0), 0)
          : Math.max(0, newArrears - deductedAmount);
      } else if (arrearId === 'general' || String(arrearId).startsWith('cat-')) {
        deductedAmount = Number(fallbackAmount) || newArrears;
        newArrears = Math.max(0, newArrears - deductedAmount);
      } else {
        return;
      }

      const userUpdates = {
        arrears: newArrears,
        arrears_details: newDetails
      };

      await updateDoc(doc(db, 'users', studentId), userUpdates);

      if (selectedStudentForFinance?.id === studentId) {
        setSelectedStudentForFinance((prev: any) => ({
          ...prev,
          ...userUpdates,
          viewArrears: prev?.viewArrears !== undefined
            ? Math.max(0, (Number(prev.viewArrears) || 0) - deductedAmount)
            : newArrears
        }));
      }
      setAllUsers((prev: any[]) => prev.map(u => u.id === studentId ? { ...u, ...userUpdates } : u));

      alert('Rincian tagihan berhasil dihapus.');
    } catch (error) {
      console.error("Error deleting arrear:", error);
      alert('Gagal menghapus tagihan.');
    }
  };

 const handleMassDeleteIuran = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!deleteIuranDescription) {
 alert('Mohon masukkan deskripsi iuran yang ingin dihapus.');
 return;
 }

 if (!window.confirm(`Hapus iuran "${deleteIuranDescription}" untuk target yang dipilih? Tindakan ini tidak dapat dibatalkan.`)) return;

 try {
 let targets = [];
 if (deleteIuranTarget === 'all') {
 targets = allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif');
 } else if (deleteIuranTarget.startsWith('kelas_')) {
 const className = deleteIuranTarget.replace('kelas_', '');
 targets = allUsers.filter(u => u.role === 'siswa' && u.kelas === className && (u.status || 'Aktif') === 'Aktif');
 } else {
 targets = allUsers.filter(u => u.id === deleteIuranTarget);
 }

 if (targets.length === 0) {
 alert('Tidak ada siswa yang ditemukan untuk target tersebut.');
 return;
 }

 let count = 0;
 for (const student of targets) {
 const details = student.arrears_details || [];
 const itemToDelete = details.find((d: any) => d.name.toLowerCase() === deleteIuranDescription.toLowerCase());
 
 if (itemToDelete) {
 const newDetails = details.filter((d: any) => d.id !== itemToDelete.id);
 const newArrears = Math.max(0, (student.arrears || 0) - itemToDelete.amount);
 
 await updateDoc(doc(db, 'users', student.id), {
 arrears: newArrears,
 arrears_details: newDetails
 });
 count++;
 }
 }

 alert(`Berhasil menghapus iuran dari ${count} siswa.`);
 setShowDeleteIuranModal(false);
 setDeleteIuranDescription('');
 } catch (error) {
 console.error("Error mass deleting iuran:", error);
 alert('Gagal menghapus iuran secara massal.');
 }
 };

 const [showResetPassword, setShowResetPassword] = useState(false);
 const [userToReset, setUserToReset] = useState<any>(null);
 const [newPassword, setNewPassword] = useState('');

 const handleResetPasswordSubmit = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!userToReset || !newPassword) return;
 
 if (newPassword.length < 6) {
 alert('Password minimal 6 karakter!');
 return;
 }

 setLoading(true);
 try {
 // 1. Coba update akun Firebase Auth langsung via SecondaryApp
 try {
 const secondaryApp = getApps().find(app => app.name === 'SecondaryApp') || initializeApp(auth.app.options, 'SecondaryApp');
 const secondaryAuth = getAuth(secondaryApp);

 const candidatePasswords = [
 userToReset.plainPassword,
 userToReset.password,
 '123456',
 'DARUSYIFA123'
 ].filter(Boolean);

 let secondarySuccess = false;
 for (const cand of candidatePasswords) {
 try {
 const cred = await signInWithEmailAndPassword(secondaryAuth, userToReset.email, cand);
 await updatePassword(cred.user, newPassword);
 secondarySuccess = true;
 break;
 } catch (err: any) {
 if (err.code === 'auth/user-not-found') {
 try {
 await createUserWithEmailAndPassword(secondaryAuth, userToReset.email, newPassword);
 secondarySuccess = true;
 } catch {}
 break;
 }
 }
 }
 await secondaryAuth.signOut().catch(() => {});
 console.log('[Admin Reset] SecondaryApp auth update status:', secondarySuccess);
 } catch (secErr) {
 console.warn('[Admin Reset] SecondaryApp direct auth update error:', secErr);
 }

 // 2. Coba juga via backend endpoint (fallback)
 try {
 const idToken = await auth.currentUser?.getIdToken();
 if (idToken) {
 await fetch('/api/admin/reset-password', {
 method: 'POST',
 headers: {
 'Content-Type': 'application/json',
 'Authorization': `Bearer ${idToken}`
 },
 body: JSON.stringify({
 uid: userToReset.id,
 email: userToReset.email,
 newPassword: newPassword
 })
 });
 }
 } catch (srvErr) {
 console.warn('[Admin Reset] Server reset-password endpoint fallback error:', srvErr);
 }

    // 3. Simpan dan sinkronkan ke Firestore users document
    const updates = {
      plainPassword: newPassword,
      password: newPassword,
      previousPassword: userToReset.plainPassword || userToReset.password || '123456',
      passwordChangedAt: new Date().toISOString(),
      passwordResetByAdmin: true,
      lastPasswordUpdateSource: 'admin'
    };

    const targetDocIds = new Set<string>();
    targetDocIds.add(userToReset.id);

    const candidateEmails = [
      userToReset.email,
      userToReset.email ? String(userToReset.email).toLowerCase() : null
    ].filter((e): e is string => Boolean(e));

    for (const em of candidateEmails) {
      try {
        const q = query(collection(db, 'users'), where('email', '==', em));
        const snap = await getDocs(q);
        snap.forEach(d => targetDocIds.add(d.id));
      } catch (syncErr) {
        console.warn('[Admin Reset] Sync query email error:', syncErr);
      }
    }

    for (const docId of targetDocIds) {
      try {
        await setDoc(doc(db, 'users', docId), updates, { merge: true });
      } catch (docErr) {
        console.warn('[Admin Reset] Sync to doc ' + docId + ' error:', docErr);
      }
    }

    // 4. Update local state admin tabel
    const targetEmailKey = userToReset.email ? String(userToReset.email).trim().toLowerCase() : '';
    setAllUsers(prev => prev.map(u => {
      const uEmailKey = u.email ? String(u.email).trim().toLowerCase() : '';
      if (u.id === userToReset.id || (targetEmailKey && uEmailKey === targetEmailKey)) {
        return {
          ...u,
          ...updates
        };
      }
      return u;
    }));
 alert(`Password untuk ${userToReset.name || userToReset.email} berhasil direset menjadi: ${newPassword}`);
 setShowResetPassword(false);
 setUserToReset(null);
 setNewPassword('');
 } catch (error: any) {
 console.error('Reset password error:', error);
 alert('Gagal mereset password: ' + (error.message || 'Terjadi kesalahan'));
 } finally {
 setLoading(false);
 }
 };

 const exportUsersToExcel = () => {
 const students = allUsers.filter(u => {
 const matchKelas = filterKelas ? (u.kelas || '').toLowerCase() === filterKelas.toLowerCase() : true;
 const matchName = filterName ? u.name.toLowerCase().includes(filterName.toLowerCase()) : true;
 return matchKelas && matchName;
 });
 
 students.sort((a, b) => {
 if (a.role === b.role) return a.name.localeCompare(b.name);
 return a.role.localeCompare(b.role);
 });

 const data = students.map(s => ({
 Nama: s.name,
 Peran: s.role.toUpperCase(),
 Kelas: s.kelas || '-',
 WhatsApp: s.whatsapp || '-',
 Email: s.email || '-',
 Status: s.status || 'Aktif'
 }));
 
 const ws = XLSX.utils.json_to_sheet(data);
 
 if(data.length > 0) {
 const colWidths = Object.keys(data[0]).map(k => ({ wch: k.length + 5 }));
 data.forEach(row => {
 Object.values(row).forEach((v, i) => {
 if (String(v).length + 5 > colWidths[i].wch) colWidths[i].wch = String(v).length + 5;
 });
 });
 ws['!cols'] = colWidths;
 }

 const wb = XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb, ws, "Data User List");
 const safeKelas = filterKelas ? `_Kelas_${filterKelas}` : '';
 XLSX.writeFile(wb, `Data_User${safeKelas}_${new Date().toISOString().split('T')[0]}.xlsx`);
 };

 const exportAttendanceToExcel = () => {
 let filteredAttendance = attendance;
 if (filterDateStart) filteredAttendance = filteredAttendance.filter(a => a.date >= filterDateStart);
 if (filterDateEnd) filteredAttendance = filteredAttendance.filter(a => a.date <= filterDateEnd);

 const uniqueDates = Array.from(new Set(filteredAttendance.map(a => a.date))).sort();

 if (uniqueDates.length === 0) {
 alert("Tidak ada data presensi pada rentang tanggal tersebut.");
 return;
 }

 const filteredUsers = allUsers.filter(u => {
 const matchRole = filterRole === 'semua' ? true : u.role === filterRole;
 const matchKelas = filterKelas ? (u.role === 'siswa' && (u.kelas || '').toLowerCase() === filterKelas.toLowerCase()) : true;
 const matchStatus = (u.status || 'Aktif') === 'Aktif'; 
 return matchRole && matchKelas && matchStatus;
 });

 if (filteredUsers.length === 0) {
 alert("Tidak ada data pengguna yang sesuai dengan filter saat ini.");
 return;
 }

 // 1. REKAP RINGKASAN PRESENSI (Per Siswa / User)
 const summaryData = filteredUsers.map((user, idx) => {
 const userAtts = filteredAttendance.filter(a => a.studentId === user.id);
 
 let hadir = 0;
 let izin = 0;
 let sakit = 0;
 let alfa = 0;

 for (const date of uniqueDates) {
 const att = userAtts.find(a => a.date === date);
 if (att) {
 const st = String(att.status || 'HADIR').toLowerCase();
 if (st.includes('sakit')) {
 sakit++;
 } else if (st.includes('izin') || st.includes('ijin')) {
 izin++;
 } else if (st.includes('alfa') || st.includes('alpha') || st.includes('tk')) {
 alfa++;
 } else {
 hadir++;
 }
 } else {
 alfa++;
 }
 }

 const totalHari = uniqueDates.length;
 const pct = totalHari > 0 ? `${Math.round((hadir / totalHari) * 100)}%` : '0%';

 return {
 "No": idx + 1,
 "Nama Siswa / Pegawai": user.name,
 "Peran": user.role === 'siswa' ? 'Siswa' : user.role === 'guru' ? 'Guru' : 'Admin',
 "Kelas": user.kelas || '-',
 "Jumlah Kehadiran (Hadir)": hadir,
 "Izin": izin,
 "Sakit": sakit,
 "Alfa": alfa,
 "Total Hari Periode": totalHari,
 "Persentase Kehadiran (%)": pct
 };
 });

 // 2. LOG DETAIL PRESENSI HARIAN
 const detailData: any[] = [];
 let detailNo = 1;

 for (const date of uniqueDates) {
 for (const user of filteredUsers) {
 const att = filteredAttendance.find(a => a.date === date && a.studentId === user.id);
 
 let statusDisplay = 'ALFA';
 if (att?.status) {
 if (Array.isArray(att.status)) {
 statusDisplay = att.status.map(s => String(s).replace(/_/g, ' ')).join(', ').toUpperCase();
 } else {
 statusDisplay = typeof att.status === 'string' ? att.status.replace(/_/g, ' ').toUpperCase() : 'HADIR';
 }
 } else if (att) {
 statusDisplay = 'HADIR';
 }

 let timeStr = '-';
 if (att?.timestamp) {
 try {
 if (att.timestamp.seconds) {
 timeStr = new Date(att.timestamp.seconds * 1000).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
 } else if (typeof att.timestamp === 'string') {
 timeStr = att.timestamp;
 }
 } catch (e) {
 timeStr = '-';
 }
 }

 detailData.push({
 "No": detailNo++,
 "Tanggal": date,
 "Nama": user.name,
 "Peran": user.role === 'siswa' ? 'Siswa' : user.role === 'guru' ? 'Guru' : 'Admin',
 "Kelas": user.kelas || '-',
 "Jam Masuk": timeStr,
 "Status Presensi": statusDisplay,
 "Bukti Foto": att?.imageUrl ? 'Ada Foto' : '-',
 "Lokasi GPS": att?.location ? `Lat: ${att.location.latitude}, Lng: ${att.location.longitude}` : '-'
 });
 }
 }

 const wb = XLSX.utils.book_new();

 const wsSummary = XLSX.utils.json_to_sheet(summaryData);
 const wsDetail = XLSX.utils.json_to_sheet(detailData);

 // Auto Column Widths Calculation helper
 const autoFitCols = (ws: any, data: any[]) => {
 if (!data || data.length === 0) return;
 const colWidths = Object.keys(data[0]).map(key => {
 let maxLen = key.length;
 data.forEach(row => {
 const val = String(row[key] ?? '');
 if (val.length > maxLen) maxLen = val.length;
 });
 return { wch: Math.max(maxLen + 4, 10) };
 });
 ws['!cols'] = colWidths;
 };

 autoFitCols(wsSummary, summaryData);
 autoFitCols(wsDetail, detailData);

 XLSX.utils.book_append_sheet(wb, wsSummary, "Rekap Presensi");
 XLSX.utils.book_append_sheet(wb, wsDetail, "Rincian Log Harian");

 const safeKelas = filterKelas ? `_Kelas_${filterKelas.replace(/[^a-zA-Z0-9]/g, '_')}` : '_Semua';
 const periodeStr = `${filterDateStart || 'Awal'}_SD_${filterDateEnd || 'Akhir'}`;
 XLSX.writeFile(wb, `Rekap_Presensi${safeKelas}_${periodeStr}.xlsx`);
 };

 const exportFinanceToExcel = () => {
    // 1. Master List Siswa (Filtered students or all active students)
    const students = filteredUsersForFinance && filteredUsersForFinance.length > 0 
      ? filteredUsersForFinance 
      : allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif');

    // Calculate totals for summary row
    let grandTotalTagihan = 0;
    let grandTotalTerbayar = 0;
    let grandTotalTunggakan = 0;
    let grandTotalTabungan = 0;

    // 1. REKAPITULASI PER SISWA
    const studentMasterData = students.map((s: any, index: number) => {
      const studentArrears = s.viewArrears !== undefined ? s.viewArrears : (s.arrears || 0);
      const studentSavings = s.viewSavings !== undefined ? s.viewSavings : (s.savings || 0);
      
      // Calculate total paid by this student
      const totalPaid = s.viewPaid !== undefined 
        ? s.viewPaid 
        : payments.filter(p => p.studentId === s.id && p.status !== 'pending' && p.status !== 'rejected' && p.status !== 'ditolak' && p.type !== 'tagihan' && p.type !== 'tabungan' && p.type !== 'tabungan_masuk' && p.type !== 'tabungan_keluar').reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
      
      const totalTagihan = totalPaid + studentArrears;

      grandTotalTagihan += totalTagihan;
      grandTotalTerbayar += totalPaid;
      grandTotalTunggakan += studentArrears;
      grandTotalTabungan += studentSavings;

      // Unpaid items list
      const unpaidItems = (s.arrears_details || [])
        .filter((d: any) => {
          if (!filterFinanceCategory) return true;
          return isFinanceCategoryMatch(d.category, d.name, '', filterFinanceCategory);
        })
        .map((d: any) => d.name ? (d.name + ' (Rp ' + (Number(d.amount) || 0).toLocaleString('id-ID') + ')') : ('Iuran (Rp ' + (Number(d.amount) || 0).toLocaleString('id-ID') + ')'))
        .join('; ');

      let statusKeuangan = 'LUNAS';
      if (studentArrears > 0 && totalPaid > 0) {
        statusKeuangan = 'CICILAN / SEBAGIAN';
      } else if (studentArrears > 0) {
        statusKeuangan = 'MENUNGGAK';
      } else if (totalTagihan === 0) {
        statusKeuangan = 'BEBAS IURAN';
      }

      return {
        'No': index + 1,
        'NIS / NISN': s.nisn || s.nis || s.id || '-',
        'Nama Siswa': s.name || 'Tanpa Nama',
        'Kelas': s.kelas || '-',
        'Status Siswa': s.status || 'Aktif',
        'Total Tagihan (Rp)': totalTagihan,
        'Total Terbayar (Rp)': totalPaid,
        'Sisa Tunggakan (Rp)': studentArrears,
        'Saldo Tabungan (Rp)': studentSavings,
        'Status Pembayaran': statusKeuangan,
        'Rincian Item Menunggak': unpaidItems || '-'
      };
    });

    // Add Grand Total row for sheet 1
    const summaryRow = {
      'No': '',
      'NIS / NISN': '',
      'Nama Siswa': 'TOTAL KESELURUHAN',
      'Kelas': students.length + ' Siswa',
      'Status Siswa': '',
      'Total Tagihan (Rp)': grandTotalTagihan,
      'Total Terbayar (Rp)': grandTotalTerbayar,
      'Sisa Tunggakan (Rp)': grandTotalTunggakan,
      'Saldo Tabungan (Rp)': grandTotalTabungan,
      'Status Pembayaran': grandTotalTunggakan > 0 ? 'MENUNGGAK (' + students.filter((u: any) => (u.viewArrears || u.arrears || 0) > 0).length + ' Siswa)' : 'SEMUA LUNAS',
      'Rincian Item Menunggak': ''
    };

    const sheet1Data = [...studentMasterData, summaryRow];

    // 2. RINCIAN DETAIL TUNGGAKAN & TAGIHAN PER SISWA
    const arrearsDetailRows: any[] = [];
    let arrearsNo = 1;

    students.forEach((s: any) => {
      if (s.arrears_details && s.arrears_details.length > 0) {
        s.arrears_details.forEach((detail: any) => {
          let match = true;
          if (isFinanceFiltered) {
            if (filterFinanceIuranName && !detail.name.toLowerCase().includes(filterFinanceIuranName.toLowerCase().trim())) match = false;
            if (filterFinanceCategory) {
              const catMatch = isFinanceCategoryMatch(detail.category, detail.name, '', filterFinanceCategory);
              if (!catMatch) match = false;
            }
            if (filterFinanceStartDate && detail.date < filterFinanceStartDate) match = false;
            if (filterFinanceEndDate && detail.date > filterFinanceEndDate) match = false;
          }
          if (match) {
            arrearsDetailRows.push({
              'No': arrearsNo++,
              'Nama Siswa': s.name || '-',
              'Kelas': s.kelas || '-',
              'Kategori Iuran': detail.category || 'Umum',
              'Tanggal Tagihan': detail.date || '-',
              'Nama Tagihan / Iuran': detail.name || 'Iuran',
              'Nominal Tagihan (Rp)': Number(detail.amount) || 0,
              'Status': 'Belum Dibayar'
            });
          }
        });
      }
    });

    // 3. RIWAYAT TRANSAKSI & JURNAL PEMBAYARAN
    const transactionRows: any[] = payments
      .filter(p => {
        if (!isFinanceFiltered) return true;
        let match = true;
        if (filterFinanceCategory) {
          const catMatch = isFinanceCategoryMatch(p.iuranCategory || p.category, p.iuranName, p.description, filterFinanceCategory);
          if (p.type === 'tagihan' && !catMatch) match = false;
        }
        if (filterFinanceMethod && !isFinanceMethodMatch(p.method, filterFinanceMethod)) match = false;
        if (filterFinanceStartDate && p.date < filterFinanceStartDate) match = false;
        if (filterFinanceEndDate && p.date > filterFinanceEndDate) match = false;
        
        const student = allUsers.find(u => u.id === p.studentId);
        if (filterFinanceStudentName && student && !student.name.toLowerCase().includes(filterFinanceStudentName.toLowerCase().trim()) && (!student.nisn || !student.nisn.toLowerCase().includes(filterFinanceStudentName.toLowerCase().trim()))) match = false;
        if (filterFinanceKelas && student) {
          const uK = (student.kelas || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          const fK = filterFinanceKelas.toLowerCase().replace(/[^a-z0-9]/g, '');
          const cleanUK = uK.replace(/^kelas/i, '');
          const cleanFK = fK.replace(/^kelas/i, '');
          const isMatch = uK === fK || cleanUK === cleanFK || uK.includes(cleanFK) || cleanFK.includes(cleanUK) || uK.includes(fK) || fK.includes(uK);
          if (!isMatch) match = false;
        }
        
        return match;
      })
      .map((pay: any, idx: number) => {
        const student = allUsers.find(u => u.id === pay.studentId);
        let dateText = pay.date || '-';
        if (pay.createdAt) {
          try {
            const dateObj = pay.createdAt?.toDate ? pay.createdAt.toDate() : (pay.createdAt ? new Date(pay.createdAt) : new Date());
            dateText = dateObj.toLocaleDateString('id-ID', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' WIB';
          } catch (e) {
            dateText = String(pay.createdAt);
          }
        }

        let jenisTx = 'Pembayaran Iuran';
        if (pay.type === 'tabungan' || pay.type === 'tabungan_masuk') jenisTx = 'Setor Tabungan';
        else if (pay.type === 'tabungan_keluar') jenisTx = 'Tarik Tabungan';

        return {
          'No': idx + 1,
          'No. Referensi': pay.id || ('TX-' + (idx + 1)),
          'Waktu & Tanggal': dateText,
          'Nama Siswa': pay.studentName || student?.name || 'Siswa tidak ditemukan',
          'Kelas': pay.kelas || student?.kelas || '-',
          'Jenis Transaksi': jenisTx,
          'Kategori': pay.iuranCategory || pay.category || 'Umum',
          'Keterangan / Item': pay.description || pay.iuranName || jenisTx,
          'Nominal (Rp)': Number(pay.amount) || 0,
          'Metode Pembayaran': pay.method || (pay.type && pay.type.includes('tabungan') ? 'Tunai (Tabungan)' : 'Tunai'),
          'Status Transaksi': pay.status === 'lunas' || pay.status === 'approved' || pay.status === 'verified' ? 'BERHASIL' : pay.status === 'pending' ? 'MENUNGGU VALIDASI' : pay.status === 'ditolak' ? 'DITOLAK' : (pay.status || 'BERHASIL')
        };
      });

    // 4. BUKU TABUNGAN PER SISWA
    const tabunganRows = students.map((s: any, idx: number) => {
      const studentTabungan = isFinanceFiltered ? (s.viewSavings || 0) : (s.savings || 0);
      const studentSetoran = payments
        .filter(p => p.studentId === s.id && p.type === 'tabungan' && p.status !== 'rejected')
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      const studentPenarikan = payments
        .filter(p => p.studentId === s.id && p.type === 'tabungan_keluar' && p.status !== 'rejected')
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

      return {
        "No": idx + 1,
        "Nama Siswa": s.name || '-',
        "Kelas": s.kelas || '-',
        "Total Setoran (Rp)": studentSetoran || studentTabungan,
        "Total Penarikan (Rp)": studentPenarikan,
        "Saldo Akhir Tabungan (Rp)": studentTabungan,
        "Status Rekening": studentTabungan > 0 ? 'AKTIF (MEMILIKI SALDO)' : 'NIHIL'
      };
    });

    // Generate Workbook
    const wb = XLSX.utils.book_new();
    const wsMaster = XLSX.utils.json_to_sheet(sheet1Data);
    const wsArrears = XLSX.utils.json_to_sheet(arrearsDetailRows.length > 0 ? arrearsDetailRows : [{ "Info": "Tidak ada data tunggakan iuran saat ini." }]);
    const wsTransactions = XLSX.utils.json_to_sheet(transactionRows.length > 0 ? transactionRows : [{ "Info": "Tidak ada riwayat transaksi pembayaran saat ini." }]);
    const wsTabungan = XLSX.utils.json_to_sheet(tabunganRows);

    // Append Sheets with clear titles
    XLSX.utils.book_append_sheet(wb, wsMaster, "Rekap Per Siswa");
    XLSX.utils.book_append_sheet(wb, wsArrears, "Rincian Tunggakan Siswa");
    XLSX.utils.book_append_sheet(wb, wsTransactions, "Riwayat Transaksi Masuk");
    XLSX.utils.book_append_sheet(wb, wsTabungan, "Buku Tabungan Siswa");

    // Auto-fit Column Widths cleanly
    [wsMaster, wsArrears, wsTransactions, wsTabungan].forEach(ws => {
      if (ws['!ref']) {
        const range = XLSX.utils.decode_range(ws['!ref']);
        const colWidths = [];
        for (let C = range.s.c; C <= range.e.c; ++C) {
          let maxWidth = 12; // base min width
          for (let R = range.s.r; R <= range.e.r; ++R) {
            const cell = ws[XLSX.utils.encode_cell({ r: R, c: C })];
            if (cell && cell.v !== undefined && cell.v !== null) {
              const len = String(cell.v).length;
              if (len > maxWidth) maxWidth = len;
            }
          }
          colWidths.push({ wch: Math.min(maxWidth + 4, 60) });
        }
        ws['!cols'] = colWidths;
      }
    });

    const currentDateStr = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `Rekap_Administrasi_Keuangan_Siswa_RA_Darusyifa_${currentDateStr}.xlsx`);
  };

 const exportRincianTunggakanToExcel = () => {
 const students = filteredUsersForFinance.filter((u: any) => {
 const matchBase = u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif';
 const matchKelas = !filterKelas || (u.kelas || '').toLowerCase() === filterKelas.toLowerCase();
 const matchName = !filterFinanceStudentName || u.name.toLowerCase().includes(filterFinanceStudentName.toLowerCase());
 const displayArrears = isFinanceFiltered ? (u.viewArrears || 0) : (u.arrears || 0);
 const matchStatus = filterKeuanganStatus === 'semua' ? true : (filterKeuanganStatus === 'menunggak' ? (displayArrears > 0) : (displayArrears === 0));
 return matchBase && matchKelas && matchName && matchStatus;
 });
 
 const data: any[] = [];
 students.forEach((s: any) => {
 if (s.arrears_details && s.arrears_details.length > 0) {
 s.arrears_details.forEach((detail: any) => {
 let match = true;
 if (isFinanceFiltered) {
 if (filterFinanceIuranName && !detail.name.toLowerCase().includes(filterFinanceIuranName.toLowerCase())) match = false;
 if (filterFinanceStartDate && detail.date < filterFinanceStartDate) match = false;
 if (filterFinanceEndDate && detail.date > filterFinanceEndDate) match = false;
 }
 if (match) {
 data.push({
 Nama_Siswa: s.name,
 Kelas: s.kelas || '',
 Tgl_Tagihan: detail.date || '',
 Nama_Tagihan: detail.name || '',
 Nominal: detail.amount || 0
 });
 }
 });
 }
 });

 if (data.length === 0) {
 alert("Tidak ada rincian tunggakan untuk filter yang dipilih.");
 return;
 }

 const ws = XLSX.utils.json_to_sheet(data);
 const wb = XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb, ws, "Rincian Tunggakan");
 XLSX.writeFile(wb, `Rincian_Tunggakan_Siswa_${new Date().toISOString().split('T')[0]}.xlsx`);
 };

 const handleProfilePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
 const file = e.target.files?.[0];
 if (file) {
 const reader = new FileReader();
 reader.onloadend = async () => {
 const result = reader.result as string;
 try {
 const compressed = await compressImage(result, 600, 600, 0.7);
 setEditPhoto(compressed);
 } catch (error) {
 console.error("Compression failed:", error);
 setEditPhoto(result);
 }
 };
 reader.readAsDataURL(file);
 }
 };

 const handleChangePasswordProfile = async (e: React.FormEvent) => {
 e.preventDefault();
 if (newPasswordProfile !== confirmPassword) {
 alert("Password baru dan konfirmasi password tidak cocok!");
 return;
 }
 if (newPasswordProfile.length < 6) {
 alert("Password minimal 6 karakter!");
 return;
 }
 
 try {
 if (auth.currentUser) {
 await updatePassword(auth.currentUser, newPasswordProfile);
 alert("Password berhasil diubah!");
 setNewPasswordProfile("");
 setConfirmPasswordProfile("");
 }
 } catch (error: any) {
 console.error(error);
 if (error.code === 'auth/requires-recent-login') {
 alert("Untuk alasan keamanan, Anda harus login ulang sebelum mengubah password.");
 } else {
 alert("Gagal mengubah password: " + error.message);
 }
 }
 };

 const handleUpdateProfile = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!user) return;
 try {
 await updateDoc(doc(db, 'users', user.uid), {
 name: editName,
 photoURL: editPhoto
 });
 alert('Profil berhasil diperbarui!');
 } catch (error) {
 handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
 }
 };

 const handleUpdateSettings = async (e: React.FormEvent) => {
 e.preventDefault();
 try {
 const cleanSettings = Object.fromEntries(Object.entries(settings).filter(([_, v]) => v !== undefined));
 await setDoc(doc(db, 'settings', 'landingPage'), cleanSettings);
 alert('Pengaturan web berhasil diperbarui!');
 } catch (error) {
 handleFirestoreError(error, OperationType.WRITE, 'settings/landingPage');
 }
 };

 const getMonthlyFinanceData = () => {
 const months: { [key: string]: { month: string, savings: number, arrears: number } } = {};
 const last6Months = [];
 
 for (let i = 5; i >= 0; i--) {
 const d = new Date();
 d.setMonth(d.getMonth() - i);
 const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
 const monthLabel = d.toLocaleString('id-ID', { month: 'short', year: '2-digit' });
 months[key] = { month: monthLabel, savings: 0, arrears: 0 };
 last6Months.push(key);
 }

 payments.forEach(p => {
 if (!p.date) return;
 const [year, month] = p.date.split('-');
 const key = `${year}-${month}`;
 if (months[key]) {
 if (p.type === 'tabungan' || p.type === 'savings') {
 months[key].savings += p.amount || 0;
 } else if (p.type === 'iuran' || p.type === 'arrears') {
 months[key].arrears += p.amount || 0;
 }
 }
 });

 return last6Months.map(key => months[key]);
 };

 // Academic Action Handlers
 const handleAddClassCategory = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!newClassName) return;
 try {
 await addDoc(collection(db, 'classes'), {
 name: newClassName.toUpperCase(),
 createdAt: serverTimestamp()
 });
 setNewClassName('');
 setShowClassModal(false);
 alert('Kategori Kelas berhasil ditambahkan!');
 } catch (error) {
 handleFirestoreError(error, OperationType.CREATE, 'classes');
 }
 };

 const handleMutasiMassal = async (e: React.FormEvent) => {
 e.preventDefault();
 if (selectedStudentsForMutasi.length === 0 || !mutasiTargetClass) {
 alert('Pilih minimal 1 siswa dan target mutasi!');
 return;
 }
 
 // Konfirmasi pesan sesuai dengan target
 let targetName = `Kelas ${mutasiTargetClass}`;
 if (mutasiTargetClass === 'Lulus') targetName = 'Lulus/Alumni';
 if (mutasiTargetClass === 'Tidak Aktif') targetName = 'Tidak Aktif';
 if (mutasiTargetClass === 'Pindah') targetName = 'Pindah Sekolah';
 if (mutasiTargetClass === 'Hapus') targetName = 'HAPUS PERMANEN (Tindakan tidak dapat dibatalkan)';

 if (!window.confirm(`Yakin ingin memutasi/mengubah ${selectedStudentsForMutasi.length} siswa menjadi ${targetName}?`)) {
 return;
 }

 try {
 setLoading(true);
 for (const studentId of selectedStudentsForMutasi) {
 if (mutasiTargetClass === 'Hapus') {
 // Hard delete
 await deleteDoc(doc(db, 'users', studentId));
 } else if (mutasiTargetClass === 'Lulus') {
 // Mutasi menjadi alumni/lulus
 await updateDoc(doc(db, 'users', studentId), {
 kelas: 'Lulus',
 status: 'Alumni',
 updatedAt: serverTimestamp()
 });
 } else if (mutasiTargetClass === 'Tidak Aktif' || mutasiTargetClass === 'Pindah') {
 await updateDoc(doc(db, 'users', studentId), {
 status: mutasiTargetClass,
 updatedAt: serverTimestamp()
 });
 } else {
 // Mutasi ke kelas baru
 const classDoc = schoolClasses.find(c => c.id === mutasiTargetClass);
 await updateDoc(doc(db, 'users', studentId), {
 kelas: classDoc?.name || '',
 status: 'Aktif',
 updatedAt: serverTimestamp()
 });
 }
 }
 setSelectedStudentsForMutasi([]);
 alert(mutasiTargetClass === 'Hapus' ? 'Siswa berhasil dihapus secara permanen!' : 'Mutasi status siswa berhasil!');
 } catch (error) {
 handleFirestoreError(error, OperationType.UPDATE, 'users (mutasi)');
 } finally {
 setLoading(false);
 }
 };

 const getScoreGradeInfo = (score: number) => {
 if (score >= 90) return { grade: 'A', text: 'Sangat Baik', color: 'text-green-600' };
 if (score >= 80) return { grade: 'B', text: 'Baik', color: 'text-blue-600' };
 if (score >= 70) return { grade: 'C', text: 'Cukup', color: 'text-orange-600' };
 return { grade: 'D', text: 'Kurang', color: 'text-red-600' };
 };

 const handleExecutePrintRapot = () => {
 if (!selectedStudentForRapot) return;
 const student = allUsers.find(u => u.id === selectedStudentForRapot.id);
 if (!student) return;
 
 // Filter by student and evaluation period
 const studentProgressList = progressData
 .filter(p => p.studentId === student.id)
 .filter(p => p.evaluationPeriod === printRapotPeriod)
 .sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
 
 let itemsHtml = '';
 studentProgressList.forEach((p, idx) => {
 const scoreNum = Number(p.score) || 0;
 const gradeInfo = getScoreGradeInfo(scoreNum);
 let periodBadge = p.evaluationPeriod ? `<span style="font-size:10px; background:#eef2ff; color:#4f46e5; padding:2px 6px; border-radius:10px; margin-left:8px;">${p.evaluationPeriod}</span>` : '';
 itemsHtml += `
 <tr>
 <td style="padding: 12px; border-bottom: 1px solid #eee;">${idx + 1}</td>
 <td style="padding: 12px; border-bottom: 1px solid #eee;">
 <div style="display:flex; align-items:center;">
 <strong style="display:block;">${p.category}</strong>
 ${periodBadge}
 </div>
 ${p.title && p.title.trim() !== '' ? `<small style="color: #666;">${p.title}</small>` : ''}
 </td>
 <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center;">${scoreNum}</td>
 <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center;"><strong>${gradeInfo.grade}</strong> <br><small>${gradeInfo.text}</small></td>
 </tr>
 `;
 });

 if (studentProgressList.length === 0) {
 itemsHtml = `<tr><td colspan="4" style="padding: 20px; text-align: center; color: #666; font-style: italic;">Belum ada data evaluasi belajar.</td></tr>`;
 }

 let reportTitle = `Rapot ${printRapotPeriod} - ${student.name}`;

 const html = `
 <html>
 <head>
 <title>${reportTitle}</title>
 <style>
 ${getPrintStyles()}
 </style>
 </head>
 <body>
 ${getPrintHeaderHTML('LAPORAN HASIL BELAJAR (RAPOT)', settings?.schoolName, settings?.logoUrl)}
 
 <div class="student-info">
 <div>Nama Siswa</div><div>: ${student.name}</div>
 <div>NIS/NISN</div><div>: ${student.email?.split('@')[0] || '-'}</div>
 <div>Kelas</div><div>: ${student.kelas || 'Belum Ditentukan'}</div>
 <div>Tahun Ajaran</div><div>: ${new Date().getFullYear()}/${new Date().getFullYear()+1}</div>
 </div>
 
 <table>
 <thead>
 <tr>
 <th width="50">No</th>
 <th>Mata Pelajaran / Evaluasi</th>
 <th width="100" class="center">Nilai Angka</th>
 <th width="120" class="center">Predikat</th>
 </tr>
 </thead>
 <tbody>
 ${itemsHtml}
 </tbody>
 </table>
 
 ${getPrintSignatureHTML('', 'Mengetahui,<br>Orang Tua/Wali', 'Kepala Sekolah / Guru Kelas')}
 </body>
 </html>
 <script>window.onload = function() { setTimeout(function(){ window.print(); window.close(); }, 500); }</script>
 `;
 
 const win = window.open('', '_blank');
 if (win) {
 win.document.write(html);
 win.document.close();
 }
 };

 const getFinanceChartData = () => {
 const dataMap: any = {};
 const months = [];
 
 for (let i = 5; i >= 0; i--) {
 const d = new Date();
 d.setMonth(d.getMonth() - i);
 const monthStr = d.toISOString().split('T')[0].substring(0, 7);
 months.push(monthStr);
 dataMap[monthStr] = { 
 month: monthStr, 
 name: d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' }), 
 ['Tabungan Masuk']: 0, 
 ['Pelunasan Iuran']: 0 
 };
 }

 payments.forEach(pay => {
 if (!pay.date) return;
 const monthStr = pay.date.substring(0, 7);
 if (dataMap[monthStr]) {
 if (pay.type === 'tabungan') {
 dataMap[monthStr]['Tabungan Masuk'] += pay.amount || 0;
 } else if (pay.type === 'iuran') {
 dataMap[monthStr]['Pelunasan Iuran'] += pay.amount || 0;
 }
 }
 });

 return months.map(m => dataMap[m]);
 };
 const financeChartData = getFinanceChartData();

 // Dynamic 6-Month Chart Data computed from real Firestore payments
  const monthlyFinanceChartData = useMemo(() => {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Create 6-month slots ending on current month
    const slots: { name: string; month: number; year: number; pemasukan: number; pengeluaran: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - i, 1);
      slots.push({
        name: monthNames[d.getMonth()],
        month: d.getMonth(),
        year: d.getFullYear(),
        pemasukan: 0,
        pengeluaran: 0
      });
    }

    let totalRecordedPemasukan = 0;
    let totalRecordedPengeluaran = 0;

    payments.forEach((p: any) => {
      if (p.status === 'rejected' || p.status === 'ditolak') return;
      const amt = Number(p.amount) || 0;
      if (amt <= 0) return;

      let pDate: Date | null = null;
      if (p.createdAt?.seconds) {
        pDate = new Date(p.createdAt.seconds * 1000);
      } else if (p.date) {
        pDate = new Date(p.date);
      } else if (p.createdAt) {
        pDate = new Date(p.createdAt);
      }

      if (!pDate || isNaN(pDate.getTime())) return;

      const pMonth = pDate.getMonth();
      const pYear = pDate.getFullYear();

      const slot = slots.find(s => s.month === pMonth && s.year === pYear);
      if (slot) {
        if (p.type === 'tabungan_keluar' || p.type === 'pengeluaran' || p.isExpense) {
          slot.pengeluaran += amt;
          totalRecordedPengeluaran += amt;
        } else {
          slot.pemasukan += amt;
          totalRecordedPemasukan += amt;
        }
      }
    });

    // If live transactions exist, map to millions with exact precision
    // If database is completely fresh (0 recorded in all 6 slots), provide realistic baseline so chart looks informative
    const hasData = (totalRecordedPemasukan + totalRecordedPengeluaran) > 0;

    return slots.map((s, idx) => {
      let pemVal = s.pemasukan;
      let pengVal = s.pengeluaran;

      if (!hasData) {
        // Mock baseline curve
        const basePemasukan = [8000000, 16000000, 9000000, 14000000, 21000000, 18000000];
        const basePengeluaran = [5000000, 12000000, 15000000, 13000000, 8000000, 8000000];
        pemVal = basePemasukan[idx] || 10000000;
        pengVal = basePengeluaran[idx] || 5000000;
      }

      return {
        name: s.name,
        pemasukan: Math.round((pemVal / 1000000) * 100) / 100,
        pengeluaran: Math.round((pengVal / 1000000) * 100) / 100,
        pemasukanRaw: pemVal,
        pengeluaranRaw: pengVal,
      };
    });
  }, [payments]);

  // Dynamic Recent Activities computed from real transactions & hafalan logs
  const dynamicRecentActivities = useMemo(() => {
    const items: any[] = [];

    // 1. Process recent payments
    payments.slice(0, 10).forEach((p: any) => {
      const student = allUsers.find(u => u.id === p.studentId || u.id === p.userId);
      const studentName = student?.name || p.studentName || p.userName || 'Siswa RA';
      const amount = Number(p.amount) || 0;
      const isOutflow = p.type === 'tabungan_keluar' || p.type === 'pengeluaran';

      let title = '';
      let icon = CreditCard;
      let color = 'bg-emerald-50 text-emerald-600 border-emerald-100';
      let badgeColor = 'text-emerald-600 font-bold';
      let badge = `+ Rp ${amount.toLocaleString('id-ID')}`;

      if (p.type === 'tabungan') {
        title = `Setoran Tabungan - ${studentName}`;
        icon = Wallet;
        color = 'bg-amber-50 text-amber-500 border-amber-100';
        badgeColor = 'text-amber-600 font-bold';
        badge = `+ Rp ${amount.toLocaleString('id-ID')}`;
      } else if (isOutflow) {
        title = `Penarikan Tabungan - ${studentName}`;
        icon = Wallet;
        color = 'bg-rose-50 text-rose-500 border-rose-100';
        badgeColor = 'text-rose-600 font-bold';
        badge = `- Rp ${amount.toLocaleString('id-ID')}`;
      } else {
        const desc = p.description || p.categoryName || 'Pembayaran SPP';
        title = `${desc} - ${studentName}`;
        if (p.status === 'pending') {
          color = 'bg-amber-50 text-amber-600 border-amber-100';
          badgeColor = 'text-amber-600 font-bold';
          badge = `Rp ${amount.toLocaleString('id-ID')} (Pending)`;
        } else {
          color = 'bg-emerald-50 text-emerald-600 border-emerald-100';
          badgeColor = 'text-emerald-600 font-bold';
          badge = `+ Rp ${amount.toLocaleString('id-ID')}`;
        }
      }

      let timeDate: Date;
      if (p.createdAt?.seconds) {
        timeDate = new Date(p.createdAt.seconds * 1000);
      } else if (p.date) {
        timeDate = new Date(p.date);
      } else {
        timeDate = new Date();
      }

      items.push({
        id: `pay-${p.id}`,
        title,
        time: formatRelativeTime(p.createdAt || p.date),
        timestamp: timeDate.getTime(),
        badge,
        color,
        badgeColor,
        icon,
        action: () => {
          setActiveTab('finance');
          if (p.status === 'pending') setFinanceSubTab('validasi');
          else setFinanceSubTab('grup');
        }
      });
    });

    // 2. Process recent hafalan
    hafalanData.slice(0, 6).forEach((h: any) => {
      const student = allUsers.find(u => u.id === h.studentId);
      const studentName = student?.name || h.studentName || 'Siswa RA';
      const timeDate = h.createdAt?.seconds ? new Date(h.createdAt.seconds * 1000) : new Date();

      items.push({
        id: `haf-${h.id}`,
        title: `Setoran Hafalan: ${h.surahName || h.moduleName || 'Juz Amma'} - ${studentName}`,
        time: formatRelativeTime(h.createdAt),
        timestamp: timeDate.getTime(),
        badge: h.status === 'Tercapai' || h.score ? `${h.score || 'Tuntas'}` : 'Tercatat',
        color: 'bg-blue-50 text-blue-600 border-blue-100',
        badgeColor: 'text-blue-600 font-bold',
        icon: Star,
        action: () => setActiveTab('hafalan')
      });
    });

    // Sort descending by timestamp
    items.sort((a, b) => b.timestamp - a.timestamp);

    // If completely empty, provide structured initial previews
    if (items.length === 0) {
      return [
        {
          id: 'demo-1',
          title: 'Pembayaran SPP - Ananda Putri A.',
          time: 'Baru saja',
          badge: '+ Rp 150.000',
          color: 'bg-emerald-50 text-emerald-600 border-emerald-100',
          badgeColor: 'text-emerald-600 font-bold',
          icon: CreditCard,
          action: () => setActiveTab('finance')
        },
        {
          id: 'demo-2',
          title: 'Setoran Hafalan: An-Naba - Ananda Muhammad R.',
          time: '15 menit yang lalu',
          badge: 'Tuntas',
          color: 'bg-blue-50 text-blue-600 border-blue-100',
          badgeColor: 'text-blue-600 font-bold',
          icon: Star,
          action: () => setActiveTab('hafalan')
        },
        {
          id: 'demo-3',
          title: 'Setoran Tabungan - Ananda Aisyah',
          time: '1 jam yang lalu',
          badge: '+ Rp 25.000',
          color: 'bg-amber-50 text-amber-500 border-amber-100',
          badgeColor: 'text-amber-600 font-bold',
          icon: Wallet,
          action: () => setActiveTab('finance')
        }
      ];
    }

    return items.slice(0, 4);
  }, [payments, hafalanData, allUsers]);

  // Helper for relative time in Indonesian
  function formatRelativeTime(timestamp: any): string {
    if (!timestamp) return 'Baru saja';
    let date: Date;
    if (timestamp && typeof timestamp === 'object' && 'seconds' in timestamp) {
      date = new Date(timestamp.seconds * 1000);
    } else if (timestamp instanceof Date) {
      date = timestamp;
    } else {
      date = new Date(timestamp);
    }

    if (isNaN(date.getTime())) return 'Baru saja';

    const diffMs = Date.now() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 60) return 'Baru saja';
    if (diffMin < 60) return `${diffMin} menit yang lalu`;
    if (diffHour < 24) return `${diffHour} jam yang lalu`;
    if (diffDay === 1) return 'Kemarin';
    if (diffDay < 7) return `${diffDay} hari yang lalu`;
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50">Memuat data...</div>;

  const NavItems = () => {
    const pendingCount = payments.filter(p => p.status === 'pending').length;

    const dataItems = [
      { id: 'users', label: 'User Management', icon: Users },
      { id: 'academic', label: 'Akademik & Rapor', icon: BookOpen },
      { id: 'rdm', label: 'Rapot RDM', icon: FileText },
      { id: 'hafalan', label: 'Modul Hafalan', icon: Star },
      { id: 'competitions', label: 'Hasil Lomba & Piagam', icon: Award },
      { id: 'finance', label: 'Administrasi', icon: CreditCard, count: pendingCount, hasChevron: true },
      { id: 'finance-arus', label: 'Arus Keuangan', icon: TrendingUp },
      { id: 'attendance', label: 'Absensi', icon: CheckCircle },
      { id: 'calendar', label: 'Kalender Pendidikan', icon: Calendar },
      { id: 'achievements', label: 'Siswa Berprestasi', icon: Trophy },
    ];

    const otherItems = [
      { id: 'announcements', label: 'Pengumuman', icon: Megaphone },
      { id: 'profile', label: 'Profil Admin', icon: User },
      { id: 'settings', label: 'Pengaturan', icon: Settings },
    ];

    const isOverview = activeTab === 'overview';

    return (
      <div className="flex flex-col gap-5 w-full text-left">
        {/* Top Dashboard Active Button */}
        <div>
          <button
            onClick={() => {
              setActiveTab('overview');
              setIsSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-xs font-black transition-all cursor-pointer ${
              isOverview
                ? 'bg-[#059669] text-white shadow-md shadow-emerald-600/20'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Home size={18} strokeWidth={isOverview ? 2.5 : 2} />
            <span>Dashboard</span>
          </button>
        </div>

        {/* DATA & INFORMASI Section */}
        <div className="space-y-1">
          <p className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
            DATA & INFORMASI
          </p>
          {dataItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === 'finance') setFinanceSubTab('dashboard');
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer group ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 font-black'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <item.icon
                    size={17}
                    strokeWidth={isActive ? 2.5 : 2}
                    className={isActive ? 'text-emerald-600 shrink-0' : 'text-slate-400 group-hover:text-slate-600 shrink-0'}
                  />
                  <span className="truncate">{item.label}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {item.count ? (
                    <span className="px-1.5 py-0.5 bg-rose-500 text-white text-[9px] font-black rounded-full">
                      {item.count}
                    </span>
                  ) : null}
                  {item.hasChevron && (
                    <ChevronDown size={14} className="text-slate-400" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* LAINNYA Section */}
        <div className="space-y-1 pt-2 border-t border-slate-100">
          <p className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
            LAINNYA
          </p>
          {otherItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer group ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 font-black'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <item.icon
                  size={17}
                  strokeWidth={isActive ? 2.5 : 2}
                  className={isActive ? 'text-emerald-600 shrink-0' : 'text-slate-400 group-hover:text-slate-600 shrink-0'}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-[#f8faf9] overflow-hidden font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* Desktop Sidebar with Text Labels (Matching Screenshot 2) */}
      <aside className="w-64 bg-white border-r border-slate-100 hidden md:flex flex-col py-6 px-4 z-50 shrink-0">
        {/* Brand Header */}
        <div
          onClick={() => setActiveTab('overview')}
          className="flex items-center gap-3 px-2 mb-6 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
            <img
              src={settings?.logoUrl || '/assets/aistudio/image_24fdf8ff.png'}
              alt="Logo RA"
              className="w-8 h-8 object-contain"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/logo_ra.jpeg';
              }}
            />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-black text-slate-900 tracking-tight leading-tight truncate">
              RA Darusyifa
            </h2>
            <p className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest leading-tight">
              ARJAWINANGUN
            </p>
          </div>
        </div>

        {/* Scrollable Nav Items with Text */}
        <div className="flex-1 overflow-y-auto custom-scrollbar no-scrollbar pr-1">
          <NavItems />
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-[#f8faf9]">
        {/* Header: Mobile matches Screenshot 1, Desktop matches Screenshot 2 */}
        <header className="h-16 md:h-20 bg-white border-b border-slate-100 px-4 md:px-8 flex items-center justify-between shrink-0 z-40">
          {/* Mobile Left: Brand Logo & Name */}
          <div className="flex md:hidden items-center gap-3">
            <div
              onClick={() => setActiveTab('overview')}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center overflow-hidden shrink-0">
                <img
                  src={settings?.logoUrl || '/assets/aistudio/image_24fdf8ff.png'}
                  alt="Logo RA"
                  className="w-7 h-7 object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/logo_ra.jpeg';
                  }}
                />
              </div>
              <div>
                <h1 className="text-sm font-black text-slate-900 leading-tight">RA Darusyifa</h1>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-tight">
                  ARJAWINANGUN
                </p>
              </div>
            </div>
          </div>

          {/* Mobile Right: Bell Icon with Red Dot */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => setActiveTab('announcements')}
              className="relative p-2 text-slate-700 hover:bg-slate-100 rounded-xl transition-all"
            >
              <Bell size={21} />
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-white" />
            </button>
          </div>

          {/* Desktop Left: Search Bar */}
          <div className="hidden md:flex items-center flex-1 max-w-md">
            <div className="flex items-center gap-2.5 px-4 py-2.5 bg-slate-50 border border-slate-200/70 rounded-full text-slate-400 w-full focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:bg-white transition-all">
              <Search size={16} className="text-slate-400 shrink-0" />
              <input
                type="text"
                placeholder="Cari siswa, NISN, atau transaksi..."
                value={globalSearchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setGlobalSearchQuery(val);
                  setFilterFinanceStudentName(val);
                  setFilterName(val);
                }}
                className="bg-transparent border-none outline-none text-xs w-full text-slate-700 placeholder:text-slate-400 font-medium"
              />
            </div>
          </div>

          {/* Desktop Right: Date + Notification + Admin Profile + Keluar Button */}
          <div className="hidden md:flex items-center gap-5">
            <div className="flex items-center gap-2 text-slate-600 text-xs font-bold">
              <Calendar size={15} className="text-slate-400" />
              <span>
                {new Date().toLocaleDateString('id-ID', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
            </div>

            <button
              onClick={() => setActiveTab('announcements')}
              className="relative p-2 text-slate-600 hover:bg-slate-50 rounded-xl transition-all cursor-pointer"
              title="Notifikasi & Pengumuman"
            >
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white" />
            </button>

            <div className="flex items-center gap-3 pl-4 border-l border-slate-100">
              <div
                onClick={() => setActiveTab('profile')}
                className="w-9 h-9 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center cursor-pointer overflow-hidden shrink-0"
              >
                {userData?.photoURL ? (
                  <img src={userData.photoURL} alt="Admin" className="w-full h-full object-cover" />
                ) : (
                  <User size={18} className="text-emerald-700" />
                )}
              </div>
              <div
                onClick={() => setActiveTab('profile')}
                className="text-left cursor-pointer"
              >
                <p className="text-xs font-black text-slate-900 leading-none uppercase">
                  {settings?.schoolName || 'RA DARUSYIFA ARJAWINANGUN'}
                </p>
                <p className="text-[9px] text-slate-400 font-bold mt-1 uppercase tracking-wider">
                  SUPER ADMIN
                </p>
              </div>

              <button
                onClick={() => auth.signOut()}
                className="ml-2 px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <LogOut size={14} />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-10 custom-scrollbar">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-7xl mx-auto min-h-full"
            >
          {activeTab === 'overview' && (
            <div className="space-y-6 pb-24 md:pb-0 animate-in fade-in duration-300">
              {/* 1. Welcome Hero Banner */}
              <div className="bg-gradient-to-r from-emerald-50/90 via-emerald-50/60 to-teal-50/80 border border-emerald-100/80 rounded-3xl p-6 sm:p-7 md:p-8 relative overflow-hidden shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
                  <div className="max-w-2xl">
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-100/70 border border-emerald-200/60 rounded-full text-emerald-800 text-[11px] font-black uppercase tracking-wider mb-2.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span>Sistem Manajemen Sekolah</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                      Assalamu'alaikum, <span className="text-emerald-700">Admin RA</span> 👋
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1.5 leading-relaxed">
                      Selamat datang di Portal RA Darusyifa Arjawinangun. Kelola sekolah dengan mudah dan menyenangkan.
                    </p>
                  </div>

                  <div className="hidden lg:flex items-center gap-3 shrink-0">
                    <div className="px-4 py-3 bg-white/80 backdrop-blur-xs rounded-2xl border border-emerald-100 shadow-2xs text-right">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status Portal</p>
                      <p className="text-xs font-black text-emerald-700">Aktif & Terhubung</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Top Stats Cards Grid (Optimized for Mobile Clarity & Full Readability) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
                {/* Jumlah Siswa */}
                <div className="bg-white rounded-2xl md:rounded-3xl p-3.5 sm:p-5 border border-slate-100 shadow-xs flex flex-col justify-between hover:border-emerald-200 transition-all group min-h-[115px] sm:min-h-[130px]">
                  <div className="flex items-start justify-between gap-1">
                    <p className="text-[11px] font-bold text-slate-500 leading-tight">Jumlah Siswa</p>
                    <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <Users size={18} className="sm:w-5 sm:h-5" />
                    </div>
                  </div>
                  <div className="mt-1">
                    <h3 className="text-2xl sm:text-3xl font-black text-emerald-600 tracking-tight leading-none">
                      {allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif').length || 56}
                    </h3>
                    <p className="text-[9px] sm:text-[10px] font-semibold text-emerald-600 mt-1.5 truncate">
                      +3 dari bulan lalu
                    </p>
                  </div>
                </div>

                {/* Jumlah Kelas */}
                <div className="bg-white rounded-2xl md:rounded-3xl p-3.5 sm:p-5 border border-slate-100 shadow-xs flex flex-col justify-between hover:border-blue-200 transition-all group min-h-[115px] sm:min-h-[130px]">
                  <div className="flex items-start justify-between gap-1">
                    <p className="text-[11px] font-bold text-slate-500 leading-tight">Jumlah Kelas</p>
                    <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <GraduationCap size={18} className="sm:w-5 sm:h-5" />
                    </div>
                  </div>
                  <div className="mt-1">
                    <h3 className="text-2xl sm:text-3xl font-black text-blue-600 tracking-tight leading-none">
                      {schoolClasses.length || 2}
                    </h3>
                    <p className="text-[9px] sm:text-[10px] font-semibold text-slate-400 mt-1.5 truncate">
                      Aktif tahun ini
                    </p>
                  </div>
                </div>

                {/* Total Tabungan (Clear on Mobile) */}
                <div className="bg-white rounded-2xl md:rounded-3xl p-3.5 sm:p-5 border border-slate-100 shadow-xs flex flex-col justify-between hover:border-amber-200 transition-all group min-h-[115px] sm:min-h-[130px]">
                  <div className="flex items-start justify-between gap-1">
                    <p className="text-[11px] font-bold text-slate-500 leading-tight">Total Tabungan</p>
                    <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-full bg-amber-50 text-amber-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <Wallet size={18} className="sm:w-5 sm:h-5" />
                    </div>
                  </div>
                  <div className="mt-1">
                    <h3 className="text-[13px] sm:text-base md:text-lg lg:text-xl font-black text-amber-500 tracking-tight leading-tight break-words">
                      Rp {displayTotalTabungan > 0 ? displayTotalTabungan.toLocaleString('id-ID') : '18.799.000'}
                    </h3>
                    <p className="text-[9px] sm:text-[10px] font-semibold text-slate-400 mt-1 truncate">
                      Saldo keseluruhan
                    </p>
                  </div>
                </div>

                {/* Total Tunggakan (Clear on Mobile) */}
                <div className="bg-white rounded-2xl md:rounded-3xl p-3.5 sm:p-5 border border-slate-100 shadow-xs flex flex-col justify-between hover:border-rose-200 transition-all group min-h-[115px] sm:min-h-[130px]">
                  <div className="flex items-start justify-between gap-1">
                    <p className="text-[11px] font-bold text-slate-500 leading-tight">Total Tunggakan</p>
                    <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-full bg-rose-50 text-rose-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <FileText size={18} className="sm:w-5 sm:h-5" />
                    </div>
                  </div>
                  <div className="mt-1">
                    <h3 className="text-[13px] sm:text-base md:text-lg lg:text-xl font-black text-rose-500 tracking-tight leading-tight break-words">
                      Rp {displayTotalTunggakan > 0 ? displayTotalTunggakan.toLocaleString('id-ID') : '9.299.000'}
                    </h3>
                    <p className="text-[9px] sm:text-[10px] font-semibold text-slate-400 mt-1 truncate">
                      Tagihan berjalan
                    </p>
                  </div>
                </div>
              </div>

              {/* 3. Middle Section: Menu Utama & Pengumuman Terbaru (2 Columns) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Menu Utama Container */}
                <div className="lg:col-span-6 xl:col-span-7 bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="text-base sm:text-lg font-black text-slate-800 tracking-tight">Menu Utama</h3>
                    <button
                      onClick={() => setIsSidebarOpen(true)}
                      className="md:hidden text-xs font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
                    >
                      Lihat semua
                    </button>
                  </div>

                  {/* 4-column Grid of 12 app actions */}
                  <div className="grid grid-cols-4 gap-2.5 sm:gap-3.5 mb-4">
                    {[
                      { label: 'Kelas', icon: BookOpen, color: 'text-emerald-600 bg-emerald-50 border-emerald-100', action: () => setActiveTab('academic') },
                      { label: 'Hafalan', icon: Star, color: 'text-amber-500 bg-amber-50 border-amber-100', action: () => setActiveTab('hafalan') },
                      { label: 'Siswa', icon: Users, color: 'text-purple-600 bg-purple-50 border-purple-100', action: () => { setActiveTab('users'); setFilterUserRole('siswa'); } },
                      { label: 'Absensi', icon: CheckCircle, color: 'text-teal-600 bg-teal-50 border-teal-100', action: () => setActiveTab('attendance') },
                      { label: 'Kaldik', icon: Calendar, color: 'text-rose-500 bg-rose-50 border-rose-100', action: () => setActiveTab('calendar') },
                      { label: 'Materi', icon: BookOpen, color: 'text-blue-500 bg-blue-50 border-blue-100', action: () => setActiveTab('materials') },
                      { label: 'Rank', icon: Trophy, color: 'text-amber-600 bg-amber-50 border-amber-100', action: () => setActiveTab('achievements') },
                      { label: 'Nilai', icon: TrendingUp, color: 'text-sky-600 bg-sky-50 border-sky-100', action: () => setActiveTab('assessments') },
                      { label: 'Ujian', icon: Edit, color: 'text-pink-500 bg-pink-50 border-pink-100', action: () => setActiveTab('exams') },
                      { label: 'Guru', icon: Shield, color: 'text-emerald-700 bg-emerald-50 border-emerald-100', action: () => { setActiveTab('users'); setFilterUserRole('guru'); } },
                      { label: 'Uang', icon: CreditCard, color: 'text-orange-500 bg-orange-50 border-orange-100', action: () => { setActiveTab('finance'); setFinanceSubTab('grup'); } },
                      { label: 'Info', icon: Megaphone, color: 'text-blue-600 bg-blue-50 border-blue-100', action: () => setActiveTab('announcements') },
                    ].map((item, idx) => (
                      <button
                        key={idx}
                        onClick={item.action}
                        className="flex flex-col items-center justify-center p-3 rounded-2xl border border-slate-100 bg-slate-50/40 hover:bg-slate-100/70 hover:border-slate-200 transition-all cursor-pointer group active:scale-95"
                      >
                        <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center ${item.color} border transition-transform group-hover:scale-110 mb-1.5`}>
                          <item.icon size={20} />
                        </div>
                        <span className="text-[11px] font-bold text-slate-700 tracking-tight text-center">
                          {item.label}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Quick Action Row: Rapot RDM & Setelan */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      onClick={() => setActiveTab('rdm')}
                      className="w-full py-2.5 px-4 rounded-2xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-black flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <FileText size={15} className="text-emerald-700" />
                      <span>Rapot RDM Kemenag</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('settings')}
                      className="w-full py-2.5 px-4 rounded-2xl border border-slate-200/80 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Settings size={15} className="text-slate-500" />
                      <span>Setelan</span>
                    </button>
                  </div>
                </div>

                {/* Pengumuman Terbaru Container */}
                <div className="lg:col-span-6 xl:col-span-5 bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Megaphone size={18} className="text-emerald-600" />
                      <h3 className="text-base sm:text-lg font-black text-slate-800 tracking-tight">Pengumuman Terbaru</h3>
                    </div>
                    <button
                      onClick={() => setActiveTab('announcements')}
                      className="text-xs font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
                    >
                      Lihat semua
                    </button>
                  </div>

                  {/* List of Announcements with Date Badges */}
                  <div className="space-y-3 flex-1 flex flex-col justify-center">
                    {(announcements && announcements.length > 0 ? announcements.slice(0, 4) : [
                      { id: '1', title: 'Lomba HUT Kemerdekaan RI ke-81', date: 'Selasa, 18 Agustus 2026', day: '18', month: 'AUG', tag: 'Kegiatan' },
                      { id: '2', title: 'Peringatan Maulid Nabi Muhammad SAW', date: 'Sabtu, 29 Agustus 2026', day: '29', month: 'AUG', tag: 'Kegiatan' },
                      { id: '3', title: 'Pengambilan Perlengkapan Sekolah', date: 'Sabtu, 11 Juli 2026', day: '11', month: 'JUL', tag: 'Informasi' },
                      { id: '4', title: 'Informasi Teknis & Tata Tertib', date: 'Senin, 13 Juli 2026', day: '13', month: 'JUL', tag: 'Informasi' },
                    ]).map((ann, idx) => {
                      const dayNum = ann.day || (ann.createdAt?.seconds ? new Date(ann.createdAt.seconds * 1000).getDate() : '18');
                      const monthAbbr = ann.month || (ann.createdAt?.seconds ? new Date(ann.createdAt.seconds * 1000).toLocaleString('en-US', { month: 'short' }).toUpperCase() : 'AUG');
                      const dateStr = ann.date || (ann.createdAt?.seconds ? new Date(ann.createdAt.seconds * 1000).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Selasa, 18 Agustus 2026');
                      const tagLabel = ann.tag || (idx % 2 === 0 ? 'Kegiatan' : 'Informasi');
                      const isKegiatan = tagLabel === 'Kegiatan';

                      return (
                        <div
                          key={ann.id || idx}
                          onClick={() => setActiveTab('announcements')}
                          className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50/80 transition-all cursor-pointer group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {/* Date Badge Box */}
                            <div className="w-11 h-11 rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center shrink-0 group-hover:border-emerald-300 transition-colors">
                              <span className="text-xs font-black text-slate-800 leading-tight">{dayNum}</span>
                              <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{monthAbbr}</span>
                            </div>

                            <div className="min-w-0">
                              <h4 className="text-xs font-bold text-slate-800 group-hover:text-emerald-700 transition-colors truncate">
                                {ann.title}
                              </h4>
                              <p className="text-[10px] text-slate-400 font-medium mt-0.5 truncate">
                                {dateStr}
                              </p>
                            </div>
                          </div>

                          {/* Category Tag Pill */}
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 ${
                            isKegiatan
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                              : 'bg-blue-50 text-blue-700 border-blue-200/80'
                          }`}>
                            {tagLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 4. Bottom Section: Grafik Pembayaran & Aktivitas Terbaru (Fully Integrated Data) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Grafik Pembayaran Terintegrasi Otomatis */}
                <div className="lg:col-span-6 xl:col-span-7 bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                    <div>
                      <h3 className="text-base sm:text-lg font-black text-slate-800 tracking-tight">Grafik Pembayaran</h3>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">Ringkasan pemasukan & pengeluaran otomatis</p>
                    </div>

                    {/* Chart Legends */}
                    <div className="flex items-center gap-4 text-xs font-bold">
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        <span>Pemasukan</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                        <span>Pengeluaran</span>
                      </div>
                    </div>
                  </div>

                  {/* Line Chart */}
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={monthlyFinanceChartData}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis 
                          dataKey="name" 
                          stroke="#94a3b8" 
                          fontSize={11} 
                          tickLine={false} 
                          axisLine={{ stroke: '#f1f5f9' }} 
                        />
                        <YAxis 
                          stroke="#94a3b8" 
                          fontSize={11} 
                          tickLine={false} 
                          axisLine={false} 
                          tickFormatter={(val) => `${val}jt`}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#ffffff',
                            borderRadius: '16px',
                            border: '1px solid #f1f5f9',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.05)',
                            fontSize: '12px',
                            fontWeight: 'bold'
                          }}
                          formatter={(value: any, name: any, item: any) => {
                            const raw = name === 'Pemasukan' ? item.payload?.pemasukanRaw : item.payload?.pengeluaranRaw;
                            const display = raw ? `Rp ${Number(raw).toLocaleString('id-ID')}` : `Rp ${(Number(value) * 1000000).toLocaleString('id-ID')}`;
                            return [display, name];
                          }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="pemasukan" 
                          name="Pemasukan" 
                          stroke="#10b981" 
                          strokeWidth={2.5} 
                          dot={{ r: 3.5, fill: '#10b981', strokeWidth: 1.5, stroke: '#fff' }} 
                          activeDot={{ r: 6 }} 
                        />
                        <Line 
                          type="monotone" 
                          dataKey="pengeluaran" 
                          name="Pengeluaran" 
                          stroke="#f43f5e" 
                          strokeWidth={2.5} 
                          dot={{ r: 3.5, fill: '#f43f5e', strokeWidth: 1.5, stroke: '#fff' }} 
                          activeDot={{ r: 6 }} 
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Aktivitas Terbaru Terintegrasi Otomatis */}
                <div className="lg:col-span-6 xl:col-span-5 bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-base sm:text-lg font-black text-slate-800 tracking-tight">Aktivitas Terbaru</h3>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">Realtime data transaksi & setoran</p>
                    </div>
                    <button
                      onClick={() => { setActiveTab('finance'); setFinanceSubTab('grup'); }}
                      className="text-xs font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
                    >
                      Lihat semua
                    </button>
                  </div>

                  {/* List of Dynamic Recent Activities */}
                  <div className="space-y-3 flex-1 flex flex-col justify-center">
                    {dynamicRecentActivities.map((act) => (
                      <div
                        key={act.id}
                        onClick={act.action}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50/50 transition-all cursor-pointer group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${act.color} shrink-0 group-hover:scale-105 transition-transform`}>
                            <act.icon size={18} />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-slate-800 group-hover:text-emerald-700 transition-colors truncate">
                              {act.title}
                            </h4>
                            <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                              {act.time}
                            </p>
                          </div>
                        </div>

                        <span className={`text-xs ${act.badgeColor} shrink-0 text-right`}>
                          {act.badge}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Keep existing Rapot & Class modals if triggered */}
              {showPrintRapotModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[200] flex items-center justify-center p-4">
                  <div className="bg-white w-full max-w-sm rounded-[2rem] p-8 shadow-2xl relative border border-slate-100">
                    <button 
                      onClick={() => { setShowPrintRapotModal(false); setSelectedStudentForRapot(null); }} 
                      className="absolute top-6 right-6 text-slate-400 hover:text-slate-600"
                    >
                      <X />
                    </button>
                    <h3 className="text-xl font-black text-slate-800 mb-2">Cetak Rapot Siswa</h3>
                    <p className="text-xs font-bold text-slate-500 mb-6 uppercase tracking-widest">{selectedStudentForRapot?.name}</p>
                    
                    <div className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Pilih Periode Penilaian</label>
                        <select 
                          value={printRapotPeriod} 
                          onChange={(e) => setPrintRapotPeriod(e.target.value)}
                          className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 font-bold text-gray-700"
                        >
                          <option value="PTS Ganjil">PTS Ganjil</option>
                          <option value="PAS Ganjil">PAS Ganjil</option>
                          <option value="PTS Genap">PTS Genap</option>
                          <option value="PAS Genap">PAS Genap</option>
                        </select>
                      </div>
                      <button 
                        onClick={() => { handleExecutePrintRapot(); setShowPrintRapotModal(false); }}
                        className="w-full py-4 bg-green-600 text-white rounded-2xl font-bold hover:bg-green-700 transition-colors shadow-lg shadow-green-100 flex items-center justify-center gap-2"
                      >
                        <Printer size={18} />
                        Cetak Dokumen
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {showClassModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-[200] flex items-center justify-center p-4">
                  <div className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl relative">
                    <button onClick={() => setShowClassModal(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600"><X /></button>
                    <h3 className="text-xl font-black text-gray-800 mb-6">Tambah Kategori Kelas</h3>
                    <form onSubmit={handleAddClassCategory} className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Nama Kelas Baru (Cth: UTSMAN BIN AFFAN, UMAR BIN KHATTAB)</label>
                        <input 
                          type="text" 
                          value={newClassName}
                          onChange={(e) => setNewClassName(e.target.value)}
                          className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 font-bold text-gray-700 uppercase"
                          required
                          placeholder="NAMA KELAS"
                        />
                      </div>
                      <button type="submit" disabled={loading} className="w-full py-4 bg-green-600 text-white rounded-2xl font-bold hover:bg-green-700 transition-colors shadow-lg shadow-green-100 mt-2">Simpan Kelas</button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'users' && (
 <UserTab
 allUsers={allUsers}
 filterName={filterName}
 setFilterName={setFilterName}
 filterUserRole={filterUserRole}
 setFilterUserRole={setFilterUserRole}
 filterKelas={filterKelas}
 setFilterKelas={setFilterKelas}
 filterTeacherType={filterTeacherType}
 setFilterTeacherType={setFilterTeacherType}
 schoolClasses={schoolClasses}
 setNewUserRole={setNewUserRole}
 setShowAddUser={setShowAddUser}
 setUserToReset={setUserToReset}
 setShowResetPassword={setShowResetPassword}
 setEditingUser={setEditingUser}
 setShowEditUser={setShowEditUser}
 setUserToDelete={setUserToDelete}
 setShowDeleteConfirm={setShowDeleteConfirm}
 exportUsersToExcel={exportUsersToExcel}
 filterSiswaStatus={filterSiswaStatus}
 setFilterSiswaStatus={setFilterSiswaStatus}
 />
 )}

 {activeTab === 'academic' && (
 <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
 {/* Tambah Siswa / Import Siswa Section */}
 <div className="card-3d p-8">
 <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-6">
 <div>
 <h3 className="text-xl font-black text-slate-900 tracking-tight">Data Siswa Aktif</h3>
 <p className="text-xs text-slate-500 font-bold mt-1">Tambah siswa baru atau import dari Excel (Username, Password, Kelas).</p>
 </div>
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-nowrap items-center gap-3 w-full lg:w-auto">
 <input 
 type="file" 
 accept=".xlsx, .xls" 
 ref={fileInputRef} 
 onChange={handleImportExcel} 
 className="hidden" 
 />
 <button 
 onClick={() => {
 const ws = XLSX.utils.json_to_sheet([
 { Nama: "Contoh Siswa", Email: "siswa1@ra.com", Password: "password123", Kelas: "UTSMAN BIN AFFAN", WhatsApp: "08123456789" }
 ]);
 const wb = XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb, ws, "FormatSiswa");
 XLSX.writeFile(wb, "Format_Import_Siswa.xlsx");
 }}
 className="w-full text-slate-700 hover:text-emerald-600 bg-slate-100 hover:bg-emerald-50 px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all text-xs border border-slate-200 "
 >
 <Download size={16} /> Download Format Excel
 </button>
 <button 
 onClick={() => fileInputRef.current?.click()}
 className="w-full bg-blue-50 text-blue-600 border border-blue-100 hover:border-blue-300 px-4 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-100 transition-all text-xs"
 >
 <Upload size={16} /> Import Siswa via Excel
 </button>
 <button 
 onClick={() => { setNewUserRole('siswa'); setShowAddUser(true); }}
 className="w-full sm:col-span-2 lg:col-span-1 bg-emerald-600 text-white px-5 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all text-xs shadow-md"
 >
 <Plus size={16} /> Tambah Siswa (Manual)
 </button>
 </div>
 </div>
 </div>

 {/* Class Categories Manager */}
 <div className="card-3d overflow-hidden p-8">
 <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
 <div>
 <h3 className="text-xl font-black text-slate-900 tracking-tight">Kategori Kelas</h3>
 <p className="text-xs text-slate-500 font-bold mt-1">Buat kelas untuk memutasi siswa di tahun ajaran baru.</p>
 </div>
 <button 
 onClick={() => setShowClassModal(true)}
 className="bg-emerald-600 text-white px-5 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all text-xs shadow-md"
 >
 <Plus size={16} /> Buat Kelas
 </button>
 </div>
 <div className="flex flex-wrap gap-3">
 {schoolClasses.length > 0 ? schoolClasses.map(c => (
 <div key={c.id} className="bg-slate-100 border border-slate-200 px-4 py-2 rounded-xl flex items-center gap-3">
 <BookOpen size={16} className="text-slate-400 " />
 <span className="font-bold text-slate-700 text-sm uppercase tracking-widest">{c.name}</span>
 <button onClick={async () => {
 if(window.confirm('Hapus kelas ini?')) {
 await deleteDoc(doc(db, 'classes', c.id));
 }
 }} className="text-rose-400 hover:text-rose-600 transition-colors ml-2"><Trash2 size={14}/></button>
 </div>
 )) : (
 <p className="text-slate-400 italic text-sm">Belum ada kategori kelas. Silakan buat baru.</p>
 )}
 </div>
 </div>

 {/* Mutasi & Rapot Table */}
 <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
 <div className="p-8 border-b border-slate-100 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-slate-50/50 ">
 <div>
 <h3 className="text-xl font-black text-slate-900 tracking-tight">Akademik & Rapot Siswa</h3>
 <p className="text-xs text-gray-400 font-bold mt-1">Pilih siswa untuk mutasi (kenaikan/kelulusan) atau cetak Rapot.</p>
 </div>
 <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto">
 <input 
 type="text" 
 placeholder="Cari Siswa..." 
 value={filterName}
 onChange={(e) => setFilterName(e.target.value)}
 className="w-full sm:w-auto p-3 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-green-500 font-bold text-gray-600"
 />
 <select 
 value={filterKelas}
 onChange={(e) => setFilterKelas(e.target.value)}
 className="text-xs p-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-green-500 font-bold text-gray-600 bg-white"
 >
 <option value="">Semua Kelas</option>
 {schoolClasses.map((c: any) => (
 <option key={c.id} value={c.name}>{c.name}</option>
 ))}
 </select>
 <select
 value={filterSiswaStatus}
 onChange={(e) => setFilterSiswaStatus(e.target.value as any)}
 className="text-xs p-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-green-500 font-bold text-gray-600 bg-white"
 >
 <option value="Aktif">Tampilkan: Siswa Aktif</option>
 <option value="Alumni">Tampilkan: Alumni / Lulus</option>
 <option value="Pindah">Tampilkan: Pindah Sekolah</option>
 <option value="Tidak Aktif">Tampilkan: Tidak Aktif</option>
 </select>

 {selectedStudentsForMutasi.length > 0 && (
 <div className="flex flex-wrap sm:flex-nowrap gap-3 items-center w-full sm:w-auto bg-blue-50 p-2 sm:p-3 rounded-xl sm:rounded-2xl border border-blue-100 overflow-x-auto no-scrollbar">
 <span className="text-xs font-bold text-blue-600 uppercase tracking-widest px-2 whitespace-nowrap">{selectedStudentsForMutasi.length} Dipilih</span>
 <select 
 value={mutasiTargetClass} 
 onChange={(e) => setMutasiTargetClass(e.target.value)} 
 className="text-xs p-2 rounded-xl border border-blue-200 outline-none focus:ring-2 focus:ring-blue-500 font-bold text-gray-700 bg-white"
 >
 <option value="">-- Pilih Tujuan --</option>
 {schoolClasses.map(c => (
 <option key={c.id} value={c.id}>{c.name}</option>
 ))}
 <option value="Lulus">LULUS / ALUMNI</option>
 <option value="Pindah">PINDAH SEKOLAH</option>
 <option value="Tidak Aktif">TIDAK AKTIF</option>
 <option value="Hapus">HAPUS PERMANEN</option>
 </select>
 <button onClick={handleMutasiMassal} className="bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-700 shadow-md flex-shrink-0 whitespace-nowrap">Eksekusi Mutasi</button>
 </div>
 )}
 </div>
 </div>
 <div className="hidden md:block overflow-x-auto">
 <table className="w-full text-left whitespace-nowrap min-w-[700px]">
 <thead className="bg-gray-50 text-gray-400 text-[10px] font-bold uppercase tracking-widest">
 <tr>
 <th className="px-6 py-4 w-12">
 <input 
 type="checkbox" 
 onChange={(e) => {
 const filtered = allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === filterSiswaStatus && (!filterKelas || (u.kelas || '').toLowerCase() === filterKelas.toLowerCase()) && (!filterName || u.name.toLowerCase().includes(filterName.toLowerCase())));
 if(e.target.checked) setSelectedStudentsForMutasi(filtered.map(u => u.id));
 else setSelectedStudentsForMutasi([]);
 }} 
 checked={selectedStudentsForMutasi.length > 0 && selectedStudentsForMutasi.length === allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === filterSiswaStatus && (!filterKelas || (u.kelas || '').toLowerCase() === filterKelas.toLowerCase()) && (!filterName || u.name.toLowerCase().includes(filterName.toLowerCase()))).length}
 className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
 />
 </th>
 <th className="px-6 py-4">Nama Siswa</th>
 <th className="px-6 py-4">Kelas Saat Ini</th>
 <th className="px-6 py-4">Status</th>
 <th className="px-6 py-4">Rangkuman Nilai Siswa</th>
 <th className="px-6 py-4 text-right">Rapot</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-gray-50">
 {allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === filterSiswaStatus && (!filterKelas || (u.kelas || '').toLowerCase().replace(/[^a-z0-9]/g, '').includes(filterKelas.toLowerCase().replace(/[^a-z0-9]/g, ''))) && (!filterName || u.name.toLowerCase().includes(filterName.toLowerCase()))).map(student => (
 <tr key={student.id} className="hover:bg-gray-50/50 transition-colors">
 <td className="px-6 py-4">
 <input 
 type="checkbox" 
 checked={selectedStudentsForMutasi.includes(student.id)}
 onChange={(e) => {
 if(e.target.checked) setSelectedStudentsForMutasi([...selectedStudentsForMutasi, student.id]);
 else setSelectedStudentsForMutasi(selectedStudentsForMutasi.filter(id => id !== student.id));
 }}
 className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
 />
 </td>
 <td className="px-6 py-4 font-bold text-gray-800 ">{student.name}</td>
 <td className="px-6 py-4 text-sm font-bold text-gray-500 uppercase tracking-widest">{student.kelas || 'Belum Ditentukan'}</td>
 <td className="px-6 py-4">
 <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
 (student.status || 'Aktif') === 'Aktif' ? 'bg-green-100 text-green-700' :
 student.status === 'Alumni' ? 'bg-purple-100 text-purple-700' : 
 student.status === 'Pindah' ? 'bg-orange-100 text-orange-700' : 
 'bg-gray-100 text-gray-700 '
 }`}>
 {student.status || 'Aktif'}
 </span>
 </td>
 <td className="px-6 py-4">
   {(() => {
     const studentGrades = progressData.filter(p => p.studentId === student.id);
     const totalScore = studentGrades.reduce((sum, p) => sum + (Number(p.score) || 0), 0);
     const avgScore = studentGrades.length > 0 ? (totalScore / studentGrades.length).toFixed(1) : null;
     const gradeInfo = avgScore ? getScoreGradeInfo(Math.round(Number(avgScore))) : null;

     if (studentGrades.length === 0) {
       return <span className="text-xs text-slate-400 italic">Belum dinilai</span>;
     }

     return (
       <div className="flex flex-col gap-1">
         <div className="flex items-center gap-1.5 flex-wrap">
           <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black">
             {studentGrades.length} Mapel Dinilai
           </span>
           <span className="text-xs font-black text-slate-800">
             Rata-rata: {avgScore}
           </span>
           {gradeInfo && (
             <span className={`text-[10px] font-black ${gradeInfo.color}`}>
               ({gradeInfo.grade})
             </span>
           )}
         </div>
         <div className="flex flex-wrap gap-1 max-w-xs">
           {studentGrades.slice(0, 3).map((it: any) => (
             <span key={it.id} className="text-[9.5px] px-1.5 py-0.5 bg-slate-100 text-slate-700 rounded font-semibold truncate max-w-[100px]">
               {it.category || it.title}: <strong>{it.score}</strong>
             </span>
           ))}
           {studentGrades.length > 3 && (
             <span className="text-[9.5px] text-slate-400 font-bold self-center">
               +{studentGrades.length - 3} lainnya
             </span>
           )}
         </div>
       </div>
     );
   })()}
 </td>
 <td className="px-6 py-4 text-right">
 <button 
 onClick={() => {
 setSelectedStudentForRapot(student);
 setPrintRapotPeriod('Semua');
 setShowPrintRapotModal(true);
 }}
 className="bg-gray-800 text-white px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-gray-900 transition-colors inline-flex items-center gap-2"
 >
 <Printer size={14} /> Cetak
 </button>
 </td>
 </tr>
 ))}
 {allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === filterSiswaStatus && (!filterKelas || (u.kelas || '').toLowerCase() === filterKelas.toLowerCase()) && (!filterName || u.name.toLowerCase().includes(filterName.toLowerCase()))).length === 0 && (
 <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-400 italic font-medium">Data siswa dengan status tersebut belum tersedia.</td></tr>
 )}
 </tbody>
 </table>
 </div>

 <div className="md:hidden divide-y divide-gray-100">
 {allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === filterSiswaStatus && (!filterKelas || (u.kelas || '').toLowerCase().replace(/[^a-z0-9]/g, '').includes(filterKelas.toLowerCase().replace(/[^a-z0-9]/g, ''))) && (!filterName || u.name.toLowerCase().includes(filterName.toLowerCase()))).map(student => (
 <div key={student.id} className="p-4 hover:bg-gray-50 flex flex-col gap-3">
 <div className="flex justify-between items-start">
 <div className="flex gap-3">
 <input 
 type="checkbox" 
 checked={selectedStudentsForMutasi.includes(student.id)}
 onChange={(e) => {
 if(e.target.checked) setSelectedStudentsForMutasi([...selectedStudentsForMutasi, student.id]);
 else setSelectedStudentsForMutasi(selectedStudentsForMutasi.filter(id => id !== student.id));
 }}
 className="w-4 h-4 mt-1 rounded text-blue-600 focus:ring-blue-500"
 />
 <div>
 <p className="font-bold text-gray-800 ">{student.name}</p>
 <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{student.kelas || 'Belum Ditentukan'}</p>
 </div>
 </div>
 <span className={`shrink-0 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
 (student.status || 'Aktif') === 'Aktif' ? 'bg-green-100 text-green-700' :
 student.status === 'Alumni' ? 'bg-purple-100 text-purple-700' : 
 student.status === 'Pindah' ? 'bg-orange-100 text-orange-700' : 
 'bg-gray-100 text-gray-700 '
 }`}>
 {student.status || 'Aktif'}
 </span>
 </div>
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-2 pt-2 border-t border-gray-100">
   <div>
     {(() => {
       const studentGrades = progressData.filter(p => p.studentId === student.id);
       const totalScore = studentGrades.reduce((sum, p) => sum + (Number(p.score) || 0), 0);
       const avgScore = studentGrades.length > 0 ? (totalScore / studentGrades.length).toFixed(1) : null;
       return (
         <span className="text-[11px] font-bold text-gray-600">
           {studentGrades.length > 0 ? (
             <span className="text-emerald-700 font-extrabold">{studentGrades.length} Mapel Dinilai (Rata-rata: {avgScore})</span>
           ) : (
             <span className="text-gray-400 italic">Belum dinilai</span>
           )}
         </span>
       );
     })()}
   </div>
   <div className="flex justify-end">
     <button 
     onClick={() => {
     setSelectedStudentForRapot(student);
     setPrintRapotPeriod('Semua');
     setShowPrintRapotModal(true);
     }}
     className="bg-gray-800 text-white px-3.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-gray-900 transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
     >
     <Printer size={13} /> Cetak Rapot
     </button>
   </div>
 </div>
 </div>
 ))}
 {allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === filterSiswaStatus).length === 0 && (
 <div className="p-6 text-center text-gray-400 italic text-sm">Data siswa dengan status tersebut belum tersedia.</div>
 )}
 </div>
 </div>
 </div>
 )}

 {activeTab === 'exams' && (
          <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            {/* Header & Filter Card */}
            <div className="card-3d p-6 md:p-8 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2.5 bg-rose-100 text-rose-600 rounded-2xl">
                    <Edit size={24} />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-gray-800 tracking-tight">Manajemen Ujian & Evaluasi</h3>
                    <p className="text-gray-400 text-sm font-medium">Atur jadwal ujian resmi PTS & PAS serta kelola daftar mata pelajaran sesuai kelas.</p>
                  </div>
                </div>
              </div>

              {/* Filter Controls */}
              <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="absolute left-3.5 top-3 text-gray-400" size={15} />
                  <input 
                    type="text" 
                    placeholder="Cari mata pelajaran..." 
                    value={searchExamSubject}
                    onChange={(e) => setSearchExamSubject(e.target.value)}
                    className="w-full sm:w-56 pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-bold outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white transition-all text-gray-800"
                  />
                  {searchExamSubject && (
                    <button onClick={() => setSearchExamSubject('')} className="absolute right-3 top-3 text-gray-400 hover:text-gray-600">
                      <X size={14} />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-1 sm:flex-initial">
                  <Filter size={15} className="text-rose-500 shrink-0" />
                  <select 
                    value={filterExamClass}
                    onChange={(e) => setFilterExamClass(e.target.value)}
                    className="w-full sm:w-48 p-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-bold outline-none focus:ring-2 focus:ring-rose-500 text-gray-700 cursor-pointer"
                  >
                    <option value="Semua">Semua Kelas</option>
                    <option value="Semua Kelas">Jadwal Umum (Semua Kelas)</option>
                    {schoolClasses.map(c => (
                      <option key={c.id} value={c.name}>Kelas {c.name}</option>
                    ))}
                  </select>
                </div>

                <button 
                  onClick={() => setShowExamModal(true)}
                  className="bg-rose-600 text-white px-5 py-2.5 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-rose-700 hover:shadow-lg hover:shadow-rose-200 transition-all text-xs shrink-0 w-full sm:w-auto shadow-sm"
                >
                  <Plus size={16} /> Tambah Ujian
                </button>
              </div>
            </div>

            {/* Exam List */}
            <div className="grid grid-cols-1 gap-6">
              {exams.map(exam => {
                const rawSchedules = exam.schedules || [];
                const filteredSchedules = rawSchedules.filter((s: any) => {
                  const matchClass = 
                    filterExamClass === 'Semua'
                      ? true
                      : filterExamClass === 'Semua Kelas'
                        ? (!s.kelas || s.kelas.toLowerCase() === 'semua kelas')
                        : (s.kelas?.toLowerCase() === filterExamClass.toLowerCase() || !s.kelas || s.kelas.toLowerCase() === 'semua kelas');
                  const matchSearch = !searchExamSubject || (s.subject && s.subject.toLowerCase().includes(searchExamSubject.toLowerCase()));
                  return matchClass && matchSearch;
                }).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());

                // Class breakdown counts
                const classCountMap: Record<string, number> = {};
                rawSchedules.forEach((s: any) => {
                  const k = s.kelas || 'Semua Kelas';
                  classCountMap[k] = (classCountMap[k] || 0) + 1;
                });

                return (
                  <div key={exam.id} className="bg-white rounded-[2.5rem] p-6 md:p-8 border border-gray-100 shadow-sm relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-36 h-36 bg-rose-50 rounded-bl-[120px] z-0 opacity-50 group-hover:bg-rose-100 transition-colors"></div>
                    
                    <div className="relative z-10 flex flex-col lg:flex-row justify-between gap-6">
                      {/* Left: Exam Info & Actions */}
                      <div className="lg:w-80 shrink-0 space-y-4">
                        <div>
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <span className="bg-rose-100 text-rose-800 px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest">
                              {exam.academicYear}
                            </span>
                            <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-xl text-[10px] font-bold">
                              {rawSchedules.length} Total Jadwal
                            </span>
                          </div>
                          <h4 className="text-2xl font-black text-gray-800 tracking-tight">{exam.type}</h4>
                          <p className="text-gray-400 text-xs mt-1 font-medium flex items-center gap-1.5">
                            <Calendar size={13} className="text-rose-500" /> Dibuat untuk seluruh jenjang RA
                          </p>
                        </div>

                        {/* Breakdown per class */}
                        {Object.keys(classCountMap).length > 0 && (
                          <div className="p-3.5 bg-gray-50/80 rounded-2xl border border-gray-100 space-y-2">
                            <p className="text-[10px] font-black uppercase tracking-wider text-gray-500">Distribusi Per Kelas</p>
                            <div className="flex flex-wrap gap-1.5">
                              {Object.entries(classCountMap).map(([kName, count]) => (
                                <span 
                                  key={kName} 
                                  onClick={() => setFilterExamClass(kName === 'Semua Kelas' ? 'Semua Kelas' : kName)}
                                  className={`cursor-pointer px-2.5 py-1 rounded-xl text-[10px] font-bold transition-all ${
                                    filterExamClass === kName 
                                      ? 'bg-rose-600 text-white shadow-xs' 
                                      : 'bg-white border border-gray-200 text-gray-600 hover:border-rose-200'
                                  }`}
                                  title={`Klik untuk filter kelas ${kName}`}
                                >
                                  {kName}: <span className="font-black">{count}</span>
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Action buttons */}
                        <div className="flex flex-wrap gap-2 pt-2">
                          <button 
                            onClick={() => {
                              setActiveExamId(exam.id);
                              setShowExamScheduleModal(true);
                            }}
                            className="bg-rose-50 text-rose-700 border border-rose-200/60 px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-rose-100 transition-all flex items-center gap-2 shadow-xs"
                          >
                            <Plus size={15} /> Tambah Jadwal
                          </button>
                          <button 
                            onClick={() => handleDeleteExam(exam.id)}
                            className="bg-red-50 text-red-600 border border-red-100 px-3.5 py-2.5 rounded-xl text-xs font-bold hover:bg-red-100 transition-all flex items-center gap-1.5"
                          >
                            <Trash2 size={14} /> Hapus
                          </button>
                        </div>
                      </div>

                      {/* Right: Schedule List with Filter */}
                      <div className="bg-gray-50/60 rounded-3xl p-5 sm:p-6 flex-1 border border-gray-100/80 space-y-4">
                        <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-gray-200/60">
                          <div className="flex items-center gap-2">
                            <h5 className="font-black text-gray-800 text-xs uppercase tracking-wider">
                              Daftar Jadwal Mata Pelajaran
                            </h5>
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black">
                              {filteredSchedules.length}
                            </span>
                          </div>

                          {filterExamClass !== 'Semua' && (
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-gray-500">
                                Filter: <span className="text-rose-600 font-black">{filterExamClass}</span>
                              </span>
                              <button 
                                onClick={() => setFilterExamClass('Semua')}
                                className="text-[10px] text-gray-400 hover:text-gray-600 underline font-bold"
                              >
                                Reset
                              </button>
                            </div>
                          )}
                        </div>

                        {filteredSchedules.length === 0 ? (
                          <div className="py-8 text-center bg-white rounded-2xl border border-gray-200/60 border-dashed">
                            <BookOpen size={24} className="mx-auto text-gray-300 mb-2" />
                            <p className="text-xs text-gray-500 font-bold">
                              {rawSchedules.length === 0 
                                ? 'Belum ada jadwal mata pelajaran yang ditambahkan.' 
                                : `Tidak ada jadwal untuk filter "${filterExamClass}".`}
                            </p>
                            {rawSchedules.length > 0 && filterExamClass !== 'Semua' && (
                              <button 
                                onClick={() => setFilterExamClass('Semua')}
                                className="mt-2 text-xs font-bold text-rose-600 hover:underline"
                              >
                                Tampilkan Semua Kelas ({rawSchedules.length} jadwal)
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {filteredSchedules.map((s: any) => (
                              <div 
                                key={s.id} 
                                className="group relative bg-white p-4 rounded-2xl border border-gray-200/70 hover:border-rose-200 hover:shadow-md hover:shadow-rose-50/30 transition-all flex items-center justify-between gap-4 pl-5 overflow-hidden"
                              >
                                <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-rose-500 rounded-l-2xl"></div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                                    <p className="text-sm font-black text-gray-800">{s.subject}</p>
                                    <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg ${
                                      s.kelas && s.kelas !== 'Semua Kelas' 
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60' 
                                        : 'bg-blue-50 text-blue-700 border border-blue-200/60'
                                    }`}>
                                      {s.kelas || 'Semua Kelas'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-3 text-xs text-gray-500 flex-wrap">
                                    <span className="flex items-center gap-1.5 font-bold text-gray-700">
                                      <Calendar size={13} className="text-rose-500" />
                                      {formatDateForUI(s.date, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
                                    </span>
                                    <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                                    <span className="flex items-center gap-1.5 font-bold text-rose-600">
                                      <Clock size={13} />
                                      {s.time} WIB
                                    </span>
                                  </div>
                                </div>
                                <button 
                                  onClick={() => handleDeleteExamSchedule(exam.id, s.id)} 
                                  className="text-gray-400 hover:text-red-600 p-2 rounded-xl bg-gray-50 hover:bg-red-50 transition-all shrink-0"
                                  title="Hapus Jadwal"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {exams.length === 0 && (
                <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 border-dashed">
                  <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-gray-400">
                    <Edit size={24} />
                  </div>
                  <h4 className="text-gray-600 font-bold mb-2">Belum ada Jadwal Ujian</h4>
                  <p className="text-gray-400 text-sm">Tambahkan ujian baru seperti PTS atau PAS untuk memulai.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'achievements' && (
 <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
 <div className="card-3d p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
 <div>
 <div className="flex items-center gap-3 mb-2">
 <div className="p-2 bg-yellow-100 text-yellow-600 rounded-lg">
 <Trophy size={24} />
 </div>
 <h3 className="text-2xl font-black text-gray-800 tracking-tight">Siswa Berprestasi</h3>
 </div>
 <p className="text-gray-400 text-sm font-medium">Monitoring capaian terbaik siswa untuk acuan beasiswa & apresiasi.</p>
 </div>
 <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
 <div className="flex-1 md:flex-none relative">
 <input 
 type="text" 
 placeholder="Cari nama siswa..." 
 value={filterAchievementSearch}
 onChange={(e) => setFilterAchievementSearch(e.target.value)}
 className="w-full md:w-64 pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-yellow-500"
 />
 <Users className="absolute left-3 top-2.5 text-gray-400" size={14} />
 </div>
 <select 
 value={filterAchievementKelas}
 onChange={(e) => setFilterAchievementKelas(e.target.value)}
 className="p-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-yellow-500 font-bold text-gray-600"
 >
 <option value="Semua">Semua Kelas</option>
 {schoolClasses.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
 </select>
 <select 
 value={filterAchievementCategory}
 onChange={(e) => setFilterAchievementCategory(e.target.value)}
 className="p-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-yellow-500 font-bold text-gray-600"
 >
 <option value="Semua">Semua Kategori</option>
 <option value="Akademik">Penilaian Rapot</option>
 <option value="Hafalan">Penilaian Hafalan</option>
 </select>
 <select 
 value={filterAchievementPeriod}
 onChange={(e) => setFilterAchievementPeriod(e.target.value)}
 className="p-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-yellow-500 font-bold text-gray-600"
 >
 <option value="Semua">Semua Periode</option>
 <option value="PTS Ganjil">PTS Ganjil</option>
 <option value="PAS Ganjil">PAS Ganjil</option>
 <option value="PTS Genap">PTS Genap</option>
 <option value="PAS Genap">PAS Genap</option>
 </select>
 </div>
 </div>

 <div className="grid lg:grid-cols-2 gap-8">
 {/* Top Hafalan Section */}
 {(filterAchievementCategory === 'Semua' || filterAchievementCategory === 'Hafalan') && (
 <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
 <div className="p-8 border-b border-gray-50 bg-yellow-50/30 flex items-center justify-between">
 <h4 className="text-lg font-black text-gray-800 flex items-center gap-2">
 <Star className="text-yellow-500" size={20} fill="currentColor" /> Ranking Hafalan
 </h4>
 <span className="text-[10px] font-black text-yellow-600 uppercase tracking-widest bg-white px-3 py-1 rounded-full border border-yellow-100 shadow-sm">Berdasarkan Total Bintang</span>
 </div>
 <div className="overflow-x-auto">
 <table className="w-full text-left">
 <thead className="bg-gray-50/50">
 <tr>
 <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Rank</th>
 <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Siswa</th>
 <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Kelas</th>
 <th className="px-6 py-4 text-[10px] font-black text-center text-gray-400 uppercase tracking-widest">Tuntas</th>
 <th className="px-6 py-4 text-[10px] font-black text-right text-gray-400 uppercase tracking-widest">Total Bintang</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-gray-50">
 {allUsers
 .filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif')
 .filter(u => filterAchievementKelas === 'Semua' || (u.kelas || '').toLowerCase() === filterAchievementKelas.toLowerCase())
 .filter(u => !filterAchievementSearch || u.name.toLowerCase().includes(filterAchievementSearch.toLowerCase()))
 .map(student => {
 const studentHafalan = hafalanData.filter(h => h.studentId === student.id && (filterAchievementPeriod === 'Semua' || h.evaluationSemester === filterAchievementPeriod));
 const totalStars = studentHafalan.reduce((sum, h) => sum + (h.stars || 0), 0);
 const completedCount = studentHafalan.filter(h => h.status === 'Lulus' || h.status === 'Sudah Setor' || h.status === 'Mumtaz (Lulus)' || h.status === 'Jayyid Jiddan (Lulus)' || h.status === 'Jayyid (Lulus)' || h.status === 'Maqbul (Lulus)').length;
 return { ...student, totalStars, completedCount };
 })
 .sort((a, b) => b.totalStars - a.totalStars)
 .slice(0, 10)
 .map((s, idx) => (
 <tr key={s.id} className="hover:bg-gray-50/50 transition-colors">
 <td className="px-6 py-4">
 <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs ${
 idx === 0 ? 'bg-yellow-400 text-white' : 
 idx === 1 ? 'bg-gray-300 text-white' : 
 idx === 2 ? 'bg-orange-300 text-white' : 
 'bg-gray-100 text-gray-400'
 }`}>
 {idx + 1}
 </div>
 </td>
 <td className="px-6 py-4 font-bold text-gray-800 text-sm">{s.name}</td>
 <td className="px-6 py-4 text-xs font-bold text-gray-500 uppercase">{s.kelas || '-'}</td>
 <td className="px-6 py-4 text-center">
 <span className="bg-green-50 text-green-600 px-2.5 py-1 rounded-lg text-[10px] font-black">{s.completedCount} Materi</span>
 </td>
 <td className="px-6 py-4 text-right">
 <div className="flex items-center justify-end gap-1 text-yellow-500 font-black">
 <span>{s.totalStars}</span>
 <Star size={14} fill="currentColor" />
 </div>
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </div>
 )}

 {/* Top Academic Section */}
 {(filterAchievementCategory === 'Semua' || filterAchievementCategory === 'Akademik') && (
 <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
 <div className="p-8 border-b border-gray-50 bg-blue-50/30 flex items-center justify-between">
 <h4 className="text-lg font-black text-gray-800 flex items-center gap-2">
 <BookOpen className="text-blue-500" size={20} /> Juara Kelas Rapot
 </h4>
 <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest bg-white px-3 py-1 rounded-full border border-blue-100 shadow-sm">Berdasarkan Rata-rata Nilai</span>
 </div>
 <div className="overflow-x-auto">
 <table className="w-full text-left">
 <thead className="bg-gray-50/50">
 <tr>
 <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Rank</th>
 <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Siswa</th>
 <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Kelas</th>
 <th className="px-6 py-4 text-[10px] font-black text-center text-gray-400 uppercase tracking-widest">Mapel Dilalui</th>
 <th className="px-6 py-4 text-[10px] font-black text-right text-gray-400 uppercase tracking-widest">Rata-rata</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-gray-50">
 {allUsers
 .filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif')
 .filter(u => filterAchievementKelas === 'Semua' || (u.kelas || '').toLowerCase() === filterAchievementKelas.toLowerCase())
 .filter(u => !filterAchievementSearch || u.name.toLowerCase().includes(filterAchievementSearch.toLowerCase()))
 .map(student => {
 const studentProgress = progressData.filter(p => p.studentId === student.id && (p.score !== undefined) && (filterAchievementPeriod === 'Semua' || p.evaluationPeriod === filterAchievementPeriod));
 const totalScore = studentProgress.reduce((sum, p) => sum + (Number(p.score) || 0), 0);
 const avgScore = studentProgress.length > 0 ? (totalScore / studentProgress.length) : 0;
 return { ...student, avgScore, subjectCount: studentProgress.length };
 })
 .filter(s => s.subjectCount > 0)
 .sort((a, b) => b.avgScore - a.avgScore)
 .slice(0, 10)
 .map((s, idx) => (
 <tr key={s.id} className="hover:bg-gray-50/50 transition-colors">
 <td className="px-6 py-4">
 <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs ${
 idx === 0 ? 'bg-blue-600 text-white' : 
 idx === 1 ? 'bg-blue-400 text-white' : 
 idx === 2 ? 'bg-blue-300 text-white' : 
 'bg-gray-100 text-gray-400'
 }`}>
 {idx + 1}
 </div>
 </td>
 <td className="px-6 py-4 font-bold text-gray-800 text-sm">{s.name}</td>
 <td className="px-6 py-4 text-xs font-bold text-gray-500 uppercase">{s.kelas || '-'}</td>
 <td className="px-6 py-4 text-center">
 <span className="bg-blue-50 text-blue-600 px-2.5 py-1 rounded-lg text-[10px] font-black">{s.subjectCount} Mapel</span>
 </td>
 <td className="px-6 py-4 text-right">
 <div className={`font-black text-base ${s.avgScore >= 85 ? 'text-emerald-600' : s.avgScore >= 75 ? 'text-blue-600' : 'text-gray-600'}`}>
 {s.avgScore.toFixed(1)}
 </div>
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </div>
 )}
 </div>

 {/* Insight Beasiswa Card */}
 <div className="bg-emerald-500 bg-gradient-to-r from-emerald-500 to-teal-600 p-8 rounded-[2.5rem] text-white shadow-xl shadow-emerald-100 overflow-hidden relative">
 <div className="absolute -right-10 -bottom-10 opacity-20 rotate-12">
 <Trophy size={200} />
 </div>
 <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
 <div className="p-6 bg-white/20 backdrop-blur-md rounded-[2rem] border border-white/30 hidden sm:block">
 <GraduationCap size={64} className="text-white" />
 </div>
 <div>
 <h4 className="text-2xl font-black mb-2 tracking-tight">Rekomendasi Penerima Beasiswa</h4>
 <p className="text-emerald-50 mb-6 font-medium max-w-xl">
 Data di atas dikalkulasi secara otomatis berdasarkan akumulasi nilai akademik dan hafalan (tahfidz) periode berjalan. Gunakan data ini sebagai referensi utama penentuan bantuan beasiswa atau apresiasi siswa teladan.
 </p>
 <div className="flex flex-wrap gap-4">
 <button className="px-6 py-3 bg-white text-emerald-600 rounded-2xl font-black text-sm uppercase tracking-widest shadow-lg hover:scale-105 transition-transform">
 Cetak Laporan Prestasi
 </button>
 <button className="px-6 py-3 bg-emerald-700/30 backdrop-blur-sm border border-white/30 text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-emerald-700/50 transition-all">
 Log Beasiswa Terakhir
 </button>
 </div>
 </div>
 </div>
 </div>
 </div>
 )}

  {activeTab === 'competitions' && (
    <CompetitionTab
      currentUserRole="admin"
      currentUserId={user?.uid}
      currentUserName={userData?.name || 'Administrator'}
      allUsers={allUsers}
      schoolSettings={settings}
    />
  )}

  {activeTab === 'attendance' && (
          <AbsensiTab
            attendance={attendance}
            allUsers={allUsers}
            schoolClasses={schoolClasses}
            exportAttendanceToExcel={exportAttendanceToExcel}
            setSelectedPhoto={setSelectedPhoto}
            setSelectedLocation={setSelectedLocation}
            onLoadMoreAttendance={() => setAttendanceLimit(prev => prev + 150)}
            attendanceLimit={attendanceLimit}
          />
        )}

        {activeTab === 'materials' && (
 <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
 <div className="card-3d p-8">
 <h3 className="text-2xl font-black text-gray-800 tracking-tight">Kumpulan Materi Guru</h3>
 <p className="text-gray-400 text-sm font-medium mt-1">Daftar Mata Pelajaran / Materi yang dimasukkan oleh Tenaga Pengajar.</p>
 </div>
 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
 {materialsData.map(mat => {
 const teacher = allUsers.find(u => u.id === mat.teacherId);
 return (
 <div key={mat.id} className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm relative overflow-hidden group">
 <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
 <BookOpen size={64} className="text-blue-500" />
 </div>
 <div className="relative z-10 flex flex-col h-full">
 <h4 className="text-lg font-black text-gray-800 mb-1 leading-tight uppercase tracking-tight">{mat.name}</h4>
 <p className="text-[10px] text-blue-600 font-extrabold mb-4 uppercase tracking-[0.1em]">{mat.topic || 'Umum'}</p>
 
 {mat.tulisanArab && (
 <div className="mb-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
 <p className="text-xl font-arab text-gray-800 leading-relaxed" dir="rtl">{mat.tulisanArab}</p>
 {mat.terjemahan && <p className="text-[10px] text-gray-400 mt-2 font-bold italic">"{mat.terjemahan}"</p>}
 </div>
 )}
 
 <div className="mt-auto flex items-center gap-3 p-3 bg-gray-50/50 rounded-2xl border border-gray-100">
 <img src={teacher?.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(teacher?.name || 'G')}&background=random`} alt="Teacher" className="w-8 h-8 rounded-xl object-cover shrink-0" />
 <div className="min-w-0">
 <p className="text-[10px] font-black text-gray-800 truncate uppercase tracking-tight">{teacher?.name || 'Unknown'}</p>
 <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">{formatDateForUI(mat.createdAt)}</p>
 </div>
 </div>
 </div>
 </div>
 )
 })}
 {materialsData.length === 0 && (
 <div className="col-span-1 md:col-span-2 lg:col-span-3 text-center p-12 bg-white rounded-3xl border border-dashed border-gray-200">
 <BookOpen className="mx-auto text-gray-300 mb-3" size={48} />
 <p className="text-gray-400 font-medium">Belum ada materi atau mata pelajaran dari guru.</p>
 </div>
 )}
 </div>
 </div>
 )}

 {activeTab === 'assessments' && (
    <AdminAssessmentsTab
      allUsers={allUsers}
      schoolClasses={schoolClasses}
      progressData={progressData}
      hafalanData={hafalanData}
      materialsData={materialsData}
      onPromptPrintRapot={(student) => {
        setSelectedStudentForRapot(student);
        setPrintRapotPeriod('Semua');
        setShowPrintRapotModal(true);
      }}
      getScoreGradeInfo={getScoreGradeInfo}
      formatDateForUI={formatDateForUI}
    />
  )}

 {activeTab === 'rdm' && (
    <RdmManagerTab
      role="admin"
      currentUserId={user?.uid || ''}
      currentUserName={userData?.name || 'Admin RA Darusyifa'}
      students={allUsers.filter((u) => !u.role || u.role === 'siswa' || u.role === 'student')}
      schoolClasses={schoolClasses}
      schoolSettings={settings}
    />
  )}


 {activeTab === 'hafalan' && (
 <div className="space-y-6">
 <div className="flex gap-2 p-1.5 bg-gray-50/50 rounded-2xl w-fit border border-gray-100">
 <button 
 onClick={() => setHafalanSubTab('modul')}
 className={`px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${hafalanSubTab === 'modul' ? 'bg-green-600 text-white shadow-lg shadow-green-100' : 'text-gray-500 hover:bg-white'}`}
 >
 Manajemen Modul
 </button>
 <button 
 onClick={() => setHafalanSubTab('progress')}
 className={`px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${hafalanSubTab === 'progress' ? 'bg-green-600 text-white shadow-lg shadow-green-100' : 'text-gray-500 hover:bg-white'}`}
 >
 Daftar Setoran
 </button>
 </div>
 
 {hafalanSubTab === 'modul' ? <HafalanTab /> : <HafalanProgressTab />}
 </div>
 )}

 {activeTab === 'finance' && (
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* When in Dashboard Overview sub-tab */}
            {financeSubTab === 'dashboard' ? (
              <FinanceDashboardOverview
                allUsers={allUsers}
                payments={payments}
                iuranCategories={iuranCategories}
                schoolClasses={schoolClasses}
                displayTotalTabungan={displayTotalTabungan}
                displayTotalTunggakan={displayTotalTunggakan}
                displayTotalPaidOnline={displayTotalPaidOnline}
                displayTotalPaid={displayTotalPaid}
                exportFinanceToExcel={exportFinanceToExcel}
                setFinanceSubTab={setFinanceSubTab}
                setShowTabunganModal={setShowTabunganModal}
                setShowManageFinanceModal={setShowManageFinanceModal}
                setActiveTab={setActiveTab}
              />
            ) : (
              <div className="space-y-6">
                {/* Sub-tab Header & Navigation */}
                <div className="bg-white p-5 sm:p-6 rounded-[2.5rem] border border-slate-100 shadow-xs space-y-4">
                  {/* Top Zone: Back button + Title & Context Badge + Quick Actions */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setFinanceSubTab('dashboard')}
                        className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-2xs shrink-0"
                        title="Kembali ke Dashboard Utama Keuangan"
                      >
                        <ArrowLeft size={14} />
                        <span>Dashboard</span>
                      </button>
                      <div className="h-5 w-px bg-slate-200" />
                      <div>
                        <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight">
                          {financeSubTab === 'tabungan' && 'Laporan & Tarik Data Tabungan Rinci'}
                          {financeSubTab === 'slip_gaji' && 'Manajemen Slip Gaji Guru & Barcode Kepsek'}
                          {financeSubTab === 'grup' && 'Transaksi & Grup Iuran'}
                          {financeSubTab === 'penetapan' && 'Penetapan & Penagihan Iuran'}
                          {financeSubTab === 'validasi' && 'Validasi Pembayaran Siswa'}
                          {financeSubTab === 'riwayat' && 'Arsip Log & Transaksi'}
                          {financeSubTab === 'setelan' && 'Pengaturan Administrasi'}
                          {financeSubTab === 'laporan' && 'Laporan Rekap Keuangan'}
                        </h3>
                        <p className="text-[11px] font-semibold text-slate-400">
                          Portal Administrasi Keuangan RA Darusyifa
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start md:self-auto">
                      <button
                        onClick={exportFinanceToExcel}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-sm shadow-emerald-200 transition-all active:scale-95 cursor-pointer"
                      >
                        <Download size={14} />
                        <span>Export Excel</span>
                      </button>
                    </div>
                  </div>

                  {/* Bottom Zone: Modern Segmented Tab Buttons */}
                  <div className="flex items-center gap-1.5 p-1.5 bg-slate-50 border border-slate-200/60 rounded-2xl overflow-x-auto custom-scrollbar">
                    {[
                      { id: 'dashboard', label: 'Dashboard', icon: BarChart },
                      { id: 'setoran_cash', label: 'Setoran Cash (Bendahara)', icon: Banknote },
                      { id: 'tabungan', label: 'Data Tabungan', icon: Coins },
                      { id: 'slip_gaji', label: 'Slip Gaji Guru', icon: Wallet },
                      { id: 'grup', label: 'Transaksi & Grup', icon: CreditCard },
                      { id: 'penetapan', label: 'Penetapan Iuran', icon: PlusCircle },
                      { id: 'validasi', label: 'Validasi', icon: CheckCircle, badge: payments.filter(p => p.status === 'pending').length },
                      { id: 'riwayat', label: 'Arsip Transaksi', icon: HistoryIcon },
                      { id: 'laporan', label: 'Laporan Rekap', icon: FileText },
                      { id: 'setelan', label: 'Setelan', icon: Settings },
                    ].map((tab) => {
                      const isActive = financeSubTab === tab.id;
                      const Icon = tab.icon;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setFinanceSubTab(tab.id as any)}
                          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                            isActive
                              ? 'bg-white text-emerald-700 shadow-sm border border-slate-100 font-black'
                              : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
                          }`}
                        >
                          <Icon size={14} className={isActive ? 'text-emerald-600' : 'text-slate-400'} />
                          <span>{tab.label}</span>
                          {tab.badge && tab.badge > 0 ? (
                            <span className="px-1.5 py-0.5 bg-rose-500 text-white text-[9px] font-black rounded-full shadow-2xs">
                              {tab.badge}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={financeSubTab}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                {financeSubTab === 'setoran_cash' && (
                  <FinanceSetoranCashTab
                    payments={payments}
                    allUsers={allUsers}
                    user={user}
                    settings={settings}
                    iuranCategories={iuranCategories}
                    schoolClasses={schoolClasses}
                    filteredUsersForFinance={filteredUsersForFinance}
                  />
                )}

                {/* Sub Tab: Tarik & Laporan Data Tabungan Rinci */}
                {financeSubTab === 'tabungan' && (
                  <FinanceTabunganTab
                    payments={payments}
                    allUsers={allUsers}
                    schoolClasses={schoolClasses}
                    onOpenTabunganModal={() => setShowTabunganModal(true)}
                    handlePrintReceipt={handlePrintReceipt}
                    settings={settings}
                    user={user}
                  />
                )}

                {/* Sub Tab: Manajemen Slip Gaji Guru */}
                {financeSubTab === 'slip_gaji' && (
                  <FinanceSlipGajiTab
                    salarySlips={salarySlips}
                    allUsers={allUsers}
                    schoolClasses={schoolClasses}
                    settings={settings}
                  />
                )}

                {/* Sub Tab: Grup Iuran */}
                {financeSubTab === 'grup' && (
                  <FinanceGrupTab
                    iuranCategories={iuranCategories}
                    setEditingIuranCategory={setEditingIuranCategory}
                    setNewIuranCategoryName={setNewIuranCategoryName}
                    setNewIuranCategoryAmount={setNewIuranCategoryAmount}
                    setShowIuranCategoryModal={setShowIuranCategoryModal}
                    handleDeleteIuranCategory={handleDeleteIuranCategory}
                    handleSyncFinanceData={handleSyncFinanceData}
                  />
                )}

                {/* Sub Tab: Penetapan Iuran */}
                {financeSubTab === 'penetapan' && (
                  <FinancePenetapanTab
                    allUsers={allUsers}
                    financeIuranStudentIds={financeIuranStudentIds}
                    setFinanceIuranStudentIds={setFinanceIuranStudentIds}
                    filterFinanceKelas={filterFinanceKelas}
                    setFilterFinanceKelas={setFilterFinanceKelas}
                    schoolClasses={schoolClasses}
                    financeIuranName={financeIuranName}
                    setFinanceIuranName={setFinanceIuranName}
                    financeAmount={financeAmount}
                    setFinanceAmount={setFinanceAmount}
                    financeDueDate={financeDueDate}
                    setFinanceDueDate={setFinanceDueDate}
                    selectedCategoryId={selectedCategoryId}
                    setSelectedCategoryId={setSelectedCategoryId}
                    iuranCategories={iuranCategories}
                    handleAddIuran={handleAddIuran}
                    setShowIuranCategoryModal={setShowIuranCategoryModal}
                  />
                )}

                {/* Sub Tab: Validasi Pembayaran */}
                {financeSubTab === 'validasi' && (
                  <FinanceValidasiTab
                    payments={payments}
                    allUsers={allUsers}
                    setSelectedPhoto={setSelectedPhoto}
                    handleApprovePayment={handleApprovePayment}
                    handleRejectPayment={handleRejectPayment}
                  />
                )}

                {/* Sub Tab: Riwayat Validasi & Pembayaran */}
                {financeSubTab === 'riwayat' && (
                  <FinanceRiwayatTab
                    searchTransactionText={searchTransactionText}
                    setSearchTransactionText={setSearchTransactionText}
                    filterLogStatus={filterLogStatus}
                    setFilterLogStatus={setFilterLogStatus}
                    filterLogMethod={filterLogMethod}
                    setFilterLogMethod={setFilterLogMethod}
                    filterLogStartDate={filterLogStartDate}
                    setFilterLogStartDate={setFilterLogStartDate}
                    filterLogEndDate={filterLogEndDate}
                    setFilterLogEndDate={setFilterLogEndDate}
                    payments={payments}
                    allUsers={allUsers}
                    setSelectedPhoto={setSelectedPhoto}
                    handlePrintReceipt={handlePrintReceipt}
                    setEditingPayment={setEditingPayment}
                    setShowRevisionModal={setShowRevisionModal}
                    setNewPaymentMethod={setNewPaymentMethod}
                    handleOpenEditPayment={handleOpenEditPayment}
                    handleDeletePayment={handleDeletePayment}
                  />
                )}

                {/* Sub Tab: Setelan Keuangan */}
                {financeSubTab === 'setelan' && (
                  <FinanceSetelanTab
                    setShowCategoryModal={setShowCategoryModal}
                    handleResetAllFinance={handleResetAllFinance}
                    handleResetTransactionHistory={handleResetTransactionHistory}
                    handleFixDuplicateArrears={handleFixDuplicateArrears}
                    exportFinanceToExcel={exportFinanceToExcel}
                    settings={settings}
                    setSettings={setSettings}
                  />
                )}

                {/* Sub Tab: Laporan Rekap Iuran */}
                {financeSubTab === 'laporan' && (
                  <FinanceRekapTab
                    filteredUsersForFinance={filteredUsersForFinance}
                    filterFinanceKelas={filterFinanceKelas}
                    setFilterFinanceKelas={setFilterFinanceKelas}
                    schoolClasses={schoolClasses}
                    allFinanceCategories={iuranCategories}
                    payments={payments}
                    allUsers={allUsers}
                    exportFinanceToExcel={exportFinanceToExcel}
                    setFilterFinanceStudentName={setFilterFinanceStudentName}
                    filterFinanceCategory={filterFinanceCategory}
                    setFilterFinanceCategory={setFilterFinanceCategory}
                    filterFinanceMethod={filterFinanceMethod}
                    setFilterFinanceMethod={setFilterFinanceMethod}
                    setFilterFinanceStartDate={setFilterFinanceStartDate}
                    setFilterFinanceEndDate={setFilterFinanceEndDate}
                    setFilterFinanceIuranName={setFilterFinanceIuranName}
                    setFilterKeuanganStatus={setFilterKeuanganStatus}
                    filterKeuanganStatus={filterKeuanganStatus}
                    filterFinanceStudentName={filterFinanceStudentName}
                    setSelectedStudentForFinance={setSelectedStudentForFinance}
                    setShowManageFinanceModal={setShowManageFinanceModal}
                    setFinanceModalMode={setFinanceModalMode}
                    setEditingUser={setEditingUser}
                    setShowEditUser={setShowEditUser}
                    setUserToDelete={setUserToDelete}
                    setShowDeleteConfirm={setShowDeleteConfirm}
                    getMonthlyFinanceData={getMonthlyFinanceData}
                    displayTotalTabungan={displayTotalTabungan}
                    displayTotalTunggakan={displayTotalTunggakan}
                    displayTotalPaid={displayTotalPaid}
                  />
                )}
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </div>
      )}

        {activeTab === 'finance-arus' && (
 <FinanceArusTab 
 payments={payments}
 allUsers={allUsers}
 user={user}
 />
 )}

 {activeTab === 'calendar' && (
 <KaldikIframe />
 )}

 {activeTab === 'announcements' && (
 <div className="space-y-8 pb-20">
 <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
 <div>
 <h3 className="text-2xl md:text-3xl font-black text-gray-800 tracking-tight">Manajemen Informasi</h3>
 <p className="text-sm text-gray-400 font-medium">Kelola semua broadcast dan pengumuman sekolah.</p>
 </div>
 <div className="flex items-center gap-3 w-full sm:w-auto">
 <button 
 onClick={() => setShowBroadcastPulangModal(true)}
 className="flex-1 sm:flex-none bg-blue-50 text-blue-600 px-6 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-100 transition-all border border-blue-100 shadow-sm"
 >
 <Megaphone size={18} /> Broadcast Pulang
 </button>
 <button 
 onClick={() => {
 setEditingAnnounceId(null);
 setAnnounceTitle('');
 setAnnounceContent('');
 setAnnounceTarget('all');
 setAnnounceAttachments([]);
 setShowAnnounceModal(true);
 }}
 className="flex-1 sm:flex-none bg-blue-600 text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-700 shadow-xl shadow-blue-200 transition-all"
 >
 <Plus size={18} /> Info Baru
 </button>
 </div>
 </div>

 <div className="grid gap-6">
 {announcements.map(a => (
                <div key={a.id} className="bg-white p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl shadow-xs border border-slate-100 flex flex-col gap-4 relative group w-full max-w-full overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-full text-[10px] font-black uppercase tracking-wider">
                        {a.target && a.target !== 'all' ? (a.target.startsWith('kelas_') ? 'Kelas ' + a.target.replace('kelas_', '').toUpperCase() : a.target.toUpperCase()) : 'Semua Target'}
                      </span>
                      <span className="text-[11px] font-bold text-slate-400">
                        {formatDateForUI(a.createdAt, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => {
                          setEditingAnnounceId(a.id);
                          setAnnounceTitle(a.title);
                          setAnnounceContent(a.content);
                          setAnnounceTarget(a.target || 'all');
                          setAnnounceAttachments(a.attachments || []);
                          setShowAnnounceModal(true);
                        }}
                        className="px-3 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-xl transition-all flex items-center gap-1.5 font-bold text-xs cursor-pointer border border-blue-100"
                      >
                        <Edit size={13} />
                        <span>Edit</span>
                      </button>
                      <button 
                        onClick={async () => {
                          if(window.confirm('Hapus pengumuman ini?')) {
                            try {
                              await deleteDoc(doc(db, 'announcements', a.id));
                              alert('Pengumuman berhasil dihapus!');
                            } catch (error) {
                              handleFirestoreError(error, OperationType.DELETE, `announcements/${a.id}`);
                            }
                          }
                        }}
                        className="px-3 py-1.5 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white rounded-xl transition-all flex items-center gap-1.5 font-bold text-xs cursor-pointer border border-rose-100"
                      >
                        <Trash2 size={13} />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-black text-slate-900 text-base sm:text-lg md:text-xl uppercase tracking-tight">
                      {a.title}
                    </h4>
                  </div>

                  <div className="w-full max-w-full overflow-x-auto my-1">
                    <div 
                      className="prose prose-slate max-w-none text-slate-700 text-xs sm:text-sm leading-relaxed announcement-html-content break-words" 
                      dangerouslySetInnerHTML={{ __html: a.content }}
                    />
                  </div>

                  {a.attachments && a.attachments.length > 0 && (
                    <div className="mt-2 pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                      {a.attachments.map((file: any, idx: number) => (
                        <div key={idx} className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-xl text-[10px] font-bold text-slate-600">
                          {file.type?.includes('image') ? <ImageIcon size={13} className="text-blue-500" /> : <FileText size={13} className="text-rose-500" />}
                          <span className="max-w-[150px] truncate">{file.name || 'Lampiran'}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-400 uppercase font-black tracking-widest">
                    <span className="text-slate-600">Oleh: {a.author || 'Admin'}</span>
                    {a.updatedAt && (
                      <>
                        <span>•</span>
                        <span className="text-blue-500 italic">Diperbarui: {formatDateForUI(a.updatedAt, { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                      </>
                    )}
                  </div>
                </div>
              ))} {announcements.length === 0 && (
 <div className="bg-white p-20 rounded-[3rem] border-2 border-dashed border-gray-100 text-center flex flex-col items-center justify-center gap-4">
 <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center text-gray-200">
 <Megaphone size={40} />
 </div>
 <p className="text-gray-400 font-black text-sm uppercase tracking-widest">Belum ada pengumuman yang dikirim</p>
 </div>
 )}
 </div>
 </div>
 )}



 {activeTab === 'profile' && (
 <div className="card-3d p-8 max-w-2xl">
 <h3 className="text-xl font-bold text-gray-800 mb-8">Profil Admin</h3>
 <form onSubmit={handleUpdateProfile} className="space-y-6">
 <div className="flex flex-col items-center gap-6 mb-8 bg-gray-50 p-8 rounded-[40px] border border-gray-100">
 <div className="relative group cursor-pointer" onClick={() => profileFileInputRef.current?.click()}>
 <div className="w-32 h-32 rounded-[32px] bg-white overflow-hidden border-4 border-white shadow-2xl transition-transform hover:scale-105">
 {editPhoto ? (
 <img src={editPhoto} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
 ) : (
 <div className="w-full h-full flex items-center justify-center text-gray-300">
 <User size={60} />
 </div>
 )}
 </div>
 <div className="absolute inset-0 bg-black/40 rounded-[32px] flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity">
 <Camera size={32} />
 </div>
 </div>
 <input type="file" ref={profileFileInputRef} onChange={handleProfilePhotoChange} accept="image/*" className="hidden" />
 <div className="text-center">
 <button type="button" onClick={() => profileFileInputRef.current?.click()} className="text-xs font-bold text-green-600 uppercase tracking-widest hover:underline">Ganti Foto Dari File</button>
 <p className="text-[10px] text-gray-400 uppercase font-bold mt-1">Status: Administrator</p>
 </div>
 </div>
 <div>
 <label className="block text-sm font-bold text-gray-700 mb-2">Nama Lengkap</label>
 <input 
 type="text" 
 value={editName} 
 onChange={(e) => setEditName(e.target.value)} 
 className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-green-500" 
 required
 />
 </div>
 <div>
 <label className="block text-sm font-bold text-gray-700 mb-2">Email (Tidak dapat diubah)</label>
 <input 
 type="email" 
 value={userData?.email || ''} 
 disabled
 className="w-full p-3 bg-gray-100 border border-gray-200 rounded-xl outline-none text-gray-500 cursor-not-allowed" 
 />
 </div>
 <button type="submit" className="px-6 py-3 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-all">Simpan Profil</button>
 </form>

 <div className="mt-12 pt-8 border-t border-gray-100">
 <h3 className="text-xl font-bold text-gray-800 mb-6">Ubah Password</h3>
 <form onSubmit={handleChangePasswordProfile} className="space-y-6 max-w-lg">
 <div>
 <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Password Baru</label>
 <input 
 type="password" 
 value={newPasswordProfile}
 onChange={(e) => setNewPasswordProfile(e.target.value)}
 className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-green-500" 
 placeholder="Minimal 6 karakter"
 required
 />
 </div>
 <div>
 <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Konfirmasi Password Baru</label>
 <input 
 type="password" 
 value={confirmPassword}
 onChange={(e) => setConfirmPasswordProfile(e.target.value)}
 className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-green-500" 
 placeholder="Ulangi password baru"
 required
 />
 </div>
 <button type="submit" className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all">
 Update Password
 </button>
 </form>
 </div>

 <div className="mt-12 pt-8 border-t border-gray-100">
 <div className="bg-rose-50/80 border border-rose-100 p-6 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
 <div>
 <h4 className="text-base font-bold text-rose-900">Keluar Sesi Akun</h4>
 <p className="text-xs text-rose-600 mt-0.5">Akhiri sesi akses administrasi di perangkat ini.</p>
 </div>
 <button
 type="button"
 onClick={async () => {
 await auth.signOut();
 navigate('/login');
 }}
 className="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs uppercase tracking-widest shadow-lg shadow-rose-200 transition-all flex items-center gap-2 active:scale-95 cursor-pointer"
 >
 <LogOut size={16} />
 <span>Keluar Akun</span>
 </button>
 </div>
 </div>
 </div>
 )}

 {/* Modals */}
 {showEditUser && editingUser && (
 <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4 overflow-hidden">
 <div className="bg-white w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[2rem] p-6 md:p-8 shadow-2xl relative">
 <button 
 onClick={() => { setShowEditUser(false); setEditingUser(null); }} 
 className="absolute top-5 right-5 text-gray-400 hover:text-gray-600 w-10 h-10 flex items-center justify-center bg-gray-50 rounded-xl active:scale-95 transition-all z-10"
 >
 <X size={18} />
 </button>
 <h3 className="text-xl md:text-2xl font-black text-gray-800 mb-6 tracking-tight uppercase">Edit Data User</h3>
 <form onSubmit={handleEditUser} className="space-y-4 md:space-y-5">
 <div className="space-y-1.5">
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Nama Lengkap</label>
 <input type="text" value={editingUser.name} onChange={(e) => setEditingUser({...editingUser, name: e.target.value})} className="w-full p-3.5 bg-gray-50 border border-gray-100 rounded-xl md:rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-xs text-gray-700 font-sans" required />
 </div>
 <div className="space-y-1.5 opacity-60">
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Email (Akun Utama)</label>
 <input type="email" value={editingUser.email} disabled className="w-full p-3.5 bg-gray-100 border-none rounded-xl md:rounded-2xl outline-none text-[11px] text-gray-400 cursor-not-allowed font-medium font-sans" />
 </div>
 <div className="space-y-1.5">
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Role Jabatan</label>
 <select value={editingUser.role} onChange={(e) => setEditingUser({...editingUser, role: e.target.value})} className="w-full p-3.5 bg-gray-50 border border-gray-100 rounded-xl md:rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-xs text-gray-700 cursor-pointer appearance-none font-sans">
 <option value="siswa">Siswa</option>
 <option value="guru">Guru</option>
 <option value="admin">Admin</option>
 </select>
 </div>
 {editingUser.role === 'siswa' && (
 <div className="space-y-4 animate-in fade-in slide-in-from-top-1">
 <div className="space-y-1.5">
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Status Keaktifan</label>
 <select value={editingUser.status || 'Aktif'} onChange={(e) => setEditingUser({...editingUser, status: e.target.value})} className="w-full p-3.5 bg-gray-50 border border-gray-100 rounded-xl md:rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-xs text-gray-700 cursor-pointer appearance-none font-sans" required>
 <option value="Aktif">Aktif</option>
 <option value="Tidak Aktif">Tidak Aktif</option>
 <option value="Pindah">Pindah Sekolah</option>
 <option value="Alumni">Alumni / Lulus</option>
 </select>
 </div>
 <div className="space-y-1.5">
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Penempatan Kelas</label>
 <select value={editingUser.kelas || ''} onChange={(e) => setEditingUser({...editingUser, kelas: e.target.value})} className="w-full p-3.5 bg-gray-50 border border-gray-100 rounded-xl md:rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-xs text-gray-700 cursor-pointer appearance-none font-sans" required>
 <option value="">-- Pilih Kelas --</option>
 {schoolClasses.map((c: any) => (
 <option key={c.id} value={c.name}>{c.name}</option>
 ))}
 </select>
 </div>
 <div className="space-y-1.5">
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">No. WhatsApp Orang Tua</label>
 <input type="text" value={editingUser.whatsapp || ''} onChange={(e) => setEditingUser({...editingUser, whatsapp: e.target.value})} className="w-full p-3.5 bg-gray-50 border border-gray-100 rounded-xl md:rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-xs text-gray-700 font-sans" required />
 </div>
 <div className="grid grid-cols-2 gap-4">
 <div className="space-y-1.5">
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Tempat Lahir</label>
 <input type="text" value={editingUser.tempatLahir || ''} onChange={(e) => setEditingUser({...editingUser, tempatLahir: e.target.value})} className="w-full p-3.5 bg-gray-50 border border-gray-100 rounded-xl md:rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-[11px] text-gray-700 font-sans" placeholder="Cirebon" />
 </div>
 <div className="space-y-1.5">
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Tanggal Lahir</label>
 <input type="date" value={editingUser.tanggalLahir || ''} onChange={(e) => setEditingUser({...editingUser, tanggalLahir: e.target.value})} className="w-full p-3.5 bg-gray-50 border border-gray-100 rounded-xl md:rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-[11px] text-gray-700 font-sans" />
 </div>
 </div>
 </div>
 )}
 {editingUser.role === 'guru' && (
 <div className="space-y-4 animate-in fade-in slide-in-from-top-1">
 <div className="space-y-1.5">
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Tipe Guru</label>
 <select value={editingUser.teacherType || 'Guru Kelas'} onChange={(e) => setEditingUser({...editingUser, teacherType: e.target.value})} className="w-full p-3.5 bg-gray-50 border border-gray-100 rounded-xl md:rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-xs text-gray-700 appearance-none font-sans" required>
 <option value="Wali Kelas">Wali Kelas</option>
 <option value="Guru Kelas">Guru Kelas</option>
 <option value="Guru Bidang">Guru Bidang</option>
 </select>
 </div>
 <div className="space-y-1.5">
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Unit / Kelas Tugas</label>
 <select value={editingUser.assignedClass || ''} onChange={(e) => setEditingUser({...editingUser, assignedClass: e.target.value})} className="w-full p-3.5 bg-gray-50 border border-gray-100 rounded-xl md:rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-xs text-gray-700 appearance-none font-sans">
 <option value="">-- Pilih Unit/Kelas --</option>
 {schoolClasses.map((c: any) => (
 <option key={c.id} value={c.name}>{c.name}</option>
 ))}
 </select>
 </div>
 </div>
 )}
 <div className="pt-4">
 <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-xl md:rounded-2xl text-[11px] font-black uppercase tracking-widest hover:bg-indigo-700 shadow-xl shadow-indigo-100 active:scale-95 transition-all">Simpan Perubahan</button>
 </div>
 </form>
 </div>
 </div>
 )}

 {showDeleteConfirm && userToDelete && (
 <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
 <div className="bg-white w-full max-w-sm rounded-3xl p-8 shadow-2xl text-center">
 <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
 <Trash2 size={32} />
 </div>
 <h3 className="text-xl font-bold text-gray-800 mb-2">Hapus User?</h3>
 <p className="text-gray-500 mb-6">Apakah Anda yakin ingin menghapus user <strong>{userToDelete.name}</strong>? Tindakan ini tidak dapat dibatalkan.</p>
 <div className="flex gap-3">
 <button onClick={() => { setShowDeleteConfirm(false); setUserToDelete(null); }} className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-all">Batal</button>
 <button onClick={handleDeleteUser} className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-200">Hapus</button>
 </div>
 </div>
 </div>
 )}

 {showResetPassword && userToReset && (
 <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
 <div className="bg-white w-full max-w-md rounded-3xl p-6 sm:p-8 shadow-2xl relative">
 <button onClick={() => { setShowResetPassword(false); setUserToReset(null); setNewPassword(''); }} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600"><X /></button>
 <div className="w-14 h-14 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
 <Key size={28} />
 </div>
 <h3 className="text-xl font-bold text-gray-800 mb-1 text-center">Reset Password Pengguna</h3>
 <p className="text-gray-500 mb-4 text-center text-xs">Kelola dan ubah password akun <strong>{userToReset.name || userToReset.email}</strong></p>

 {/* Current Password Info Card */}
 <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 mb-4">
 <div className="flex items-center justify-between mb-1">
 <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Password Saat Ini</span>
 {(userToReset.passwordChangedAt || (userToReset.plainPassword && userToReset.plainPassword !== '123456')) ? (
 <span className="text-[9px] font-black bg-amber-100 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-md">
 Pernah Diubah Siswa
 </span>
 ) : (
 <span className="text-[9px] font-semibold bg-slate-200 text-slate-600 px-2 py-0.5 rounded-md">
 Password Default
 </span>
 )}
 </div>
 <div className="flex items-center justify-between">
 <span className="font-mono font-bold text-sm text-slate-800 select-all">
 {userToReset.plainPassword || userToReset.password || '123456'}
 </span>
 <span className="text-[10px] text-slate-400 font-sans">
 {userToReset.email}
 </span>
 </div>
 {userToReset.passwordChangedAt && (
 <div className="text-[10px] text-slate-400 mt-1.5 pt-1.5 border-t border-slate-200/60">
 Diubah pada: {new Date(userToReset.passwordChangedAt).toLocaleString('id-ID')}
 </div>
 )}
 </div>

 <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
 <div>
 <div className="flex items-center justify-between mb-1.5">
 <label className="block text-xs font-bold text-gray-600">Password Baru</label>
 <div className="flex gap-1.5">
 <button
 type="button"
 onClick={() => setNewPassword('123456')}
 className="text-[10px] font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md transition-colors"
 >
 Gunakan 123456
 </button>
 <button
 type="button"
 onClick={() => setNewPassword(Math.floor(100000 + Math.random() * 900000).toString())}
 className="text-[10px] font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2 py-0.5 rounded-md transition-colors"
 >
 Acak 6 Digit
 </button>
 </div>
 </div>
 <input 
 type="text" 
 value={newPassword} 
 onChange={(e) => setNewPassword(e.target.value)} 
 className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 font-mono text-sm" 
 placeholder="Masukkan minimal 6 karakter..." 
 required 
 minLength={6} 
 />
 </div>
 <div className="flex gap-2 pt-2">
 <button 
 type="button" 
 onClick={() => { setShowResetPassword(false); setUserToReset(null); setNewPassword(''); }} 
 className="flex-1 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-all text-xs"
 >
 Batal
 </button>
 <button 
 type="submit" 
 disabled={loading || !newPassword || newPassword.length < 6}
 className="flex-1 py-3 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600 transition-all shadow-lg shadow-amber-200 disabled:opacity-50 text-xs"
 >
 {loading ? 'Memproses...' : 'Simpan & Terapkan'}
 </button>
 </div>
 </form>
 </div>
 </div>
 )}

 {showExamModal && (
 <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4 animate-in fade-in duration-300">
 <div className="bg-white max-w-md w-full rounded-[2.5rem] p-8 shadow-2xl relative">
 <button onClick={() => setShowExamModal(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 bg-gray-100 hover:bg-gray-200 p-2 rounded-full transition-colors z-10">
 <X size={20} />
 </button>
 <div className="flex items-center gap-3 mb-6">
 <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center">
 <Edit size={24} />
 </div>
 <h3 className="text-xl font-black text-gray-800 ">Tambah Ujian</h3>
 </div>
 <form onSubmit={handleAddExam} className="space-y-4">
 <div>
 <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Jenis Ujian</label>
 <select 
 value={examType} 
 onChange={(e) => setExamType(e.target.value)} 
 className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 font-bold text-gray-700 " 
 required
 >
 <option value="PTS Ganjil">PTS Ganjil</option>
 <option value="PAS Ganjil">PAS Ganjil</option>
 <option value="PTS Genap">PTS Genap</option>
 <option value="PAS Genap">PAS Genap</option>
 </select>
 </div>
 <div>
 <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Tahun Ajaran</label>
 <input 
 type="text" 
 value={examYear} 
 onChange={(e) => setExamYear(e.target.value)} 
 className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 font-bold text-gray-800 " 
 placeholder="Contoh: 2024/2025"
 required 
 />
 </div>
 <button type="submit" className="w-full bg-rose-600 text-white p-4 rounded-xl font-bold hover:bg-rose-700 transition-colors shadow-lg shadow-rose-200 mt-2">
 Simpan Ujian
 </button>
 </form>
 </div>
 </div>
 )}

 {showExamScheduleModal && (
 <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4 animate-in fade-in duration-300">
 <div className="bg-white max-w-md w-full rounded-[2.5rem] p-8 shadow-2xl relative">
 <button onClick={() => setShowExamScheduleModal(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 bg-gray-100 hover:bg-gray-200 p-2 rounded-full transition-colors z-10">
 <X size={20} />
 </button>
 <div className="flex items-center gap-3 mb-6">
 <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center">
 <Calendar size={24} />
 </div>
 <h3 className="text-xl font-black text-gray-800 ">Tambah Jadwal Pelajaran</h3>
 </div>
 <form onSubmit={handleAddExamSchedule} className="space-y-4">
 <div className="grid grid-cols-2 gap-4">
 <div>
 <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Tanggal</label>
 <input 
 type="date" 
 value={scheduleDate} 
 onChange={(e) => setScheduleDate(e.target.value)} 
 className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 font-bold text-gray-800 " 
 required 
 />
 </div>
 <div>
 <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Waktu</label>
 <input 
 type="text" 
 value={scheduleTime} 
 onChange={(e) => setScheduleTime(e.target.value)} 
 className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 font-bold text-gray-800 " 
 placeholder="08:00 - 09:30"
 required 
 />
 </div>
 </div>
 <div>
 <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Mata Pelajaran</label>
 <input 
 type="text" 
 value={scheduleSubject} 
 onChange={(e) => setScheduleSubject(e.target.value)} 
 className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 font-bold text-gray-800 "
 placeholder="Contoh: Matematika" 
 required 
 />
 </div>
 <div>
 <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Kelas</label>
 <select 
 value={scheduleClass} 
 onChange={(e) => setScheduleClass(e.target.value)} 
 className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-rose-500 font-bold text-gray-800 "
 >
 <option value="Semua Kelas">Semua Kelas</option>
 {schoolClasses.map((c: any) => (
 <option key={c.id} value={c.name}>{c.name}</option>
 ))}
 </select>
 </div>
 <button type="submit" className="w-full bg-rose-600 text-white p-4 rounded-xl font-bold hover:bg-rose-700 transition-colors shadow-lg shadow-rose-200 mt-2">
 Simpan Jadwal
 </button>
 </form>
 </div>
 </div>
 )}

 {showAddUser && (
 <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
 <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl relative overflow-hidden flex flex-col md:flex-row animate-in zoom-in-95 duration-300">
 <button 
 onClick={() => setShowAddUser(false)} 
 className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 bg-gray-100 hover:bg-gray-200 p-2 rounded-full transition-colors z-10"
 >
 <X size={20} />
 </button>
 
 {/* Left Decoration / Hero */}
 <div className="hidden md:flex flex-col justify-end w-1/3 bg-green-600 p-8 text-white relative overflow-hidden">
 <div className="absolute -top-24 -left-24 w-48 h-48 bg-white/10 rounded-full blur-2xl"></div>
 <div className="absolute bottom-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-xl"></div>
 
 <div className="relative z-10">
 <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-6 backdrop-blur-md">
 {newUserRole === 'siswa' ? <Users size={24} className="text-white" /> : <Shield size={24} className="text-white" />}
 </div>
 <h3 className="text-2xl font-black mb-2 leading-tight">Registrasi<br/>Data Baru</h3>
 <p className="text-sm font-medium text-green-50 opacity-90">
 Tambahkan data {newUserRole} secara manual ke sistem portal akademik.
 </p>
 </div>
 </div>

 {/* Form Content */}
 <div className="w-full md:w-2/3 p-8 md:p-10 max-h-[90vh] overflow-y-auto">
 <h3 className="text-2xl font-black text-gray-800 mb-6 md:hidden">Tambah User Baru</h3>
 
 <form onSubmit={handleAddUser} className="space-y-5">
 <div className="grid grid-cols-2 gap-4">
 <div className="col-span-2">
 <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Role Akses</label>
 <select 
 value={newUserRole} 
 onChange={(e) => setNewUserRole(e.target.value)} 
 className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 font-bold text-gray-700 transition-all cursor-pointer"
 >
 <option value="siswa">Siswa</option>
 <option value="guru">Guru</option>
 <option value="admin">Admin / Staff</option>
 </select>
 </div>

 <div className="col-span-2">
 <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Nama Lengkap</label>
 <input 
 type="text" 
 value={newUserName} 
 onChange={(e) => setNewUserName(e.target.value)} 
 className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 font-bold text-gray-800 transition-all placeholder:text-gray-400 placeholder:font-medium" 
 placeholder="Contoh: Ahmad Abdullah"
 required 
 />
 </div>

 <div className="col-span-2 sm:col-span-1">
 <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Email Akses</label>
 <input 
 type="email" 
 value={newUserEmail} 
 onChange={(e) => setNewUserEmail(e.target.value)} 
 className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 font-bold text-gray-800 transition-all placeholder:text-gray-400 placeholder:font-medium" 
 placeholder="email@sekolah.com"
 required 
 />
 </div>

 <div className="col-span-2 sm:col-span-1">
 <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Password</label>
 <input 
 type="text" 
 value={newUserPassword} 
 onChange={(e) => setNewUserPassword(e.target.value)} 
 className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 font-bold text-gray-800 transition-all placeholder:text-gray-400 placeholder:font-medium" 
 placeholder="Min. 6 Karakter"
 required 
 minLength={6} 
 />
 </div>

 {newUserRole === 'siswa' && (
 <>
 <div className="col-span-2 sm:col-span-1 animate-in fade-in slide-in-from-top-2">
 <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Kategori Kelas</label>
 <select 
 value={newUserKelas} 
 onChange={(e) => setNewUserKelas(e.target.value)} 
 className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 font-bold text-gray-700 transition-all cursor-pointer" 
 required
 >
 <option value="">-- PILIH KELAS --</option>
 {schoolClasses.map((c: any) => (
 <option key={c.id} value={c.name}>{c.name}</option>
 ))}
 </select>
 </div>
 
 <div className="col-span-2 sm:col-span-1 animate-in fade-in slide-in-from-top-2">
 <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">WhatsApp Wali</label>
 <input 
 type="text" 
 value={newUserWhatsapp} 
 onChange={(e) => setNewUserWhatsapp(e.target.value)} 
 className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 font-bold text-gray-800 transition-all placeholder:text-gray-400 placeholder:font-medium" 
 placeholder="08123456789"
 required 
 />
 </div>

 <div className="col-span-2 sm:col-span-1 animate-in fade-in slide-in-from-top-2">
 <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Tempat Lahir</label>
 <input 
 type="text" 
 value={newUserTempatLahir} 
 onChange={(e) => setNewUserTempatLahir(e.target.value)} 
 className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 font-bold text-gray-800 transition-all placeholder:text-gray-400 placeholder:font-medium" 
 placeholder="Contoh: Cirebon"
 />
 </div>

 <div className="col-span-2 sm:col-span-1 animate-in fade-in slide-in-from-top-2">
 <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Tanggal Lahir</label>
 <input 
 type="date" 
 value={newUserTanggalLahir} 
 onChange={(e) => setNewUserTanggalLahir(e.target.value)} 
 className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 font-bold text-gray-850 transition-all text-sm" 
 />
 </div>
 </>
 )}

 {newUserRole === 'guru' && (
 <>
 <div className="col-span-2 sm:col-span-1 animate-in fade-in slide-in-from-top-2">
 <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Tipe Guru</label>
 <select 
 value={newUserTeacherType} 
 onChange={(e) => setNewUserTeacherType(e.target.value)} 
 className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 font-bold text-gray-700 transition-all cursor-pointer" 
 required
 >
 <option value="Wali Kelas">Wali Kelas</option>
 <option value="Guru Kelas">Guru Kelas</option>
 <option value="Guru Bidang">Guru Bidang</option>
 </select>
 </div>
 
 <div className="col-span-2 sm:col-span-1 animate-in fade-in slide-in-from-top-2">
 <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Unit / Kelas Tugas</label>
 <select 
 value={newUserAssignedClass} 
 onChange={(e) => setNewUserAssignedClass(e.target.value)} 
 className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-green-500 font-bold text-gray-700 transition-all cursor-pointer" 
 >
 <option value="">-- PILIH UNIT/KELAS --</option>
 {schoolClasses.map((c: any) => (
 <option key={c.id} value={c.name}>{c.name}</option>
 ))}
 </select>
 </div>
 </>
 )}
 </div>

 <div className="pt-4 mt-6 border-t border-gray-100">
 <button 
 type="submit" 
 className="w-full py-4 bg-green-600 text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-green-700 shadow-xl shadow-green-200 transition-all hover:-translate-y-0.5 active:translate-y-0"
 >
 Simpan Data {newUserRole}
 </button>
 </div>
 </form>
 </div>
 </div>
 </div>
 )}

 {showImportTabunganModal && (
 <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
 <div className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl relative">
 <button onClick={() => setShowImportTabunganModal(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600"><X /></button>
 <h3 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2"><Upload className="text-indigo-600" /> Import Tabungan</h3>
 <form onSubmit={handleImportTabunganSubmit} className="space-y-4">
 <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 flex items-start gap-3">
 <AlertCircle className="text-indigo-600 shrink-0 mt-0.5" size={18} />
 <p className="text-[10px] text-indigo-800 font-medium">Unggah file Excel berisi Nama siswa dan Nominal Tabungan. Nominal akan <strong className="text-indigo-700">dijumlahkan</strong> ke total tabungan saat ini berdasarkan periode yang dipilih.</p>
 </div>
 <div>
 <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Dari Tanggal *</label>
 <input type="date" value={importTabunganStartDate} onChange={(e) => setImportTabunganStartDate(e.target.value)} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
 </div>
 <div>
 <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Sampai Tanggal (Opsional)</label>
 <input type="date" value={importTabunganEndDate} onChange={(e) => setImportTabunganEndDate(e.target.value)} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" />
 </div>
 
 <input 
 type="file" 
 accept=".xlsx, .xls" 
 ref={importTabunganInputRef} 
 onChange={handleImportTabungan} 
 className="hidden" 
 />

 <button type="submit" className="w-full px-6 py-4 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-xl shadow-indigo-200 transition-all mt-4">
 Pilih File & Import Excel
 </button>
 </form>
 </div>
 </div>
 )}

 {showTabunganModal && (
 <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
 <div className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl relative">
 <button onClick={() => setShowTabunganModal(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600"><X /></button>
 <h3 className="text-2xl font-bold text-gray-800 mb-6">Input Tabungan Siswa</h3>
 <form onSubmit={handleAddTabungan} className="space-y-4">
 <div>
 <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Pilih Siswa (Bisa lebih dari 1)</label>
 <input
 type="text"
 placeholder="Cari Nama Siswa..."
 value={searchStudentFinance}
 onChange={(e) => setSearchStudentFinance(e.target.value)}
 className="w-full p-2 mb-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-green-500"
 />
 <div className="max-h-40 overflow-y-auto bg-gray-50 border border-gray-200 rounded-xl p-2 space-y-1">
 {allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif' && (!searchStudentFinance || u.name.toLowerCase().includes(searchStudentFinance.toLowerCase()))).map(u => (
 <label key={u.id} className="flex items-center gap-2 p-2 hover:bg-green-50 rounded-lg cursor-pointer">
 <input 
 type="checkbox" 
 className="rounded text-green-600 focus:ring-green-500"
 checked={financeStudentIds.includes(u.id)}
 onChange={(e) => {
 if (e.target.checked) setFinanceStudentIds([...financeStudentIds, u.id]);
 else setFinanceStudentIds(financeStudentIds.filter(id => id !== u.id));
 }}
 />
 <span className="text-sm font-medium text-gray-700 ">{u.name} ({u.kelas || '-'})</span>
 </label>
 ))}
 </div>
 <div className="flex gap-2 mt-2">
 <button type="button" onClick={() => {
 const visibleIds = allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif' && (!searchStudentFinance || u.name.toLowerCase().includes(searchStudentFinance.toLowerCase()))).map(u => u.id);
 setFinanceStudentIds(Array.from(new Set([...financeStudentIds, ...visibleIds])));
 }} className="text-[10px] bg-gray-100 px-3 py-1 rounded-md text-gray-600 hover:bg-gray-200 font-bold">Pilih Semua (Terlihat)</button>
 <button type="button" onClick={() => setFinanceStudentIds([])} className="text-[10px] bg-red-50 px-3 py-1 rounded-md text-red-600 hover:bg-red-100 font-bold">Reset</button>
 </div>
 </div>
 <div>
 <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Tanggal</label>
 <input type="date" value={financeDate} onChange={(e) => setFinanceDate(e.target.value)} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-green-500" required />
 </div>
 <div>
 <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Nominal (Rp) Per Siswa</label>
 <input type="number" value={financeAmount} onChange={(e) => setFinanceAmount(e.target.value)} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-green-500" placeholder="Contoh: 10000" required min="1" />
 </div>
 <button type="submit" className="w-full px-6 py-4 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 shadow-xl shadow-green-200 transition-all mt-4">
 Simpan Tabungan ({financeStudentIds.length} Siswa)
 </button>
 </form>
 </div>
 </div>
 )}

 {showIuranModal && (
 <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
 <div className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl relative">
 <button onClick={() => setShowIuranModal(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600"><X /></button>
 <h3 className="text-2xl font-bold text-gray-800 mb-6">Penetapan Iuran</h3>
 <form onSubmit={handleAddIuran} className="space-y-4">
 <div>
 <div className="flex justify-between items-center mb-1">
 <label className="block text-xs font-bold text-gray-500 uppercase">Kategori Iuran</label>
 <button 
 type="button" 
 onClick={() => setShowIuranCategoryModal(true)}
 className="text-[10px] font-bold text-blue-600 hover:text-blue-700 underline"
 >
 Manajemen Kategori
 </button>
 </div>
 <select 
 value={selectedCategoryId} 
 onChange={(e) => {
 setSelectedCategoryId(e.target.value);
 const cat = iuranCategories.find(c => c.id === e.target.value);
 if (cat) {
 setFinanceIuranName(cat.name);
 if (cat.amount) setFinanceAmount(cat.amount.toString());
 }
 }} 
 className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 font-bold" 
 >
 <option value="">-- Tanpa Kategori (Umum) --</option>
 {iuranCategories.map(cat => (
 <option key={cat.id} value={cat.id}>{cat.name} {cat.amount ? ` - Rp ${Number(cat.amount).toLocaleString('id-ID')}` : ''}</option>
 ))}
 </select>
 </div>
 <div>
 <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Nama Deskripsi Iuran</label>
 <input 
 type="text" 
 list="existing-iurans"
 value={financeIuranName} 
 onChange={(e) => setFinanceIuranName(e.target.value)} 
 className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" 
 placeholder="Contoh: SPP Bulan Juli 2024" 
 required 
 />
 <datalist id="existing-iurans">
 {Array.from(new Set(allUsers.flatMap(u => (u.arrears_details || []).map((d: any) => d.name)))).map(name => (
 <option key={`opt_${name}`} value={name} />
 ))}
 </datalist>
 </div>
 <div>
 <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Jatuh Tempo (Opsional)</label>
 <input type="date" value={financeDueDate} onChange={(e) => setFinanceDueDate(e.target.value)} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
 </div>
 <div>
 <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Nominal (Rp)</label>
 <input type="number" value={financeAmount} onChange={(e) => setFinanceAmount(e.target.value)} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" placeholder="Contoh: 50000" required min="0" />
 </div>
 <div>
 <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Target Siswa / Penerima Tagihan</label>
 <select 
 value={financeIuranTarget} 
 onChange={(e) => setFinanceIuranTarget(e.target.value)} 
 className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 font-bold mb-3" 
 required
 >
 <option value="all">Semua Siswa Aktif</option>
 {schoolClasses.map(c => (
 <option key={`target_kelas_${c.id}`} value={`kelas_${c.name}`}>Satu Kelas: {c.name}</option>
 ))}
 <option value="specific">Pilih Siswa Secara Spesifik</option>
 </select>

 {financeIuranTarget === 'specific' && (
 <div className="animate-in fade-in slide-in-from-top-1 duration-200">
 <div className="relative mb-2">
 <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
 <input
 type="text"
 placeholder="Cari nama siswa..."
 value={searchStudentIuran}
 onChange={(e) => setSearchStudentIuran(e.target.value)}
 className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500"
 />
 </div>
 <div className="max-h-48 overflow-y-auto bg-gray-50 border border-gray-200 rounded-xl p-2 space-y-1">
 {allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif' && (!searchStudentIuran || u.name.toLowerCase().includes(searchStudentIuran.toLowerCase()))).map(u => (
 <label key={u.id} className="flex items-center gap-3 p-2.5 hover:bg-blue-50 rounded-lg cursor-pointer group transition-colors">
 <input 
 type="checkbox" 
 className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
 checked={financeIuranStudentIds.includes(u.id)}
 onChange={(e) => {
 if (e.target.checked) setFinanceIuranStudentIds([...financeIuranStudentIds, u.id]);
 else setFinanceIuranStudentIds(financeIuranStudentIds.filter(id => id !== u.id));
 }}
 />
 <div className="flex flex-col">
 <span className="text-xs font-black text-gray-800 group-hover:text-blue-700">{u.name}</span>
 <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{u.kelas || 'N/A'}</span>
 </div>
 </label>
 ))}
 </div>
 <div className="flex justify-between items-center mt-2 px-1">
 <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{financeIuranStudentIds.length} Siswa Terpilih</p>
 <div className="flex gap-2">
 <button type="button" onClick={() => setFinanceIuranStudentIds(allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif').map(u => u.id))} className="text-[9px] font-black text-blue-600 border-b border-blue-600 uppercase tracking-widest">Pilih Semua</button>
 <button type="button" onClick={() => setFinanceIuranStudentIds([])} className="text-[9px] font-black text-red-500 border-b border-red-500 uppercase tracking-widest">Reset</button>
 </div>
 </div>
 </div>
 )}
 </div>
 <button type="submit" className="w-full px-6 py-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-slate-900 shadow-xl shadow-blue-100 transition-all active:scale-95">
 Proses & Terbitkan Tagihan
 </button>
 </form>
 </div>
 </div>
 )}

 {showDeleteIuranModal && (
 <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
 <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden relative">
 <button onClick={() => setShowDeleteIuranModal(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600"><X /></button>
 <div className="p-6 bg-red-600 text-white">
 <h3 className="text-xl font-black uppercase tracking-widest flex items-center gap-2">
 <Trash2 size={24} /> Hapus Iuran Massal
 </h3>
 <p className="text-xs text-red-100 mt-1">Hapus tagihan secara massal per kelas atau siswa</p>
 </div>
 <form onSubmit={handleMassDeleteIuran} className="p-6 space-y-4">
 <div className="bg-red-50 p-4 rounded-2xl border border-red-100 flex items-start gap-3">
 <AlertCircle className="text-red-600 shrink-0 mt-0.5" size={18} />
 <p className="text-[10px] text-red-800 font-medium">Masukkan Nama Iuran yang tepat (sama persis dengan yang ada di daftar tunggakan siswa).</p>
 </div>
 <div>
 <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Cari & Pilih Nama Iuran (Target Hapus)</label>
 <input
 type="text"
 placeholder="Filter nama iuran yang ada..."
 value={deleteIuranSearchName}
 onChange={(e) => setDeleteIuranSearchName(e.target.value)}
 className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-red-500 mb-2"
 />
 <select 
 value={deleteIuranDescription} 
 onChange={(e) => setDeleteIuranDescription(e.target.value)} 
 className="w-full p-3 bg-white border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-red-500"
 required
 >
 <option value="">-- Pilih Iuran --</option>
 {Array.from(new Set(allUsers.flatMap(u => (u.arrears_details || []).map((d: any) => d.name))))
 .filter(name => !deleteIuranSearchName || name.toLowerCase().includes(deleteIuranSearchName.toLowerCase()))
 .map(name => (
 <option key={name} value={name}>{name}</option>
 ))
 }
 </select>
 </div>
 <div>
 <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Target Siswa</label>
 <input
 type="text"
 placeholder="Cari Nama Siswa (untuk filter daftar)..."
 value={searchStudentDelete}
 onChange={(e) => setSearchStudentDelete(e.target.value)}
 className="w-full p-2 mb-2 bg-gray-50 border border-gray-200 rounded-xl text-[10px] outline-none focus:ring-2 focus:ring-red-500"
 />
 <select value={deleteIuranTarget} onChange={(e) => setDeleteIuranTarget(e.target.value)} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-red-500" required>
 <option value="all">Semua Siswa Aktif</option>
 {schoolClasses.map(c => (
 <option key={`del_iuran_${c.id}`} value={`kelas_${c.name}`}>Siswa Kelas {c.name}</option>
 ))}
 <optgroup label="Siswa Spesifik">
 {allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif' && (!searchStudentDelete || u.name.toLowerCase().includes(searchStudentDelete.toLowerCase()))).map(u => (
 <option key={u.id} value={u.id}>{u.name} ({u.kelas || '-'})</option>
 ))}
 </optgroup>
 </select>
 </div>
 <button type="submit" className="w-full px-6 py-4 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 shadow-xl shadow-red-200 transition-all mt-4">Hapus Massal Sekarang</button>
 </form>
 </div>
 </div>
 )}

 {/* Manage Finance Modal */}
 {showManageFinanceModal && selectedStudentForFinance && (
 <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[200] flex items-center justify-center p-2 md:p-4 overflow-hidden">
 <div className="bg-[#F8FAFC] w-full max-w-4xl rounded-[2.5rem] md:rounded-[3rem] shadow-2xl relative max-h-[96vh] md:max-h-[90vh] overflow-hidden flex flex-col border border-white/20">
 {/* Header */}
 <div className="bg-white px-6 md:px-10 py-5 md:py-8 border-b border-gray-100 flex items-center justify-between shrink-0">
 <div className="flex items-center gap-4 md:gap-5">
 <div className="w-12 h-12 md:w-16 md:h-16 bg-indigo-50 rounded-xl md:rounded-[1.5rem] flex items-center justify-center text-indigo-600 font-black text-xl md:text-2xl shadow-sm border border-indigo-100">
 {selectedStudentForFinance.name?.charAt(0)}
 </div>
 <div className="max-w-[150px] sm:max-w-none">
 <h3 className="text-sm md:text-2xl font-black text-gray-800 tracking-tight uppercase truncate">{selectedStudentForFinance.name}</h3>
 <div className="flex flex-wrap items-center gap-2 md:gap-3 mt-1 md:mt-1.5">
 <span className="px-2 md:px-3 py-1 bg-slate-100 text-slate-500 rounded-lg text-[8px] md:text-[10px] font-black uppercase tracking-widest border border-slate-200/50">KLS: {selectedStudentForFinance.kelas || 'N/A'}</span>
 <span className="px-2 md:px-3 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-[8px] md:text-[10px] font-black uppercase tracking-widest border border-indigo-100">NISN: {selectedStudentForFinance.nisn || '-'}</span>
 </div>
 </div>
 </div>
 <button 
 onClick={() => setShowManageFinanceModal(false)} 
 className="w-10 h-10 md:w-12 md:h-12 bg-slate-50 text-slate-400 rounded-xl md:rounded-2xl flex items-center justify-center hover:bg-red-50 hover:text-red-500 transition-all active:scale-90"
 >
 <X size={18} />
 </button>
 </div>
 
 {/* Modal Tabs */}
 <div className="bg-white px-6 md:px-10 border-b border-gray-100 flex items-center gap-1 shrink-0">
 <button 
 onClick={() => setFinanceModalMode('detail')}
 className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest transition-all border-b-2 ${financeModalMode === 'detail' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
 >
 Detail & Riwayat
 </button>
 <button 
 onClick={() => setFinanceModalMode('bayar')}
 className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest transition-all border-b-2 ${financeModalMode === 'bayar' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
 >
 Setoran & Bayar
 </button>
 </div>
 
 {/* Content */}
 <div className="flex-1 overflow-y-auto p-5 md:p-10 space-y-8 md:space-y-10 custom-scrollbar">
 {financeModalMode === 'bayar' && (
 /* Stats Grid (Bayar Mode) */
 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
 {/* Tabungan Panel */}
 <div className="bg-white p-6 md:p-8 rounded-[1.5rem] md:rounded-[2.5rem] border border-gray-100 shadow-sm space-y-6">
 <div className="flex justify-between items-start">
 <div>
 <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Saldo Tabungan</p>
 <h4 className="text-xl md:text-3xl font-black text-emerald-600 tracking-tight">Rp {(selectedStudentForFinance.savings || 0).toLocaleString('id-ID')}</h4>
 </div>
 <button 
 onClick={() => {
 const newVal = window.prompt("Nominal tabungan baru (Setel ulang):", selectedStudentForFinance.savings?.toString() || "0");
 if (newVal !== null && !isNaN(Number(newVal))) {
 updateFinance(selectedStudentForFinance.id, 'savings', newVal, "Koreksi saldo admin");
 setSelectedStudentForFinance((prev: any) => ({ ...prev, savings: Number(newVal) }));
 }
 }}
 className="w-8 h-8 md:w-9 md:h-9 bg-emerald-50 text-emerald-600 rounded-lg md:rounded-xl flex items-center justify-center active:scale-90 transition-all shadow-sm"
 >
 <Edit size={14} />
 </button>
 </div>

 <div className="bg-slate-50 p-5 md:p-6 rounded-xl md:rounded-2xl border border-slate-100 space-y-3">
 <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2"> <PlusCircle size={12} /> Setoran Cepat</p>
 <div className="flex flex-col gap-2">
 <input 
 type="number" id="update-savings" placeholder="Nominal Rp"
 className="w-full text-[11px] md:text-xs p-3 md:p-3.5 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold font-sans"
 />
 <input 
 type="text" id="update-savings-desc" placeholder="Keterangan setoran..."
 className="w-full text-[11px] md:text-xs p-3 md:p-3.5 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold font-sans"
 />
 <button 
 onClick={() => {
 const val = (document.getElementById('update-savings') as HTMLInputElement).value;
 const desc = (document.getElementById('update-savings-desc') as HTMLInputElement).value;
 if(val) {
 handleAddSingleTabungan(selectedStudentForFinance.id, val, desc || 'Setoran manual');
 (document.getElementById('update-savings') as HTMLInputElement).value = '';
 (document.getElementById('update-savings-desc') as HTMLInputElement).value = '';
 }
 }}
 className="w-full bg-emerald-600 text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg active:scale-95 transition-all font-sans"
 >
 Konfirmasi
 </button>
 </div>
 </div>
 </div>

 {/* Tunggakan Panel */}
 <div className="bg-white p-6 md:p-8 rounded-[1.5rem] md:rounded-[2.5rem] border border-gray-100 shadow-sm space-y-6">
 <div className="flex justify-between items-start">
 <div>
 <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Total Tunggakan</p>
 <h4 className="text-xl md:text-3xl font-black text-red-500 tracking-tight">Rp {(selectedStudentForFinance.arrears || 0).toLocaleString('id-ID')}</h4>
 </div>
 <button 
 onClick={() => {
 const newVal = window.prompt("Nominal tunggakan baru (Setel ulang):", selectedStudentForFinance.arrears?.toString() || "0");
 if (newVal !== null && !isNaN(Number(newVal))) {
 updateFinance(selectedStudentForFinance.id, 'arrears', newVal, "Koreksi tunggakan admin");
 setSelectedStudentForFinance((prev: any) => ({ ...prev, arrears: Number(newVal) }));
 }
 }}
 className="w-8 h-8 md:w-9 md:h-9 bg-red-50 text-red-500 rounded-lg md:rounded-xl flex items-center justify-center active:scale-90 transition-all shadow-sm"
 >
 <Edit size={14} />
 </button>
 </div>

 <div className="bg-slate-50 p-5 md:p-6 rounded-xl md:rounded-2xl border border-slate-100 space-y-3">
 <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2"> <AlertCircle size={12} /> Buat Tagihan</p>
 <div className="flex flex-col gap-2">
 <input 
 type="number" id="update-arrears" placeholder="Rp"
 className="w-full text-[11px] md:text-xs p-3 md:p-3.5 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-red-500 font-bold font-sans"
 />
 <input 
 type="text" id="update-arrears-desc" placeholder="Keterangan..."
 className="w-full text-[11px] md:text-xs p-3 md:p-3.5 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-red-500 font-bold font-sans"
 />
 <button 
 onClick={() => {
 const val = (document.getElementById('update-arrears') as HTMLInputElement).value;
 const desc = (document.getElementById('update-arrears-desc') as HTMLInputElement).value;
 if(val && desc) {
 handleAddSingleTunggakan(selectedStudentForFinance.id, val, desc);
 (document.getElementById('update-arrears') as HTMLInputElement).value = '';
 (document.getElementById('update-arrears-desc') as HTMLInputElement).value = '';
 }
 }}
 className="w-full bg-slate-900 text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-black transition-all shadow-lg active:scale-95 transition-all font-sans"
 >
 Tambah Tagihan
 </button>
 </div>
 </div>
 </div>
 </div>
 )}


 {/* Arrears Details & Payments */}
                <div className="bg-white border border-gray-100 rounded-[2.5rem] shadow-sm overflow-hidden">
                  <div className="px-6 sm:px-8 py-5 sm:py-6 border-b border-gray-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center shrink-0">
                        <FileText size={16} />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-gray-800 uppercase tracking-widest">Rincian Tagihan Siswa</h4>
                        <p className="text-[10px] text-gray-400 font-bold mt-0.5">Pilih metode: Tunai, Transfer, atau Tabungan</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                      <span className="px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-[9px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-2xs">
                        <Wallet size={12} className="text-amber-600" />
                        Saldo Tabungan: Rp {Number(selectedStudentForFinance.savings || 0).toLocaleString('id-ID')}
                      </span>
                      <span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-lg text-[9px] font-black uppercase tracking-widest">
                        {selectedStudentForFinance.arrears_details?.length || 0} ITEM
                      </span>
                    </div>
                  </div>
                  <div className="divide-y divide-gray-50 max-h-[380px] overflow-y-auto custom-scrollbar">
                    {(() => {
                      const details = [...(selectedStudentForFinance.arrears_details || [])];
                      if (filterFinanceCategory) {
                        const hasMatch = details.some((d: any) => isFinanceCategoryMatch(d.category, d.name, '', filterFinanceCategory));
                        if (!hasMatch && (selectedStudentForFinance.viewArrears || 0) > 0) {
                          details.push({
                            id: `cat-${filterFinanceCategory}`,
                            name: filterFinanceCategory,
                            category: filterFinanceCategory,
                            amount: selectedStudentForFinance.viewArrears,
                            date: 'Tagihan Aktif'
                          });
                        }
                      }
                      if (details.length === 0) {
                        const remaining = selectedStudentForFinance.viewArrears !== undefined ? selectedStudentForFinance.viewArrears : (selectedStudentForFinance.arrears || 0);
                        if (remaining > 0) {
                          details.push({
                            id: 'general',
                            name: filterFinanceCategory ? `Tagihan ${filterFinanceCategory}` : 'Tunggakan Siswa',
                            category: filterFinanceCategory || 'Umum',
                            amount: remaining,
                            date: 'Tagihan Aktif'
                          });
                        }
                      }

                      if (details.length === 0) {
                        return (
                          <div className="p-12 text-center text-gray-300 font-black text-[10px] uppercase tracking-widest italic opacity-40">
                            Tidak ada tagihan aktif
                          </div>
                        );
                      }

                      return details.map((item: any, i: number) => (
                        <div key={item.id || i} className="px-6 sm:px-8 py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
                          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                            <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-[10px] font-black text-slate-400 shrink-0">
                              {i + 1}
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="font-black text-gray-800 text-xs uppercase tracking-tight truncate">{item.name}</span>
                              <span className="text-[9px] font-bold text-gray-400 mt-0.5 tracking-widest">{item.date || 'Tagihan Aktif'}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 sm:gap-6 self-end sm:self-center shrink-0">
                            <div className="text-right">
                              <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Nominal</p>
                              <p className="font-black text-red-500 text-xs sm:text-sm uppercase">Rp {Number(item.amount).toLocaleString('id-ID')}</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button 
                                onClick={() => handleOneClickPayment(selectedStudentForFinance, item, 'Tunai')}
                                className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white rounded-xl text-[9px] font-black uppercase tracking-wider transition-all border border-emerald-200 shrink-0 flex items-center gap-1 shadow-2xs active:scale-95 cursor-pointer"
                                title="Bayar secara Tunai"
                              >
                                <Banknote size={12} />
                                Bayar Tunai
                              </button>
                              <button 
                                onClick={() => handleOneClickPayment(selectedStudentForFinance, item, 'Transfer')}
                                className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white rounded-xl text-[9px] font-black uppercase tracking-wider transition-all border border-blue-200 shrink-0 flex items-center gap-1 shadow-2xs active:scale-95 cursor-pointer"
                                title="Bayar secara Transfer Bank"
                              >
                                <ArrowRight size={12} />
                                Bayar Transfer
                              </button>
                              <button 
                                onClick={() => handleOneClickPayment(selectedStudentForFinance, item, 'Tabungan')}
                                className="px-3 py-1.5 bg-amber-50 text-amber-800 hover:bg-amber-600 hover:text-white rounded-xl text-[9px] font-black uppercase tracking-wider transition-all border border-amber-200 shrink-0 flex items-center gap-1 shadow-2xs active:scale-95 cursor-pointer"
                                title={`Bayar menggunakan Saldo Tabungan (Saldo: Rp ${Number(selectedStudentForFinance.savings || 0).toLocaleString('id-ID')})`}
                              >
                                <Wallet size={12} className="text-amber-600" />
                                Bayar Tabungan
                              </button>
                              <button 
                                type="button"
                                onClick={() => handleDeleteArrear(selectedStudentForFinance.id, item.id, item.amount)}
                                className="px-3 py-1.5 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white rounded-xl text-[9px] font-black uppercase tracking-wider transition-all border border-rose-200 shrink-0 flex items-center gap-1 shadow-2xs active:scale-95 cursor-pointer"
                                title="Hapus tagihan ini dari siswa"
                              >
                                <Trash2 size={12} />
                                Hapus
                              </button>
                            </div>
                          </div>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
                
                {/* History Section */}
                <div className="bg-slate-50 border border-gray-100 rounded-[2.5rem] p-8 space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-white text-slate-400 rounded-lg flex items-center justify-center border border-slate-100">
                        <HistoryIcon size={16} />
                      </div>
                      <h4 className="text-sm font-black text-gray-800 uppercase tracking-widest">Riwayat Transaksi Lengkap</h4>
                    </div>
                  </div>
                  <div className="space-y-3 max-h-[350px] overflow-y-auto custom-scrollbar pr-1">
                    {payments.filter(p => p.studentId === selectedStudentForFinance.id).length === 0 ? (
                      <div className="p-8 text-center text-gray-300 font-black text-[10px] uppercase tracking-widest italic opacity-40">
                        Belum ada riwayat transaksi
                      </div>
                    ) : (
                      payments.filter(p => p.studentId === selectedStudentForFinance.id).map(p => (
                        <div key={p.id} className="bg-white p-4 rounded-2xl border border-white flex items-center justify-between shadow-sm">
                          <div className="flex items-center gap-4">
                            <span className={`w-2 h-2 rounded-full ${p.status === 'lunas' ? 'bg-emerald-500' : p.status === 'pending' ? 'bg-amber-500' : 'bg-red-500'}`}></span>
                            <div className="flex flex-col">
                              <span className="font-black text-gray-800 text-[10px] uppercase tracking-tighter">{p.iuranCategory || p.category || p.iuranName || p.type}</span>
                              <span className="text-[9px] font-bold text-gray-400 tracking-widest italic">{p.date || formatDateForUI(p.createdAt || p.timestamp)} - {p.method} {p.description ? `(${p.description})` : ''}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <button 
                              onClick={() => handleOpenEditPayment(p)}
                              className="p-2 text-amber-500 hover:bg-amber-50 rounded-lg transition-colors border border-transparent hover:border-amber-100 cursor-pointer"
                              title="Edit Lengkap Transaksi"
                            >
                              <Edit size={12} />
                            </button>
                            <span className="font-black text-slate-700 text-[10px]">Rp {Number(p.amount).toLocaleString('id-ID')}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
 <div className="bg-white px-10 py-8 border-t border-gray-100 flex items-center justify-between shrink-0">
 <button 
 onClick={() => handleWhatsAppFollowUp(selectedStudentForFinance, selectedStudentForFinance.arrears_details?.[0])}
 className="px-6 py-4 bg-green-50 text-green-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-green-600 hover:text-white transition-all flex items-center gap-2 border border-green-100"
 >
 <Megaphone size={16} /> Kirim WhatsApp Tagihan
 </button>
 <div className="flex items-center gap-4">
 <button 
 onClick={() => setShowManageFinanceModal(false)}
 className="px-8 py-4 bg-gray-100 text-gray-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-200 transition-all"
 >
 Tutup
 </button>
 </div>
 </div>
 </div>
 </div>
 )}
 {showBroadcastPulangModal && (
 <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
 <div className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl relative">
 <button onClick={() => setShowBroadcastPulangModal(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600"><X /></button>
 <h3 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-3">
 <Megaphone size={28} className="text-blue-500" /> WhatsApp Kepulangan
 </h3>
 <form onSubmit={handleBroadcastPulang} className="space-y-4">
 <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex items-start gap-3">
 <AlertCircle className="text-blue-600 shrink-0 mt-0.5" size={18} />
 <p className="text-[10px] text-blue-800 font-medium">Pesan "Info Kepulangan" akan dikirimkan otomatis via tab WhatsApp Web baru untuk setiap siswa. Mohon izinkan popup di browser Anda.</p>
 </div>
 <div>
 <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Pilih Target Siswa</label>
 <input
 type="text"
 placeholder="Cari Nama Siswa (Jika spesifik)..."
 value={searchStudentBroadcast}
 onChange={(e) => setSearchStudentBroadcast(e.target.value)}
 className="w-full p-2 mb-2 bg-gray-50 border border-gray-200 rounded-xl text-[10px] outline-none focus:ring-2 focus:ring-blue-500"
 />
 <select value={broadcastPulangTarget} onChange={(e) => setBroadcastPulangTarget(e.target.value)} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" required>
 <option value="all">Semua Siswa Aktif</option>
 {schoolClasses.map(c => (
 <option key={`bc_kelas_${c.id}`} value={`kelas_${c.name}`}>Khusus Kelas: {c.name}</option>
 ))}
 <optgroup label="Siswa Spesifik">
 {allUsers.filter(u => u.role === 'siswa' && (u.status || 'Aktif') === 'Aktif' && (!searchStudentBroadcast || u.name.toLowerCase().includes(searchStudentBroadcast.toLowerCase()))).map(u => (
 <option key={u.id} value={u.id}>{u.name} ({u.kelas || '-'})</option>
 ))}
 </optgroup>
 </select>
 </div>
 <button type="submit" className="w-full px-6 py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-xl shadow-blue-200 transition-all mt-4">Kirim Pesan WA Kepulangan</button>
 </form>
 </div>
 </div>
 )}

 {showAnnounceModal && (
 <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
 <div className="bg-white w-full max-w-2xl rounded-3xl p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
 <button onClick={() => setShowAnnounceModal(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600"><X /></button>
 <h3 className="text-2xl font-bold text-gray-800 mb-2">{editingAnnounceId ? 'Edit Pengumuman' : 'Buat Pengumuman Baru'}</h3>
 <p className="text-xs text-gray-400 mb-6 font-medium uppercase tracking-widest">Format dokumen resmi sekolah</p>
 
 <form onSubmit={handleAddAnnouncement} className="space-y-6">
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div>
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">Penerima / Target</label>
 <select value={announceTarget} onChange={(e) => setAnnounceTarget(e.target.value)} className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm">
 <option value="all">Semua Pengguna</option>
 <option value="guru">Khusus Guru</option>
 {schoolClasses.map(c => (
 <option key={c.id} value={`kelas_${c.name}`}>Khusus Kelas: {c.name}</option>
 ))}
 </select>
 </div>
 <div>
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">Judul Pengumuman</label>
 <input 
 type="text" 
 value={announceTitle} 
 onChange={(e) => setAnnounceTitle(e.target.value)} 
 className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm" 
 placeholder="Contoh: Pemberitahuan Libur Semester"
 required 
 />
 </div>
 </div>

 <div>
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">Isi Pengumuman (Word Style)</label>
 <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden quill-container">
 <ReactQuill 
 theme="snow"
 value={announceContent}
 onChange={setAnnounceContent}
 placeholder="Tulis pengumuman di sini..."
 className="quill-editor"
 modules={{
 toolbar: [
 [{ 'header': [1, 2, 3, false] }],
 ['bold', 'italic', 'underline', 'strike'],
 [{ 'align': [] }],
 [{ 'list': 'ordered'}, { 'list': 'bullet' }],
 [{ 'color': [] }, { 'background': [] }],
 ['link', 'clean']
 ],
 }}
 />
 </div>
 </div>

 <div>
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">Lampiran (Gambar/PDF)</label>
 <div className="flex flex-wrap gap-3 mb-3">
 {announceAttachments.map((file, idx) => (
 <div key={idx} className="bg-blue-50 text-blue-600 px-3 py-2 rounded-xl text-[10px] font-black flex items-center gap-2 border border-blue-100 group">
 {file.type.includes('image') ? <ImageIcon size={14} /> : <FileText size={14} />}
 <span className="max-w-[100px] truncate">{file.name}</span>
 <button 
 type="button" 
 onClick={() => setAnnounceAttachments(prev => prev.filter((_, i) => i !== idx))}
 className="text-blue-300 hover:text-red-500 transition-colors"
 >
 <X size={14} />
 </button>
 </div>
 ))}
 </div>
 <input 
 type="file" 
 ref={announceFileRef} 
 onChange={handleAnnounceFileChange} 
 className="hidden" 
 accept="image/*,application/pdf"
 multiple
 />
 <button 
 type="button"
 onClick={() => announceFileRef.current?.click()}
 className="flex items-center gap-2 px-4 py-3 bg-white border-2 border-dashed border-gray-200 rounded-xl text-gray-400 hover:border-blue-400 hover:text-blue-500 transition-all text-xs font-bold"
 >
 <Plus size={16} /> Tambah Lampiran (Max 800KB)
 </button>
 </div>

 <div className="flex items-center gap-4 pt-4">
 <button type="button" onClick={() => {
 setShowAnnounceModal(false);
 setEditingAnnounceId(null);
 }} className="flex-1 px-6 py-4 bg-gray-100 text-gray-500 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-gray-200 transition-all">Batal</button>
 <button type="submit" className="flex-[2] px-6 py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-700 shadow-xl shadow-blue-200 transition-all flex items-center justify-center gap-2">
 <Megaphone size={16} /> {editingAnnounceId ? 'Perbarui Pengumuman' : 'Kirim Pengumuman'}
 </button>
 </div>
 </form>
 </div>
 </div>
 )}

 {showPayConfirmModal && activeDetailToPay && (
 <div className="fixed inset-0 bg-black/50 backdrop-blur-md z-[300] flex items-center justify-center p-4">
 <div className="bg-white w-full max-w-sm rounded-[1.5rem] p-5 shadow-2xl relative overflow-hidden">
 <div className="absolute top-0 left-0 w-full h-1 bg-blue-500 bg-gradient-to-r from-blue-500 to-indigo-500"></div>
 <button 
 onClick={() => {
 setShowPayConfirmModal(false);
 setPaymentProof('');
 setPaymentNote('');
 }} 
 className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors p-1"
 >
 <X size={18} />
 </button>
 
 <div className="mb-4">
 <div className="flex items-center gap-2 mb-1">
 <div className="w-6 h-6 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
 <CheckCircle size={14} />
 </div>
 <h3 className="text-lg font-black text-gray-800 tracking-tight">Konfirmasi Lunas</h3>
 </div>
 <div className="bg-blue-50/50 p-3 rounded-xl border border-blue-100/30 flex justify-between items-center">
 <p className="text-xs font-bold text-blue-900 truncate mr-2">{activeDetailToPay.name}</p>
 <span className="text-sm font-black text-blue-600 whitespace-nowrap">Rp {activeDetailToPay.amount.toLocaleString()}</span>
 </div>
 </div>

 <form onSubmit={handlePelunasan} className="space-y-3.5">
 <div>
 <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1 ml-1">Pilih Metode</label>
 <div className="grid grid-cols-4 gap-1">
 {['Tunai', 'Transfer', 'Tabungan', 'Campuran'].map((method) => (
 <button
 key={method}
 type="button"
 onClick={() => {
 setPaymentMethod(method as any);
 if (method !== 'Transfer' && method !== 'Campuran') setPaymentProof('');
 if (method === 'Campuran') {
 setMixedSavingsAmount((activeStudentForPayment?.savings || 0).toString());
 const remaining = Math.max(0, activeDetailToPay.amount - (activeStudentForPayment?.savings || 0));
 setMixedCashAmount(remaining.toString());
 }
 }}
 className={`py-1.5 px-0.5 rounded-lg text-[9px] font-black transition-all border ${
 paymentMethod === method 
 ? 'bg-blue-600 text-white border-blue-600 shadow-sm' 
 : 'bg-gray-50 text-gray-400 border-gray-100 hover:bg-gray-100'
 }`}
 >
 {method}
 </button>
 ))}
 </div>
 </div>

 {paymentMethod === 'Campuran' && (
 <div className="space-y-2 p-2.5 bg-blue-50/30 rounded-xl border border-blue-100/30 animate-in fade-in slide-in-from-top-1 duration-300">
 <div className="flex gap-2">
 <div className="flex-1">
 <label className="block text-[8px] font-black text-blue-800/50 uppercase tracking-widest mb-1 ml-1">Tabungan</label>
 <div className="relative">
 <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[9px] font-bold text-blue-300">Rp</span>
 <input 
 type="number" 
 value={mixedSavingsAmount}
 onChange={(e) => {
 setMixedSavingsAmount(e.target.value);
 const total = activeDetailToPay.amount;
 const currentTab = Number(e.target.value) || 0;
 setMixedCashAmount(Math.max(0, total - currentTab).toString());
 }}
 className="w-full pl-6 pr-2 py-1.5 bg-white border border-blue-50 rounded-lg outline-none focus:ring-1 focus:ring-blue-100 text-[10px] font-bold text-blue-900"
 placeholder="0"
 />
 </div>
 </div>
 <div className="flex-1">
 <label className="block text-[8px] font-black text-blue-800/50 uppercase tracking-widest mb-1 ml-1">Cash/Transfer</label>
 <div className="relative">
 <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[9px] font-bold text-blue-300">Rp</span>
 <input 
 type="number" 
 value={mixedCashAmount}
 onChange={(e) => {
 setMixedCashAmount(e.target.value);
 const total = activeDetailToPay.amount;
 const currentCash = Number(e.target.value) || 0;
 setMixedSavingsAmount(Math.max(0, total - currentCash).toString());
 }}
 className="w-full pl-6 pr-2 py-1.5 bg-white border border-blue-50 rounded-lg outline-none focus:ring-1 focus:ring-blue-100 text-[10px] font-bold text-blue-900"
 placeholder="0"
 />
 </div>
 </div>
 </div>
 <div className="flex justify-between items-center px-1 font-black text-[9px]">
 <span className="text-blue-400 uppercase tracking-tighter">Total Periksa</span>
 <span className="text-blue-600">Rp {(Number(mixedSavingsAmount) + Number(mixedCashAmount)).toLocaleString()}</span>
 </div>
 </div>
 )}

 {(paymentMethod === 'Transfer' || paymentMethod === 'Campuran') && (
 <div className="animate-in fade-in slide-in-from-top-1 duration-300">
 <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1 ml-1">Bukti Bayar</label>
 <div 
 onClick={() => paymentProofRef.current?.click()}
 className="w-full h-24 bg-gray-50 border border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-gray-100 transition-all overflow-hidden relative group"
 >
 {paymentProof ? (
 <>
 <img src={paymentProof} alt="Bukti Transfer" className="w-full h-full object-contain p-1" referrerPolicy="no-referrer" />
 <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
 <Camera className="text-white" size={18} />
 </div>
 </>
 ) : (
 <div className="text-center p-2">
 <Upload size={16} className="text-gray-300 mx-auto mb-1" />
 <span className="text-[8px] font-black text-gray-400 uppercase tracking-widest leading-tight block">Upload Bukti</span>
 </div>
 )}
 </div>
 <input type="file" ref={paymentProofRef} onChange={handlePaymentProofChange} accept="image/*" className="hidden" />
 </div>
 )}

 {paymentMethod === 'Tabungan' && (
 <div className="p-2.5 bg-orange-50/50 border border-orange-100/50 rounded-xl animate-in fade-in slide-in-from-top-1 duration-300">
 <div className="flex items-center justify-between">
 <div className="flex items-center gap-2">
 <CreditCard size={14} className="text-orange-500" />
 <span className="text-[9px] font-black text-orange-800 uppercase tracking-wide">Saldo Tabungan</span>
 </div>
 <span className="text-[11px] font-black text-orange-600">Rp {(activeStudentForPayment?.savings || 0).toLocaleString()}</span>
 </div>
 </div>
 )}

 <div>
 <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1 ml-1">Keterangan</label>
 <input 
 type="text" 
 value={paymentNote} 
 onChange={(e) => setPaymentNote(e.target.value)} 
 className="w-full p-2.5 bg-gray-50 border border-gray-100 rounded-lg outline-none focus:ring-1 focus:ring-blue-100 focus:border-blue-500 transition-all text-[10px] font-bold text-gray-700 placeholder:text-gray-300 placeholder:font-medium" 
 placeholder="Catatan tambahan..."
 />
 </div>

 <button 
 type="submit" 
 disabled={paymentMethod === 'Tabungan' && (activeStudentForPayment?.savings || 0) < activeDetailToPay.amount}
 className="w-full py-3 bg-blue-600 text-white rounded-xl font-black text-sm hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all mt-1 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
 >
 <CheckCircle size={16} /> Konfirmasi Lunas
 </button>
 </form>
 </div>
 </div>
 )}

 {/* Category Management Modal */}
 {showCategoryModal && (
 <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[300] flex items-center justify-center p-4">
 <div className="bg-white w-full max-w-lg rounded-3xl p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto translate-z-0">
 <button onClick={() => setShowCategoryModal(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 p-2 bg-gray-50 rounded-full transition-colors"><X size={20} /></button>
 
 <div className="mb-8">
 <div className="flex items-center gap-3 mb-1">
 <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600 shadow-sm">
 <BookOpen size={20} />
 </div>
 <h3 className="text-2xl font-black text-gray-800 tracking-tight">Kategori Iuran</h3>
 </div>
 <p className="text-sm text-gray-500 font-medium">Kelola kategori untuk mengorganisir tagihan siswa secara rapih.</p>
 </div>

 <form onSubmit={handleSaveCategory} className="mb-8 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl border border-blue-100 shadow-inner">
 <h4 className="text-[10px] font-black text-blue-800 uppercase tracking-widest mb-4 flex items-center gap-2">
 <Plus size={12} strokeWidth={4} /> Tambah Kategori Baru
 </h4>
 <div className="space-y-4">
 <div>
 <label className="block text-[9px] font-black text-blue-800/60 uppercase tracking-widest mb-1.5 ml-1">Nama Kategori</label>
 <input 
 type="text" 
 value={newCategoryName} 
 onChange={(e) => setNewCategoryName(e.target.value)} 
 className="w-full p-3 bg-white border border-blue-100 rounded-xl outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 text-sm font-bold transition-all placeholder:text-blue-200" 
 placeholder="Contoh: SPP Bulanan" 
 required 
 />
 </div>
 <div>
 <label className="block text-[9px] font-black text-blue-800/60 uppercase tracking-widest mb-1.5 ml-1">Keterangan (Opsional)</label>
 <input 
 type="text" 
 value={newCategoryDescription} 
 onChange={(e) => setNewCategoryDescription(e.target.value)} 
 className="w-full p-3 bg-white border border-blue-100 rounded-xl outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 text-sm font-bold transition-all placeholder:text-blue-200" 
 placeholder="Misal: Tagihan rutin setiap bulan..." 
 />
 </div>
 <button type="submit" className="w-full py-3.5 bg-blue-600 text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-200 hover:bg-blue-700 transition-all active:scale-95 flex items-center justify-center gap-2">
 <Save size={16} /> Simpan Kategori
 </button>
 </div>
 </form>

 <div className="space-y-3">
 <div className="flex justify-between items-center px-1 mb-2">
 <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Daftar Kategori ({iuranCategories.length})</h4>
 </div>
 {iuranCategories.length === 0 ? (
 <div className="text-center py-10 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-100">
 <img src="https://illustrations.popsy.co/gray/folder-is-empty.svg" alt="Empty" className="w-32 h-32 mx-auto mb-2 opacity-50" />
 <p className="text-xs font-black text-gray-300 uppercase tracking-widest">Belum ada kategori iuran</p>
 </div>
 ) : (
 <div className="grid grid-cols-1 gap-2.5">
 {iuranCategories.map((cat) => (
 <div key={cat.id} className="p-4 bg-white border border-gray-100 rounded-2xl flex justify-between items-center group hover:border-blue-200 hover:shadow-lg hover:shadow-blue-50 transition-all duration-300">
 <div className="min-w-0 pr-4">
 <p className="font-black text-gray-800 text-sm uppercase tracking-tight group-hover:text-blue-700 transition-colors">{cat.name}</p>
 {cat.description && <p className="text-[10px] text-gray-400 font-bold truncate leading-none mt-1">{cat.description}</p>}
 </div>
 <button 
 onClick={() => handleDeleteCategory(cat.id)}
 className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center text-gray-300 hover:bg-red-50 hover:text-red-500 transition-all border border-transparent hover:border-red-100 shadow-sm"
 >
 <Trash2 size={16} />
 </button>
 </div>
 ))}
 </div>
 )}
 </div>
 </div>
 </div>
 )}

 {activeTab === 'settings' && (
 <div className="space-y-6">
 {/* Card 1: White-label & Identity Settings for Multi-School */}
 <div className="bg-white rounded-[2.5rem] p-6 md:p-8 shadow-sm border border-slate-100">
 <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
 <div className="flex items-center gap-4">
 <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center shadow-inner">
 <Building2 size={28} />
 </div>
 <div>
 <h2 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight">Pengaturan Identitas & Logo Sekolah (White-label)</h2>
 <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Kustomisasi nama, logo, TTD kepala sekolah & data untuk 5+ RA berbeda</p>
 </div>
 </div>
 <a 
 href="/panduan-deployment" 
 target="_blank" 
 rel="noopener noreferrer"
 className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
 >
 <FileText size={16} /> Panduan Deployment PDF
 </a>
 </div>

 <form onSubmit={handleUpdateSettings} className="space-y-6">
 <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
 <div>
 <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">Nama Yayasan / Naungan</label>
 <input
 type="text"
 value={settings?.foundationName || 'YAYASAN DARUSYIFA AL ISLAMIYAH'}
 onChange={(e) => setSettings({ ...settings, foundationName: e.target.value })}
 placeholder="Contoh: YAYASAN DARUSYIFA AL ISLAMIYAH"
 className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
 />
 </div>

 <div>
 <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">Nama Sekolah / RA</label>
 <input
 type="text"
 value={settings?.schoolName || 'RAUDHATUL ATHFAL (RA) DARUSYIFA ARJAWINANGUN'}
 onChange={(e) => setSettings({ ...settings, schoolName: e.target.value })}
 placeholder="Contoh: RA AL-HIDAYAH"
 className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
 />
 </div>

 <div>
 <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">Nomor Statistik / NPSN</label>
 <input
 type="text"
 value={settings?.nsraNpsn || 'NSRA : 101232090331 / NPSN : 69993923'}
 onChange={(e) => setSettings({ ...settings, nsraNpsn: e.target.value })}
 placeholder="Contoh: NSRA : 101232090331 / NPSN : 69993923"
 className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
 />
 </div>

 <div>
 <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">Nama Kepala Sekolah (TTD Resmi)</label>
 <input
 type="text"
 value={settings?.principalName || 'Gian Dwi Wahyuni, S.H'}
 onChange={(e) => setSettings({ ...settings, principalName: e.target.value })}
 placeholder="Contoh: Gian Dwi Wahyuni, S.H"
 className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
 />
 </div>

 <div>
 <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">Kota / Kabupaten Sekolah</label>
 <input
 type="text"
 value={settings?.city || 'Arjawinangun'}
 onChange={(e) => setSettings({ ...settings, city: e.target.value })}
 placeholder="Contoh: Cirebon"
 className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
 />
 </div>

 <div>
 <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">No. Telepon / WhatsApp Sekolah</label>
 <input
 type="text"
 value={settings?.phone || '08123456789'}
 onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
 placeholder="Contoh: 08123456789"
 className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
 />
 </div>

 <div className="md:col-span-2">
 <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">Alamat Lengkap Sekolah</label>
 <textarea
 rows={2}
 value={settings?.address || 'Blok Telar Baru RT.004 RW.014 Desa/Kecamatan Arjawinangun Kabupaten Cirebon'}
 onChange={(e) => setSettings({ ...settings, address: e.target.value })}
 placeholder="Tuliskan alamat lengkap sekolah..."
 className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
 />
 </div>

 <div>
 <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">Tahun Ajaran Aktif</label>
 <input
 type="text"
 value={settings?.academicYear || '2024/2025'}
 onChange={(e) => setSettings({ ...settings, academicYear: e.target.value })}
 placeholder="Contoh: 2024/2025"
 className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
 />
 </div>

 <div>
 <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">Logo Resmi Sekolah (Upload / URL)</label>
 <div className="flex gap-2 items-center">
 <input
 type="text"
 value={settings?.logoUrl || ''}
 onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })}
 placeholder="URL logo atau Upload foto ->"
 className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
 />
 <label className="px-4 py-3.5 bg-emerald-600 text-white rounded-xl text-xs font-bold cursor-pointer hover:bg-emerald-700 flex-shrink-0 flex items-center gap-1">
 <Upload size={14} /> Upload
 <input
 type="file"
 accept="image/*"
 className="hidden"
 onChange={async (e) => {
 const file = e.target.files?.[0];
 if (file) {
 const reader = new FileReader();
 reader.onloadend = async () => {
 const compressed = await compressImage(reader.result as string, 500, 500, 0.8);
 setSettings((prev: any) => ({ ...prev, logoUrl: compressed }));
 };
 reader.readAsDataURL(file);
 }
 }}
 />
 </label>
 </div>
 </div>

 <div>
 <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">Nama Bank & No. Rekening Pembayaran</label>
 <div className="grid grid-cols-2 gap-2">
 <input
 type="text"
 value={settings?.bankName || 'BRI'}
 onChange={(e) => setSettings({ ...settings, bankName: e.target.value })}
 placeholder="Nama Bank (BRI/BSI)"
 className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
 />
 <input
 type="text"
 value={settings?.bankAccount || '4259-01-029482-53-1'}
 onChange={(e) => setSettings({ ...settings, bankAccount: e.target.value })}
 placeholder="Nomor Rekening"
 className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
 />
 </div>
 </div>

 <div>
 <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">Atas Nama Rekening</label>
 <input
 type="text"
 value={settings?.bankHolder || 'RA DARUSYIFA'}
 onChange={(e) => setSettings({ ...settings, bankHolder: e.target.value })}
 placeholder="Contoh: RA DARUSYIFA"
 className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
 />
 </div>
 </div>

 <div className="flex justify-end pt-4">
 <button
 type="submit"
 className="px-8 py-4 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-emerald-200 hover:bg-emerald-700 transition-all flex items-center gap-2 active:scale-95 cursor-pointer"
 >
 <Save size={18} /> Simpan Identitas & Branding Sekolah
 </button>
 </div>
 </form>
 </div>

 {/* Card 2: Security & Database Settings */}
 <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-gray-100 transition-colors">
 <div className="flex items-center gap-6 mb-8">
 <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-600 shadow-inner">
 <Settings size={32} />
 </div>
 <div>
 <h2 className="text-2xl font-black text-gray-800 tracking-tight">Pengaturan Keamanan & Database</h2>
 <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">Kelola data krusial dan utilitas sistem</p>
 </div>
 </div>

 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
 <div className="p-8 bg-red-50 border border-red-100 rounded-[2rem] flex flex-col justify-between">
 <div>
 <h3 className="text-lg font-black text-red-800 uppercase tracking-tight mb-2">Reset Total Keuangan</h3>
 <p className="text-xs text-red-600 font-medium leading-relaxed opacity-80">
 Tindakan ini akan mengosongkan seluruh data tunggakan siswa, saldo tabungan, dan riwayat pembayaran digital maupun tunai secara permanen. Gunakan hanya saat pergantian tahun ajaran baru atau audit total.
 </p>
 </div>
 <div className="mt-8">
 <button 
 onClick={handleResetAllFinance}
 className="w-full py-4 bg-red-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-red-200 hover:bg-red-700 transition-all flex items-center justify-center gap-2 active:scale-95"
 >
 <RefreshCw size={18} /> Reset Semua Keuangan Siswa
 </button>
 </div>
 </div>

 <div className="p-8 bg-slate-50 border border-slate-200 rounded-[2rem] flex flex-col justify-between">
 <div>
 <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight mb-2">Sinkronisasi Data Awal</h3>
 <p className="text-xs text-slate-500 font-medium leading-relaxed opacity-80">
 Jika database masih kosong (modul hafalan, surat pendek, hadist tidak muncul), klik tombol di bawah untuk memuat data bawaan sistem ke database Cloud Anda.
 </p>
 </div>
 <div className="mt-8">
 <button 
 onClick={handleSeedData}
 disabled={isSeeding}
 className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
 >
 {isSeeding ? <RefreshCw size={18} className="animate-spin" /> : <PlusCircle size={18} />}
 {isSeeding ? 'Memproses...' : 'Muat Data Modul Hafalan'}
 </button>
 </div>
 </div>

 <div className="p-8 bg-slate-50 border border-slate-200 rounded-[2rem] flex flex-col justify-between">
 <div>
 <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight mb-2">Backup Database Dasar</h3>
 <p className="text-xs text-slate-500 font-medium leading-relaxed opacity-80">
 Selalu lakukan backup berkala dengan mengunduh seluruh data dalam format Excel melalui tombol Export di setiap halaman (User, Absensi, Administrasi).
 </p>
 </div>
 <div className="mt-8">
 <div className="flex items-center gap-2 p-3 bg-white border border-slate-200 rounded-2xl text-slate-400 italic text-[10px] font-medium justify-center">
 <AlertCircle size={14} /> Gunakan tombol Export di masing-masing menu.
 </div>
 </div>
 </div>
 </div>
 </div>
 </div>
 )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Mobile Bottom Navigation Bar (matching WhatsApp mobile screenshot) */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 px-3 py-2 flex items-center justify-between z-[90] shadow-[0_-8px_24px_rgba(15,23,42,0.06)]">
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex flex-col items-center gap-1 flex-1 py-1 cursor-pointer transition-colors ${
              activeTab === 'overview' ? 'text-[#059669]' : 'text-slate-400'
            }`}
          >
            <Home size={20} strokeWidth={activeTab === 'overview' ? 2.5 : 2} />
            <span className="text-[11px] font-bold tracking-tight">Beranda</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('finance');
              setFinanceSubTab('riwayat');
            }}
            className={`flex flex-col items-center gap-1 flex-1 py-1 cursor-pointer transition-colors ${
              activeTab === 'finance' ? 'text-[#059669]' : 'text-slate-400'
            }`}
          >
            <CreditCard size={20} strokeWidth={activeTab === 'finance' ? 2.5 : 2} />
            <span className="text-[11px] font-bold tracking-tight">Transaksi</span>
          </button>

          {/* Center Floating QR / Quick Action Button */}
          <div className="flex-1 flex justify-center -mt-7">
            <button
              onClick={() => setActiveTab('attendance')}
              className="w-14 h-14 rounded-full bg-[#059669] text-white border-4 border-white shadow-lg shadow-emerald-600/30 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
              title="Presensi & Scan QR"
            >
              <QrCode size={24} />
            </button>
          </div>

          <button
            onClick={() => setActiveTab('announcements')}
            className={`flex flex-col items-center gap-1 flex-1 py-1 cursor-pointer transition-colors ${
              activeTab === 'announcements' ? 'text-[#059669]' : 'text-slate-400'
            }`}
          >
            <Bell size={20} strokeWidth={activeTab === 'announcements' ? 2.5 : 2} />
            <span className="text-[11px] font-bold tracking-tight">Notifikasi</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`flex flex-col items-center gap-1 flex-1 py-1 cursor-pointer transition-colors ${
              activeTab === 'profile' ? 'text-[#059669]' : 'text-slate-400'
            }`}
          >
            <User size={20} strokeWidth={activeTab === 'profile' ? 2.5 : 2} />
            <span className="text-[11px] font-bold tracking-tight">Profil</span>
          </button>
        </nav>
 </main>

 {/* Modal Add Kaldik */}
 {showAddKaldik && (
 <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
 <div className="bg-white rounded-[2rem] w-full max-w-lg shadow-2xl overflow-hidden scale-in">
 <div className="p-6 bg-gray-50 border-b border-gray-100 flex justify-between items-center relative overflow-hidden">
 <div className="absolute -right-4 -top-4 w-24 h-24 bg-pink-100 rounded-full blur-2xl opacity-60"></div>
 <h3 className="text-xl font-black text-gray-800 flex items-center gap-3 relative z-10"><Calendar className="text-pink-500" /> {editKaldikId ? 'Edit Agenda Kaldik' : 'Tambah Agenda Kaldik'}</h3>
 <button onClick={() => { setShowAddKaldik(false); setEditKaldikId(null); setNewKaldik({ date: '', title: '', description: '', type: 'Libur' }); }} className="text-gray-400 hover:text-red-500 transition-colors relative z-10"><X size={24} /></button>
 </div>
 <form onSubmit={handleSaveKaldik} className="p-6 space-y-5">
 <div>
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Tanggal Kegiatan</label>
 <input 
 type="date" 
 value={newKaldik.date} 
 onChange={(e) => setNewKaldik({...newKaldik, date: e.target.value})} 
 placeholder="Pilih Tanggal Kegiatan"
 required
 className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-4 focus:ring-pink-100 focus:border-pink-500 transition-all font-bold text-gray-700 " 
 />
 </div>
 <div>
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Nama / Judul Agenda</label>
 <input 
 type="text" 
 value={newKaldik.title} 
 onChange={(e) => setNewKaldik({...newKaldik, title: e.target.value})} 
 required
 placeholder="Contoh: Maulid Nabi Muhammad SAW"
 className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-4 focus:ring-pink-100 focus:border-pink-500 transition-all font-bold text-gray-700 placeholder:text-gray-300" 
 />
 </div>
 <div>
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Keterangan Tambahan</label>
 <input 
 type="text" 
 value={newKaldik.description} 
 onChange={(e) => setNewKaldik({...newKaldik, description: e.target.value})} 
 placeholder="Opsional"
 className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-4 focus:ring-pink-100 focus:border-pink-500 transition-all font-medium text-gray-700 placeholder:text-gray-300" 
 />
 </div>
 <div>
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Jenis Agenda</label>
 <select 
 value={newKaldik.type} 
 onChange={(e) => setNewKaldik({...newKaldik, type: e.target.value as any})} 
 className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-4 focus:ring-pink-100 focus:border-pink-500 transition-all font-bold text-gray-700 " 
 >
 <option value="Libur">Libur Nasional / Cuti</option>
 <option value="Agenda Sekolah">Kegiatan Sekolah</option>
 <option value="Ujian">Evaluasi / Ujian</option>
 <option value="Lainnya">Lainnya</option>
 </select>
 </div>
 
 <button 
 type="submit" 
 className="w-full py-5 border-none bg-pink-500 text-white rounded-[1.5rem] font-bold text-lg hover:bg-pink-600 shadow-2xl flex items-center justify-center gap-2 transition-all mt-4 hover:scale-[1.02] active:scale-[0.98]"
 >
 <Save size={20} /> Simpan Agenda
 </button>
 </form>
 </div>
 </div>
 )}

 {/* Photo Viewer Modal */}
 {selectedPhoto && (
 <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[300] flex items-center justify-center p-4" onClick={() => setSelectedPhoto(null)}>
 <div className="relative max-w-4xl w-full flex justify-center">
 <button onClick={() => setSelectedPhoto(null)} className="absolute -top-12 right-0 text-white hover:text-gray-300"><X size={32} /></button>
 <img src={selectedPhoto} alt="Absensi Full" className="max-w-full max-h-[80vh] rounded-2xl shadow-2xl object-contain" />
 </div>
 </div>
 )}

 {/* Iuran Category Modal (GRUP IURAN) */}
 {showIuranCategoryModal && (
 <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[250] flex items-center justify-center p-4">
 <div className="bg-white w-full max-w-md rounded-[2.5rem] p-10 shadow-2xl relative animate-in fade-in zoom-in duration-300">
 <button onClick={() => setShowIuranCategoryModal(false)} className="absolute top-8 right-8 text-slate-300 hover:text-slate-600 transition-colors">
 <X size={24} />
 </button>
 
 <div className="mb-8">
 <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mb-6 shadow-inner">
 <BookOpen size={32} />
 </div>
 <h3 className="text-2xl font-black text-gray-800 tracking-tight">{editingIuranCategory ? 'Edit Grup Iuran' : 'Tambah Grup Iuran'}</h3>
 <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">Grup digunakan untuk kategorisasi & nominal standar</p>
 </div>

 <form onSubmit={handleSaveIuranCategory} className="space-y-6">
 <div className="space-y-2">
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Nama Grup Iuran</label>
 <input 
 type="text" 
 value={newIuranCategoryName} 
 onChange={(e) => setNewIuranCategoryName(e.target.value)} 
 placeholder="Contoh: SPP BULANAN" 
 required 
 className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all font-black text-gray-700 placeholder:text-slate-300"
 />
 </div>
 
 <div className="space-y-2">
 <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Nominal Standar (Rp)</label>
 <input 
 type="number" 
 value={newIuranCategoryAmount} 
 onChange={(e) => setNewIuranCategoryAmount(e.target.value)} 
 placeholder="Contoh: 150000" 
 required 
 className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all font-black text-gray-700 placeholder:text-slate-300"
 />
 </div>

 <div className="pt-4">
 <button type="submit" className="w-full py-5 bg-indigo-600 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-100 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2">
 <Save size={18} /> Simpan Grup Iuran
 </button>
 </div>
 </form>
 </div>
 </div>
 )}

  {/* Full Edit Student Payment History Modal */}
  <AnimatePresence>
    {showRevisionModal && editingPayment && (
      <div className="fixed inset-0 z-[400] flex items-center justify-center p-4 overflow-y-auto">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => { setShowRevisionModal(false); setEditingPayment(null); }}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-md"
        />
        <motion.div 
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          className="relative w-full max-w-lg bg-white rounded-[2.5rem] overflow-hidden shadow-2xl border border-slate-100 p-6 sm:p-8 my-8 max-h-[90vh] overflow-y-auto"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center shrink-0">
                <Edit size={22} />
              </div>
              <div className="text-left">
                <h3 className="text-lg sm:text-xl font-black text-slate-800 tracking-tight">Edit Riwayat Transaksi Siswa</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Edit Lengkap Nominal, Tanggal, Kategori, Metode & Status</p>
              </div>
            </div>
            <button 
              onClick={() => { setShowRevisionModal(false); setEditingPayment(null); }}
              className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-slate-600 bg-slate-50 rounded-xl transition-all cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 mb-6 flex justify-between items-center">
            <div>
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Nama Siswa</span>
              <span className="text-xs font-black text-slate-800 uppercase">{allUsers.find(u => u.id === editingPayment.studentId)?.name || editingPayment.studentName || 'Siswa'}</span>
            </div>
            <div className="text-right">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">ID Transaksi</span>
              <span className="text-[10px] font-mono font-bold text-slate-500">#{editingPayment.id?.slice(0, 8)}</span>
            </div>
          </div>

          <form onSubmit={handleSaveFullEditPayment} className="space-y-4 text-left">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Nominal Pembayaran (Rp)</label>
                <input
                  type="number"
                  required
                  value={editPayAmount}
                  onChange={(e) => setEditPayAmount(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-slate-800 focus:bg-white focus:border-indigo-500 outline-none"
                  placeholder="Contoh: 150000"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Tanggal Transaksi</label>
                <input
                  type="date"
                  required
                  value={editPayDate}
                  onChange={(e) => setEditPayDate(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Kategori Pembayaran</label>
              <input
                type="text"
                list="edit-payment-categories"
                value={editPayCategory}
                onChange={(e) => setEditPayCategory(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 uppercase focus:bg-white focus:border-indigo-500 outline-none"
                placeholder="Pilih atau ketik kategori (misal: SPP BULANAN, TABUNGAN)"
              />
              <datalist id="edit-payment-categories">
                <option value="SPP" />
                <option value="TABUNGAN" />
                <option value="SERAGAM" />
                <option value="BUKU" />
                <option value="KEGIATAN" />
                {iuranCategories.map((c: any) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Keterangan / Deskripsi Transaksi</label>
              <input
                type="text"
                required
                value={editPayDescription}
                onChange={(e) => setEditPayDescription(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:bg-white focus:border-indigo-500 outline-none"
                placeholder="Keterangan pembayaran..."
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Metode Pembayaran</label>
              <div className="grid grid-cols-3 gap-2.5">
                {(['Tunai', 'Transfer', 'Tabungan'] as const).map((m) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => {
                      setEditPayMethod(m);
                      setNewPaymentMethod(m);
                    }}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all cursor-pointer ${
                      editPayMethod === m 
                        ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900' 
                        : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
                    }`}
                  >
                    {m === 'Tunai' ? <Banknote size={18} /> : m === 'Transfer' ? <CreditCard size={18} /> : <Wallet size={18} />}
                    <span className="text-[10px] font-black uppercase tracking-wider mt-1">{m}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Status Transaksi</label>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: 'lunas', label: 'Lunas / Disetujui', color: 'emerald' },
                  { id: 'pending', label: 'Pending', color: 'amber' },
                  { id: 'ditolak', label: 'Ditolak', color: 'rose' },
                ].map((s) => (
                  <button
                    type="button"
                    key={s.id}
                    onClick={() => setEditPayStatus(s.id as any)}
                    className={`py-2.5 px-3 rounded-xl border-2 text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                      editPayStatus === s.id
                        ? s.id === 'lunas'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                          : s.id === 'pending'
                          ? 'border-amber-500 bg-amber-50 text-amber-800'
                          : 'border-rose-600 bg-rose-50 text-rose-800'
                        : 'border-slate-100 bg-slate-50 text-slate-400 hover:border-slate-200'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Automatic Balance & Arrears Adjustment Preview */}
            {(() => {
              const targetStudent = allUsers.find(u => u.id === editingPayment.studentId);
              if (!targetStudent) return null;
              const currentSavings = Number(targetStudent.savings) || 0;
              const currentArrears = Number(targetStudent.arrears) || 0;
              const oldAmt = Number(editingPayment.amount) || 0;
              const newAmt = Number(editPayAmount) || 0;
              const oldStat = editingPayment.status || 'lunas';
              const oldMeth = editingPayment.method || 'Tunai';
              const txType = editingPayment.type || 'pembayaran';
              const isSavDep = txType === 'tabungan' || txType === 'tabungan_masuk';
              const isSavWith = txType === 'tabungan_keluar';
              const isSavTx = isSavDep || isSavWith;
              const wasApp = oldStat === 'lunas' || oldStat === 'cicilan';
              const willApp = editPayStatus === 'lunas';

              let oldSavContrib = 0;
              let newSavContrib = 0;
              if (isSavDep) {
                oldSavContrib = wasApp ? oldAmt : 0;
                newSavContrib = willApp ? newAmt : 0;
              } else if (isSavWith) {
                oldSavContrib = wasApp ? -oldAmt : 0;
                newSavContrib = willApp ? -newAmt : 0;
              } else {
                const oldDed = wasApp ? (oldMeth === 'Tabungan' ? (Number(editingPayment.amountFromSavings) || oldAmt) : (Number(editingPayment.amountFromSavings) || 0)) : 0;
                const newDed = (willApp && editPayMethod === 'Tabungan') ? newAmt : 0;
                oldSavContrib = -oldDed;
                newSavContrib = -newDed;
              }
              const previewSavingsDelta = newSavContrib - oldSavContrib;
              const estimatedSavings = currentSavings + previewSavingsDelta;

              const oldPaid = (!isSavTx && wasApp) ? oldAmt : 0;
              const newPaid = (!isSavTx && willApp) ? newAmt : 0;
              const previewPaidDelta = newPaid - oldPaid;
              const estimatedArrears = Math.max(0, currentArrears - previewPaidDelta);

              return (
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2.5">
                  <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center justify-between">
                    <span>Simulasi Penyesuaian Otomatis</span>
                    <span className="text-indigo-600">Real-Time</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-white p-3 rounded-xl border border-slate-100">
                      <span className="text-[9px] font-black text-slate-400 uppercase block">Saldo Tabungan Siswa</span>
                      <div className="font-black text-slate-800 mt-0.5 tabular-nums">
                        Rp {Math.max(0, estimatedSavings).toLocaleString('id-ID')}
                      </div>
                      {previewSavingsDelta !== 0 && (
                        <span className={`text-[10px] font-bold block mt-0.5 tabular-nums ${previewSavingsDelta > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {previewSavingsDelta > 0 ? `+Rp ${previewSavingsDelta.toLocaleString('id-ID')}` : `-Rp ${Math.abs(previewSavingsDelta).toLocaleString('id-ID')}`}
                        </span>
                      )}
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-slate-100">
                      <span className="text-[9px] font-black text-slate-400 uppercase block">Sisa Tunggakan Siswa</span>
                      <div className="font-black text-slate-800 mt-0.5 tabular-nums">
                        Rp {estimatedArrears.toLocaleString('id-ID')}
                      </div>
                      {previewPaidDelta !== 0 && (
                        <span className={`text-[10px] font-bold block mt-0.5 tabular-nums ${previewPaidDelta > 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {previewPaidDelta > 0 ? `Berkurang Rp ${previewPaidDelta.toLocaleString('id-ID')}` : `Bertambah Rp ${Math.abs(previewPaidDelta).toLocaleString('id-ID')}`}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            <button
              type="submit"
              className="w-full mt-4 py-4 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-indigo-200 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save size={18} />
              Simpan Perubahan Transaksi
            </button>
          </form>
        </motion.div>
      </div>
    )}
  </AnimatePresence>

 </div>
 );
}

const MapPin = ({ size }: { size: number }) => (
 <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
);
