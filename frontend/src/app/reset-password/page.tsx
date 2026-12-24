'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell } from '../components/AuthShell';
import { ApiError, apiRequest } from '../lib/api';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    setIdentifier(sessionStorage.getItem('samcos_reset_identifier') ?? '');
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');

    if (identifier.trim().length < 3) {
      setError('Enter the phone number or email used for the reset request.');
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the complete six-digit reset code.');
      return;
    }
    if (newPassword.length < 10) {
      setError('Use at least 10 characters for the new password.');
      return;
    }
    if (!/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setError('The new password must include uppercase, lowercase and a number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await apiRequest<{ reset: true }>('/auth/password-reset/confirm', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim(), code, newPassword }),
      });
      sessionStorage.removeItem('samcos_reset_identifier');
      setSuccess(true);
    } catch (error) {
      setError(error instanceof ApiError ? error.message : 'Password reset could not be completed.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AuthShell
        eyebrow="Password reset"
        title="Password changed"
        subtitle="Your password was updated and existing sessions were revoked."
        asideTitle="Account secured."
        asideText="Sign in again using your new password."
      >
        <div className="rounded-[24px] border border-emerald-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-2xl font-bold text-[#16704d]">✓</div>
          <p className="mt-5 text-sm leading-6 text-[#718078]">Existing login sessions have been revoked for security.</p>
          <button type="button" onClick={() => router.push('/login')} className="mt-6 h-12 w-full rounded-full bg-[#16704d] text-sm font-bold text-white">Continue to login</button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="Password reset"
      title="Create a new password"
      subtitle="Enter the reset code issued to your registered phone number or email account."
      asideTitle="Secure recovery."
      asideText="Reset codes expire and may be invalidated after repeated use. Do not share the code with anyone."
    >
      <form onSubmit={submit} noValidate className="rounded-[24px] border border-[#dfe7e2] bg-white p-5 shadow-sm sm:p-7">
        {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <label htmlFor="reset-account" className="block text-sm font-semibold">Phone number or email</label>
        <input id="reset-account" value={identifier} onChange={(event) => setIdentifier(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#d5e0da] px-4 text-sm outline-none focus:border-[#16704d] focus:ring-4 focus:ring-[#16704d]/10" />

        <label htmlFor="reset-code" className="mt-5 block text-sm font-semibold">Six-digit reset code</label>
        <input id="reset-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, '').slice(0, 6))} className="mt-2 h-16 w-full rounded-2xl border border-[#d5e0da] px-4 text-center text-3xl font-bold tracking-[0.45em] outline-none focus:border-[#16704d] focus:ring-4 focus:ring-[#16704d]/10" placeholder="000000" />

        <label htmlFor="new-password" className="mt-5 block text-sm font-semibold">New password</label>
        <div className="relative">
          <input id="new-password" type={showPassword ? 'text' : 'password'} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#d5e0da] px-4 pr-14 text-sm outline-none focus:border-[#16704d] focus:ring-4 focus:ring-[#16704d]/10" placeholder="10 characters or more" />
          <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-[30px] text-xs font-bold text-[#16704d]">{showPassword ? 'Hide' : 'Show'}</button>
        </div>

        <label htmlFor="confirm-password" className="mt-5 block text-sm font-semibold">Confirm new password</label>
        <input id="confirm-password" type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#d5e0da] px-4 text-sm outline-none focus:border-[#16704d] focus:ring-4 focus:ring-[#16704d]/10" />

        <button disabled={loading} type="submit" className="mt-6 flex h-14 w-full items-center justify-center rounded-full bg-[#16704d] text-sm font-bold text-white disabled:opacity-60">
          {loading ? 'Updating password…' : 'Update password'}
        </button>

        <p className="mt-5 text-center text-sm text-[#718078]"><Link href="/forgot-password" className="font-bold text-[#16704d]">Request a new code</Link></p>
      </form>
    </AuthShell>
  );
}
