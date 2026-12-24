'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell } from '../components/AuthShell';
import { ApiError, apiRequest } from '../lib/api';
import { SamcosSession, saveSession } from '../lib/session';

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (identifier.trim().length < 3) { setError('Enter your phone number or email address.'); return; }
    if (!password) { setError('Enter your password.'); return; }

    setLoading(true);
    try {
      const session = await apiRequest<SamcosSession>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      saveSession(session);

      if (session.user.userType === 'staff') {
        router.push('/staff');
      } else {
        router.push('/membership/status');
      }
    } catch (error) {
      setError(error instanceof ApiError ? error.message : 'Login could not be completed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Secure member access"
      title="Welcome back"
      subtitle="Sign in with the phone number or email address connected to your approved SAMCOS membership."
      asideTitle="Your cooperative account, in one place."
      asideText="Access approved member services and keep track of your cooperative journey."
    >
      <form onSubmit={submit} noValidate className="rounded-[24px] border border-[#dfe7e2] bg-white p-5 shadow-sm sm:p-7">
        {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <label className="block text-sm font-semibold" htmlFor="login-identifier">Phone number or email</label>
        <input id="login-identifier" className="mt-2 h-12 w-full rounded-xl border border-[#d5e0da] px-4 text-sm outline-none focus:border-[#16704d] focus:ring-4 focus:ring-[#16704d]/10" value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder="+234... or you@example.com" />

        <label className="mt-5 block text-sm font-semibold" htmlFor="login-password">Password</label>
        <div className="relative">
          <input id="login-password" type={showPassword ? 'text' : 'password'} className="mt-2 h-12 w-full rounded-xl border border-[#d5e0da] px-4 pr-14 text-sm outline-none focus:border-[#16704d] focus:ring-4 focus:ring-[#16704d]/10" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" />
          <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-[30px] text-xs font-bold text-[#16704d]">{showPassword ? 'Hide' : 'Show'}</button>
        </div>

        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-[#718078]">Approved member access only</span>
          <Link href="/forgot-password" className="font-bold text-[#16704d]">Forgot password?</Link>
        </div>

        <button disabled={loading} type="submit" className="mt-6 flex h-14 w-full items-center justify-center rounded-full bg-[#16704d] text-sm font-bold text-white shadow-lg shadow-[#16704d]/15 disabled:opacity-60">
          {loading ? 'Signing in…' : 'Sign in'}
        </button>

        <p className="mt-5 text-center text-sm text-[#718078]">Not a member yet? <Link href="/register" className="font-bold text-[#16704d]">Apply now</Link></p>
      </form>
    </AuthShell>
  );
}
