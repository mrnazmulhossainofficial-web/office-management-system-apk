import type { PersonnelRecord, PrintMode } from '../types/hris.ts';
import {
  calculateDateDuration,
  formatAgeBn,
  formatAgeEn,
  formatDateDisplay,
  formatDurationBn,
  formatDurationEn,
  toBanglaDigits,
} from '../utils/calculations.ts';

interface PrintBiodataSheetProps {
  record: PersonnelRecord;
  mode: PrintMode | 'combined';
}

function SingleLanguageA4Sheet({
  record,
  lang,
}: {
  record: PersonnelRecord;
  lang: 'en' | 'bn';
}) {
  const isBn = lang === 'bn';
  const totalService = calculateDateDuration(record.enrollmentDate);
  const rankService = calculateDateDuration(record.currentRankDate);

  const labels = {
    classification: isBn ? 'সীমিত' : 'RESTRICTED',
    title: isBn ? 'ব্যক্তিগত জীবনবৃত্তান্ত (৩০-দফা)' : 'PERSONNEL BIODATA SHEET (30-POINT OFFICIAL FORM)',
    subtitle: isBn
      ? `রেজিঃ নং: ${toBanglaDigits(record.regNo)} | বর্তমান ইউনিট: ${record.currentUnitBn || record.currentUnitEn}`
      : `Reg No: ${record.regNo} | Current Unit: ${record.currentUnitEn}`,
  };

  const rows: Array<{ no: string; label: string; value: React.ReactNode }> = [
    {
      no: isBn ? '০১' : '01',
      label: isBn ? 'রেজিমেন্টাল / কর্মচারী নং' : 'Regimental / Employee No',
      value: (
        <span className="font-mono-tabular font-semibold">
          {isBn ? toBanglaDigits(record.regNo) : record.regNo}
        </span>
      ),
    },
    {
      no: isBn ? '০২' : '02',
      label: isBn ? 'পদবী' : 'Rank',
      value: isBn ? record.rankBn || record.rankEn : record.rankEn,
    },
    {
      no: isBn ? '০৩' : '03',
      label: isBn ? 'পূর্ণ নাম' : 'Full Name',
      value: <span className="font-semibold">{isBn ? record.fullNameBn || record.fullNameEn : record.fullNameEn}</span>,
    },
    {
      no: isBn ? '০৪' : '04',
      label: isBn ? 'বর্তমান ইউনিট / শাখা' : 'Current Unit / Branch',
      value: isBn ? record.currentUnitBn || record.currentUnitEn : record.currentUnitEn,
    },
    {
      no: isBn ? '০৫' : '05',
      label: isBn ? 'জন্ম তারিখ ও বর্তমান বয়স' : 'Date of Birth & Age',
      value: `${formatDateDisplay(record.dob, lang)} (${isBn ? formatAgeBn(record.dob) : formatAgeEn(record.dob)})`,
    },
    {
      no: isBn ? '০৬' : '06',
      label: isBn ? 'যোগদানের তারিখ ও মোট চাকরিকাল' : 'Enrollment Date & Total Service',
      value: `${formatDateDisplay(record.enrollmentDate, lang)} (${
        record.enrollmentDate
          ? isBn
            ? formatDurationBn(totalService)
            : formatDurationEn(totalService)
          : '—'
      })`,
    },
    {
      no: isBn ? '০৭' : '07',
      label: isBn ? 'বর্তমান পদবীতে পদোন্নতির তারিখ' : 'Date of Present Rank',
      value: record.currentRankDate
        ? `${formatDateDisplay(record.currentRankDate, lang)} (${
            isBn ? formatDurationBn(rankService) : formatDurationEn(rankService)
          })`
        : '—',
    },
    {
      no: isBn ? '০৮' : '08',
      label: isBn ? 'রক্তের গ্রুপ' : 'Blood Group',
      value: <span className="font-semibold">{record.bloodGroup || '—'}</span>,
    },
    {
      no: isBn ? '০৯' : '09',
      label: isBn ? 'জাতীয় পরিচয়পত্র (NID) নং' : 'National ID (NID) No',
      value: (
        <span className="font-mono-tabular">
          {record.nidNo ? (isBn ? toBanglaDigits(record.nidNo) : record.nidNo) : '—'}
        </span>
      ),
    },
    {
      no: isBn ? '১০' : '10',
      label: isBn ? 'পাসপোর্ট নং (ইস্যু ও মেয়াদ)' : 'Passport No (Issue & Expiry)',
      value: record.passportNo
        ? `${record.passportNo} (${isBn ? 'ইস্যু:' : 'Issue:'} ${formatDateDisplay(record.passportIssueDate, lang)}, ${isBn ? 'মেয়াদ:' : 'Exp:'} ${formatDateDisplay(record.passportExpiryDate, lang)})`
        : isBn
          ? 'নাই'
          : 'Nil',
    },
    {
      no: isBn ? '১১' : '11',
      label: isBn ? 'মোবাইল নম্বর' : 'Cell Phone No',
      value: (
        <span className="font-mono-tabular">
          {record.cellPhone ? (isBn ? toBanglaDigits(record.cellPhone) : record.cellPhone) : '—'}
        </span>
      ),
    },
    {
      no: isBn ? '১২' : '12',
      label: isBn ? 'হোয়াটসঅ্যাপ নম্বর' : 'WhatsApp No',
      value: (
        <span className="font-mono-tabular">
          {record.whatsappNo ? (isBn ? toBanglaDigits(record.whatsappNo) : record.whatsappNo) : '—'}
        </span>
      ),
    },
    {
      no: isBn ? '১৩' : '13',
      label: isBn ? 'ইমেইল ও ফেসবুক আইডি' : 'Email & Facebook ID',
      value: `${record.email || '—'} / ${record.facebookId || '—'}`,
    },
    {
      no: isBn ? '১৪' : '14',
      label: isBn ? 'বেসামরিক শিক্ষাগত যোগ্যতা' : 'Civil Educational Qualifications',
      value:
        record.civilEducation.length > 0 ? (
          <table className="w-full border-collapse text-[8.5pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-500 px-1.5 py-0.5">{isBn ? 'পরীক্ষা' : 'Exam'}</th>
                <th className="border border-slate-500 px-1.5 py-0.5">{isBn ? 'বিভাগ / বিষয়' : 'Group / Subject'}</th>
                <th className="border border-slate-500 px-1.5 py-0.5">{isBn ? 'ফলাফল' : 'Result'}</th>
                <th className="border border-slate-500 px-1.5 py-0.5">{isBn ? 'সাল' : 'Year'}</th>
              </tr>
            </thead>
            <tbody>
              {record.civilEducation.map((ed) => (
                <tr key={ed.id}>
                  <td className="border border-slate-400 px-1.5 py-0.5">{isBn ? ed.examBn || ed.examEn : ed.examEn}</td>
                  <td className="border border-slate-400 px-1.5 py-0.5">{isBn ? ed.groupBn || ed.groupEn : ed.groupEn}</td>
                  <td className="border border-slate-400 px-1.5 py-0.5">{isBn ? ed.resultBn || ed.resultEn : ed.resultEn}</td>
                  <td className="border border-slate-400 px-1.5 py-0.5 font-mono-tabular">
                    {isBn ? toBanglaDigits(ed.passingYear) : ed.passingYear}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          '—'
        ),
    },
    {
      no: isBn ? '১৫' : '15',
      label: isBn ? 'অন্যান্য যোগ্যতা' : 'Other Qualifications',
      value: (isBn ? record.otherQualBn || record.otherQualEn : record.otherQualEn) || '—',
    },
    {
      no: isBn ? '১৬' : '16',
      label: isBn ? 'বিশেষ দক্ষতা / অভিজ্ঞতা' : 'Expertise / Special Skills',
      value: (isBn ? record.skillsBn || record.skillsEn : record.skillsEn) || '—',
    },
    {
      no: isBn ? '১৭' : '17',
      label: isBn ? 'পেশাগত কোর্সসমূহ' : 'Professional Courses',
      value:
        record.professionalCourses.length > 0 ? (
          <table className="w-full border-collapse text-[8.5pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-500 px-1.5 py-0.5">{isBn ? 'কোর্সের নাম' : 'Course Name'}</th>
                <th className="border border-slate-500 px-1.5 py-0.5">{isBn ? 'প্রতিষ্ঠান' : 'Institution'}</th>
                <th className="border border-slate-500 px-1.5 py-0.5">{isBn ? 'ফলাফল' : 'Result'}</th>
                <th className="border border-slate-500 px-1.5 py-0.5">{isBn ? 'সাল' : 'Year'}</th>
              </tr>
            </thead>
            <tbody>
              {record.professionalCourses.map((c) => (
                <tr key={c.id}>
                  <td className="border border-slate-400 px-1.5 py-0.5">{isBn ? c.courseNameBn || c.courseNameEn : c.courseNameEn}</td>
                  <td className="border border-slate-400 px-1.5 py-0.5">{isBn ? c.instituteBn || c.instituteEn : c.instituteEn}</td>
                  <td className="border border-slate-400 px-1.5 py-0.5">{isBn ? c.resultBn || c.resultEn : c.resultEn}</td>
                  <td className="border border-slate-400 px-1.5 py-0.5 font-mono-tabular">
                    {isBn ? toBanglaDigits(c.year) : c.year}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : isBn ? (
          'নাই'
        ) : (
          'Nil'
        ),
    },
    {
      no: isBn ? '১৮' : '18',
      label: isBn ? 'চাকরিকালীন ইউনিটসমূহের বিবরণ' : 'Service History / Units Served',
      value:
        record.servicePostings.length > 0 ? (
          <table className="w-full border-collapse text-[8.5pt]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-500 px-1.5 py-0.5">{isBn ? 'ইউনিটের নাম' : 'Unit Name'}</th>
                <th className="border border-slate-500 px-1.5 py-0.5">{isBn ? 'হইতে' : 'From'}</th>
                <th className="border border-slate-500 px-1.5 py-0.5">{isBn ? 'পর্যন্ত' : 'To'}</th>
                <th className="border border-slate-500 px-1.5 py-0.5">{isBn ? 'মেয়াদ' : 'Duration'}</th>
                <th className="border border-slate-500 px-1.5 py-0.5">{isBn ? 'ধরন' : 'Type'}</th>
              </tr>
            </thead>
            <tbody>
              {record.servicePostings.map((sp) => {
                const dur = calculateDateDuration(sp.fromDate, sp.isCurrent ? '' : sp.toDate);
                return (
                  <tr key={sp.id}>
                    <td className="border border-slate-400 px-1.5 py-0.5">{isBn ? sp.unitNameBn || sp.unitNameEn : sp.unitNameEn}</td>
                    <td className="border border-slate-400 px-1.5 py-0.5 font-mono-tabular">{formatDateDisplay(sp.fromDate, lang)}</td>
                    <td className="border border-slate-400 px-1.5 py-0.5 font-mono-tabular">
                      {sp.isCurrent ? (isBn ? 'বর্তমান' : 'Present') : formatDateDisplay(sp.toDate, lang)}
                    </td>
                    <td className="border border-slate-400 px-1.5 py-0.5 font-mono-tabular">
                      {isBn ? formatDurationBn(dur) : formatDurationEn(dur)}
                    </td>
                    <td className="border border-slate-400 px-1.5 py-0.5">
                      {sp.isAttachment ? (isBn ? 'সংযুক্তি (Att)' : 'Attachment (Att)') : isBn ? 'নিয়মিত' : 'Regular'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          '—'
        ),
    },
    {
      no: isBn ? '১৯' : '19',
      label: isBn ? 'পদক / সনদ / ইনসিগনিয়া' : 'Medals / Certificates / Insignia',
      value: (isBn ? record.medalsBn || record.medalsEn : record.medalsEn) || (isBn ? 'নাই' : 'Nil'),
    },
    {
      no: isBn ? '২০' : '20',
      label: isBn ? 'বিগত ৫ বছরের এপিআর (APR)' : 'APR History (Last 5 Years)',
      value:
        record.aprHistory.length > 0 ? (
          <div className="flex flex-wrap gap-x-3 gap-y-0.5">
            {record.aprHistory.map((a) => (
              <span key={a.year} className="font-mono-tabular">
                <strong>{isBn ? toBanglaDigits(a.year) : a.year}:</strong>{' '}
                {isBn ? a.ratingBn || a.ratingEn : a.ratingEn}
              </span>
            ))}
          </div>
        ) : (
          '—'
        ),
    },
    {
      no: isBn ? '২১' : '21',
      label: isBn ? 'শাস্তি (যদি থাকে)' : 'Punishments (if any)',
      value: (isBn ? record.punishmentsBn || record.punishmentsEn : record.punishmentsEn) || (isBn ? 'নাই' : 'Nil'),
    },
    {
      no: isBn ? '২২' : '22',
      label: isBn ? 'শখ' : 'Hobby',
      value: (isBn ? record.hobbyBn || record.hobbyEn : record.hobbyEn) || '—',
    },
    {
      no: isBn ? '২৩' : '23',
      label: isBn ? 'বাহিনীতে নিকটাত্মীয়' : 'Nearest Relative in Defence',
      value: record.nearestRelNameEn
        ? `${isBn ? record.nearestRelNameBn || record.nearestRelNameEn : record.nearestRelNameEn} · ${
            isBn ? record.nearestRelUnitBn || record.nearestRelUnitEn : record.nearestRelUnitEn
          }${record.nearestRelMobile ? ` · ${isBn ? toBanglaDigits(record.nearestRelMobile) : record.nearestRelMobile}` : ''}`
        : isBn
          ? 'নাই'
          : 'None',
    },
    {
      no: isBn ? '২৪' : '24',
      label: isBn ? 'বর্তমান ঠিকানা' : 'Present Address',
      value: (isBn ? record.presentAddressBn || record.presentAddressEn : record.presentAddressEn) || '—',
    },
    {
      no: isBn ? '২৫' : '25',
      label: isBn ? 'স্থায়ী ঠিকানা' : 'Permanent Address',
      value: isBn
        ? `গ্রাম: ${record.permVillageBn || record.permVillageEn}, ডাকঘর: ${record.permPostOfficeBn || record.permPostOfficeEn}, থানা: ${record.permThanaBn || record.permThanaEn}, জেলা: ${record.permDistrictBn || record.permDistrictEn}`
        : `Vill: ${record.permVillageEn}, P.O: ${record.permPostOfficeEn}, Thana: ${record.permThanaEn}, Dist: ${record.permDistrictEn}`,
    },
    {
      no: isBn ? '২৬' : '26',
      label: isBn ? 'পিতার নাম ও মোবাইল' : "Father's Name & Cell",
      value: `${isBn ? record.fatherNameBn || record.fatherNameEn : record.fatherNameEn}${
        record.fatherDeceased
          ? isBn
            ? ' (মরহুম)'
            : ' (Deceased)'
          : record.fatherCell
            ? ` · ${isBn ? toBanglaDigits(record.fatherCell) : record.fatherCell}`
            : ''
      }`,
    },
    {
      no: isBn ? '২৭' : '27',
      label: isBn ? 'মাতার নাম ও মোবাইল' : "Mother's Name & Cell",
      value: `${isBn ? record.motherNameBn || record.motherNameEn : record.motherNameEn}${
        record.motherDeceased
          ? isBn
            ? ' (মরহুমা)'
            : ' (Deceased)'
          : record.motherCell
            ? ` · ${isBn ? toBanglaDigits(record.motherCell) : record.motherCell}`
            : ''
      }`,
    },
    {
      no: isBn ? '২৮' : '28',
      label: isBn ? 'স্ত্রী / স্বামীর নাম ও মোবাইল' : "Spouse's Name & Cell",
      value: `${isBn ? record.spouseNameBn || record.spouseNameEn : record.spouseNameEn}${
        record.spouseCell ? ` · ${isBn ? toBanglaDigits(record.spouseCell) : record.spouseCell}` : ''
      }`,
    },
    {
      no: isBn ? '২৯' : '29',
      label: isBn ? 'সন্তানদের বিবরণ' : 'Children Details',
      value:
        record.children.length > 0 ? (
          <div className="space-y-0.5">
            {record.children.map((ch, i) => (
              <div key={ch.id}>
                {isBn ? `${toBanglaDigits(i + 1)}.` : `${i + 1}.`}{' '}
                {isBn ? ch.nameBn || ch.nameEn : ch.nameEn} ({formatDateDisplay(ch.dob, lang)},{' '}
                {isBn ? formatAgeBn(ch.dob) : formatAgeEn(ch.dob)})
              </div>
            ))}
          </div>
        ) : isBn ? (
          'প্রযোজ্য নয় / নাই'
        ) : (
          'Nil'
        ),
    },
    {
      no: isBn ? '৩০' : '30',
      label: isBn ? 'জরুরি যোগাযোগ' : 'Emergency Contact',
      value: `${isBn ? record.emergencyNameBn || record.emergencyNameEn : record.emergencyNameEn} (${
        isBn ? record.emergencyRelationBn || record.emergencyRelationEn : record.emergencyRelationEn
      }) · ${isBn ? toBanglaDigits(record.emergencyMobile) : record.emergencyMobile}`,
    },
  ];

  return (
    <div className={`bg-white text-black ${isBn ? 'font-bn' : ''}`}>
      <div className="text-center text-xs font-bold tracking-widest mb-2 border-b border-black pb-1">
        {labels.classification}
      </div>

      {/* Top Header with Passport Photo Top-Right */}
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex-1 pt-2">
          <h1 className="text-base font-bold uppercase tracking-wide">{labels.title}</h1>
          <p className="text-xs text-slate-700 mt-1">{labels.subtitle}</p>
        </div>
        <div className="w-[96px] h-[120px] border border-black shrink-0 overflow-hidden bg-slate-100 flex items-center justify-center">
          {record.photoUrl ? (
            <img
              src={record.photoUrl}
              alt={record.fullNameEn}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[9px] text-slate-500">PHOTO</span>
          )}
        </div>
      </div>

      {/* Exact 1-30 Numbered Table */}
      <table className="biodata-print-table w-full border-collapse text-[10.5px]">
        <tbody>
          {rows.map((row) => (
            <tr key={row.no}>
              <td className="w-10 text-center font-mono-tabular font-semibold border border-slate-800 px-1.5 py-1">
                {row.no}
              </td>
              <td className="w-[30%] font-semibold bg-slate-50 border border-slate-800 px-2 py-1">
                {row.label}
              </td>
              <td className="border border-slate-800 px-2 py-1">{row.value}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-6 pt-4 flex items-end justify-between text-xs">
        <div>
          <p className="font-mono-tabular">
            {isBn ? 'তারিখ:' : 'Date:'} {formatDateDisplay(new Date().toISOString().slice(0, 10), lang)}
          </p>
        </div>
        <div className="text-center border-t border-black px-8 pt-1">
          {isBn ? 'কর্মকর্তার / তথ্যধারীর স্বাক্ষর' : 'Signature of Personnel / Verifying Officer'}
        </div>
      </div>

      <div className="text-center text-xs font-bold tracking-widest mt-4 pt-1 border-t border-black">
        {labels.classification}
      </div>
    </div>
  );
}

function SideBySideBilingualSheet({ record }: { record: PersonnelRecord }) {
  const totalService = calculateDateDuration(record.enrollmentDate);
  const rankService = calculateDateDuration(record.currentRankDate);

  const dualRows: Array<{ no: string; labelEn: string; labelBn: string; valEn: string; valBn: string }> = [
    { no: '01', labelEn: 'Regimental No', labelBn: 'রেজিঃ নং', valEn: record.regNo, valBn: toBanglaDigits(record.regNo) },
    { no: '02', labelEn: 'Rank', labelBn: 'পদবী', valEn: record.rankEn, valBn: record.rankBn || record.rankEn },
    { no: '03', labelEn: 'Full Name', labelBn: 'পূর্ণ নাম', valEn: record.fullNameEn, valBn: record.fullNameBn || record.fullNameEn },
    { no: '04', labelEn: 'Current Unit', labelBn: 'বর্তমান ইউনিট', valEn: record.currentUnitEn, valBn: record.currentUnitBn || record.currentUnitEn },
    {
      no: '05',
      labelEn: 'Date of Birth & Age',
      labelBn: 'জন্ম তারিখ ও বয়স',
      valEn: `${formatDateDisplay(record.dob, 'en')} (${formatAgeEn(record.dob)})`,
      valBn: `${formatDateDisplay(record.dob, 'bn')} (${formatAgeBn(record.dob)})`,
    },
    {
      no: '06',
      labelEn: 'Enrollment & Total Service',
      labelBn: 'যোগদান ও চাকরিকাল',
      valEn: `${formatDateDisplay(record.enrollmentDate, 'en')} (${formatDurationEn(totalService)})`,
      valBn: `${formatDateDisplay(record.enrollmentDate, 'bn')} (${formatDurationBn(totalService)})`,
    },
    {
      no: '07',
      labelEn: 'Present Rank Date',
      labelBn: 'বর্তমান পদবীর তারিখ',
      valEn: `${formatDateDisplay(record.currentRankDate, 'en')} (${formatDurationEn(rankService)})`,
      valBn: `${formatDateDisplay(record.currentRankDate, 'bn')} (${formatDurationBn(rankService)})`,
    },
    { no: '08', labelEn: 'Blood Group', labelBn: 'রক্তের গ্রুপ', valEn: record.bloodGroup, valBn: record.bloodGroup },
    { no: '09', labelEn: 'NID No', labelBn: 'এনআইডি নং', valEn: record.nidNo || '—', valBn: toBanglaDigits(record.nidNo || '—') },
    { no: '10', labelEn: 'Passport No', labelBn: 'পাসপোর্ট নং', valEn: record.passportNo || 'Nil', valBn: record.passportNo || 'নাই' },
    { no: '11', labelEn: 'Cell Phone', labelBn: 'মোবাইল', valEn: record.cellPhone || '—', valBn: toBanglaDigits(record.cellPhone || '—') },
    { no: '12', labelEn: 'WhatsApp', labelBn: 'হোয়াটসঅ্যাপ', valEn: record.whatsappNo || '—', valBn: toBanglaDigits(record.whatsappNo || '—') },
    { no: '13', labelEn: 'Email / Facebook', labelBn: 'ইমেইল / ফেসবুক', valEn: `${record.email || '—'} / ${record.facebookId || '—'}`, valBn: `${record.email || '—'} / ${record.facebookId || '—'}` },
    {
      no: '14',
      labelEn: 'Civil Education',
      labelBn: 'শিক্ষাগত যোগ্যতা',
      valEn: record.civilEducation.map((e) => `${e.examEn} (${e.groupEn}, ${e.resultEn}, ${e.passingYear})`).join('; ') || '—',
      valBn: record.civilEducation.map((e) => `${e.examBn || e.examEn} (${e.groupBn || e.groupEn}, ${e.resultBn || e.resultEn}, ${toBanglaDigits(e.passingYear)})`).join('; ') || '—',
    },
    { no: '15', labelEn: 'Other Qualifications', labelBn: 'অন্যান্য যোগ্যতা', valEn: record.otherQualEn || '—', valBn: record.otherQualBn || record.otherQualEn || '—' },
    { no: '16', labelEn: 'Expertise / Skills', labelBn: 'বিশেষ দক্ষতা', valEn: record.skillsEn || '—', valBn: record.skillsBn || record.skillsEn || '—' },
    {
      no: '17',
      labelEn: 'Professional Courses',
      labelBn: 'পেশাগত কোর্স',
      valEn: record.professionalCourses.map((c) => `${c.courseNameEn} (${c.resultEn}, ${c.year})`).join('; ') || 'Nil',
      valBn: record.professionalCourses.map((c) => `${c.courseNameBn || c.courseNameEn} (${c.resultBn || c.resultEn}, ${toBanglaDigits(c.year)})`).join('; ') || 'নাই',
    },
    {
      no: '18',
      labelEn: 'Units Served',
      labelBn: 'চাকরিকালীন ইউনিট',
      valEn: record.servicePostings.map((s) => `${s.unitNameEn} [${formatDurationEn(calculateDateDuration(s.fromDate, s.isCurrent ? '' : s.toDate))}]`).join('; ') || '—',
      valBn: record.servicePostings.map((s) => `${s.unitNameBn || s.unitNameEn} [${formatDurationBn(calculateDateDuration(s.fromDate, s.isCurrent ? '' : s.toDate))}]`).join('; ') || '—',
    },
    { no: '19', labelEn: 'Medals / Awards', labelBn: 'পদক ও সনদ', valEn: record.medalsEn || 'Nil', valBn: record.medalsBn || 'নাই' },
    {
      no: '20',
      labelEn: 'APR (Last 5 Years)',
      labelBn: 'বিগত ৫ বছরের এপিআর',
      valEn: record.aprHistory.map((a) => `${a.year}: ${a.ratingEn}`).join(' | ') || '—',
      valBn: record.aprHistory.map((a) => `${toBanglaDigits(a.year)}: ${a.ratingBn || a.ratingEn}`).join(' | ') || '—',
    },
    { no: '21', labelEn: 'Punishments', labelBn: 'শাস্তি', valEn: record.punishmentsEn || 'Nil', valBn: record.punishmentsBn || 'নাই' },
    { no: '22', labelEn: 'Hobby', labelBn: 'শখ', valEn: record.hobbyEn || '—', valBn: record.hobbyBn || record.hobbyEn || '—' },
    { no: '23', labelEn: 'Nearest Relative in Defence', labelBn: 'বাহিনীতে নিকটাত্মীয়', valEn: `${record.nearestRelNameEn || 'None'} (${record.nearestRelUnitEn || '—'})`, valBn: `${record.nearestRelNameBn || record.nearestRelNameEn || 'নাই'} (${record.nearestRelUnitBn || '—'})` },
    { no: '24', labelEn: 'Present Address', labelBn: 'বর্তমান ঠিকানা', valEn: record.presentAddressEn || '—', valBn: record.presentAddressBn || record.presentAddressEn || '—' },
    { no: '25', labelEn: 'Permanent Address', labelBn: 'স্থায়ী ঠিকানা', valEn: `${record.permVillageEn}, ${record.permPostOfficeEn}, ${record.permThanaEn}, ${record.permDistrictEn}`, valBn: `${record.permVillageBn || record.permVillageEn}, ${record.permPostOfficeBn || record.permPostOfficeEn}, ${record.permThanaBn || record.permThanaEn}, ${record.permDistrictBn || record.permDistrictEn}` },
    { no: '26', labelEn: "Father's Name & Cell", labelBn: 'পিতার নাম ও মোবাইল', valEn: `${record.fatherNameEn} ${record.fatherDeceased ? '(Deceased)' : record.fatherCell}`, valBn: `${record.fatherNameBn || record.fatherNameEn} ${record.fatherDeceased ? '(মরহুম)' : toBanglaDigits(record.fatherCell)}` },
    { no: '27', labelEn: "Mother's Name & Cell", labelBn: 'মাতার নাম ও মোবাইল', valEn: `${record.motherNameEn} ${record.motherDeceased ? '(Deceased)' : record.motherCell}`, valBn: `${record.motherNameBn || record.motherNameEn} ${record.motherDeceased ? '(মরহুমা)' : toBanglaDigits(record.motherCell)}` },
    { no: '28', labelEn: "Spouse's Name & Cell", labelBn: 'স্ত্রী/স্বামীর নাম ও মোবাইল', valEn: `${record.spouseNameEn} ${record.spouseCell}`, valBn: `${record.spouseNameBn || record.spouseNameEn} ${toBanglaDigits(record.spouseCell)}` },
    { no: '29', labelEn: 'Children Details', labelBn: 'সন্তানদের বিবরণ', valEn: record.children.map((c) => `${c.nameEn} (${formatAgeEn(c.dob)})`).join(', ') || 'Nil', valBn: record.children.map((c) => `${c.nameBn || c.nameEn} (${formatAgeBn(c.dob)})`).join(', ') || 'নাই' },
    { no: '30', labelEn: 'Emergency Contact', labelBn: 'জরুরি যোগাযোগ', valEn: `${record.emergencyNameEn} (${record.emergencyRelationEn}) · ${record.emergencyMobile}`, valBn: `${record.emergencyNameBn || record.emergencyNameEn} (${record.emergencyRelationBn || record.emergencyRelationEn}) · ${toBanglaDigits(record.emergencyMobile)}` },
  ];

  return (
    <div className="bg-white text-black">
      <div className="text-center text-xs font-bold tracking-widest mb-2 border-b border-black pb-1 font-bn">
        সীমিত / RESTRICTED
      </div>
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <h1 className="text-sm font-bold uppercase tracking-wide">
            BILINGUAL PERSONNEL BIODATA (30-POINT) — <span className="font-bn">দ্বিভাষিক জীবনবৃত্তান্ত</span>
          </h1>
          <p className="text-xs text-slate-700 mt-1 font-mono-tabular">
            Reg No: {record.regNo} / <span className="font-bn">{toBanglaDigits(record.regNo)}</span>
          </p>
        </div>
        <div className="w-[84px] h-[108px] border border-black shrink-0 overflow-hidden bg-slate-100">
          {record.photoUrl && (
            <img src={record.photoUrl} alt={record.fullNameEn} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
          )}
        </div>
      </div>

      <table className="biodata-print-table w-full border-collapse text-[9.5px]">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-800 px-1.5 py-1 w-8 text-center">#</th>
            <th className="border border-slate-800 px-2 py-1 w-[22%]">Field (English)</th>
            <th className="border border-slate-800 px-2 py-1 w-[26%]">Value (English)</th>
            <th className="border border-slate-800 px-2 py-1 w-[22%] font-bn">তথ্য (বাংলা)</th>
            <th className="border border-slate-800 px-2 py-1 font-bn">বিবরণ (বাংলা)</th>
          </tr>
        </thead>
        <tbody>
          {dualRows.map((r) => (
            <tr key={r.no}>
              <td className="border border-slate-800 px-1.5 py-1 text-center font-mono-tabular font-semibold">{r.no}</td>
              <td className="border border-slate-800 px-2 py-1 font-semibold bg-slate-50">{r.labelEn}</td>
              <td className="border border-slate-800 px-2 py-1">{r.valEn}</td>
              <td className="border border-slate-800 px-2 py-1 font-semibold bg-slate-50 font-bn">{r.labelBn}</td>
              <td className="border border-slate-800 px-2 py-1 font-bn">{r.valBn}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="text-center text-xs font-bold tracking-widest mt-4 pt-1 border-t border-black font-bn">
        সীমিত / RESTRICTED
      </div>
    </div>
  );
}

export default function PrintBiodataSheet({ record, mode }: PrintBiodataSheetProps) {
  if (mode === 'combined') {
    return (
      <div>
        <div className="print-page-break">
          <SingleLanguageA4Sheet record={record} lang="en" />
        </div>
        <div className="mt-8 print:mt-0">
          <SingleLanguageA4Sheet record={record} lang="bn" />
        </div>
      </div>
    );
  }

  if (mode === 'bilingual') {
    return <SideBySideBilingualSheet record={record} />;
  }

  return <SingleLanguageA4Sheet record={record} lang={mode} />;
}
