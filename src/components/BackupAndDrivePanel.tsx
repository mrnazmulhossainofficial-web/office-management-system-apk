import { useRef, useState, type ChangeEvent } from 'react';
import { HardDrive, Download, Upload, FileSpreadsheet, Printer, CheckCircle2, AlertCircle } from 'lucide-react';
import type { PersonnelRecord, Role, UiLang } from '../types/hris.ts';
import { calculateDateDuration, formatDurationEn } from '../utils/calculations.ts';

interface BackupAndDrivePanelProps {
  lang: UiLang;
  userRole: Role;
  personnel: PersonnelRecord[];
  authToken: string;
  onRefresh: () => Promise<void>;
  onSelectPrint: (record: PersonnelRecord) => void;
}

export default function BackupAndDrivePanel({
  lang,
  userRole,
  personnel,
  authToken,
  onRefresh,
  onSelectPrint,
}: BackupAndDrivePanelProps) {
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const canExport = userRole === 'admin' || userRole === 'operator';
  const canImport = userRole === 'admin';

  const handleSaveToComputerDrive = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/backup/export', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: 'err', text: data.error || 'Export failed.' });
        return;
      }

      const jsonText = JSON.stringify(data, null, 2);
      const suggestedName = `hris-30point-backup-${new Date().toISOString().slice(0, 10)}.hris.json`;

      const win = window as unknown as {
        showSaveFilePicker?: (opts: unknown) => Promise<{
          createWritable: () => Promise<{ write: (data: string) => Promise<void>; close: () => Promise<void> }>;
        }>;
      };

      let savedViaPicker = false;
      if (typeof win.showSaveFilePicker === 'function') {
        try {
          const handle = await win.showSaveFilePicker({
            suggestedName,
            types: [{ description: 'HRIS Backup JSON', accept: { 'application/json': ['.json'] } }],
          });
          const writable = await handle.createWritable();
          await writable.write(jsonText);
          await writable.close();
          savedViaPicker = true;
        } catch (err) {
          if ((err as Error)?.name === 'AbortError') {
            setBusy(false);
            return;
          }
        }
      }

      if (!savedViaPicker) {
        const blob = new Blob([jsonText], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = suggestedName;
        a.click();
        URL.revokeObjectURL(url);
      }

      setStatusMsg({
        type: 'ok',
        text:
          lang === 'bn'
            ? `${data.recordCount}টি জীবনবৃত্তান্ত সফলভাবে কম্পিউটার ড্রাইভে সংরক্ষণ করা হয়েছে।`
            : `Saved ${data.recordCount} personnel dossiers to your Computer Drive (${suggestedName}).`,
      });
    } catch {
      setStatusMsg({ type: 'err', text: 'Failed to export backup.' });
    } finally {
      setBusy(false);
    }
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const records = Array.isArray(parsed) ? parsed : parsed.personnel;
      if (!Array.isArray(records)) {
        setStatusMsg({ type: 'err', text: 'Invalid backup JSON file structure.' });
        return;
      }

      const res = await fetch('/api/backup/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ personnel: records, mode: importMode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: 'err', text: data.error || 'Import failed.' });
        return;
      }

      await onRefresh();
      setStatusMsg({
        type: 'ok',
        text:
          lang === 'bn'
            ? `কম্পিউটার ড্রাইভ থেকে ${records.length}টি নথি সফলভাবে পুনরুদ্ধার করা হয়েছে।`
            : `Restored ${records.length} dossiers from Computer Drive. Total records: ${data.count}.`,
      });
    } catch {
      setStatusMsg({ type: 'err', text: 'Unable to parse selected JSON backup file.' });
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Reg No',
      'Rank (EN)',
      'Rank (BN)',
      'Full Name (EN)',
      'Full Name (BN)',
      'Current Unit',
      'Blood Group',
      'DOB',
      'Enrollment Date',
      'Total Service',
      'Cell Phone',
      'Home District',
    ];
    const escapeCsv = (val: string) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = personnel.map((p) => {
      const service = formatDurationEn(calculateDateDuration(p.enrollmentDate));
      return [
        p.regNo,
        p.rankEn,
        p.rankBn,
        p.fullNameEn,
        p.fullNameBn,
        p.currentUnitEn,
        p.bloodGroup,
        p.dob,
        p.enrollmentDate,
        service,
        p.cellPhone,
        p.permDistrictEn,
      ]
        .map(escapeCsv)
        .join(',');
    });
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `personnel-roster-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {statusMsg && (
        <div
          className={`px-4 py-3 rounded border text-xs font-medium flex items-center gap-2 ${
            statusMsg.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {statusMsg.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Computer Drive Vault Backup */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
              <HardDrive className="w-4 h-4 text-slate-800" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                {lang === 'bn' ? 'কম্পিউটার ড্রাইভ ডাটাবেস সংরক্ষণ ও পুনরুদ্ধার' : 'Computer Drive Database Sync & Backup'}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {lang === 'bn'
                  ? 'সম্পূর্ণ ৩০-দফা জনবল ডাটাবেস আপনার কম্পিউটারের হার্ড ড্রাইভে (.hris.json) ব্যাকআপ নিন বা পুনরুদ্ধার করুন।'
                  : 'Save or restore the full 30-point personnel database directly to and from a portable file on your computer drive.'}
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!canExport || busy}
              onClick={handleSaveToComputerDrive}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded hover:bg-slate-800 disabled:opacity-50 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'কম্পিউটার ড্রাইভে সংরক্ষণ (.hris.json)' : 'Save Backup to Computer Drive'}
            </button>

            {canImport && (
              <div className="flex items-center gap-2">
                <select
                  value={importMode}
                  onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
                  className="px-2.5 py-2 text-xs border border-slate-300 rounded bg-white"
                >
                  <option value="merge">Merge by Reg No</option>
                  <option value="replace">Replace All</option>
                </select>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-50 flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'ড্রাইভ থেকে লোড' : 'Load from Drive'}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </div>
            )}
          </div>
        </div>

        {/* Roster CSV Export */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4 text-slate-800" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                {lang === 'bn' ? 'বাইলিঙ্গুয়াল রোস্টার (CSV / Excel)' : 'Bilingual Workforce Roster (CSV / Excel)'}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {lang === 'bn'
                  ? 'ইউনিকোড বাংলা ও ইংরেজি কলামসহ এক্সেল-উপযোগী তালিকা ডাউনলোড করুন।'
                  : 'Export a UTF-8 BOM spreadsheet containing bilingual names, ranks, units, blood groups, and calculated service durations.'}
              </p>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-50 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'CSV রোস্টার ডাউনলোড' : 'Download CSV Roster'}
            </button>
          </div>
        </div>
      </div>

      {/* Quick Print Directory */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">
            {lang === 'bn' ? 'দ্রুত ৩০-দফা A4 প্রিন্ট তালিকা' : 'Quick A4 Biodata Print Queue'}
          </h3>
        </div>
        <div className="divide-y divide-slate-100">
          {personnel.map((p) => (
            <div key={p.id} className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 truncate">
                  <span className="font-mono-tabular mr-2">{p.regNo}</span>
                  {lang === 'bn' ? `${p.rankBn || p.rankEn} ${p.fullNameBn || p.fullNameEn}` : `${p.rankEn} ${p.fullNameEn}`}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {lang === 'bn' ? p.currentUnitBn || p.currentUnitEn : p.currentUnitEn}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectPrint(p)}
                className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-100 flex items-center gap-1.5 shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'প্রিন্ট প্রিভিউ' : 'Open & Print'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
