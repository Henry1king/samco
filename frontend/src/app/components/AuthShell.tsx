import Link from 'next/link';
import type { ReactNode } from 'react';

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  asideTitle,
  asideText,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  asideTitle: string;
  asideText: string;
}) {
  return (
    <main className="min-h-screen bg-[#f4f7f5] text-[#163129] lg:grid lg:grid-cols-[minmax(420px,0.78fr)_1.22fr]">
      <aside className="relative hidden overflow-hidden bg-[#103f2f] px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute -bottom-28 -left-24 h-96 w-96 rounded-full border-[70px] border-[#e7ad43]/25" />
        </div>
        <Link href="/" aria-label="SAMCOS home" className="relative flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-[#e7ad43] text-[#103f2f]">
            <span className="text-sm font-black">S</span>
          </span>
          <span className="text-lg font-bold tracking-[0.12em]">SAMCOS</span>
        </Link>

        <div className="relative max-w-md pb-10">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#f2c76c]">Member portal</p>
          <h2 className="mt-5 text-4xl font-bold leading-tight">{asideTitle}</h2>
          <p className="mt-5 leading-7 text-white/70">{asideText}</p>
        </div>

        <p className="relative text-sm text-white/45">Solar Access Multipurpose Cooperative Society Ltd.</p>
      </aside>

      <section className="flex min-h-screen items-center justify-center px-5 py-8 sm:px-8 lg:px-12">
        <div className="w-full max-w-xl">
          <div className="mb-7 lg:hidden">
            <Link href="/" className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-[#103f2f] text-sm font-black text-[#e7ad43]">S</span>
              <span className="font-bold tracking-[0.12em] text-[#103f2f]">SAMCOS</span>
            </Link>
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#16704d]">{eyebrow}</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-3 max-w-lg leading-7 text-[#718078]">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </main>
  );
}
