export interface DurationParts {
  years: number;
  months: number;
  days: number;
  totalDays: number;
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function pad2(n: number): string {
  return String(Math.max(0, n)).padStart(2, '0');
}

export function calculateDateDuration(fromDateStr: string, toDateStr?: string): DurationParts {
  if (!fromDateStr) {
    return { years: 0, months: 0, days: 0, totalDays: 0 };
  }

  const start = new Date(`${fromDateStr}T00:00:00`);
  const end = toDateStr && toDateStr.trim() ? new Date(`${toDateStr}T00:00:00`) : new Date();
  end.setHours(0, 0, 0, 0);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return { years: 0, months: 0, days: 0, totalDays: 0 };
  }

  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();

  if (days < 0) {
    const prevMonthLastDay = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    days += prevMonthLastDay;
    months -= 1;
  }

  if (months < 0) {
    months += 12;
    years -= 1;
  }

  const totalDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return { years, months, days, totalDays };
}

export function formatDurationEn(parts: DurationParts): string {
  return `${pad2(parts.years)}y ${pad2(parts.months)}m ${pad2(parts.days)}d`;
}

export function formatDurationBn(parts: DurationParts): string {
  return `${toBanglaDigits(pad2(parts.years))} বঃ ${toBanglaDigits(pad2(parts.months))} মাঃ ${toBanglaDigits(pad2(parts.days))} দিঃ`;
}

export function formatAgeEn(dob: string): string {
  if (!dob) return '—';
  const parts = calculateDateDuration(dob);
  return `${parts.years}y ${parts.months}m`;
}

export function formatAgeBn(dob: string): string {
  if (!dob) return '—';
  const parts = calculateDateDuration(dob);
  return `${toBanglaDigits(parts.years)} বছর ${toBanglaDigits(parts.months)} মাস`;
}

export function formatDateDisplay(dateStr: string, lang: 'en' | 'bn'): string {
  if (!dateStr) return lang === 'bn' ? 'চলমান' : 'Present';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  const day = pad2(d.getDate());
  const month = pad2(d.getMonth() + 1);
  const year = String(d.getFullYear());
  const formatted = `${day}-${month}-${year}`;
  return lang === 'bn' ? toBanglaDigits(formatted) : formatted;
}

export function validateNidFormat(nid: string): { valid: boolean; messageEn: string; messageBn: string } {
  const cleaned = nid.replace(/[\s-]/g, '');
  if (!cleaned) {
    return {
      valid: false,
      messageEn: 'NID number is required',
      messageBn: 'জাতীয় পরিচয়পত্র নম্বর আবশ্যক',
    };
  }
  if (!/^\d+$/.test(cleaned)) {
    return {
      valid: false,
      messageEn: 'NID must contain digits only',
      messageBn: 'এনআইডি নম্বরে শুধুমাত্র সংখ্যা থাকতে হবে',
    };
  }
  if (![10, 13, 17].includes(cleaned.length)) {
    return {
      valid: false,
      messageEn: 'Must be 10 (Smart NID), 13, or 17 digits',
      messageBn: '১০ (স্মার্ট কার্ড), ১৩ অথবা ১৭ সংখ্যার হতে হবে',
    };
  }
  return {
    valid: true,
    messageEn: cleaned.length === 10 ? 'Valid Smart NID (10 digits)' : `Valid NID (${cleaned.length} digits)`,
    messageBn: cleaned.length === 10 ? 'বৈধ স্মার্ট এনআইডি (১০ সংখ্যা)' : `বৈধ এনআইডি (${toBanglaDigits(cleaned.length)} সংখ্যা)`,
  };
}

export const RANK_OPTIONS: Array<{ en: string; bn: string }> = [
  { en: 'Subedar Major', bn: 'সুবেদার মেজর' },
  { en: 'Subedar', bn: 'সুবেদার' },
  { en: 'Naib Subedar', bn: 'নায়েব সুবেদার' },
  { en: 'Havildar', bn: 'হাবিলদার' },
  { en: 'Naik', bn: 'নায়েক' },
  { en: 'Lance Naik', bn: 'ল্যান্স নায়েক' },
  { en: 'Sepoy / Soldier', bn: 'সিপাহী / সৈনিক' },
  { en: 'Senior Warrant Officer', bn: 'সিনিয়র ওয়ারেন্ট অফিসার' },
  { en: 'Warrant Officer', bn: 'ওয়ারেন্ট অফিসার' },
  { en: 'Sergeant', bn: 'সার্জেন্ট' },
  { en: 'Corporal', bn: 'কর্পোরাল' },
  { en: 'Office Superintendent', bn: 'অফিস সুপারিনটেনডেন্ট' },
  { en: 'Senior Clerk', bn: 'সিনিয়র ক্লার্ক' },
];

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const APR_RATING_OPTIONS: Array<{ en: string; bn: string }> = [
  { en: 'Outstanding', bn: 'অসাধারণ (Outstanding)' },
  { en: 'Above Average', bn: 'গড়ের ঊর্ধ্বে (Above Average)' },
  { en: 'High Average', bn: 'উচ্চ গড় (High Average)' },
  { en: 'Average', bn: 'গড় (Average)' },
  { en: 'Below Average', bn: 'গড়ের নিচে (Below Average)' },
  { en: 'Not Initiated', bn: 'প্রযোজ্য নয়' },
];
