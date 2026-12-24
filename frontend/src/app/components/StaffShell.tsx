'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ReactNode, useState } from 'react';
import { apiRequest } from '../lib/api';
import { clearSession, getSession } from '../lib/session';

export function StaffShell({ children, title }: { children: ReactNode; title: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const session = getSession();

  const logout = async () => {
    if (session?.refreshToken) {
      await apiRequest<{ loggedOut: boolean }>('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      }).catch(() => undefined);
    }
    clearSession();
    router.push('/staff/login');
  };

  return (
    <div className="min-h-screen bg-[#f4f7f5] text-[#163129] lg:flex">
      {open && <button aria-label="Close staff menu" onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-[#08271d]/50 lg:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-[#103f2f] text-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-20 items-center border-b border-white/10 px-6">
          <Link href="/staff/dashboard" className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#e7ad43] text-sm font-black text-[#103f2f]">S</span>
            <div><p className="font-bold tracking-[0.12em]">SAMCOS</p><p className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-white/55">Staff console</p></div>
          </Link>
        </div>

        <nav aria-label="Staff navigation" className="flex-1 space-y-1 px-4 py-6">
          <Link href="/staff/dashboard" className="flex h-12 items-center rounded-xl px-4 text-sm font-bold text-white/80 hover:bg-white/10 hover:text-white">Overview</Link>
          <Link href="/staff/memberships" className="flex h-12 items-center rounded-xl px-4 text-sm font-bold text-white/80 hover:bg-white/10 hover:text-white">Membership applications</Link>
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 px-2"><p className="truncate text-sm font-bold">{session?.user.fullName ?? 'SAMCOS staff'}</p><p className="mt-1 text-xs text-white/50">Authorized staff</p></div>
          <button type="button" onClick={logout} className="h-11 w-full rounded-xl border border-white/15 text-sm font-bold text-white/80 hover:bg-white/10">Sign out</button>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[#dde7e1] bg-white/95 px-5 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Open staff menu" onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-[#d5e0da] lg:hidden"><span className="text-lg">☰</span></button>
            <h1 className="text-lg font-bold sm:text-xl">{title}</h1>
          </div>
          <Link href="/" className="text-sm font-bold text-[#16704d]">Public website</Link>
        </header>
        <div className="p-5 sm:p-8">{children}</div>
      </main>
    </div>
  );
}
