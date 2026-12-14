import { useEffect, useState, type FormEvent } from 'react';
import { UserPlus, Shield, History, Lock } from 'lucide-react';
import type { AuditLogEntry, OperatorProfile, Role, UiLang } from '../types/hris.ts';

interface SystemSettingsViewProps {
  lang: UiLang;
  currentOperator: OperatorProfile;
  authToken: string;
}

export default function SystemSettingsView({
  lang,
  currentOperator,
  authToken,
}: SystemSettingsViewProps) {
  const [operators, setOperators] = useState<OperatorProfile[]>([]);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    username: '',
    displayNameEn: '',
    displayNameBn: '',
    role: 'operator' as Role,
    pin: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isAdmin = currentOperator.role === 'admin';

  const loadAdminData = async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [opRes, logRes] = await Promise.all([
        fetch('/api/operators', { headers: { Authorization: `Bearer ${authToken}` } }),
        fetch('/api/audit-logs', { headers: { Authorization: `Bearer ${authToken}` } }),
      ]);
      if (opRes.ok) {
        const d = await opRes.json();
        setOperators(d.operators || []);
      }
      if (logRes.ok) {
        const d = await logRes.json();
        setLogs(d.logs || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [isAdmin]);

  const handleCreateOperator = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await fetch('/api/operators', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to add operator');
        return;
      }
      setSuccess(`Added ${form.role} operator (${form.username}).`);
      setForm({ username: '', displayNameEn: '', displayNameBn: '', role: 'operator', pin: '' });
      await loadAdminData();
    } catch {
      setError('Network error while adding operator.');
    }
  };

  const handleToggleActive = async (id: string) => {
    await fetch(`/api/operators/${id}/toggle`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    await loadAdminData();
  };

  if (!isAdmin) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center max-w-lg mx-auto">
        <Lock className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <h3 className="text-sm font-semibold text-slate-900">
          {lang === 'bn' ? 'অ্যাডমিনিস্ট্রেটর অনুমতি প্রয়োজন' : 'Administrator Privileges Required'}
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          {lang === 'bn'
            ? `আপনি বর্তমানে ${currentOperator.role.toUpperCase()} হিসেবে লগইন আছেন। ব্যবহারকারী ও অডিট লগ শুধুমাত্র অ্যাডমিন দেখতে পারবেন।`
            : `Signed in as ${currentOperator.displayNameEn} (${currentOperator.role.toUpperCase()}). Only Admins can manage operator PINs and audit logs.`}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Add Operator Form */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-slate-800" />
            <h3 className="text-sm font-semibold text-slate-900">
              {lang === 'bn' ? 'নতুন অপারেটর / ভিউয়ার যুক্ত করুন' : 'Create Operator / Viewer Account'}
            </h3>
          </div>

          {error && (
            <div className="px-3 py-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded">
              {error}
            </div>
          )}
          {success && (
            <div className="px-3 py-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded">
              {success}
            </div>
          )}

          <form onSubmit={handleCreateOperator} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Username *</label>
              <input
                type="text"
                required
                placeholder="e.g. clerk_01"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name (EN) *</label>
              <input
                type="text"
                required
                value={form.displayNameEn}
                onChange={(e) => setForm({ ...form, displayNameEn: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1 font-bn">পূর্ণ নাম (বাংলা)</label>
              <input
                type="text"
                value={form.displayNameBn}
                onChange={(e) => setForm({ ...form, displayNameBn: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded font-bn"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">RBAC Role *</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded bg-white"
                >
                  <option value="operator">Data Entry Operator</option>
                  <option value="viewer">Viewer (Read & Print)</option>
                  <option value="admin">Admin (Full CRUD)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">PIN (4–8 digits) *</label>
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  maxLength={8}
                  value={form.pin}
                  onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, '') })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded font-mono-tabular"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded hover:bg-slate-800"
            >
              Add Operator Account
            </button>
          </form>
        </div>

        {/* Operator Directory */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
            <Shield className="w-4 h-4 text-slate-800" />
            <h3 className="text-sm font-semibold text-slate-900">
              {lang === 'bn' ? 'নিবন্ধিত অপারেটর ও ভূমিকা' : 'Registered Operators & RBAC Roles'}
            </h3>
          </div>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold">Operator</th>
                <th className="px-4 py-2.5 text-left font-semibold">Username</th>
                <th className="px-4 py-2.5 text-left font-semibold">Role</th>
                <th className="px-4 py-2.5 text-left font-semibold">Status</th>
                <th className="px-4 py-2.5 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {operators.map((op) => (
                <tr key={op.id}>
                  <td className="px-4 py-2.5 font-medium text-slate-900">
                    {lang === 'bn' ? op.displayNameBn : op.displayNameEn}
                  </td>
                  <td className="px-4 py-2.5 font-mono-tabular text-slate-600">{op.username}</td>
                  <td className="px-4 py-2.5 uppercase font-mono-tabular text-slate-800 font-semibold">
                    {op.role}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={op.active ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                      {op.active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {op.id !== currentOperator.id && (
                      <button
                        type="button"
                        onClick={() => handleToggleActive(op.id)}
                        className="text-xs font-medium text-slate-700 hover:text-slate-950 underline"
                      >
                        {op.active ? 'Disable' : 'Enable'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Logs */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
          <History className="w-4 h-4 text-slate-800" />
          <h3 className="text-sm font-semibold text-slate-900">
            {lang === 'bn' ? 'সিস্টেম অডিট লগ' : 'Security & Data Audit Logs'}
          </h3>
        </div>
        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
              <tr>
                <th className="px-4 py-2 text-left font-semibold">Timestamp</th>
                <th className="px-4 py-2 text-left font-semibold">Actor</th>
                <th className="px-4 py-2 text-left font-semibold">Action</th>
                <th className="px-4 py-2 text-left font-semibold">Target</th>
                <th className="px-4 py-2 text-left font-semibold">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    Loading audit trail...
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2 font-mono-tabular text-slate-500 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-2 font-medium text-slate-800 whitespace-nowrap">
                      {log.actorName} ({log.actorRole})
                    </td>
                    <td className="px-4 py-2 font-mono-tabular text-slate-700 whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="px-4 py-2 font-mono-tabular text-slate-700 whitespace-nowrap">
                      {log.targetRegNo || '—'}
                    </td>
                    <td className="px-4 py-2 text-slate-700">{log.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
