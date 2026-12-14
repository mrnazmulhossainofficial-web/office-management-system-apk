import { useState, type FormEvent } from 'react';
import { Lock, ShieldCheck, KeyRound, UserCheck, Database } from 'lucide-react';
import type { AuthStatusResponse, SessionInfo, UiLang } from '../types/hris.ts';

interface AuthLockScreenProps {
  status: AuthStatusResponse;
  lang: UiLang;
  onToggleLang: () => void;
  onAuthenticated: (session: SessionInfo) => void;
}

export default function AuthLockScreen({
  status,
  lang,
  onToggleLang,
  onAuthenticated,
}: AuthLockScreenProps) {
  const [username, setUsername] = useState(
    status.operators.length > 0 ? status.operators[0].username : 'admin',
  );
  const [displayNameEn, setDisplayNameEn] = useState('Records Administrator');
  const [displayNameBn, setDisplayNameBn] = useState('রেকর্ডস প্রশাসক');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSetup = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\d{4,8}$/.test(pin.trim())) {
      setError(
        lang === 'bn'
          ? 'পিন অবশ্যই ৪ থেকে ৮ সংখ্যার হতে হবে।'
          : 'PIN must be 4 to 8 numeric digits.',
      );
      return;
    }
    if (pin.trim() !== confirmPin.trim()) {
      setError(
        lang === 'bn'
          ? 'দুটি পিন মিলছে না।'
          : 'PIN confirmation does not match.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          displayNameEn,
          displayNameBn,
          pin: pin.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Setup failed');
        return;
      }
      onAuthenticated({ token: data.token, operator: data.operator });
    } catch {
      setError('Network error while initializing local vault.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!pin.trim()) {
      setError(lang === 'bn' ? 'অপারেটর পিন দিন।' : 'Enter operator PIN.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: status.operators.length > 1 ? username : undefined,
          pin: pin.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid PIN');
        return;
      }
      onAuthenticated({ token: data.token, operator: data.operator });
    } catch {
      setError('Unable to reach local server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
        <div className="bg-slate-900 px-6 py-5 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-slate-200" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight leading-snug">
                {lang === 'bn' ? 'জনবল তথ্যভাণ্ডার (৩০-দফা)' : 'Personnel Biodata HRIS'}
              </h1>
              <p className="text-xs text-slate-400">
                {status.needsSetup
                  ? lang === 'bn'
                    ? 'প্রাথমিক অ্যাডমিন পিন সেটআপ'
                    : 'First-Run Local Vault Initialization'
                  : lang === 'bn'
                    ? 'অপারেটর পিন আনলক'
                    : 'Operator Terminal PIN Lock'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleLang}
            className="px-2.5 py-1 text-xs font-medium rounded border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            {lang === 'bn' ? 'EN' : 'বাংলা'}
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 px-3 py-2.5 rounded border border-red-200 bg-red-50 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {status.needsSetup ? (
            <form onSubmit={handleSetup} className="space-y-4">
              <div className="text-xs text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 rounded p-3">
                {lang === 'bn'
                  ? 'আপনার স্থানীয় কম্পিউটার ড্রাইভে এনক্রিপ্টেড (AES-256-GCM) তথ্যভাণ্ডার তৈরি করতে একজন অ্যাডমিন অপারেটর ও ৪–৮ সংখ্যার পিন নির্ধারণ করুন।'
                  : 'Create the initial Administrator PIN (4–8 digits) to initialize your encrypted local-drive personnel vault and protect sensitive NID & contact records.'}
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'bn' ? 'অপারেটর নাম (ইংরেজি)' : 'Administrator Name (English)'}
                  </label>
                  <input
                    type="text"
                    required
                    value={displayNameEn}
                    onChange={(e) => setDisplayNameEn(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1 font-bn">
                    {lang === 'bn' ? 'অপারেটর নাম (বাংলা)' : 'Administrator Name (Bangla)'}
                  </label>
                  <input
                    type="text"
                    value={displayNameBn}
                    onChange={(e) => setDisplayNameBn(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-bn focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'bn' ? 'ইউজার আইডি' : 'Operator Username'}
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'bn' ? 'নতুন পিন (৪–৮ সংখ্যা)' : 'New PIN (4–8 digits)'}
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    pattern="\d{4,8}"
                    maxLength={8}
                    required
                    placeholder="••••"
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular tracking-widest focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'bn' ? 'পিন নিশ্চিত করুন' : 'Confirm PIN'}
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    pattern="\d{4,8}"
                    maxLength={8}
                    required
                    placeholder="••••"
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono-tabular tracking-widest focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded hover:bg-slate-800 disabled:opacity-60 transition-colors"
              >
                <KeyRound className="w-4 h-4" />
                {submitting
                  ? lang === 'bn'
                    ? 'সংরক্ষণ করা হচ্ছে...'
                    : 'Initializing Vault...'
                  : lang === 'bn'
                    ? 'অ্যাডমিন পিন সেটআপ ও প্রবেশ করুন'
                    : 'Initialize Encrypted Vault & Enter'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleUnlock} className="space-y-4">
              {status.operators.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'bn' ? 'অপারেটর নির্বাচন করুন' : 'Select Operator Account'}
                  </label>
                  <div className="relative">
                    <select
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:border-slate-900"
                    >
                      {status.operators.map((op) => (
                        <option key={op.id} value={op.username}>
                          {lang === 'bn' ? op.displayNameBn : op.displayNameEn} ({op.role.toUpperCase()})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'bn' ? 'অপারেটর পিন' : 'Operator PIN'}
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  autoFocus
                  required
                  placeholder="Enter 4–8 digit PIN"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-2.5 text-base border border-slate-300 rounded font-mono-tabular tracking-widest focus:outline-none focus:border-slate-900"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded hover:bg-slate-800 disabled:opacity-60 transition-colors"
              >
                <Lock className="w-4 h-4" />
                {submitting
                  ? lang === 'bn'
                    ? 'যাচাই করা হচ্ছে...'
                    : 'Unlocking...'
                  : lang === 'bn'
                    ? 'টার্মিনাল আনলক করুন'
                    : 'Unlock Terminal'}
              </button>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'লোকাল ড্রাইভ ভল্ট' : 'Local Drive Vault'}
                </span>
                <span className="flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" />
                  {status.operators.length} {lang === 'bn' ? 'অ্যাকাউন্ট' : 'Operators'}
                </span>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
