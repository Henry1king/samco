'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell } from '../components/AuthShell';
import { ApiError, apiRequest } from '../lib/api';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (identifier.trim().length < 3) {
      setError('Enter your phone number or email address.');
      return;
    }

    setLoading(true);
    try {
      await apiRequest<{ message: string }>('/auth/password-reset/request', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      sessionStorage.setItem('samcos_reset_identifier', identifier.trim());
      setSent(true);
    } catch (error) {
      setError(error instanceof ApiError ? error.message : 'Unable to request a password reset.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Reset your password"
      subtitle="Request a verification code for an active SAMCOS member or staff account."
      asideTitle="Secure recovery starts with verification."
      asideText="A reset code is sent only to your registered communication channel and every existing session is revoked after a successful reset."
    >
      <form onSubmit={submit} noValidate className="rounded-[24px] border border-[#dfe7e2] bg-white p-5 shadow-sm sm:p-7">
        {sent && (
          <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800">
            If the account exists, a reset code has been issued.
            <button type="button" onClick={() => router.push('/reset-password')} className="ml-1 font-bold underline">
              Continue to reset
            </button>
          </div>
        )}
        {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <label htmlFor="reset-identifier" className="block text-sm font-semibold">Phone number or email</label>
        <input
          id="reset-identifier"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          className="mt-2 h-12 w-full rounded-xl border border-[#d5e0da] px-4 text-sm outline-none focus:border-[#16704d] focus:ring-4 focus:ring-[#16704d]/10"
          placeholder="+234... or you@example.com"
        />

        <button disabled={loading} type="submit" className="mt-6 flex h-14 w-full items-center justify-center rounded-full bg-[#16704d] text-sm font-bold text-white disabled:opacity-60">
          {loading ? 'Sending request…' : 'Send reset code'}
        </button>

        <p className="mt-5 text-center text-sm text-[#718078]">
          Remembered your password? <Link href="/login" className="font-bold text-[#16704d]">Sign in</Link>
        </p>
      </form>
    </AuthShell>
  );
}
