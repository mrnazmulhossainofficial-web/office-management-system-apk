import { useState } from 'react';
import type { PersonnelRecord, UiLang } from '../types/hris.ts';
import {
  calculateDateDuration,
  formatDateDisplay,
  formatDurationBn,
  formatDurationEn,
} from '../utils/calculations.ts';

interface PostingLogViewProps {
  lang: UiLang;
  personnel: PersonnelRecord[];
  onOpenProfile: (record: PersonnelRecord) => void;
}

export default function PostingLogView({ lang, personnel, onOpenProfile }: PostingLogViewProps) {
  const [filterType, setFilterType] = useState<'all' | 'current' | 'attachment'>('all');

  const rows = personnel.flatMap((person) =>
    person.servicePostings.map((sp) => ({
      person,
      posting: sp,
      duration: calculateDateDuration(sp.fromDate, sp.isCurrent ? '' : sp.toDate),
    })),
  );

  const filtered = rows
    .filter((r) => {
      if (filterType === 'current') return r.posting.isCurrent;
      if (filterType === 'attachment') return r.posting.isAttachment;
      return true;
    })
    .sort((a, b) => (b.posting.fromDate || '').localeCompare(a.posting.fromDate || ''));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {lang === 'bn' ? 'ইউনিট বদলি ও সংযুক্তি লগ' : 'Unit Transfer & Posting Log'}
          </h2>
          <p className="text-xs text-slate-500">
            {lang === 'bn'
              ? 'সকল জনবলের বদলি, বর্তমান পদায়ন এবং সংযুক্তির (Att) সময়কাল'
              : 'Consolidated posting history and attachment durations across all personnel dossiers.'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-md">
          {(['all', 'current', 'attachment'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                filterType === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {t === 'all'
                ? lang === 'bn'
                  ? 'সকল'
                  : 'All Postings'
                : t === 'current'
                  ? lang === 'bn'
                    ? 'বর্তমান'
                    : 'Current Units'
                  : lang === 'bn'
                    ? 'সংযুক্তি (Att)'
                    : 'Attachments (Att)'}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold">Reg No</th>
                <th className="px-4 py-2.5 text-left font-semibold">Personnel</th>
                <th className="px-4 py-2.5 text-left font-semibold">Unit / Directorate</th>
                <th className="px-4 py-2.5 text-left font-semibold">From — To</th>
                <th className="px-4 py-2.5 text-left font-semibold">Duration</th>
                <th className="px-4 py-2.5 text-left font-semibold">Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(({ person, posting, duration }) => (
                <tr
                  key={`${person.id}-${posting.id}`}
                  onClick={() => onOpenProfile(person)}
                  className="hover:bg-slate-50 cursor-pointer"
                >
                  <td className="px-4 py-2.5 font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                    {person.regNo}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-slate-900">
                      {lang === 'bn' ? person.fullNameBn || person.fullNameEn : person.fullNameEn}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {lang === 'bn' ? person.rankBn || person.rankEn : person.rankEn}
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="text-slate-900">
                      {lang === 'bn' ? posting.unitNameBn || posting.unitNameEn : posting.unitNameEn}
                    </div>
                    {posting.remarksEn && (
                      <div className="text-[11px] text-slate-500">
                        {lang === 'bn' ? posting.remarksBn || posting.remarksEn : posting.remarksEn}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-2.5 font-mono-tabular whitespace-nowrap text-slate-700">
                    {formatDateDisplay(posting.fromDate, lang)} —{' '}
                    {posting.isCurrent
                      ? lang === 'bn'
                        ? 'বর্তমান'
                        : 'Present'
                      : formatDateDisplay(posting.toDate, lang)}
                  </td>
                  <td className="px-4 py-2.5 font-mono-tabular whitespace-nowrap text-slate-900 font-medium">
                    {lang === 'bn' ? formatDurationBn(duration) : formatDurationEn(duration)}
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    {posting.isAttachment ? (
                      <span className="text-amber-700 font-medium">
                        {lang === 'bn' ? 'সংযুক্তি (Att)' : 'Attachment (Att)'}
                      </span>
                    ) : posting.isCurrent ? (
                      <span className="text-emerald-700 font-medium">
                        {lang === 'bn' ? 'বর্তমান' : 'Active'}
                      </span>
                    ) : (
                      <span className="text-slate-500">{lang === 'bn' ? 'পূর্ববর্তী' : 'Completed'}</span>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No posting entries match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
