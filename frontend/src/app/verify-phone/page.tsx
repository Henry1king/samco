'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell } from '../components/AuthShell';
import { ApiError, apiRequest } from '../lib/api';

export default function VerifyPhonePage() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [seconds, setSeconds] = useState(60);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setPhone(sessionStorage.getItem('samcos_applicant_phone') ?? '');
  }, []);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);

  const verify = async () => {
    setError('');
    setMessage('');
    if (!phone) { setError('Start by submitting a registration application.'); return; }
    if (!/^\d{6}$/.test(code)) { setError('Enter the complete six-digit OTP.'); return; }

    setLoading(true);
    try {
      const result = await apiRequest<{ verified: true; applicationStatus: string; statusToken: string; expiresIn: number }>('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ phone, code }),
      });
      setMessage('Phone verified successfully. Your application is now pending review.');
      sessionStorage.setItem('samcos_phone_verified', 'true');
      sessionStorage.setItem('samcos_applicant_status_token', result.statusToken);
      window.setTimeout(() => router.push('/membership/status'), 900);
    } catch (error) {
      setError(error instanceof ApiError ? error.message : 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setError('');
    setMessage('');
    if (!phone) { setError('Start by submitting a registration application.'); return; }

    setResending(true);
    try {
      await apiRequest<unknown>('/auth/otp/resend', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      });
      setSeconds(60);
      setMessage('A new verification code has been issued.');
    } catch (error) {
      setError(error instanceof ApiError ? error.message : 'Unable to resend the OTP.');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Phone verification"
      title="Enter your security code"
      subtitle="The six-digit code confirms your phone number. It does not approve your membership or create login access."
      asideTitle="One last step before review."
      asideText="Keep the code private and use it only to verify the phone number you registered with SAMCOS."
    >
      <div className="rounded-[24px] border border-[#dfe7e2] bg-white p-5 shadow-sm sm:p-7">
        {message && <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</div>}
        {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <label className="text-sm font-semibold" htmlFor="otp-code">Six-digit OTP</label>
        <input
          id="otp-code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
          className="mt-3 h-16 w-full rounded-2xl border border-[#cfdad3] px-4 text-center text-3xl font-bold tracking-[0.45em] outline-none focus:border-[#16704d] focus:ring-4 focus:ring-[#16704d]/10"
          placeholder="000000"
        />

        {phone && <p className="mt-3 text-sm text-[#718078]">Code sent to <span className="font-bold text-[#163129]">{phone}</span></p>}

        <button type="button" onClick={verify} disabled={loading} className="mt-6 flex h-14 w-full items-center justify-center rounded-full bg-[#16704d] text-sm font-bold text-white disabled:opacity-60">
          {loading ? 'Verifying…' : 'Verify phone number'}
        </button>

        <button type="button" onClick={resend} disabled={seconds > 0 || resending} className="mt-4 h-12 w-full rounded-full border border-[#bfd0c6] text-sm font-bold text-[#16704d] disabled:cursor-not-allowed disabled:text-[#94a399]">
          {resending ? 'Sending…' : seconds > 0 ? `Resend available in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : 'Resend OTP'}
        </button>

        <p className="mt-5 text-center text-sm text-[#718078]">Need to register again? <Link href="/register" className="font-bold text-[#16704d]">Back to registration</Link></p>
      </div>
    </AuthShell>
  );
}
