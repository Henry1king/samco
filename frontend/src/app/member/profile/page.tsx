'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MemberShell } from '../../components/MemberShell';
import { ApiError, apiRequest } from '../../lib/api';
import { clearSession, getSession } from '../../lib/session';

type Profile = { full_name: string; membership_number: string; status: string; phone: string; email: string; residential_address: string; occupation: string; date_of_birth: string; gender: string; next_of_kin_name: string; next_of_kin_phone: string | null; next_of_kin_relationship: string | null; identification_type: string; identification_number: string; joined_at: string | null };
type DashboardData = { profile: Profile };

export default function MemberProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const session = getSession();
    if (!session || session.user.userType !== 'member') {
      clearSession(); router.replace('/login'); return;
    }
    apiRequest<DashboardData>('/members/me', { headers: { Authorization: `Bearer ${session.accessToken}` } })
      .then((data) => setProfile(data.profile))
      .catch((caught) => {
        if (caught instanceof ApiError && (caught.status === 401 || caught.status === 403)) { clearSession(); router.replace('/login'); return; }
        setError(caught instanceof ApiError ? caught.message : 'Unable to load profile.');
      });
  }, [router]);

  return <MemberShell title="My profile">
    {error && <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
    {!profile && !error && <div className="h-64 animate-pulse rounded-[24px] bg-white" />}
    {profile && <div className="grid gap-6 lg:grid-cols-[0.7fr_1.3fr]"><section className="rounded-[24px] bg-[#103f2f] p-6 text-white"><div className="grid h-20 w-20 place-items-center rounded-full bg-[#e7ad43] text-2xl font-bold text-[#103f2f]">{profile.full_name.charAt(0)}</div><h2 className="mt-5 text-2xl font-bold">{profile.full_name}</h2><p className="mt-2 text-sm text-[#f2c76c]">{profile.membership_number}</p><span className="mt-5 inline-flex rounded-full bg-emerald-400/15 px-3 py-1.5 text-xs font-bold capitalize text-emerald-100">{profile.status}</span></section>
      <section className="rounded-[24px] border border-[#dde7e1] bg-white p-5 sm:p-6"><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#16704d]">Registered information</p><dl className="mt-5 grid gap-5 sm:grid-cols-2">{[
        ['Phone', profile.phone], ['Email', profile.email], ['Date of birth', profile.date_of_birth], ['Gender', profile.gender], ['Occupation', profile.occupation], ['Residential address', profile.residential_address], ['Identification', `${profile.identification_type}: ${profile.identification_number}`], ['Next of kin', `${profile.next_of_kin_name}${profile.next_of_kin_relationship ? ` (${profile.next_of_kin_relationship})` : ''}`]
      ].map(([label, value]) => <div key={label} className="border-b border-[#edf2ef] pb-4"><dt className="text-sm text-[#718078]">{label}</dt><dd className="mt-1 break-words font-bold">{value || 'Not provided'}</dd></div>)}</dl><p className="mt-5 rounded-xl bg-[#f7faf8] px-4 py-3 text-xs leading-5 text-[#718078]">Profile editing is not enabled until the secure member profile update endpoint is implemented.</p></section></div>}
  </MemberShell>;
}
