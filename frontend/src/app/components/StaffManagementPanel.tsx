'use client';

import { FormEvent, useState } from 'react';
import { staffRoleOptions } from '../lib/staffManagementPreview';

type StaffPreview = {
  fullName: string;
  email: string;
  phone: string;
  roleCode: string;
};

export function StaffManagementPanel() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [preview, setPreview] = useState<StaffPreview | null>(null);

  const reviewDraft = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setPreview({
      fullName: String(formData.get('fullName') ?? '').trim(),
      email: String(formData.get('email') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim(),
      roleCode: String(formData.get('roleCode') ?? ''),
    });
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setPreview(null);
  };

  return (
    <>
      <section className="mt-6 rounded-[20px] border border-[#dde7e1] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#16704d]">Administration</p>
            <h2 className="mt-2 text-xl font-bold">Staff management</h2>
            <p className="mt-1 max-w-xl text-sm leading-6 text-[#718078]">
              Review a staff-account creation draft. This preview does not create an account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[#16704d] px-5 text-sm font-bold text-white transition hover:bg-[#103f2f]"
          >
            Add staff
          </button>
        </div>
      </section>

      {dialogOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#08271d]/60 p-4" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="staff-preview-title" className="my-6 w-full max-w-xl rounded-[24px] bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#16704d]">Staff management</p>
                <h2 id="staff-preview-title" className="mt-2 text-2xl font-bold">Add staff preview</h2>
              </div>
              <button type="button" aria-label="Close dialog" onClick={closeDialog} className="grid h-9 w-9 place-items-center rounded-full border border-[#d5e0da] text-lg text-[#718078]">×</button>
            </div>

            <div className="mt-5 rounded-xl border border-[#e7d8ae] bg-[#fffaf0] px-4 py-3 text-sm leading-6 text-[#766746]">
              Preview only — staff account creation is not connected because the backend endpoint is not available yet.
            </div>

            {!preview ? (
              <form onSubmit={reviewDraft} className="mt-6 space-y-4">
                <label className="block text-sm font-semibold">Full name<input name="fullName" required maxLength={150} className="mt-2 h-12 w-full rounded-xl border border-[#d5e0da] px-4 text-sm outline-none focus:border-[#16704d] focus:ring-4 focus:ring-[#16704d]/10" placeholder="Staff member's name" /></label>
                <label className="block text-sm font-semibold">Work email<input name="email" type="email" required maxLength={150} className="mt-2 h-12 w-full rounded-xl border border-[#d5e0da] px-4 text-sm outline-none focus:border-[#16704d] focus:ring-4 focus:ring-[#16704d]/10" placeholder="name@samcos.example" /></label>
                <label className="block text-sm font-semibold">Phone number<input name="phone" type="tel" required maxLength={20} className="mt-2 h-12 w-full rounded-xl border border-[#d5e0da] px-4 text-sm outline-none focus:border-[#16704d] focus:ring-4 focus:ring-[#16704d]/10" placeholder="+234..." /></label>
                <label className="block text-sm font-semibold">Proposed role<select name="roleCode" required defaultValue="" className="mt-2 h-12 w-full rounded-xl border border-[#d5e0da] bg-white px-4 text-sm outline-none focus:border-[#16704d] focus:ring-4 focus:ring-[#16704d]/10"><option value="" disabled>Select a staff role</option>{staffRoleOptions.map((role) => <option key={role.code} value={role.code}>{role.label}</option>)}</select></label>
                <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                  <button type="button" onClick={closeDialog} className="h-11 rounded-full border border-[#d5e0da] px-5 text-sm font-bold text-[#51645a]">Cancel</button>
                  <button type="submit" className="h-11 rounded-full bg-[#16704d] px-5 text-sm font-bold text-white">Preview details</button>
                </div>
              </form>
            ) : (
              <div className="mt-6">
                <h3 className="font-bold">Draft staff details</h3>
                <dl className="mt-4 grid gap-4 rounded-2xl bg-[#f7faf8] p-4 text-sm sm:grid-cols-2">
                  <div><dt className="text-[#718078]">Name</dt><dd className="mt-1 font-bold">{preview.fullName}</dd></div>
                  <div><dt className="text-[#718078]">Email</dt><dd className="mt-1 break-all font-bold">{preview.email}</dd></div>
                  <div><dt className="text-[#718078]">Phone</dt><dd className="mt-1 font-bold">{preview.phone}</dd></div>
                  <div><dt className="text-[#718078]">Role</dt><dd className="mt-1 font-bold">{staffRoleOptions.find((role) => role.code === preview.roleCode)?.label ?? preview.roleCode}</dd></div>
                </dl>
                <p role="status" className="mt-4 rounded-xl border border-[#d5e0da] px-4 py-3 text-sm leading-6 text-[#51645a]">No account was created and no data was sent to the server.</p>
                <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button type="button" onClick={() => setPreview(null)} className="h-11 rounded-full border border-[#d5e0da] px-5 text-sm font-bold text-[#51645a]">Edit draft</button>
                  <button type="button" onClick={closeDialog} className="h-11 rounded-full bg-[#16704d] px-5 text-sm font-bold text-white">Close</button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
