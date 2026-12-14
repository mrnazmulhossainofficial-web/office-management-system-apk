import { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  ArrowLeftRight,
  HardDriveDownload,
  Settings,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Eye,
  Edit3,
  Printer,
  User,
  RotateCcw,
} from 'lucide-react';
import type {
  AuthStatusResponse,
  PersonnelRecord,
  PrintMode,
  SessionInfo,
  UiLang,
} from './types/hris.ts';
import {
  BLOOD_GROUPS,
  calculateDateDuration,
  formatDurationBn,
  formatDurationEn,
  toBanglaDigits,
} from './utils/calculations.ts';
import { t } from './utils/i18n.ts';
import AuthLockScreen from './components/AuthLockScreen.tsx';
import BiodataForm from './components/BiodataForm.tsx';
import ProfileSplitView from './components/ProfileSplitView.tsx';
import PrintBiodataSheet from './components/PrintBiodataSheet.tsx';
import BackupAndDrivePanel from './components/BackupAndDrivePanel.tsx';
import PostingLogView from './components/PostingLogView.tsx';
import SystemSettingsView from './components/SystemSettingsView.tsx';

type NavTab = 'dashboard' | 'directory' | 'add' | 'postings' | 'backups' | 'settings';

export default function App() {
  const [lang, setLang] = useState<UiLang>('en');
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [personnel, setPersonnel] = useState<PersonnelRecord[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [savingRecord, setSavingRecord] = useState(false);
  const [bannerError, setBannerError] = useState('');

  // Active sub-views
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [editingRecord, setEditingRecord] = useState<PersonnelRecord | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRank, setFilterRank] = useState('');
  const [filterUnit, setFilterUnit] = useState('');
  const [filterBlood, setFilterBlood] = useState('');
  const [filterDistrict, setFilterDistrict] = useState('');
  const [filterDuration, setFilterDuration] = useState<'all' | 'under5' | '5to15' | 'over15'>('all');

  // Print target
  const [printJob, setPrintJob] = useState<{
    record: PersonnelRecord;
    mode: PrintMode | 'combined';
  } | null>(null);

  const loadAuthStatus = async () => {
    try {
      const res = await fetch('/api/auth/status');
      if (res.ok) {
        const data = (await res.json()) as AuthStatusResponse;
        setAuthStatus(data);
      }
    } catch {
      setBannerError('Unable to connect to local HRIS server.');
    }
  };

  useEffect(() => {
    loadAuthStatus();
  }, []);

  const fetchPersonnel = async (token: string) => {
    setLoadingRecords(true);
    setBannerError('');
    try {
      const res = await fetch('/api/personnel', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setSession(null);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setBannerError(data.error || 'Failed to load personnel records.');
        return;
      }
      setPersonnel(data.personnel || []);
    } catch {
      setBannerError('Network error while reading local vault.');
    } finally {
      setLoadingRecords(false);
    }
  };

  const handleAuthenticated = async (nextSession: SessionInfo) => {
    setSession(nextSession);
    await loadAuthStatus();
    await fetchPersonnel(nextSession.token);
  };

  const handleLockTerminal = async () => {
    if (session) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.token}` },
      }).catch(() => {});
    }
    setSession(null);
    setPersonnel([]);
    setSelectedRecordId(null);
    setEditingRecord(null);
    await loadAuthStatus();
  };

  const triggerPrint = (record: PersonnelRecord, mode: PrintMode | 'combined') => {
    setPrintJob({ record, mode });
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
      }, 120);
    });
  };

  const handleSaveRecord = async (record: PersonnelRecord, asDraft: boolean) => {
    if (!session) return;
    setSavingRecord(true);
    setBannerError('');
    try {
      const isEdit = Boolean(editingRecord && editingRecord.id);
      const url = isEdit ? `/api/personnel/${editingRecord!.id}` : '/api/personnel';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ ...record, status: asDraft ? 'draft' : 'active' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBannerError(data.error || 'Unable to save dossier.');
        return;
      }

      await fetchPersonnel(session.token);
      setEditingRecord(null);
      setSelectedRecordId(data.personnel.id);
      setActiveTab('directory');
    } finally {
      setSavingRecord(false);
    }
  };

  const handleDeleteRecord = async (id: string) => {
    if (!session) return;
    const res = await fetch(`/api/personnel/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${session.token}` },
    });
    if (res.ok) {
      setSelectedRecordId(null);
      await fetchPersonnel(session.token);
    }
  };

  const handleRecordPosting = async (
    id: string,
    payload: {
      unitNameEn: string;
      unitNameBn: string;
      fromDate: string;
      isAttachment: boolean;
      remarksEn: string;
    },
  ) => {
    if (!session) return;
    const res = await fetch(`/api/personnel/${id}/postings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await fetchPersonnel(session.token);
    }
  };

  // Derived filter options
  const uniqueRanks = useMemo(
    () => Array.from(new Set(personnel.map((p) => p.rankEn).filter(Boolean))).sort(),
    [personnel],
  );
  const uniqueUnits = useMemo(
    () => Array.from(new Set(personnel.map((p) => p.currentUnitEn).filter(Boolean))).sort(),
    [personnel],
  );
  const uniqueDistricts = useMemo(
    () => Array.from(new Set(personnel.map((p) => p.permDistrictEn).filter(Boolean))).sort(),
    [personnel],
  );

  // Filtered directory list
  const filteredPersonnel = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return personnel.filter((p) => {
      if (q) {
        const hay = [
          p.regNo,
          p.fullNameEn,
          p.fullNameBn,
          p.nidNo,
          p.cellPhone,
          p.rankEn,
          p.rankBn,
          p.currentUnitEn,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filterRank && p.rankEn !== filterRank) return false;
      if (filterUnit && p.currentUnitEn !== filterUnit) return false;
      if (filterBlood && p.bloodGroup !== filterBlood) return false;
      if (filterDistrict && p.permDistrictEn !== filterDistrict) return false;
      if (filterDuration !== 'all') {
        const years = calculateDateDuration(p.enrollmentDate).years;
        if (filterDuration === 'under5' && years >= 5) return false;
        if (filterDuration === '5to15' && (years < 5 || years > 15)) return false;
        if (filterDuration === 'over15' && years <= 15) return false;
      }
      return true;
    });
  }, [
    personnel,
    searchQuery,
    filterRank,
    filterUnit,
    filterBlood,
    filterDistrict,
    filterDuration,
  ]);

  // KPI metrics
  const kpis = useMemo(() => {
    const activeCount = personnel.filter((p) => p.status === 'active').length;
    const unitsCount = new Set(personnel.map((p) => p.currentUnitEn).filter(Boolean)).size;
    const attachmentsCount = personnel.filter((p) =>
      p.servicePostings.some((sp) => sp.isCurrent && sp.isAttachment),
    ).length;
    const pendingCount = personnel.filter((p) => p.status !== 'active').length;
    return { activeCount, unitsCount, attachmentsCount, pendingCount };
  }, [personnel]);

  const selectedRecord = useMemo(
    () => personnel.find((p) => p.id === selectedRecordId) ?? null,
    [personnel, selectedRecordId],
  );

  if (!authStatus) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-xs text-slate-500">
        Initializing secure workspace...
      </div>
    );
  }

  if (!session) {
    return (
      <AuthLockScreen
        status={authStatus}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'bn' : 'en'))}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const canCreateOrEdit = session.operator.role === 'admin' || session.operator.role === 'operator';

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: typeof LayoutDashboard;
    hidden?: boolean;
  }> = [
    { id: 'dashboard', label: t(lang, 'navDashboard'), icon: LayoutDashboard },
    { id: 'directory', label: t(lang, 'navDirectory'), icon: Users },
    { id: 'add', label: t(lang, 'navAddNew'), icon: UserPlus, hidden: !canCreateOrEdit },
    { id: 'postings', label: t(lang, 'navPostings'), icon: ArrowLeftRight },
    { id: 'backups', label: t(lang, 'navReports'), icon: HardDriveDownload },
    { id: 'settings', label: t(lang, 'navSettings'), icon: Settings },
  ];

  const clearFilters = () => {
    setSearchQuery('');
    setFilterRank('');
    setFilterUnit('');
    setFilterBlood('');
    setFilterDistrict('');
    setFilterDuration('all');
  };

  return (
    <>
      <div className={`min-h-screen flex bg-slate-50 text-slate-900 no-print ${lang === 'bn' ? 'font-bn' : ''}`}>
        {/* Left Collapsible Navy Slate Sidebar */}
        <aside
          className={`${
            sidebarCollapsed ? 'w-[68px]' : 'w-64'
          } bg-slate-900 text-slate-200 flex flex-col justify-between shrink-0 transition-all duration-150 border-r border-slate-800`}
        >
          <div>
            <div className="h-14 px-4 border-b border-slate-800 flex items-center justify-between gap-2">
              {!sidebarCollapsed && (
                <span className="text-sm font-semibold tracking-tight text-white truncate">
                  {t(lang, 'brandTitle')}
                </span>
              )}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                title="Toggle sidebar"
                className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 shrink-0"
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>
            </div>

            <nav className="p-2.5 space-y-1">
              {navItems
                .filter((item) => !item.hidden)
                .map((item) => {
                  const Icon = item.icon;
                  const active =
                    activeTab === item.id &&
                    !(item.id === 'directory' && editingRecord !== null);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedRecordId(null);
                        setEditingRecord(null);
                        setActiveTab(item.id);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
            </nav>
          </div>

          <div className="p-3 border-t border-slate-800 space-y-2">
            {!sidebarCollapsed && (
              <div className="px-2 py-1.5 text-xs">
                <div className="font-medium text-white truncate">
                  {lang === 'bn'
                    ? session.operator.displayNameBn
                    : session.operator.displayNameEn}
                </div>
                <div className="text-[11px] text-slate-400 uppercase font-mono-tabular">
                  {session.operator.role}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={handleLockTerminal}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 border border-slate-700 rounded hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              {!sidebarCollapsed && <span>{t(lang, 'lockTerminal')}</span>}
            </button>
          </div>
        </aside>

        {/* Main Viewport */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Header */}
          <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
              <span className="font-semibold text-slate-900 truncate">
                {activeTab === 'dashboard' && t(lang, 'navDashboard')}
                {activeTab === 'directory' &&
                  (selectedRecord
                    ? `${selectedRecord.regNo} · ${selectedRecord.fullNameEn}`
                    : editingRecord
                      ? lang === 'bn'
                        ? 'তথ্য সম্পাদনা'
                        : 'Edit Biodata'
                      : t(lang, 'navDirectory'))}
                {activeTab === 'add' && t(lang, 'navAddNew')}
                {activeTab === 'postings' && t(lang, 'navPostings')}
                {activeTab === 'backups' && t(lang, 'navReports')}
                {activeTab === 'settings' && t(lang, 'navSettings')}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate font-mono-tabular">
                {personnel.length} {lang === 'bn' ? 'নথি' : 'Records'}
              </span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 border border-slate-200 rounded-md">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    lang === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang('bn')}
                  className={`px-2.5 py-1 text-xs font-medium rounded font-bn transition-colors ${
                    lang === 'bn' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  বাংলা
                </button>
              </div>

              {canCreateOrEdit && activeTab !== 'add' && !editingRecord && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRecordId(null);
                    setEditingRecord(null);
                    setActiveTab('add');
                  }}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{t(lang, 'addFirstBtn')}</span>
                </button>
              )}
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 p-6 max-w-[1400px] w-full mx-auto space-y-6">
            {bannerError && (
              <div className="px-4 py-3 rounded border border-red-200 bg-red-50 text-xs font-medium text-red-700">
                {bannerError}
              </div>
            )}

            {/* Add / Edit 5-Step Form */}
            {(activeTab === 'add' || editingRecord) && (
              <BiodataForm
                lang={lang}
                initialRecord={editingRecord}
                saving={savingRecord}
                onCancel={() => {
                  setEditingRecord(null);
                  setActiveTab('directory');
                }}
                onSave={handleSaveRecord}
              />
            )}

            {/* Split View Profile */}
            {activeTab === 'directory' && !editingRecord && selectedRecord && (
              <ProfileSplitView
                record={selectedRecord}
                uiLang={lang}
                userRole={session.operator.role}
                onBack={() => setSelectedRecordId(null)}
                onEdit={() => setEditingRecord(selectedRecord)}
                onDelete={handleDeleteRecord}
                onRecordPosting={handleRecordPosting}
                onTriggerPrint={(mode) => triggerPrint(selectedRecord, mode)}
              />
            )}

            {/* Dashboard Overview & Directory Table */}
            {(activeTab === 'dashboard' ||
              (activeTab === 'directory' && !selectedRecord && !editingRecord)) && (
              <div className="space-y-5">
                {activeTab === 'dashboard' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white border border-slate-200 rounded-lg p-4">
                      <span className="text-xs font-medium text-slate-500">
                        {t(lang, 'kpiTotal')}
                      </span>
                      <div className="text-2xl font-bold text-slate-900 mt-1 font-mono-tabular">
                        {lang === 'bn' ? toBanglaDigits(kpis.activeCount) : kpis.activeCount}
                      </div>
                      <span className="text-[11px] text-emerald-700 mt-1 block">
                        {lang === 'bn' ? 'সক্রিয় ও যাচাইকৃত' : 'Active verified dossiers'}
                      </span>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-lg p-4">
                      <span className="text-xs font-medium text-slate-500">
                        {t(lang, 'kpiUnits')}
                      </span>
                      <div className="text-2xl font-bold text-slate-900 mt-1 font-mono-tabular">
                        {lang === 'bn' ? toBanglaDigits(kpis.unitsCount) : kpis.unitsCount}
                      </div>
                      <span className="text-[11px] text-slate-500 mt-1 block">
                        {lang === 'bn' ? 'বর্তমান কর্মস্থল' : 'Distinct active units'}
                      </span>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-lg p-4">
                      <span className="text-xs font-medium text-slate-500">
                        {t(lang, 'kpiAttachments')}
                      </span>
                      <div className="text-2xl font-bold text-amber-700 mt-1 font-mono-tabular">
                        {lang === 'bn'
                          ? toBanglaDigits(kpis.attachmentsCount)
                          : kpis.attachmentsCount}
                      </div>
                      <span className="text-[11px] text-amber-700 mt-1 block">
                        {lang === 'bn' ? 'সংযুক্তিতে কর্মরত' : 'Currently attached (Att)'}
                      </span>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-lg p-4">
                      <span className="text-xs font-medium text-slate-500">
                        {t(lang, 'kpiPending')}
                      </span>
                      <div className="text-2xl font-bold text-slate-900 mt-1 font-mono-tabular">
                        {lang === 'bn' ? toBanglaDigits(kpis.pendingCount) : kpis.pendingCount}
                      </div>
                      <span className="text-[11px] text-slate-500 mt-1 block">
                        {lang === 'bn' ? 'পর্যালোচনা / খসড়া' : 'Draft or pending review'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Smart Search & Advanced Filtering Bar */}
                <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[260px]">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t(lang, 'searchPlaceholder')}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:border-slate-900"
                      />
                    </div>

                    <select
                      value={filterRank}
                      onChange={(e) => setFilterRank(e.target.value)}
                      className="px-2.5 py-2 text-xs border border-slate-300 rounded bg-white"
                    >
                      <option value="">{t(lang, 'filterAllRanks')}</option>
                      {uniqueRanks.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>

                    <select
                      value={filterUnit}
                      onChange={(e) => setFilterUnit(e.target.value)}
                      className="px-2.5 py-2 text-xs border border-slate-300 rounded bg-white max-w-[200px]"
                    >
                      <option value="">{t(lang, 'filterAllUnits')}</option>
                      {uniqueUnits.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>

                    <select
                      value={filterBlood}
                      onChange={(e) => setFilterBlood(e.target.value)}
                      className="px-2.5 py-2 text-xs border border-slate-300 rounded bg-white"
                    >
                      <option value="">{t(lang, 'filterAllBlood')}</option>
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>

                    <select
                      value={filterDistrict}
                      onChange={(e) => setFilterDistrict(e.target.value)}
                      className="px-2.5 py-2 text-xs border border-slate-300 rounded bg-white"
                    >
                      <option value="">{t(lang, 'filterAllDistricts')}</option>
                      {uniqueDistricts.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>

                    <select
                      value={filterDuration}
                      onChange={(e) =>
                        setFilterDuration(e.target.value as 'all' | 'under5' | '5to15' | 'over15')
                      }
                      className="px-2.5 py-2 text-xs border border-slate-300 rounded bg-white"
                    >
                      <option value="all">{t(lang, 'filterDurationAll')}</option>
                      <option value="under5">{t(lang, 'filterDurationUnder5')}</option>
                      <option value="5to15">{t(lang, 'filterDuration5to15')}</option>
                      <option value="over15">{t(lang, 'filterDurationOver15')}</option>
                    </select>

                    {(searchQuery ||
                      filterRank ||
                      filterUnit ||
                      filterBlood ||
                      filterDistrict ||
                      filterDuration !== 'all') && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="px-2.5 py-2 text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Personnel Directory Table */}
                <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="px-4 py-2.5 text-left font-semibold w-14">
                            {t(lang, 'colPhoto')}
                          </th>
                          <th className="px-4 py-2.5 text-left font-semibold">
                            {t(lang, 'colRegRank')}
                          </th>
                          <th className="px-4 py-2.5 text-left font-semibold">
                            {t(lang, 'colName')}
                          </th>
                          <th className="px-4 py-2.5 text-left font-semibold">
                            {t(lang, 'colUnit')}
                          </th>
                          <th className="px-4 py-2.5 text-left font-semibold">
                            {t(lang, 'colBlood')}
                          </th>
                          <th className="px-4 py-2.5 text-left font-semibold">
                            {t(lang, 'colMobile')}
                          </th>
                          <th className="px-4 py-2.5 text-left font-semibold">
                            {t(lang, 'colService')}
                          </th>
                          <th className="px-4 py-2.5 text-right font-semibold">
                            {t(lang, 'colActions')}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {loadingRecords ? (
                          Array.from({ length: 4 }).map((_, i) => (
                            <tr key={i} className="animate-pulse">
                              <td className="px-4 py-3">
                                <div className="w-8 h-10 bg-slate-200 rounded" />
                              </td>
                              <td className="px-4 py-3">
                                <div className="h-3 w-24 bg-slate-200 rounded" />
                              </td>
                              <td className="px-4 py-3">
                                <div className="h-3 w-36 bg-slate-200 rounded" />
                              </td>
                              <td className="px-4 py-3">
                                <div className="h-3 w-32 bg-slate-200 rounded" />
                              </td>
                              <td className="px-4 py-3">
                                <div className="h-3 w-8 bg-slate-200 rounded" />
                              </td>
                              <td className="px-4 py-3">
                                <div className="h-3 w-24 bg-slate-200 rounded" />
                              </td>
                              <td className="px-4 py-3">
                                <div className="h-3 w-20 bg-slate-200 rounded" />
                              </td>
                              <td className="px-4 py-3" />
                            </tr>
                          ))
                        ) : filteredPersonnel.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-12 px-4 text-center">
                              <p className="text-sm font-semibold text-slate-800">
                                {t(lang, 'noResultsTitle')}
                              </p>
                              <p className="text-xs text-slate-500 mt-1">
                                {t(lang, 'noResultsDesc')}
                              </p>
                              {canCreateOrEdit && (
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('add')}
                                  className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded hover:bg-slate-800"
                                >
                                  {t(lang, 'addFirstBtn')}
                                </button>
                              )}
                            </td>
                          </tr>
                        ) : (
                          filteredPersonnel.map((p) => {
                            const service = calculateDateDuration(p.enrollmentDate);
                            const hasCurrentAtt = p.servicePostings.some(
                              (sp) => sp.isCurrent && sp.isAttachment,
                            );
                            return (
                              <tr key={p.id} className="hover:bg-slate-50/90 transition-colors">
                                <td className="px-4 py-2.5">
                                  <div className="w-8 h-10 rounded border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center">
                                    {p.photoUrl ? (
                                      <img
                                        src={p.photoUrl}
                                        alt={p.fullNameEn}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <User className="w-4 h-4 text-slate-400" />
                                    )}
                                  </div>
                                </td>
                                <td className="px-4 py-2.5 whitespace-nowrap">
                                  <div className="font-mono-tabular font-semibold text-slate-900">
                                    {p.regNo}
                                  </div>
                                  <div className="text-[11px] text-slate-500">
                                    {lang === 'bn' ? p.rankBn || p.rankEn : p.rankEn}
                                  </div>
                                </td>
                                <td className="px-4 py-2.5">
                                  <div className="font-semibold text-slate-900">{p.fullNameEn}</div>
                                  <div className="text-[11px] text-slate-500 font-bn">
                                    {p.fullNameBn || '—'}
                                  </div>
                                </td>
                                <td className="px-4 py-2.5 max-w-[230px]">
                                  <div className="text-slate-800 truncate">
                                    {lang === 'bn'
                                      ? p.currentUnitBn || p.currentUnitEn
                                      : p.currentUnitEn}
                                  </div>
                                  <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                                    <span>
                                      {lang === 'bn'
                                        ? p.permDistrictBn || p.permDistrictEn
                                        : p.permDistrictEn}
                                    </span>
                                    {hasCurrentAtt && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="text-amber-700 font-medium">Att</span>
                                      </>
                                    )}
                                    {p.status !== 'active' && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="text-amber-700 font-medium capitalize">
                                          {p.status.replace('_', ' ')}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </td>
                                <td className="px-4 py-2.5 font-mono-tabular font-bold text-red-700 whitespace-nowrap">
                                  {p.bloodGroup}
                                </td>
                                <td className="px-4 py-2.5 font-mono-tabular text-slate-700 whitespace-nowrap">
                                  {p.cellPhone || '—'}
                                </td>
                                <td className="px-4 py-2.5 font-mono-tabular text-slate-700 whitespace-nowrap">
                                  {p.enrollmentDate
                                    ? lang === 'bn'
                                      ? formatDurationBn(service)
                                      : formatDurationEn(service)
                                    : '—'}
                                </td>
                                <td className="px-4 py-2.5 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingRecord(null);
                                        setSelectedRecordId(p.id);
                                        setActiveTab('directory');
                                      }}
                                      className="px-2.5 py-1 text-[11px] font-medium text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-100 inline-flex items-center gap-1"
                                    >
                                      <Eye className="w-3 h-3" />
                                      {t(lang, 'actionView')}
                                    </button>
                                    {canCreateOrEdit && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelectedRecordId(null);
                                          setEditingRecord(p);
                                          setActiveTab('directory');
                                        }}
                                        className="px-2.5 py-1 text-[11px] font-medium text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-100 inline-flex items-center gap-1"
                                      >
                                        <Edit3 className="w-3 h-3" />
                                        {t(lang, 'actionEdit')}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => triggerPrint(p, lang === 'bn' ? 'bn' : 'en')}
                                      className="px-2.5 py-1 text-[11px] font-medium text-white bg-slate-900 rounded hover:bg-slate-800 inline-flex items-center gap-1"
                                    >
                                      <Printer className="w-3 h-3" />
                                      {t(lang, 'actionPrint')}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Unit Transfer / Posting Log */}
            {activeTab === 'postings' && (
              <PostingLogView
                lang={lang}
                personnel={personnel}
                onOpenProfile={(rec) => {
                  setSelectedRecordId(rec.id);
                  setActiveTab('directory');
                }}
              />
            )}

            {/* Backups & Computer Drive Sync */}
            {activeTab === 'backups' && (
              <BackupAndDrivePanel
                lang={lang}
                userRole={session.operator.role}
                personnel={personnel}
                authToken={session.token}
                onRefresh={() => fetchPersonnel(session.token)}
                onSelectPrint={(rec) => {
                  setSelectedRecordId(rec.id);
                  setActiveTab('directory');
                }}
              />
            )}

            {/* System Settings & Audit Logs */}
            {activeTab === 'settings' && (
              <SystemSettingsView
                lang={lang}
                currentOperator={session.operator}
                authToken={session.token}
              />
            )}
          </main>
        </div>
      </div>

      {/* Dedicated A4 Print Output Layer (only visible during window.print()) */}
      {printJob && (
        <div className="hidden print-only-root">
          <PrintBiodataSheet record={printJob.record} mode={printJob.mode} />
        </div>
      )}
    </>
  );
}
