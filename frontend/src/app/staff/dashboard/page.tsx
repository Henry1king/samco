'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { StaffShell } from '../../components/StaffShell';
import { apiRequest, ApiError } from '../../lib/api';
import { clearSession, getSession, hasSessionPermission } from '../../lib/session';
import { StaffManagementPanel } from '../../components/StaffManagementPanel';

type Overview = {
  statistics: {
    registeredMembers: number;
    pendingApplications: number;
    approvedMembers: number;
    rejectedApplications: number;
  };
  recentActivity: Array<{ id: string | number; action: string; entity_type: string | null; created_at: string; actor_name: string | null; details: unknown }>;
};

export default function StaffDashboardPage() {
  const router = useRouter();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [error, setError] = useState('');
  const [canManageStaff, setCanManageStaff] = useState(false);

  useEffect(() => {
    const session = getSession();
    if (!session || session.user.userType !== 'staff') {
      clearSession();
      router.replace('/staff/login');
      return;
    }

    setCanManageStaff(hasSessionPermission(session, 'users.manage'));

    apiRequest<Overview>('/members/overview', {
      headers: { Authorization: `Bearer ${session.accessToken}` },
    }).then(setOverview).catch((error) => {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        clearSession();
        router.replace('/staff/login');
        return;
      }
      setError(error instanceof ApiError ? error.message : 'Unable to load dashboard data.');
    });
  }, [router]);

  const cards = overview ? [
    { label: 'Registered members', value: overview.statistics.registeredMembers, tone: 'bg-[#eaf4ef] text-[#16704d]' },
    { label: 'Pending applications', value: overview.statistics.pendingApplications, tone: 'bg-[#fff7df] text-[#9a7025]' },
    { label: 'Approved members', value: overview.statistics.approvedMembers, tone: 'bg-[#eaf4ef] text-[#16704d]' },
    { label: 'Rejected applications', value: overview.statistics.rejectedApplications, tone: 'bg-[#fbeaea] text-[#9e4545]' },
  ] : [];

  return (
    <StaffShell title="Dashboard overview">
      {error && <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {!overview && !error && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((item) => <div key={item} className="h-32 animate-pulse rounded-[20px] bg-white" />)}</div>}

      {overview && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => (
              <article key={card.label} className="rounded-[20px] border border-[#dde7e1] bg-white p-5 shadow-sm">
                <div className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${card.tone}`}>Live data</div>
                <p className="mt-5 text-3xl font-bold text-[#163129]">{card.value}</p>
                <p className="mt-1 text-sm text-[#718078]">{card.label}</p>
              </article>
            ))}
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
            <section className="rounded-[20px] border border-[#dde7e1] bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#16704d]">Membership queue</p><h2 className="mt-2 text-xl font-bold">Applications</h2></div><Link href="/staff/memberships" className="text-sm font-bold text-[#16704d]">View all →</Link></div>
              <div className="mt-6 flex min-h-32 items-center justify-center rounded-2xl bg-[#f7faf8] text-center"><div><p className="text-3xl font-bold text-[#103f2f]">{overview.statistics.pendingApplications}</p><p className="mt-1 text-sm text-[#718078]">applications awaiting review</p></div></div>
            </section>

            <section className="rounded-[20px] border border-[#dde7e1] bg-white p-5 sm:p-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#16704d]">Recent activity</p>
              <div className="mt-5 space-y-4">
                {overview.recentActivity.length === 0 && <p className="text-sm text-[#718078]">No recent administrative activity.</p>}
                {overview.recentActivity.slice(0, 6).map((activity) => (
                  <div key={activity.id} className="border-b border-[#edf2ef] pb-3 last:border-0">
                    <p className="text-sm font-bold">{activity.action.replaceAll('.', ' ')}</p>
                    <p className="mt-1 text-xs text-[#718078]">{activity.actor_name ?? 'System'} · {new Date(activity.created_at).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {canManageStaff && <StaffManagementPanel />}
        </>
      )}
    </StaffShell>
  );
}
