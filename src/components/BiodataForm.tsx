import { useState, type FormEvent } from 'react';
import {
  Camera,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Save,
  ArrowLeft,
  ArrowRight,
  User,
} from 'lucide-react';
import type { PersonnelRecord, UiLang } from '../types/hris.ts';
import {
  APR_RATING_OPTIONS,
  BLOOD_GROUPS,
  RANK_OPTIONS,
  calculateDateDuration,
  formatAgeBn,
  formatAgeEn,
  formatDurationBn,
  formatDurationEn,
  validateNidFormat,
} from '../utils/calculations.ts';
import PhotoCropperModal from './PhotoCropperModal.tsx';

interface BiodataFormProps {
  lang: UiLang;
  initialRecord?: PersonnelRecord | null;
  saving: boolean;
  onCancel: () => void;
  onSave: (record: PersonnelRecord, asDraft: boolean) => Promise<void>;
}

const DEFAULT_APR_YEARS = ['2025', '2024', '2023', '2022', '2021'];

function createEmptyRecord(): PersonnelRecord {
  const now = new Date().toISOString();
  return {
    id: '',
    status: 'active',
    createdAt: now,
    updatedAt: now,
    regNo: '',
    rankEn: '',
    rankBn: '',
    fullNameEn: '',
    fullNameBn: '',
    photoUrl: '',
    currentUnitEn: '',
    currentUnitBn: '',
    dob: '',
    enrollmentDate: '',
    currentRankDate: '',
    bloodGroup: 'B+',
    nidNo: '',
    passportNo: '',
    passportIssueDate: '',
    passportExpiryDate: '',
    cellPhone: '',
    whatsappNo: '',
    facebookId: '',
    email: '',
    presentAddressEn: '',
    presentAddressBn: '',
    permVillageEn: '',
    permVillageBn: '',
    permPostOfficeEn: '',
    permPostOfficeBn: '',
    permThanaEn: '',
    permThanaBn: '',
    permDistrictEn: '',
    permDistrictBn: '',
    civilEducation: [
      {
        id: 'edu-init-1',
        examEn: 'S.S.C.',
        examBn: 'এস.এস.সি.',
        groupEn: '',
        groupBn: '',
        resultEn: '',
        resultBn: '',
        passingYear: '',
      },
    ],
    otherQualEn: '',
    otherQualBn: '',
    skillsEn: '',
    skillsBn: '',
    professionalCourses: [],
    hobbyEn: '',
    hobbyBn: '',
    servicePostings: [],
    medalsEn: 'Nil',
    medalsBn: 'নাই',
    aprHistory: DEFAULT_APR_YEARS.map((y) => ({
      year: y,
      ratingEn: 'Above Average',
      ratingBn: 'গড়ের ঊর্ধ্বে (Above Average)',
      remarksEn: '',
      remarksBn: '',
    })),
    punishmentsEn: 'Nil',
    punishmentsBn: 'নাই',
    nearestRelNameEn: '',
    nearestRelNameBn: '',
    nearestRelUnitEn: '',
    nearestRelUnitBn: '',
    nearestRelMobile: '',
    fatherNameEn: '',
    fatherNameBn: '',
    fatherDeceased: false,
    fatherCell: '',
    motherNameEn: '',
    motherNameBn: '',
    motherDeceased: false,
    motherCell: '',
    spouseNameEn: '',
    spouseNameBn: '',
    spouseCell: '',
    children: [],
    emergencyNameEn: '',
    emergencyNameBn: '',
    emergencyRelationEn: '',
    emergencyRelationBn: '',
    emergencyMobile: '',
  };
}

export default function BiodataForm({
  lang,
  initialRecord,
  saving,
  onCancel,
  onSave,
}: BiodataFormProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [form, setForm] = useState<PersonnelRecord>(() =>
    initialRecord ? structuredClone(initialRecord) : createEmptyRecord(),
  );
  const [showCropper, setShowCropper] = useState(false);
  const [formError, setFormError] = useState('');

  const nidCheck = validateNidFormat(form.nidNo);
  const totalServiceParts = calculateDateDuration(form.enrollmentDate);

  const updateField = <K extends keyof PersonnelRecord>(key: K, value: PersonnelRecord[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleRankSelect = (enValue: string) => {
    const matched = RANK_OPTIONS.find((r) => r.en === enValue);
    setForm((prev) => ({
      ...prev,
      rankEn: enValue,
      rankBn: matched ? matched.bn : prev.rankBn,
    }));
  };

  const handleSubmit = async (e: FormEvent, asDraft = false) => {
    e.preventDefault();
    setFormError('');
    if (!form.regNo.trim() || !form.fullNameEn.trim()) {
      setFormError(
        lang === 'bn'
          ? 'রেজিমেন্টাল নম্বর এবং পূর্ণ নাম (ইংরেজি) অবশ্যই পূরণ করতে হবে।'
          : 'Regimental / Employee No and Full Name (English) are required.',
      );
      setStep(1);
      return;
    }
    await onSave({ ...form, status: asDraft ? 'draft' : 'active' }, asDraft);
  };

  const stepsMeta = [
    { id: 1 as const, en: '1. Identity & Contact', bn: '১. পরিচিতি ও যোগাযোগ' },
    { id: 2 as const, en: '2. Education & Skills', bn: '২. শিক্ষা ও দক্ষতা' },
    { id: 3 as const, en: '3. Service History', bn: '৩. চাকরির ইতিহাস' },
    { id: 4 as const, en: '4. APR & Discipline', bn: '৪. এপিআর ও শৃঙ্খলা' },
    { id: 5 as const, en: '5. Family & Emergency', bn: '৫. পরিবার ও জরুরি' },
  ];

  return (
    <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-5">
      {/* Sticky Top Form Header */}
      <div className="sticky top-0 z-20 bg-white border border-slate-200 rounded-lg px-5 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-14 rounded border border-slate-200 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
            {form.photoUrl ? (
              <img
                src={form.photoUrl}
                alt={form.fullNameEn || 'Passport photo'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-5 h-5 text-slate-400" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 truncate">
              <span className="font-mono-tabular">
                {form.regNo || (lang === 'bn' ? 'নতুন নথি' : 'NEW RECORD')}
              </span>
              {form.fullNameEn && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="truncate">
                    {lang === 'bn' && form.fullNameBn ? form.fullNameBn : form.fullNameEn}
                  </span>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5 font-mono-tabular">
              <span>
                {lang === 'bn' ? 'বয়স:' : 'Age:'}{' '}
                {lang === 'bn' ? formatAgeBn(form.dob) : formatAgeEn(form.dob)}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'bn' ? 'মোট চাকরি:' : 'Service:'}{' '}
                {form.enrollmentDate
                  ? lang === 'bn'
                    ? formatDurationBn(totalServiceParts)
                    : formatDurationEn(totalServiceParts)
                  : '—'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {lang === 'bn' ? 'বাতিল' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={(e) => handleSubmit(e, true)}
            className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded hover:bg-slate-200 whitespace-nowrap shrink-0"
          >
            {lang === 'bn' ? 'খসড়া সংরক্ষণ' : 'Save Draft'}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded hover:bg-slate-800 disabled:opacity-60 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            {saving
              ? lang === 'bn'
                ? 'সংরক্ষণ হচ্ছে...'
                : 'Saving...'
              : lang === 'bn'
                ? 'জীবনবৃত্তান্ত সংরক্ষণ'
                : 'Save Biodata'}
          </button>
        </div>
      </div>

      {formError && (
        <div className="px-4 py-3 rounded border border-red-200 bg-red-50 text-xs font-medium text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* 5-Tab Stepper */}
      <div className="bg-slate-100 p-1 rounded-lg border border-slate-200 flex items-center gap-1 overflow-x-auto">
        {stepsMeta.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStep(tab.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex-1 text-center ${
              step === tab.id
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200/70'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {lang === 'bn' ? tab.bn : tab.en}
          </button>
        ))}
      </div>

      {/* STEP 1: Identity & Contact (Points 1-13, 24-25) */}
      {step === 1 && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
          <div className="flex flex-col md:flex-row gap-6 items-start pb-6 border-b border-slate-100">
            {/* Passport Photo Drop / Cropper Box */}
            <div className="flex flex-col items-center gap-2.5 shrink-0">
              <div className="w-32 h-40 rounded border border-slate-300 bg-slate-50 overflow-hidden flex items-center justify-center">
                {form.photoUrl ? (
                  <img
                    src={form.photoUrl}
                    alt="Passport Preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center px-3">
                    <Camera className="w-6 h-6 text-slate-400 mx-auto mb-1" />
                    <span className="text-[11px] text-slate-500 block">3:4 Passport</span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowCropper(true)}
                className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'ছবি আপলোড ও ক্রপ' : 'Upload & Crop Photo'}
              </button>
            </div>

            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  1. {lang === 'bn' ? 'রেজিমেন্টাল / কর্মচারী নং *' : 'Regimental / Employee No *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BGB-48219"
                  value={form.regNo}
                  onChange={(e) => updateField('regNo', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  8. {lang === 'bn' ? 'রক্তের গ্রুপ' : 'Blood Group'}
                </label>
                <select
                  value={form.bloodGroup}
                  onChange={(e) => updateField('bloodGroup', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:border-slate-900"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  2. Rank (English)
                </label>
                <select
                  value={RANK_OPTIONS.some((r) => r.en === form.rankEn) ? form.rankEn : '__custom__'}
                  onChange={(e) => {
                    if (e.target.value !== '__custom__') handleRankSelect(e.target.value);
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white mb-1.5 focus:outline-none focus:border-slate-900"
                >
                  <option value="">-- Select Standard Rank --</option>
                  {RANK_OPTIONS.map((r) => (
                    <option key={r.en} value={r.en}>
                      {r.en} ({r.bn})
                    </option>
                  ))}
                  <option value="__custom__">Custom Rank</option>
                </select>
                <input
                  type="text"
                  placeholder="Rank in English"
                  value={form.rankEn}
                  onChange={(e) => updateField('rankEn', e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1 font-bn">
                  ২. পদবী (বাংলা)
                </label>
                <input
                  type="text"
                  placeholder="যেমন: সুবেদার মেজর"
                  value={form.rankBn}
                  onChange={(e) => updateField('rankBn', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-bn focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  3. Full Name (English) *
                </label>
                <input
                  type="text"
                  required
                  value={form.fullNameEn}
                  onChange={(e) => updateField('fullNameEn', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1 font-bn">
                  ৩. পূর্ণ নাম (বাংলা)
                </label>
                <input
                  type="text"
                  value={form.fullNameBn}
                  onChange={(e) => updateField('fullNameBn', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-bn focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Official Unit, Dates & IDs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  4. Current Unit / Branch (English)
                </label>
                <input
                  type="text"
                  value={form.currentUnitEn}
                  onChange={(e) => updateField('currentUnitEn', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1 font-bn">
                  ৪. বর্তমান ইউনিট / শাখা (বাংলা)
                </label>
                <input
                  type="text"
                  value={form.currentUnitBn}
                  onChange={(e) => updateField('currentUnitBn', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-bn focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                9. {lang === 'bn' ? 'জাতীয় পরিচয়পত্র (NID) নং' : 'National ID (NID) No'}
              </label>
              <input
                type="text"
                value={form.nidNo}
                onChange={(e) => updateField('nidNo', e.target.value.replace(/[^\d\s-]/g, ''))}
                placeholder="10, 13, or 17 digits"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular focus:outline-none focus:border-slate-900"
              />
              {form.nidNo && (
                <p
                  className={`mt-1 text-[11px] flex items-center gap-1 ${
                    nidCheck.valid ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {nidCheck.valid ? (
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3 h-3 shrink-0" />
                  )}
                  <span>{lang === 'bn' ? nidCheck.messageBn : nidCheck.messageEn}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                5. {lang === 'bn' ? 'জন্ম তারিখ' : 'Date of Birth'}
              </label>
              <input
                type="date"
                value={form.dob}
                onChange={(e) => updateField('dob', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular focus:outline-none focus:border-slate-900"
              />
              <p className="mt-1 text-[11px] text-slate-500 font-mono-tabular">
                {lang === 'bn' ? 'স্বয়ংক্রিয় বয়স:' : 'Auto Age:'}{' '}
                {lang === 'bn' ? formatAgeBn(form.dob) : formatAgeEn(form.dob)}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                6. {lang === 'bn' ? 'যোগদানের তারিখ' : 'Enrollment Date'}
              </label>
              <input
                type="date"
                value={form.enrollmentDate}
                onChange={(e) => updateField('enrollmentDate', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular focus:outline-none focus:border-slate-900"
              />
              <p className="mt-1 text-[11px] text-slate-500 font-mono-tabular">
                {lang === 'bn' ? 'মোট চাকরি:' : 'Total Service:'}{' '}
                {form.enrollmentDate
                  ? lang === 'bn'
                    ? formatDurationBn(totalServiceParts)
                    : formatDurationEn(totalServiceParts)
                  : '—'}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                7. {lang === 'bn' ? 'বর্তমান পদবীতে পদোন্নতির তারিখ' : 'Date of Present Rank'}
              </label>
              <input
                type="date"
                value={form.currentRankDate}
                onChange={(e) => updateField('currentRankDate', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                10a. {lang === 'bn' ? 'পাসপোর্ট নম্বর' : 'Passport No'}
              </label>
              <input
                type="text"
                value={form.passportNo}
                onChange={(e) => updateField('passportNo', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                10b. {lang === 'bn' ? 'ইস্যুর তারিখ' : 'Passport Issue Date'}
              </label>
              <input
                type="date"
                value={form.passportIssueDate}
                onChange={(e) => updateField('passportIssueDate', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                10c. {lang === 'bn' ? 'মেয়াদোত্তীর্ণের তারিখ' : 'Passport Expiry Date'}
              </label>
              <input
                type="date"
                value={form.passportExpiryDate}
                onChange={(e) => updateField('passportExpiryDate', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {/* Contact & Social (11-13) */}
          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                11. {lang === 'bn' ? 'মোবাইল নম্বর' : 'Cell Phone'}
              </label>
              <input
                type="text"
                value={form.cellPhone}
                onChange={(e) => updateField('cellPhone', e.target.value)}
                placeholder="+8801XXXXXXXXX"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                12. {lang === 'bn' ? 'হোয়াটসঅ্যাপ নম্বর' : 'WhatsApp No'}
              </label>
              <input
                type="text"
                value={form.whatsappNo}
                onChange={(e) => updateField('whatsappNo', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                13a. {lang === 'bn' ? 'ইমেইল ঠিকানা' : 'Email Address'}
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                13b. {lang === 'bn' ? 'ফেসবুক আইডি' : 'Facebook ID'}
              </label>
              <input
                type="text"
                value={form.facebookId}
                onChange={(e) => updateField('facebookId', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {/* Present & Permanent Address (24-25) */}
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  24. Present Address (English)
                </label>
                <textarea
                  rows={2}
                  value={form.presentAddressEn}
                  onChange={(e) => updateField('presentAddressEn', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1 font-bn">
                  ২৪. বর্তমান ঠিকানা (বাংলা)
                </label>
                <textarea
                  rows={2}
                  value={form.presentAddressBn}
                  onChange={(e) => updateField('presentAddressBn', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-bn focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-800 mb-2">
                25. {lang === 'bn' ? 'স্থায়ী ঠিকানা (গ্রাম, ডাকঘর, থানা/উপজেলা, জেলা)' : 'Permanent Address (Village, Post Office, Thana/Upazila, District)'}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder="Village (EN)"
                  value={form.permVillageEn}
                  onChange={(e) => updateField('permVillageEn', e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-slate-900"
                />
                <input
                  type="text"
                  placeholder="Post Office (EN)"
                  value={form.permPostOfficeEn}
                  onChange={(e) => updateField('permPostOfficeEn', e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-slate-900"
                />
                <input
                  type="text"
                  placeholder="Thana / Upazila (EN)"
                  value={form.permThanaEn}
                  onChange={(e) => updateField('permThanaEn', e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-slate-900"
                />
                <input
                  type="text"
                  placeholder="District (EN)"
                  value={form.permDistrictEn}
                  onChange={(e) => updateField('permDistrictEn', e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-slate-900"
                />
                <input
                  type="text"
                  placeholder="গ্রাম (বাংলা)"
                  value={form.permVillageBn}
                  onChange={(e) => updateField('permVillageBn', e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded font-bn focus:outline-none focus:border-slate-900"
                />
                <input
                  type="text"
                  placeholder="ডাকঘর (বাংলা)"
                  value={form.permPostOfficeBn}
                  onChange={(e) => updateField('permPostOfficeBn', e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded font-bn focus:outline-none focus:border-slate-900"
                />
                <input
                  type="text"
                  placeholder="থানা / উপজেলা (বাংলা)"
                  value={form.permThanaBn}
                  onChange={(e) => updateField('permThanaBn', e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded font-bn focus:outline-none focus:border-slate-900"
                />
                <input
                  type="text"
                  placeholder="জেলা (বাংলা)"
                  value={form.permDistrictBn}
                  onChange={(e) => updateField('permDistrictBn', e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded font-bn focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Education & Skills (Points 14-17, 22) */}
      {step === 2 && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
          {/* 14. Civil Education */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                14. {lang === 'bn' ? 'বেসামরিক শিক্ষাগত যোগ্যতা' : 'Civil Educational Qualifications'}
              </h3>
              <button
                type="button"
                onClick={() =>
                  updateField('civilEducation', [
                    ...form.civilEducation,
                    {
                      id: `edu-${Date.now()}`,
                      examEn: '',
                      examBn: '',
                      groupEn: '',
                      groupBn: '',
                      resultEn: '',
                      resultBn: '',
                      passingYear: '',
                    },
                  ])
                }
                className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded hover:bg-slate-200 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'শ্রেণি যোগ করুন' : 'Add Degree Row'}
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold">Exam (EN / BN)</th>
                    <th className="px-3 py-2 text-left font-semibold">Group / Subject (EN / BN)</th>
                    <th className="px-3 py-2 text-left font-semibold">Result / GPA (EN / BN)</th>
                    <th className="px-3 py-2 text-left font-semibold w-24">Year</th>
                    <th className="px-3 py-2 w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {form.civilEducation.map((row, idx) => (
                    <tr key={row.id}>
                      <td className="p-2 space-y-1">
                        <input
                          type="text"
                          placeholder="Exam (EN)"
                          value={row.examEn}
                          onChange={(e) => {
                            const next = [...form.civilEducation];
                            next[idx] = { ...row, examEn: e.target.value };
                            updateField('civilEducation', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded"
                        />
                        <input
                          type="text"
                          placeholder="পরীক্ষা (বাংলা)"
                          value={row.examBn}
                          onChange={(e) => {
                            const next = [...form.civilEducation];
                            next[idx] = { ...row, examBn: e.target.value };
                            updateField('civilEducation', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded font-bn"
                        />
                      </td>
                      <td className="p-2 space-y-1">
                        <input
                          type="text"
                          placeholder="Subject (EN)"
                          value={row.groupEn}
                          onChange={(e) => {
                            const next = [...form.civilEducation];
                            next[idx] = { ...row, groupEn: e.target.value };
                            updateField('civilEducation', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded"
                        />
                        <input
                          type="text"
                          placeholder="বিভাগ/বিষয় (বাংলা)"
                          value={row.groupBn}
                          onChange={(e) => {
                            const next = [...form.civilEducation];
                            next[idx] = { ...row, groupBn: e.target.value };
                            updateField('civilEducation', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded font-bn"
                        />
                      </td>
                      <td className="p-2 space-y-1">
                        <input
                          type="text"
                          placeholder="GPA / Class (EN)"
                          value={row.resultEn}
                          onChange={(e) => {
                            const next = [...form.civilEducation];
                            next[idx] = { ...row, resultEn: e.target.value };
                            updateField('civilEducation', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded"
                        />
                        <input
                          type="text"
                          placeholder="ফলাফল (বাংলা)"
                          value={row.resultBn}
                          onChange={(e) => {
                            const next = [...form.civilEducation];
                            next[idx] = { ...row, resultBn: e.target.value };
                            updateField('civilEducation', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded font-bn"
                        />
                      </td>
                      <td className="p-2 align-top">
                        <input
                          type="text"
                          placeholder="2015"
                          value={row.passingYear}
                          onChange={(e) => {
                            const next = [...form.civilEducation];
                            next[idx] = { ...row, passingYear: e.target.value };
                            updateField('civilEducation', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded font-mono-tabular"
                        />
                      </td>
                      <td className="p-2 align-top text-center">
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'civilEducation',
                              form.civilEducation.filter((_, i) => i !== idx),
                            )
                          }
                          className="p-1.5 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {form.civilEducation.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-slate-500">
                        No civil education rows added yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 15, 16, 22 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                15. Other Qualifications (English)
              </label>
              <input
                type="text"
                value={form.otherQualEn}
                onChange={(e) => updateField('otherQualEn', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1 font-bn">
                ১৫. অন্যান্য যোগ্যতা (বাংলা)
              </label>
              <input
                type="text"
                value={form.otherQualBn}
                onChange={(e) => updateField('otherQualBn', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-bn"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                16. Expertise / Special Skills (English)
              </label>
              <input
                type="text"
                placeholder="e.g. Sports, Singing, Computing"
                value={form.skillsEn}
                onChange={(e) => updateField('skillsEn', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1 font-bn">
                ১৬. বিশেষ দক্ষতা (বাংলা)
              </label>
              <input
                type="text"
                value={form.skillsBn}
                onChange={(e) => updateField('skillsBn', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-bn"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                22. Hobby (English)
              </label>
              <input
                type="text"
                value={form.hobbyEn}
                onChange={(e) => updateField('hobbyEn', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1 font-bn">
                ২২. শখ (বাংলা)
              </label>
              <input
                type="text"
                value={form.hobbyBn}
                onChange={(e) => updateField('hobbyBn', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-bn"
              />
            </div>
          </div>

          {/* 17. Professional Courses */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                17. {lang === 'bn' ? 'পেশাগত কোর্সসমূহ' : 'Professional Courses'}
              </h3>
              <button
                type="button"
                onClick={() =>
                  updateField('professionalCourses', [
                    ...form.professionalCourses,
                    {
                      id: `crs-${Date.now()}`,
                      courseNameEn: '',
                      courseNameBn: '',
                      instituteEn: '',
                      instituteBn: '',
                      resultEn: '',
                      resultBn: '',
                      year: '',
                    },
                  ])
                }
                className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded hover:bg-slate-200 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'কোর্স যোগ করুন' : 'Add Course Row'}
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold">Course Name (EN / BN)</th>
                    <th className="px-3 py-2 text-left font-semibold">Institution (EN / BN)</th>
                    <th className="px-3 py-2 text-left font-semibold">Result (EN / BN)</th>
                    <th className="px-3 py-2 text-left font-semibold w-24">Year</th>
                    <th className="px-3 py-2 w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {form.professionalCourses.map((crs, idx) => (
                    <tr key={crs.id}>
                      <td className="p-2 space-y-1">
                        <input
                          type="text"
                          placeholder="Course Name (EN)"
                          value={crs.courseNameEn}
                          onChange={(e) => {
                            const next = [...form.professionalCourses];
                            next[idx] = { ...crs, courseNameEn: e.target.value };
                            updateField('professionalCourses', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded"
                        />
                        <input
                          type="text"
                          placeholder="কোর্সের নাম (বাংলা)"
                          value={crs.courseNameBn}
                          onChange={(e) => {
                            const next = [...form.professionalCourses];
                            next[idx] = { ...crs, courseNameBn: e.target.value };
                            updateField('professionalCourses', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded font-bn"
                        />
                      </td>
                      <td className="p-2 space-y-1">
                        <input
                          type="text"
                          placeholder="Institute (EN)"
                          value={crs.instituteEn}
                          onChange={(e) => {
                            const next = [...form.professionalCourses];
                            next[idx] = { ...crs, instituteEn: e.target.value };
                            updateField('professionalCourses', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded"
                        />
                        <input
                          type="text"
                          placeholder="প্রতিষ্ঠান (বাংলা)"
                          value={crs.instituteBn}
                          onChange={(e) => {
                            const next = [...form.professionalCourses];
                            next[idx] = { ...crs, instituteBn: e.target.value };
                            updateField('professionalCourses', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded font-bn"
                        />
                      </td>
                      <td className="p-2 space-y-1">
                        <input
                          type="text"
                          placeholder="Result (EN)"
                          value={crs.resultEn}
                          onChange={(e) => {
                            const next = [...form.professionalCourses];
                            next[idx] = { ...crs, resultEn: e.target.value };
                            updateField('professionalCourses', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded"
                        />
                        <input
                          type="text"
                          placeholder="ফলাফল (বাংলা)"
                          value={crs.resultBn}
                          onChange={(e) => {
                            const next = [...form.professionalCourses];
                            next[idx] = { ...crs, resultBn: e.target.value };
                            updateField('professionalCourses', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded font-bn"
                        />
                      </td>
                      <td className="p-2 align-top">
                        <input
                          type="text"
                          placeholder="2022"
                          value={crs.year}
                          onChange={(e) => {
                            const next = [...form.professionalCourses];
                            next[idx] = { ...crs, year: e.target.value };
                            updateField('professionalCourses', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded font-mono-tabular"
                        />
                      </td>
                      <td className="p-2 align-top text-center">
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'professionalCourses',
                              form.professionalCourses.filter((_, i) => i !== idx),
                            )
                          }
                          className="p-1.5 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {form.professionalCourses.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-slate-500">
                        No professional courses recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: Service & Posting History (Point 18) */}
      {step === 3 && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                18. {lang === 'bn' ? 'চাকরিকালীন ইউনিটসমূহের ইতিহাস' : 'Service History & Units Served'}
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'bn'
                  ? 'হইতে এবং পর্যন্ত তারিখ দিলে প্রতিটি ইউনিটের মেয়াদ স্বয়ংক্রিয়ভাবে হিসাব হবে।'
                  : 'Duration is automatically calculated in English and Bangla from From/To dates.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                updateField('servicePostings', [
                  ...form.servicePostings,
                  {
                    id: `post-${Date.now()}`,
                    unitNameEn: '',
                    unitNameBn: '',
                    fromDate: '',
                    toDate: '',
                    isCurrent: false,
                    isAttachment: false,
                    remarksEn: '',
                    remarksBn: '',
                  },
                ])
              }
              className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded hover:bg-slate-800 flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'ইউনিট পোস্টিং যোগ করুন' : 'Add Unit Posting'}
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold">Unit Name (EN / BN)</th>
                  <th className="px-3 py-2 text-left font-semibold">From</th>
                  <th className="px-3 py-2 text-left font-semibold">To / Current</th>
                  <th className="px-3 py-2 text-left font-semibold">Auto Duration (EN / BN)</th>
                  <th className="px-3 py-2 text-left font-semibold">Status</th>
                  <th className="px-3 py-2 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {form.servicePostings.map((sp, idx) => {
                  const parts = calculateDateDuration(sp.fromDate, sp.isCurrent ? '' : sp.toDate);
                  return (
                    <tr key={sp.id}>
                      <td className="p-2 space-y-1 min-w-[210px]">
                        <input
                          type="text"
                          placeholder="Unit Name (EN)"
                          value={sp.unitNameEn}
                          onChange={(e) => {
                            const next = [...form.servicePostings];
                            next[idx] = { ...sp, unitNameEn: e.target.value };
                            updateField('servicePostings', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded"
                        />
                        <input
                          type="text"
                          placeholder="ইউনিটের নাম (বাংলা)"
                          value={sp.unitNameBn}
                          onChange={(e) => {
                            const next = [...form.servicePostings];
                            next[idx] = { ...sp, unitNameBn: e.target.value };
                            updateField('servicePostings', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded font-bn"
                        />
                      </td>
                      <td className="p-2 align-top">
                        <input
                          type="date"
                          value={sp.fromDate}
                          onChange={(e) => {
                            const next = [...form.servicePostings];
                            next[idx] = { ...sp, fromDate: e.target.value };
                            updateField('servicePostings', next);
                          }}
                          className="px-2 py-1 border border-slate-300 rounded font-mono-tabular"
                        />
                      </td>
                      <td className="p-2 align-top space-y-1.5">
                        <input
                          type="date"
                          disabled={sp.isCurrent}
                          value={sp.isCurrent ? '' : sp.toDate}
                          onChange={(e) => {
                            const next = [...form.servicePostings];
                            next[idx] = { ...sp, toDate: e.target.value };
                            updateField('servicePostings', next);
                          }}
                          className="px-2 py-1 border border-slate-300 rounded font-mono-tabular disabled:bg-slate-100"
                        />
                        <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={sp.isCurrent}
                            onChange={(e) => {
                              const next = [...form.servicePostings];
                              next[idx] = {
                                ...sp,
                                isCurrent: e.target.checked,
                                toDate: e.target.checked ? '' : sp.toDate,
                              };
                              updateField('servicePostings', next);
                            }}
                          />
                          <span>{lang === 'bn' ? 'বর্তমান ইউনিট' : 'Current Unit'}</span>
                        </label>
                      </td>
                      <td className="p-2 align-top font-mono-tabular whitespace-nowrap">
                        <div className="font-semibold text-slate-900">
                          {sp.fromDate ? formatDurationEn(parts) : '—'}
                        </div>
                        <div className="text-[11px] text-slate-500 font-bn">
                          {sp.fromDate ? formatDurationBn(parts) : '—'}
                        </div>
                      </td>
                      <td className="p-2 align-top">
                        <label className="flex items-center gap-1.5 text-[11px] font-medium text-amber-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={sp.isAttachment}
                            onChange={(e) => {
                              const next = [...form.servicePostings];
                              next[idx] = { ...sp, isAttachment: e.target.checked };
                              updateField('servicePostings', next);
                            }}
                          />
                          <span>{lang === 'bn' ? 'সংযুক্তি (Att)' : 'Attachment (Att)'}</span>
                        </label>
                      </td>
                      <td className="p-2 align-top text-center">
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'servicePostings',
                              form.servicePostings.filter((_, i) => i !== idx),
                            )
                          }
                          className="p-1.5 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {form.servicePostings.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500">
                      Click &ldquo;Add Unit Posting&rdquo; to record unit service history.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* STEP 4: APR, Awards & Discipline (Points 19-21) */}
      {step === 4 && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                19. Medals / Certificates / Insignia (English)
              </label>
              <textarea
                rows={2}
                value={form.medalsEn}
                onChange={(e) => updateField('medalsEn', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1 font-bn">
                ১৯. পদক / প্রশংসাপত্র / ইনসিগনিয়া (বাংলা)
              </label>
              <textarea
                rows={2}
                value={form.medalsBn}
                onChange={(e) => updateField('medalsBn', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-bn"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              20. {lang === 'bn' ? 'বিগত ৫ বছরের এপিআর (APR) মূল্যায়ন' : 'APR History (Last 5 Years)'}
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold w-24">Year</th>
                    <th className="px-3 py-2 text-left font-semibold">Rating (EN / BN)</th>
                    <th className="px-3 py-2 text-left font-semibold">Remarks (EN)</th>
                    <th className="px-3 py-2 text-left font-semibold">মন্তব্য (বাংলা)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {form.aprHistory.map((apr, idx) => (
                    <tr key={apr.year}>
                      <td className="p-2 font-mono-tabular font-semibold text-slate-900">
                        <input
                          type="text"
                          value={apr.year}
                          onChange={(e) => {
                            const next = [...form.aprHistory];
                            next[idx] = { ...apr, year: e.target.value };
                            updateField('aprHistory', next);
                          }}
                          className="w-20 px-2 py-1 border border-slate-300 rounded font-mono-tabular"
                        />
                      </td>
                      <td className="p-2">
                        <select
                          value={apr.ratingEn}
                          onChange={(e) => {
                            const matched = APR_RATING_OPTIONS.find((r) => r.en === e.target.value);
                            const next = [...form.aprHistory];
                            next[idx] = {
                              ...apr,
                              ratingEn: e.target.value,
                              ratingBn: matched ? matched.bn : apr.ratingBn,
                            };
                            updateField('aprHistory', next);
                          }}
                          className="w-full px-2 py-1.5 border border-slate-300 rounded bg-white"
                        >
                          {APR_RATING_OPTIONS.map((opt) => (
                            <option key={opt.en} value={opt.en}>
                              {opt.en} — {opt.bn}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={apr.remarksEn}
                          onChange={(e) => {
                            const next = [...form.aprHistory];
                            next[idx] = { ...apr, remarksEn: e.target.value };
                            updateField('aprHistory', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={apr.remarksBn}
                          onChange={(e) => {
                            const next = [...form.aprHistory];
                            next[idx] = { ...apr, remarksBn: e.target.value };
                            updateField('aprHistory', next);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded font-bn"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                21. Punishments (if any) — English
              </label>
              <input
                type="text"
                value={form.punishmentsEn}
                onChange={(e) => updateField('punishmentsEn', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1 font-bn">
                ২১. শাস্তি (যদি থাকে) — বাংলা
              </label>
              <input
                type="text"
                value={form.punishmentsBn}
                onChange={(e) => updateField('punishmentsBn', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-bn"
              />
            </div>
          </div>
        </div>
      )}

      {/* STEP 5: Family & Emergency (Points 23, 26-30) */}
      {step === 5 && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
          {/* 23. Nearest Relative in Defence */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              23. {lang === 'bn' ? 'বাহিনীতে কর্মরত নিকটাত্মীয় (যদি থাকে)' : 'Nearest Relative in Defence / Service'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Name (EN)"
                value={form.nearestRelNameEn}
                onChange={(e) => updateField('nearestRelNameEn', e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="নাম (বাংলা)"
                value={form.nearestRelNameBn}
                onChange={(e) => updateField('nearestRelNameBn', e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded font-bn"
              />
              <input
                type="text"
                placeholder="Mobile Number"
                value={form.nearestRelMobile}
                onChange={(e) => updateField('nearestRelMobile', e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular"
              />
              <input
                type="text"
                placeholder="Unit (EN)"
                value={form.nearestRelUnitEn}
                onChange={(e) => updateField('nearestRelUnitEn', e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="ইউনিট (বাংলা)"
                value={form.nearestRelUnitBn}
                onChange={(e) => updateField('nearestRelUnitBn', e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded font-bn"
              />
            </div>
          </div>

          {/* 26 & 27. Father & Mother */}
          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-slate-800">
                  26. {lang === 'bn' ? 'পিতার বিবরণ' : "Father's Details"}
                </h4>
                <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.fatherDeceased}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        fatherDeceased: e.target.checked,
                        fatherCell: e.target.checked ? '' : prev.fatherCell,
                      }))
                    }
                  />
                  <span>{lang === 'bn' ? 'মরহুম / প্রয়াত' : 'Late / Deceased'}</span>
                </label>
              </div>
              <input
                type="text"
                placeholder="Father's Name (EN)"
                value={form.fatherNameEn}
                onChange={(e) => updateField('fatherNameEn', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="পিতার নাম (বাংলা)"
                value={form.fatherNameBn}
                onChange={(e) => updateField('fatherNameBn', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-bn"
              />
              <input
                type="text"
                disabled={form.fatherDeceased}
                placeholder={form.fatherDeceased ? 'Deceased (N/A)' : "Father's Cell No"}
                value={form.fatherCell}
                onChange={(e) => updateField('fatherCell', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular disabled:bg-slate-100"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-slate-800">
                  27. {lang === 'bn' ? 'মাতার বিবরণ' : "Mother's Details"}
                </h4>
                <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.motherDeceased}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        motherDeceased: e.target.checked,
                        motherCell: e.target.checked ? '' : prev.motherCell,
                      }))
                    }
                  />
                  <span>{lang === 'bn' ? 'মরহুমা / প্রয়াত' : 'Late / Deceased'}</span>
                </label>
              </div>
              <input
                type="text"
                placeholder="Mother's Name (EN)"
                value={form.motherNameEn}
                onChange={(e) => updateField('motherNameEn', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="মাতার নাম (বাংলা)"
                value={form.motherNameBn}
                onChange={(e) => updateField('motherNameBn', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-bn"
              />
              <input
                type="text"
                disabled={form.motherDeceased}
                placeholder={form.motherDeceased ? 'Deceased (N/A)' : "Mother's Cell No"}
                value={form.motherCell}
                onChange={(e) => updateField('motherCell', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular disabled:bg-slate-100"
              />
            </div>
          </div>

          {/* 28. Spouse */}
          <div className="pt-4 border-t border-slate-100">
            <h4 className="text-xs font-semibold text-slate-800 mb-3">
              28. {lang === 'bn' ? 'স্ত্রী / স্বামীর বিবরণ' : "Spouse's Details"}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Spouse Name (EN)"
                value={form.spouseNameEn}
                onChange={(e) => updateField('spouseNameEn', e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="স্ত্রী/স্বামীর নাম (বাংলা)"
                value={form.spouseNameBn}
                onChange={(e) => updateField('spouseNameBn', e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded font-bn"
              />
              <input
                type="text"
                placeholder="Spouse Cell No"
                value={form.spouseCell}
                onChange={(e) => updateField('spouseCell', e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular"
              />
            </div>
          </div>

          {/* 29. Children */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold text-slate-800">
                29. {lang === 'bn' ? 'সন্তানদের বিবরণ' : 'Children Details'}
              </h4>
              <button
                type="button"
                onClick={() =>
                  updateField('children', [
                    ...form.children,
                    { id: `ch-${Date.now()}`, nameEn: '', nameBn: '', dob: '', gender: 'son' },
                  ])
                }
                className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded hover:bg-slate-200 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'সন্তান যোগ করুন' : 'Add Child'}
              </button>
            </div>
            <div className="space-y-2">
              {form.children.map((ch, idx) => (
                <div
                  key={ch.id}
                  className="grid grid-cols-1 md:grid-cols-5 gap-2 items-center border border-slate-200 rounded p-2.5"
                >
                  <input
                    type="text"
                    placeholder="Child Name (EN)"
                    value={ch.nameEn}
                    onChange={(e) => {
                      const next = [...form.children];
                      next[idx] = { ...ch, nameEn: e.target.value };
                      updateField('children', next);
                    }}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                  />
                  <input
                    type="text"
                    placeholder="সন্তানের নাম (বাংলা)"
                    value={ch.nameBn}
                    onChange={(e) => {
                      const next = [...form.children];
                      next[idx] = { ...ch, nameBn: e.target.value };
                      updateField('children', next);
                    }}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded font-bn"
                  />
                  <select
                    value={ch.gender}
                    onChange={(e) => {
                      const next = [...form.children];
                      next[idx] = { ...ch, gender: e.target.value as 'son' | 'daughter' };
                      updateField('children', next);
                    }}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    <option value="son">Son / পুত্র</option>
                    <option value="daughter">Daughter / কন্যা</option>
                  </select>
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={ch.dob}
                      onChange={(e) => {
                        const next = [...form.children];
                        next[idx] = { ...ch, dob: e.target.value };
                        updateField('children', next);
                      }}
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded font-mono-tabular"
                    />
                    <span className="text-[11px] font-mono-tabular text-slate-600 whitespace-nowrap">
                      {ch.dob ? formatAgeEn(ch.dob) : '—'}
                    </span>
                  </div>
                  <div className="text-right">
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          'children',
                          form.children.filter((_, i) => i !== idx),
                        )
                      }
                      className="p-1.5 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {form.children.length === 0 && (
                <p className="text-xs text-slate-500">No children rows added.</p>
              )}
            </div>
          </div>

          {/* 30. Emergency Contact */}
          <div className="pt-4 border-t border-slate-100">
            <h4 className="text-xs font-semibold text-red-700 mb-3">
              30. {lang === 'bn' ? 'জরুরি যোগাযোগের বিবরণ' : 'Emergency Contact (Required)'}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <input
                type="text"
                placeholder="Contact Name (EN)"
                value={form.emergencyNameEn}
                onChange={(e) => updateField('emergencyNameEn', e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="যোগাযোগকারীর নাম (বাংলা)"
                value={form.emergencyNameBn}
                onChange={(e) => updateField('emergencyNameBn', e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded font-bn"
              />
              <input
                type="text"
                placeholder="Relation (EN)"
                value={form.emergencyRelationEn}
                onChange={(e) => updateField('emergencyRelationEn', e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded"
              />
              <input
                type="text"
                placeholder="সম্পর্ক (বাংলা)"
                value={form.emergencyRelationBn}
                onChange={(e) => updateField('emergencyRelationBn', e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded font-bn"
              />
              <input
                type="text"
                placeholder="Emergency Mobile"
                value={form.emergencyMobile}
                onChange={(e) => updateField('emergencyMobile', e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular"
              />
            </div>
          </div>
        </div>
      )}

      {/* Bottom Step Navigation */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          disabled={step === 1}
          onClick={() => setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4 | 5)}
          className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 disabled:opacity-40 flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {lang === 'bn' ? 'পূর্ববর্তী ধাপ' : 'Previous Step'}
        </button>

        {step < 5 ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(5, s + 1) as 1 | 2 | 3 | 4 | 5)}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded hover:bg-slate-800 flex items-center gap-1.5"
          >
            {lang === 'bn' ? 'পরবর্তী ধাপ' : 'Next Step'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 rounded hover:bg-slate-800 flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            {lang === 'bn' ? 'চূড়ান্ত সংরক্ষণ করুন' : 'Complete & Save Biodata'}
          </button>
        )}
      </div>

      {showCropper && (
        <PhotoCropperModal
          lang={lang}
          initialImage={form.photoUrl}
          onClose={() => setShowCropper(false)}
          onSave={(cropped) => {
            updateField('photoUrl', cropped);
            setShowCropper(false);
          }}
        />
      )}
    </form>
  );
}
