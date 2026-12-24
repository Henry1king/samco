'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MemberShell } from '../../components/MemberShell';
import { ApiError, apiRequest } from '../../lib/api';
import { clearSession, getSession } from '../../lib/session';

type DashboardData = {
  profile: {
    full_name: string;
    membership_number: string;
    status: string;
    phone: string;
    email: string;
    joined_at: string | null;
  };
  accountOverview: { savingsBalance: number | null; shareBalance: number | null; totalContributions: number | null; availability: 'not_implemented' };
  recentTransactions: unknown[];
  notifications: unknown[];
};

export default function MemberDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const session = getSession();
    if (!session || session.user.userType !== 'member') {
      clearSession();
      router.replace('/login');
      return;
    }

    apiRequest<DashboardData>('/members/me', { headers: { Authorization: `Bearer ${session.accessToken}` } })
      .then(setData)
      .catch((caught) => {
        if (caught instanceof ApiError && (caught.status === 401 || caught.status === 403)) {
          clearSession();
          router.replace('/login');
          return;
        }
        setError(caught instanceof ApiError ? caught.message : 'Unable to load member dashboard.');
      });
  }, [router]);

  return (
    <MemberShell title="Dashboard">
      {error && <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {!data && !error && <div className="grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((item) => <div key={item} className="h-32 animate-pulse rounded-[20px] bg-white" />)}</div>}

      {data && (
        <>
          <section className="overflow-hidden rounded-[24px] bg-[#103f2f] p-6 text-white sm:p-8"><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#f2c76c]">Member account</p><h2 className="mt-3 text-2xl font-bold sm:text-3xl">Welcome, {data.profile.full_name}</h2><div className="mt-6 flex flex-col gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs text-white/55">Membership number</p><p className="mt-1 font-bold text-[#f2c76c]">{data.profile.membership_number}</p></div><span className="w-fit rounded-full bg-emerald-400/15 px-3 py-1.5 text-xs font-bold capitalize text-emerald-100">{data.profile.status}</span></div></section>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[['Savings balance', data.accountOverview.savingsBalance], ['Share balance', data.accountOverview.shareBalance], ['Total contributions', data.accountOverview.totalContributions]].map(([label, value]) => (
              <article key={String(label)} className="rounded-[20px] border border-[#dde7e1] bg-white p-5"><p className="text-sm text-[#718078]">{String(label)}</p><p className="mt-4 text-2xl font-bold text-[#163129]">Not available</p><p className="mt-2 text-xs text-[#8d9a93]">Financial module coming soon</p></article>
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-[20px] border border-[#dde7e1] bg-white p-5 sm:p-6"><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#16704d]">Recent transactions</p><div className="mt-5 rounded-2xl bg-[#f7faf8] px-5 py-8 text-center"><p className="font-bold">No transactions available</p><p className="mt-2 text-sm text-[#718078]">Savings and transaction records are not implemented yet.</p></div></section>
            <section className="rounded-[20px] border border-[#dde7e1] bg-white p-5 sm:p-6"><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#16704d]">Notifications</p><div className="mt-5 rounded-2xl bg-[#f7faf8] px-5 py-8 text-center"><p className="font-bold">No notifications</p><p className="mt-2 text-sm text-[#718078]">New membership updates will appear here.</p></div></section>
          </div>
        </>
      )}
    </MemberShell>
  );
}
