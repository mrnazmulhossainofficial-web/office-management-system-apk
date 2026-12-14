import { useState, type FormEvent } from 'react';
import {
  Printer,
  Edit3,
  Trash2,
  ArrowLeft,
  MapPin,
  FileText,
  Send,
  X,
  User,
} from 'lucide-react';
import type { PersonnelRecord, PrintMode, Role, UiLang } from '../types/hris.ts';
import {
  calculateDateDuration,
  formatAgeBn,
  formatAgeEn,
  formatDateDisplay,
  formatDurationBn,
  formatDurationEn,
  toBanglaDigits,
} from '../utils/calculations.ts';
import PrintBiodataSheet from './PrintBiodataSheet.tsx';

interface ProfileSplitViewProps {
  record: PersonnelRecord;
  uiLang: UiLang;
  userRole: Role;
  onBack: () => void;
  onEdit: () => void;
  onDelete: (id: string) => Promise<void>;
  onRecordPosting: (
    id: string,
    payload: {
      unitNameEn: string;
      unitNameBn: string;
      fromDate: string;
      isAttachment: boolean;
      remarksEn: string;
    },
  ) => Promise<void>;
  onTriggerPrint: (mode: PrintMode | 'combined') => void;
}

export default function ProfileSplitView({
  record,
  uiLang,
  userRole,
  onBack,
  onEdit,
  onDelete,
  onRecordPosting,
  onTriggerPrint,
}: ProfileSplitViewProps) {
  const [profileLang, setProfileLang] = useState<UiLang>(uiLang);
  const [previewMode, setPreviewMode] = useState<PrintMode | 'combined' | null>(null);
  const [showPostingModal, setShowPostingModal] = useState(false);
  const [postingForm, setPostingForm] = useState({
    unitNameEn: '',
    unitNameBn: '',
    fromDate: new Date().toISOString().slice(0, 10),
    isAttachment: false,
    remarksEn: '',
  });
  const [submittingPosting, setSubmittingPosting] = useState(false);

  const isBn = profileLang === 'bn';
  const totalService = calculateDateDuration(record.enrollmentDate);
  const canEdit = userRole === 'admin' || userRole === 'operator';
  const canDelete = userRole === 'admin';

  const handlePostingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!postingForm.unitNameEn.trim() || !postingForm.fromDate) return;
    setSubmittingPosting(true);
    try {
      await onRecordPosting(record.id, postingForm);
      setShowPostingModal(false);
      setPostingForm({
        unitNameEn: '',
        unitNameBn: '',
        fromDate: new Date().toISOString().slice(0, 10),
        isAttachment: false,
        remarksEn: '',
      });
    } finally {
      setSubmittingPosting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {uiLang === 'bn' ? 'তালিকায় ফিরে যান' : 'Back to Directory'}
        </button>

        {/* Instant [EN | বাংলা] Profile Toggle */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-md">
          <button
            type="button"
            onClick={() => setProfileLang('en')}
            className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
              profileLang === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setProfileLang('bn')}
            className={`px-3 py-1 text-xs font-medium rounded font-bn transition-colors ${
              profileLang === 'bn' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            বাংলা
          </button>
        </div>
      </div>

      {/* 70% Left Pane / 30% Right Pane Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-5 items-start">
        {/* Left Pane (70%) */}
        <div className={`lg:col-span-7 space-y-4 ${isBn ? 'font-bn' : ''}`}>
          {/* Top Dossier Summary Card */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row items-start gap-5">
            <div className="w-24 h-32 rounded border border-slate-300 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
              {record.photoUrl ? (
                <img
                  src={record.photoUrl}
                  alt={record.fullNameEn}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-8 h-8 text-slate-400" />
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-mono-tabular font-semibold text-slate-500">
                    {isBn ? toBanglaDigits(record.regNo) : record.regNo}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 leading-tight">
                    {isBn ? record.fullNameBn || record.fullNameEn : record.fullNameEn}
                  </h2>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold text-red-700 font-mono-tabular">
                    {record.bloodGroup}
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    {isBn ? 'রক্তের গ্রুপ' : 'Blood Group'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">
                  {isBn ? record.rankBn || record.rankEn : record.rankEn}
                </span>
                <span aria-hidden="true">·</span>
                <span>{isBn ? record.currentUnitBn || record.currentUnitEn : record.currentUnitEn}</span>
              </div>

              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block">{isBn ? 'জন্ম ও বয়স' : 'Birth & Age'}</span>
                  <span className="font-mono-tabular font-medium text-slate-900">
                    {formatDateDisplay(record.dob, profileLang)} ({isBn ? formatAgeBn(record.dob) : formatAgeEn(record.dob)})
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">{isBn ? 'মোট চাকরিকাল' : 'Total Service'}</span>
                  <span className="font-mono-tabular font-medium text-slate-900">
                    {isBn ? formatDurationBn(totalService) : formatDurationEn(totalService)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">{isBn ? 'শাস্তি / শৃঙ্খলা' : 'Discipline'}</span>
                  <span
                    className={`font-medium ${
                      record.punishmentsEn.toLowerCase() === 'nil' ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {isBn ? record.punishmentsBn || record.punishmentsEn : record.punishmentsEn}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 30-Point Structured Sections */}
          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {/* Identity & Contact */}
            <div className="p-5 space-y-3">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {isBn ? '১. পরিচিতি, এনআইডি ও যোগাযোগ (১–১৩, ২৪–২৫)' : '01. Identity, IDs & Contact (Points 1–13, 24–25)'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                <div><span className="text-slate-500">{isBn ? 'এনআইডি নং:' : 'NID No:'}</span> <span className="font-mono-tabular font-medium">{isBn ? toBanglaDigits(record.nidNo) : record.nidNo}</span></div>
                <div><span className="text-slate-500">{isBn ? 'পাসপোর্ট:' : 'Passport:'}</span> <span className="font-mono-tabular">{record.passportNo || '—'}</span></div>
                <div><span className="text-slate-500">{isBn ? 'মোবাইল:' : 'Cell Phone:'}</span> <span className="font-mono-tabular font-medium">{isBn ? toBanglaDigits(record.cellPhone) : record.cellPhone}</span></div>
                <div><span className="text-slate-500">{isBn ? 'হোয়াটসঅ্যাপ:' : 'WhatsApp:'}</span> <span className="font-mono-tabular">{isBn ? toBanglaDigits(record.whatsappNo) : record.whatsappNo}</span></div>
                <div><span className="text-slate-500">{isBn ? 'ইমেইল:' : 'Email:'}</span> <span>{record.email || '—'}</span></div>
                <div><span className="text-slate-500">{isBn ? 'ফেসবুক:' : 'Facebook:'}</span> <span>{record.facebookId || '—'}</span></div>
                <div className="sm:col-span-2"><span className="text-slate-500">{isBn ? 'বর্তমান ঠিকানা:' : 'Present Address:'}</span> <span>{isBn ? record.presentAddressBn || record.presentAddressEn : record.presentAddressEn}</span></div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500">{isBn ? 'স্থায়ী ঠিকানা:' : 'Permanent Address:'}</span>{' '}
                  <span>
                    {isBn
                      ? `${record.permVillageBn || record.permVillageEn}, ${record.permPostOfficeBn || record.permPostOfficeEn}, ${record.permThanaBn || record.permThanaEn}, ${record.permDistrictBn || record.permDistrictEn}`
                      : `${record.permVillageEn}, ${record.permPostOfficeEn}, ${record.permThanaEn}, ${record.permDistrictEn}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Education & Skills */}
            <div className="p-5 space-y-3">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {isBn ? '২. শিক্ষা, কোর্স ও দক্ষতা (১৪–১৭, ২২)' : '02. Education, Courses & Skills (Points 14–17, 22)'}
              </h3>
              {record.civilEducation.length > 0 && (
                <table className="w-full text-xs border border-slate-200">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-2.5 py-1.5 text-left">{isBn ? 'পরীক্ষা' : 'Exam'}</th>
                      <th className="px-2.5 py-1.5 text-left">{isBn ? 'বিষয়' : 'Group / Subject'}</th>
                      <th className="px-2.5 py-1.5 text-left">{isBn ? 'ফলাফল' : 'Result'}</th>
                      <th className="px-2.5 py-1.5 text-left">{isBn ? 'সাল' : 'Year'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {record.civilEducation.map((e) => (
                      <tr key={e.id}>
                        <td className="px-2.5 py-1.5 font-medium">{isBn ? e.examBn || e.examEn : e.examEn}</td>
                        <td className="px-2.5 py-1.5">{isBn ? e.groupBn || e.groupEn : e.groupEn}</td>
                        <td className="px-2.5 py-1.5">{isBn ? e.resultBn || e.resultEn : e.resultEn}</td>
                        <td className="px-2.5 py-1.5 font-mono-tabular">{isBn ? toBanglaDigits(e.passingYear) : e.passingYear}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                <div><span className="text-slate-500">{isBn ? 'অন্যান্য যোগ্যতা:' : 'Other Qualifications:'}</span> {isBn ? record.otherQualBn || record.otherQualEn : record.otherQualEn}</div>
                <div><span className="text-slate-500">{isBn ? 'দক্ষতা:' : 'Skills:'}</span> {isBn ? record.skillsBn || record.skillsEn : record.skillsEn}</div>
                <div className="sm:col-span-2"><span className="text-slate-500">{isBn ? 'শখ:' : 'Hobby:'}</span> {isBn ? record.hobbyBn || record.hobbyEn : record.hobbyEn}</div>
              </div>
              {record.professionalCourses.length > 0 && (
                <div className="pt-1 space-y-1 text-xs">
                  <div className="font-medium text-slate-700">{isBn ? 'পেশাগত কোর্স:' : 'Professional Courses:'}</div>
                  {record.professionalCourses.map((c) => (
                    <div key={c.id} className="text-slate-700">
                      • {isBn ? c.courseNameBn || c.courseNameEn : c.courseNameEn} ({isBn ? c.instituteBn || c.instituteEn : c.instituteEn}) — {isBn ? c.resultBn || c.resultEn : c.resultEn} [{isBn ? toBanglaDigits(c.year) : c.year}]
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Service History & APR */}
            <div className="p-5 space-y-3">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {isBn ? '৩. চাকরির ইতিহাস, পদক ও এপিআর (১৮–২১)' : '03. Service Postings, Medals & APR (Points 18–21)'}
              </h3>
              <table className="w-full text-xs border border-slate-200">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-2.5 py-1.5 text-left">{isBn ? 'ইউনিট' : 'Unit'}</th>
                    <th className="px-2.5 py-1.5 text-left">{isBn ? 'হইতে' : 'From'}</th>
                    <th className="px-2.5 py-1.5 text-left">{isBn ? 'পর্যন্ত' : 'To'}</th>
                    <th className="px-2.5 py-1.5 text-left">{isBn ? 'মেয়াদ' : 'Duration'}</th>
                    <th className="px-2.5 py-1.5 text-left">{isBn ? 'ধরন' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {record.servicePostings.map((sp) => {
                    const dur = calculateDateDuration(sp.fromDate, sp.isCurrent ? '' : sp.toDate);
                    return (
                      <tr key={sp.id}>
                        <td className="px-2.5 py-1.5 font-medium">{isBn ? sp.unitNameBn || sp.unitNameEn : sp.unitNameEn}</td>
                        <td className="px-2.5 py-1.5 font-mono-tabular">{formatDateDisplay(sp.fromDate, profileLang)}</td>
                        <td className="px-2.5 py-1.5 font-mono-tabular">
                          {sp.isCurrent ? (isBn ? 'বর্তমান' : 'Present') : formatDateDisplay(sp.toDate, profileLang)}
                        </td>
                        <td className="px-2.5 py-1.5 font-mono-tabular">
                          {isBn ? formatDurationBn(dur) : formatDurationEn(dur)}
                        </td>
                        <td className="px-2.5 py-1.5">
                          {sp.isAttachment ? (
                            <span className="text-amber-700 font-medium">{isBn ? 'সংযুক্তি (Att)' : 'Attachment (Att)'}</span>
                          ) : (
                            <span className="text-emerald-700">{isBn ? 'নিয়মিত' : 'Regular'}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="text-xs space-y-1.5 pt-1">
                <div><span className="text-slate-500">{isBn ? 'পদক ও সনদ:' : 'Medals & Awards:'}</span> {isBn ? record.medalsBn || record.medalsEn : record.medalsEn}</div>
                <div>
                  <span className="text-slate-500">{isBn ? 'বিগত ৫ বছরের এপিআর:' : 'Last 5 Years APR:'}</span>{' '}
                  <span className="font-mono-tabular">
                    {record.aprHistory.map((a) => `${isBn ? toBanglaDigits(a.year) : a.year}: ${isBn ? a.ratingBn || a.ratingEn : a.ratingEn}`).join(' · ')}
                  </span>
                </div>
              </div>
            </div>

            {/* Family & Emergency */}
            <div className="p-5 space-y-3">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {isBn ? '৪. পরিবার ও জরুরি যোগাযোগ (২৩, ২৬–৩০)' : '04. Family & Emergency Contacts (Points 23, 26–30)'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                <div className="sm:col-span-2">
                  <span className="text-slate-500">{isBn ? 'বাহিনীতে নিকটাত্মীয়:' : 'Relative in Defence:'}</span>{' '}
                  {record.nearestRelNameEn
                    ? `${isBn ? record.nearestRelNameBn || record.nearestRelNameEn : record.nearestRelNameEn} (${isBn ? record.nearestRelUnitBn || record.nearestRelUnitEn : record.nearestRelUnitEn}) ${record.nearestRelMobile ? `· ${record.nearestRelMobile}` : ''}`
                    : isBn
                      ? 'নাই'
                      : 'None'}
                </div>
                <div>
                  <span className="text-slate-500">{isBn ? 'পিতা:' : 'Father:'}</span>{' '}
                  {isBn ? record.fatherNameBn || record.fatherNameEn : record.fatherNameEn}{' '}
                  {record.fatherDeceased ? (isBn ? '(মরহুম)' : '(Deceased)') : record.fatherCell && `· ${record.fatherCell}`}
                </div>
                <div>
                  <span className="text-slate-500">{isBn ? 'মাতা:' : 'Mother:'}</span>{' '}
                  {isBn ? record.motherNameBn || record.motherNameEn : record.motherNameEn}{' '}
                  {record.motherDeceased ? (isBn ? '(মরহুমা)' : '(Deceased)') : record.motherCell && `· ${record.motherCell}`}
                </div>
                <div>
                  <span className="text-slate-500">{isBn ? 'স্ত্রী/স্বামী:' : 'Spouse:'}</span>{' '}
                  {isBn ? record.spouseNameBn || record.spouseNameEn : record.spouseNameEn}{' '}
                  {record.spouseCell && `· ${record.spouseCell}`}
                </div>
                <div>
                  <span className="text-red-700 font-semibold">{isBn ? 'জরুরি যোগাযোগ:' : 'Emergency Contact:'}</span>{' '}
                  <span className="font-medium text-slate-900">
                    {isBn ? record.emergencyNameBn || record.emergencyNameEn : record.emergencyNameEn} (
                    {isBn ? record.emergencyRelationBn || record.emergencyRelationEn : record.emergencyRelationEn}) ·{' '}
                    <span className="font-mono-tabular">{isBn ? toBanglaDigits(record.emergencyMobile) : record.emergencyMobile}</span>
                  </span>
                </div>
                {record.children.length > 0 && (
                  <div className="sm:col-span-2 pt-1">
                    <span className="text-slate-500">{isBn ? 'সন্তান:' : 'Children:'}</span>{' '}
                    {record.children
                      .map((c) => `${isBn ? c.nameBn || c.nameEn : c.nameEn} (${isBn ? formatAgeBn(c.dob) : formatAgeEn(c.dob)})`)
                      .join(' · ')}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Pane (30%): Quick Actions Panel */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {uiLang === 'bn' ? 'প্রিন্ট ও পিডিএফ এক্সপোর্ট' : 'Official A4 Print Actions'}
            </h3>

            <button
              type="button"
              onClick={() => onTriggerPrint('en')}
              className="w-full px-3.5 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded hover:bg-slate-800 flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <Printer className="w-3.5 h-3.5" />
                Print English Biodata
              </span>
              <span className="text-[10px] text-slate-300">A4</span>
            </button>

            <button
              type="button"
              onClick={() => onTriggerPrint('bn')}
              className="w-full px-3.5 py-2.5 text-xs font-semibold text-white bg-slate-800 rounded hover:bg-slate-700 flex items-center justify-between font-bn"
            >
              <span className="flex items-center gap-2">
                <Printer className="w-3.5 h-3.5" />
                বাংলা জীবনবৃত্তান্ত প্রিন্ট
              </span>
              <span className="text-[10px] text-slate-300">A4</span>
            </button>

            <button
              type="button"
              onClick={() => onTriggerPrint('bilingual')}
              className="w-full px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-300 rounded hover:bg-slate-100 flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5" />
                Side-by-Side Bilingual
              </span>
              <span className="text-[10px] text-slate-500">EN|বাং</span>
            </button>

            <button
              type="button"
              onClick={() => onTriggerPrint('combined')}
              className="w-full px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-50 flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5" />
                Combined EN+BN Bundle
              </span>
              <span className="text-[10px] text-slate-500">PDF</span>
            </button>

            <div className="pt-2 border-t border-slate-100 flex gap-2">
              <button
                type="button"
                onClick={() => setPreviewMode('en')}
                className="flex-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 border border-slate-200 rounded hover:bg-slate-50"
              >
                Preview EN
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('bn')}
                className="flex-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 border border-slate-200 rounded hover:bg-slate-50 font-bn"
              >
                প্রিভিউ বাংলা
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('bilingual')}
                className="flex-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 border border-slate-200 rounded hover:bg-slate-50"
              >
                Dual
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {uiLang === 'bn' ? 'নথি ব্যবস্থাপনা' : 'Record Actions'}
            </h3>

            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={onEdit}
                  className="w-full px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-50 flex items-center gap-2"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  {uiLang === 'bn' ? '৩০-দফা তথ্য সম্পাদনা' : 'Edit 30-Point Dossier'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPostingModal(true)}
                  className="w-full px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-50 flex items-center gap-2"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  {uiLang === 'bn' ? 'নতুন বদলি / সংযুক্তি যোগ' : 'Record New Posting'}
                </button>
              </>
            )}

            {canDelete && (
              <button
                type="button"
                onClick={() => onDelete(record.id)}
                className="w-full px-3.5 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded hover:bg-red-50 flex items-center gap-2"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {uiLang === 'bn' ? 'নথি মুছে ফেলুন' : 'Delete Dossier'}
              </button>
            )}

            {!canEdit && (
              <p className="text-[11px] text-slate-500">
                {uiLang === 'bn'
                  ? 'ভিউয়ার মোডে শুধুমাত্র প্রিন্ট ও দেখার অনুমতি রয়েছে।'
                  : 'Viewer role is read-only & print authorized.'}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Record New Posting Modal */}
      {showPostingModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg shadow-lg w-full max-w-md overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                {uiLang === 'bn' ? 'নতুন বদলি / সংযুক্তি লিপিবদ্ধ করুন' : 'Record New Unit Posting'}
              </h3>
              <button
                type="button"
                onClick={() => setShowPostingModal(false)}
                className="p-1 text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handlePostingSubmit} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  New Unit Name (English) *
                </label>
                <input
                  type="text"
                  required
                  value={postingForm.unitNameEn}
                  onChange={(e) => setPostingForm({ ...postingForm, unitNameEn: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1 font-bn">
                  নতুন ইউনিটের নাম (বাংলা)
                </label>
                <input
                  type="text"
                  value={postingForm.unitNameBn}
                  onChange={(e) => setPostingForm({ ...postingForm, unitNameBn: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-bn"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Effective Date *
                </label>
                <input
                  type="date"
                  required
                  value={postingForm.fromDate}
                  onChange={(e) => setPostingForm({ ...postingForm, fromDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={postingForm.isAttachment}
                  onChange={(e) => setPostingForm({ ...postingForm, isAttachment: e.target.checked })}
                />
                <span>{uiLang === 'bn' ? 'সংযুক্তি হিসেবে গণ্য করুন (Att)' : 'Mark as Attachment (Att)'}</span>
              </label>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Remarks</label>
                <input
                  type="text"
                  value={postingForm.remarksEn}
                  onChange={(e) => setPostingForm({ ...postingForm, remarksEn: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPostingModal(false)}
                  className="px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingPosting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded hover:bg-slate-800 flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submittingPosting ? 'Saving...' : 'Confirm Posting'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* A4 Print Preview Modal */}
      {previewMode && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex flex-col items-center p-4 overflow-y-auto">
          <div className="w-full max-w-[210mm] bg-slate-900 text-white px-4 py-2.5 rounded-t-lg flex items-center justify-between sticky top-0 z-10">
            <span className="text-xs font-semibold">
              A4 Official Print Preview — {previewMode.toUpperCase()}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onTriggerPrint(previewMode)}
                className="px-3 py-1.5 text-xs font-semibold bg-white text-slate-900 rounded hover:bg-slate-100 flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode(null)}
                className="p-1.5 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="w-full max-w-[210mm] bg-white p-8 shadow-xl rounded-b-lg">
            <PrintBiodataSheet record={record} mode={previewMode} />
          </div>
        </div>
      )}
    </div>
  );
}
