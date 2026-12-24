'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { StaffShell } from '../../components/StaffShell';
import { ApiError, apiRequest } from '../../lib/api';
import { clearSession, getSession } from '../../lib/session';

type Application = {
  id: string;
  reference_number: string;
  status: 'submitted' | 'under_review' | 'information_requested' | 'approved' | 'rejected';
  submitted_at: string;
  full_name: string;
  phone: string;
  email: string;
  phone_verified_at: string | null;
  identification_type: string;
  identification_number: string;
  member_status: string;
  membership_number: string | null;
};

export default function MembershipManagementPage() {
  const router = useRouter();
  const [applications, setApplications] = useState<Application[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reason, setReason] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});

  const load = async () => {
    const session = getSession();
    if (!session || session.user.userType !== 'staff') {
      clearSession();
      router.replace('/staff/login');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<Application[]>(`/members/applications${filter ? `?status=${encodeURIComponent(filter)}` : ''}`, {
        headers: { Authorization: `Bearer ${session.accessToken}` },
      });
      setApplications(data);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        clearSession();
        router.replace('/staff/login');
        return;
      }
      setError(error instanceof ApiError ? error.message : 'Unable to load applications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [filter]);

  const decide = async (application: Application, decision: 'approve' | 'reject') => {
    const session = getSession();
    if (!session) return;
    if (decision === 'reject' && reason[application.id]?.trim().length < 3) {
      setError('A rejection reason is required.');
      return;
    }

    setBusy((current) => ({ ...current, [application.id]: true }));
    setError('');
    try {
      await apiRequest<unknown>(`/members/applications/${application.id}/${decision}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.accessToken}` },
        body: JSON.stringify(decision === 'reject' ? { reason: reason[application.id].trim() } : { reason: reason[application.id]?.trim() || undefined }),
      });
      await load();
    } catch (error) {
      setError(error instanceof ApiError ? error.message : `Unable to ${decision} application.`);
    } finally {
      setBusy((current) => ({ ...current, [application.id]: false }));
    }
  };

  return (
    <StaffShell title="Membership applications">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#16704d]">Application review</p><h2 className="mt-1 text-2xl font-bold">Applicant queue</h2></div>
        <select value={filter} onChange={(event) => setFilter(event.target.value)} className="h-11 rounded-xl border border-[#d5e0da] bg-white px-4 text-sm font-semibold outline-none">
          <option value="">All statuses</option>
          <option value="submitted">Submitted</option>
          <option value="under_review">Under review</option>
          <option value="information_requested">Information requested</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {loading ? (
        <div className="space-y-4">{[0, 1, 2].map((item) => <div key={item} className="h-44 animate-pulse rounded-[20px] bg-white" />)}</div>
      ) : applications.length === 0 ? (
        <div className="rounded-[20px] border border-[#dde7e1] bg-white p-10 text-center"><p className="font-bold">No applications found</p><p className="mt-2 text-sm text-[#718078]">Try another status filter.</p></div>
      ) : (
        <div className="space-y-4">
          {applications.map((application) => (
            <article key={application.id} className="rounded-[20px] border border-[#dde7e1] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-[#16704d]">{application.reference_number}</p><h3 className="mt-2 text-xl font-bold">{application.full_name}</h3><p className="mt-1 text-sm text-[#718078]">Submitted {new Date(application.submitted_at).toLocaleString()}</p></div>
                <span className={`inline-flex h-fit w-fit rounded-full px-3 py-1.5 text-xs font-bold ${application.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : application.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-[#fff3d1] text-[#8a6728]'}`}>{application.status.replaceAll('_', ' ')}</span>
              </div>

              <dl className="mt-5 grid gap-4 border-t border-[#edf2ef] pt-5 text-sm sm:grid-cols-2 xl:grid-cols-4">
                <div><dt className="text-[#718078]">Phone</dt><dd className="mt-1 font-bold">{application.phone}</dd></div>
                <div><dt className="text-[#718078]">Email</dt><dd className="mt-1 break-all font-bold">{application.email}</dd></div>
                <div><dt className="text-[#718078]">Identification</dt><dd className="mt-1 font-bold">{application.identification_type}: {application.identification_number}</dd></div>
                <div><dt className="text-[#718078]">Phone verification</dt><dd className="mt-1 font-bold">{application.phone_verified_at ? 'Verified' : 'Pending'}</dd></div>
              </dl>

              {application.membership_number && <div className="mt-5 rounded-xl border border-[#d9c27f] bg-[#fffaf0] px-4 py-3 text-sm"><span className="text-[#718078]">Membership number:</span> <strong className="ml-1 text-[#103f2f]">{application.membership_number}</strong></div>}

              {(application.status === 'submitted' || application.status === 'under_review' || application.status === 'information_requested') && (
                <div className="mt-5 grid gap-3 border-t border-[#edf2ef] pt-5 lg:grid-cols-[1fr_auto_auto]">
                  <input value={reason[application.id] ?? ''} onChange={(event) => setReason((current) => ({ ...current, [application.id]: event.target.value }))} className="h-11 rounded-xl border border-[#d5e0da] px-4 text-sm outline-none" placeholder="Optional approval note or rejection reason" />
                  <button type="button" disabled={busy[application.id]} onClick={() => decide(application, 'reject')} className="h-11 rounded-xl border border-red-200 px-5 text-sm font-bold text-red-700 disabled:opacity-50">Reject</button>
                  <button type="button" disabled={busy[application.id]} onClick={() => decide(application, 'approve')} className="h-11 rounded-xl bg-[#16704d] px-5 text-sm font-bold text-white disabled:opacity-50">Approve</button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </StaffShell>
  );
}
