'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell } from '../../components/AuthShell';
import { ApiError, apiRequest } from '../../lib/api';
import { SamcosSession, saveSession } from '../../lib/session';

export default function StaffLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (identifier.trim().length < 3 || !password) {
      setError('Enter your staff credentials.');
      return;
    }

    setLoading(true);
    try {
      const session = await apiRequest<SamcosSession>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      if (session.user.userType !== 'staff') {
        setError('This login is for authorized SAMCOS staff only.');
        return;
      }
      saveSession(session);
      router.push('/staff/dashboard');
    } catch (error) {
      setError(error instanceof ApiError ? error.message : 'Staff login could not be completed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Restricted staff access"
      title="Staff console"
      subtitle="Sign in with an authorized SAMCOS staff account. Administrative permissions are verified by the backend."
      asideTitle="Governance with accountability."
      asideText="Staff actions are protected by role-based permissions and recorded in the cooperative audit trail."
    >
      <form onSubmit={submit} noValidate className="rounded-[24px] border border-[#dfe7e2] bg-white p-5 shadow-sm sm:p-7">
        {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <label htmlFor="staff-identifier" className="block text-sm font-semibold">Staff phone or email</label>
        <input id="staff-identifier" value={identifier} onChange={(event) => setIdentifier(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#d5e0da] px-4 text-sm outline-none focus:border-[#16704d] focus:ring-4 focus:ring-[#16704d]/10" placeholder="Staff email or phone number" />

        <label htmlFor="staff-password" className="mt-5 block text-sm font-semibold">Password</label>
        <div className="relative">
          <input id="staff-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#d5e0da] px-4 pr-14 text-sm outline-none focus:border-[#16704d] focus:ring-4 focus:ring-[#16704d]/10" />
          <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-[30px] text-xs font-bold text-[#16704d]">{showPassword ? 'Hide' : 'Show'}</button>
        </div>

        <button disabled={loading} type="submit" className="mt-6 flex h-14 w-full items-center justify-center rounded-full bg-[#103f2f] text-sm font-bold text-white disabled:opacity-60">
          {loading ? 'Verifying…' : 'Enter staff console'}
        </button>

        <p className="mt-5 text-center text-sm"><Link href="/forgot-password" className="font-bold text-[#16704d]">Forgot staff password?</Link></p>
      </form>
    </AuthShell>
  );
}
