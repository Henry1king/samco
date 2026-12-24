'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { AuthShell } from '../components/AuthShell';
import { ApiError, apiRequest } from '../lib/api';

type FormState = {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  confirmPassword: string;
  residentialAddress: string;
  dateOfBirth: string;
  gender: 'male' | 'female' | 'other';
  occupation: string;
  nextOfKinName: string;
  nextOfKinPhone: string;
  nextOfKinRelationship: string;
  identificationType: 'NIN' | 'DL' | 'VC' | 'passport' | 'other';
  identificationNumber: string;
  declarationAccepted: boolean;
};

const initialForm: FormState = {
  fullName: '', phone: '', email: '', password: '', confirmPassword: '',
  residentialAddress: '', dateOfBirth: '', gender: 'male', occupation: '',
  nextOfKinName: '', nextOfKinPhone: '', nextOfKinRelationship: '',
  identificationType: 'NIN', identificationNumber: '', declarationAccepted: false,
};

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const update = (key: keyof FormState, value: string | boolean) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: '' }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (form.fullName.trim().length < 3) next.fullName = 'Enter your full name.';
    if (!/^\+?[0-9 ()-]{7,20}$/.test(form.phone.trim())) next.phone = 'Enter a valid phone number.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (form.password.length < 10) next.password = 'Use at least 10 characters.';
    else if (!/[A-Z]/.test(form.password) || !/[a-z]/.test(form.password) || !/[0-9]/.test(form.password)) next.password = 'Include uppercase, lowercase and a number.';
    if (form.confirmPassword !== form.password) next.confirmPassword = 'Passwords do not match.';
    if (form.residentialAddress.trim().length < 5) next.residentialAddress = 'Enter your residential address.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.dateOfBirth)) next.dateOfBirth = 'Enter your date of birth.';
    if (form.occupation.trim().length < 2) next.occupation = 'Enter your occupation.';
    if (form.nextOfKinName.trim().length < 3) next.nextOfKinName = 'Enter next-of-kin name.';
    if (form.nextOfKinRelationship.trim().length < 2) next.nextOfKinRelationship = 'Enter the relationship.';
    if (form.identificationNumber.trim().length < 3) next.identificationNumber = 'Enter your identification number.';
    if (!form.declarationAccepted) next.declarationAccepted = 'You must accept the declaration.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;

    setLoading(true);
    try {
      await apiRequest<{ applicationId: string; referenceNumber: string; status: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          password: form.password,
          residentialAddress: form.residentialAddress.trim(),
          dateOfBirth: form.dateOfBirth,
          gender: form.gender,
          occupation: form.occupation.trim(),
          nextOfKinName: form.nextOfKinName.trim(),
          nextOfKinPhone: form.nextOfKinPhone.trim() || undefined,
          nextOfKinRelationship: form.nextOfKinRelationship.trim(),
          identificationType: form.identificationType,
          identificationNumber: form.identificationNumber.trim(),
          declarationAccepted: true,
        }),
      });

      sessionStorage.setItem('samcos_applicant_phone', form.phone.trim());
      router.push('/verify-phone');
    } catch (error) {
      if (error instanceof ApiError) {
        setServerError(error.message);
      } else {
        setServerError('Registration could not be completed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const fieldClass = 'mt-2 h-12 w-full rounded-xl border border-[#d5e0da] bg-white px-4 text-sm outline-none transition placeholder:text-[#9aa8a1] focus:border-[#16704d] focus:ring-4 focus:ring-[#16704d]/10';

  return (
    <AuthShell
      eyebrow="Membership application"
      title="Join the cooperative"
      subtitle="Create your applicant profile. We will send a verification code to your phone before your application is reviewed."
      asideTitle="A stronger future starts with membership."
      asideText="Save together, access cooperative opportunities and participate in sustainable energy solutions."
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        {serverError && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{serverError}</div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-semibold">Full name<input className={fieldClass} value={form.fullName} onChange={(e) => update('fullName', e.target.value)} placeholder="As shown on identification" /></label>
          <label className="text-sm font-semibold">Phone number<input className={fieldClass} inputMode="tel" value={form.phone} onChange={(e) => update('phone', e.target.value)} placeholder="+234..." /></label>
          <label className="text-sm font-semibold sm:col-span-2">Email address<input className={fieldClass} type="email" value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="you@example.com" /></label>
          <label className="text-sm font-semibold">Password<div className="relative"><input className={`${fieldClass} pr-12`} type={showPassword ? 'text' : 'password'} value={form.password} onChange={(e) => update('password', e.target.value)} placeholder="10 characters or more" /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#16704d]">{showPassword ? 'Hide' : 'Show'}</button></div></label>
          <label className="text-sm font-semibold">Confirm password<input className={fieldClass} type={showPassword ? 'text' : 'password'} value={form.confirmPassword} onChange={(e) => update('confirmPassword', e.target.value)} placeholder="Repeat password" /></label>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-semibold">Date of birth<input className={fieldClass} type="date" value={form.dateOfBirth} onChange={(e) => update('dateOfBirth', e.target.value)} /></label>
          <label className="text-sm font-semibold">Gender<select className={fieldClass} value={form.gender} onChange={(e) => update('gender', e.target.value)}><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></label>
          <label className="text-sm font-semibold sm:col-span-2">Residential address<textarea className="mt-2 min-h-24 w-full resize-y rounded-xl border border-[#d5e0da] bg-white px-4 py-3 text-sm outline-none focus:border-[#16704d] focus:ring-4 focus:ring-[#16704d]/10" value={form.residentialAddress} onChange={(e) => update('residentialAddress', e.target.value)} placeholder="Enter your full address" /></label>
          <label className="text-sm font-semibold sm:col-span-2">Occupation<input className={fieldClass} value={form.occupation} onChange={(e) => update('occupation', e.target.value)} placeholder="Your occupation or trade" /></label>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-semibold">Next of kin name<input className={fieldClass} value={form.nextOfKinName} onChange={(e) => update('nextOfKinName', e.target.value)} /></label>
          <label className="text-sm font-semibold">Relationship<input className={fieldClass} value={form.nextOfKinRelationship} onChange={(e) => update('nextOfKinRelationship', e.target.value)} placeholder="e.g. Spouse or sibling" /></label>
          <label className="text-sm font-semibold">Identification type<select className={fieldClass} value={form.identificationType} onChange={(e) => update('identificationType', e.target.value)}><option value="NIN">NIN</option><option value="DL">Driver's licence</option><option value="VC">Voter's card</option><option value="passport">Passport</option><option value="other">Other</option></select></label>
          <label className="text-sm font-semibold">Identification number<input className={fieldClass} value={form.identificationNumber} onChange={(e) => update('identificationNumber', e.target.value)} /></label>
          <label className="text-sm font-semibold sm:col-span-2">Next-of-kin phone <span className="font-normal text-[#718078]">(optional)</span><input className={fieldClass} inputMode="tel" value={form.nextOfKinPhone} onChange={(e) => update('nextOfKinPhone', e.target.value)} /></label>
        </div>

        <label className="flex gap-3 rounded-xl border border-[#dfe7e2] bg-white p-4 text-sm leading-6">
          <input type="checkbox" checked={form.declarationAccepted} onChange={(e) => update('declarationAccepted', e.target.checked)} className="mt-1 h-4 w-4 accent-[#16704d]" />
          <span>I confirm that the information provided is accurate and I accept the membership declaration.</span>
        </label>

        {Object.entries(errors).map(([key, message]) => message ? <p key={key} className="text-sm text-red-600">{message}</p> : null)}

        <button disabled={loading} type="submit" className="flex h-14 w-full items-center justify-center rounded-full bg-[#16704d] px-6 text-sm font-bold text-white shadow-lg shadow-[#16704d]/15 transition hover:bg-[#103f2f] disabled:cursor-not-allowed disabled:opacity-60">
          {loading ? 'Submitting application…' : 'Submit application'}
        </button>

        <p className="text-center text-sm text-[#718078]">Already a member? <Link href="/login" className="font-bold text-[#16704d]">Sign in</Link></p>
      </form>
    </AuthShell>
  );
}
