'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MemberShell } from '../../components/MemberShell';
import { clearSession, getSession } from '../../lib/session';
import { memberServices } from '../../lib/memberServices';

const categoryLabel = {
  financial: 'Member finance',
  energy: 'Clean energy',
  support: 'Member support',
} as const;

function ServiceIcon({ serviceId }: { serviceId: string }) {
  const iconClass = 'h-6 w-6';

  if (serviceId === 'solar') {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={iconClass}>
        <circle cx="12" cy="12" r="3.5" stroke="currentColor" strokeWidth="1.7" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7m10 10 2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }

  if (serviceId === 'loans') {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={iconClass}>
        <path d="M4 19V9m5 10V5m5 14v-7m5 7V3M2 21h20" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (serviceId === 'shares') {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={iconClass}>
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M8 12h2l1.2-2.2L13 15l1.2-3H16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={iconClass}>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function MemberServicesPage() {
  const router = useRouter();

  useEffect(() => {
    const session = getSession();
    if (!session || session.user.userType !== 'member') {
      clearSession();
      router.replace('/login');
    }
  }, [router]);

  return (
    <MemberShell title="Member services">
      <section className="relative overflow-hidden rounded-[24px] bg-[#103f2f] p-6 text-white sm:p-8">
        <div className="relative max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#f2c76c]">Your cooperative</p>
          <h2 className="mt-3 text-2xl font-bold sm:text-3xl">Services designed for shared progress</h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/70 sm:text-base">
            SAMCOS is building member services for savings, shared ownership and sustainable energy. Services will appear here as they become available.
          </p>
        </div>
      </section>

      <section aria-labelledby="service-list-heading" className="mt-8">
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#16704d]">Service directory</p>
          <h2 id="service-list-heading" className="mt-2 text-xl font-bold">Available to members</h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {memberServices.map((service) => (
            <article key={service.id} className="flex min-h-52 flex-col rounded-[20px] border border-[#dde7e1] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#eaf4ef] text-[#16704d]">
                  <ServiceIcon serviceId={service.id} />
                </div>
                <span className="rounded-full bg-[#fff4d8] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[#876521]">Coming soon</span>
              </div>
              <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#829087]">{categoryLabel[service.category]}</p>
              <h3 className="mt-1 text-lg font-bold">{service.name}</h3>
              <p className="mt-2 text-sm leading-6 text-[#718078]">{service.summary}</p>
            </article>
          ))}
        </div>
      </section>

      <aside className="mt-6 rounded-[20px] border border-[#e7d8ae] bg-[#fffaf0] p-5 sm:p-6">
        <p className="font-bold text-[#5c4c2b]">Information only</p>
        <p className="mt-2 text-sm leading-6 text-[#766746]">
          This page describes planned service areas. It does not show account balances or enable deposits, share purchases, loan requests or payments. Those features will connect to verified SAMCOS APIs when provided.
        </p>
      </aside>
    </MemberShell>
  );
}
