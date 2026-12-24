'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AuthShell } from '../../components/AuthShell';
import { ApiError, apiRequest } from '../../lib/api';
import { getSession } from '../../lib/session';

type MembershipStatus = {
  id: string;
  reference_number: string;
  status: 'submitted' | 'under_review' | 'information_requested' | 'approved' | 'rejected';
  submitted_at: string;
  decision_reason: string | null;
  phone_verified_at: string | null;
  member_status: string;
  membership_number: string | null;
  full_name: string;
};

export default function MembershipStatusPage() {
  const [status, setStatus] = useState<MembershipStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const session = getSession();
    const applicantToken = sessionStorage.getItem('samcos_applicant_status_token');
    const token = applicantToken ?? session?.accessToken;

    if (!token) {
      setError('A verified phone session or member login is required to view application status.');
      setLoading(false);
      return;
    }

    apiRequest<MembershipStatus>('/members/status/me', {
      headers: { Authorization: `Bearer ${token}` },
    }).then(setStatus).catch((caught) => {
      setError(caught instanceof ApiError ? caught.message : 'Unable to load membership status.');
    }).finally(() => setLoading(false));
  }, []);

  const statusLabel = status
    ? status.status === 'approved'
      ? 'Approved'
      : status.status === 'rejected'
        ? 'Rejected'
        : 'Pending approval'
    : '';

  return (
    <AuthShell
      eyebrow="Membership status"
      title="Your application journey"
      subtitle="Membership status and reference details are retrieved securely from SAMCOS."
      asideTitle="A transparent membership process."
      asideText="Application progress is reviewed by authorized cooperative staff before full member access is granted."
    >
      {loading && <div className="h-52 animate-pulse rounded-[24px] bg-white" />}
      {error && (
        <div className="space-y-4">
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
          <Link href="/login" className="inline-flex h-12 items-center justify-center rounded-full bg-[#16704d] px-6 text-sm font-bold text-white">Member login</Link>
        </div>
      )}

      {status && (
        <div className="space-y-4">
          <div className="rounded-[24px] border border-[#dfe7e2] bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#16704d]">{status.reference_number}</p><h2 className="mt-2 text-2xl font-bold">{status.full_name}</h2></div>
              <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold ${status.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : status.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-[#fff3d1] text-[#8a6728]'}`}>{statusLabel}</span>
            </div>

            <dl className="mt-6 grid gap-5 border-t border-[#edf2ef] pt-6 sm:grid-cols-2">
              <div><dt className="text-sm text-[#718078]">Application submitted</dt><dd className="mt-1 font-bold">{new Date(status.submitted_at).toLocaleString()}</dd></div>
              <div><dt className="text-sm text-[#718078]">Phone verification</dt><dd className="mt-1 font-bold">{status.phone_verified_at ? 'Verified' : 'Pending'}</dd></div>
              <div><dt className="text-sm text-[#718078]">Application status</dt><dd className="mt-1 font-bold">{status.status.replaceAll('_', ' ')}</dd></div>
              <div><dt className="text-sm text-[#718078]">Membership number</dt><dd className="mt-1 font-bold">{status.membership_number ?? 'Not yet allocated'}</dd></div>
            </dl>

            {status.status === 'rejected' && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <strong>Rejection reason:</strong> {status.decision_reason ?? 'No reason was provided.'}
              </div>
            )}
          </div>

          {status.status === 'approved' ? (
            <Link href="/member/dashboard" className="flex h-12 items-center justify-center rounded-full bg-[#16704d] px-6 text-sm font-bold text-white">Open member dashboard</Link>
          ) : (
            <Link href="/" className="flex h-12 items-center justify-center rounded-full border border-[#bfd0c6] px-6 text-sm font-bold text-[#16704d]">Return home</Link>
          )}
        </div>
      )}
    </AuthShell>
  );
}
