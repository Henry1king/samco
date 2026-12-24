export type StaffRoleOption = {
  code: string;
  label: string;
};

// Existing role codes from the project seed data. Keep as presentation options
// only until the backend exposes an authorized role-list endpoint.
export const staffRoleOptions: StaffRoleOption[] = [
  { code: 'chairman', label: 'Chairman' },
  { code: 'secretary', label: 'Secretary' },
  { code: 'treasurer', label: 'Treasurer' },
  { code: 'accountant', label: 'Accountant' },
  { code: 'membership_officer', label: 'Membership Officer' },
  { code: 'loan_officer', label: 'Loan Officer' },
  { code: 'solar_officer', label: 'Solar Officer' },
  { code: 'auditor', label: 'Auditor' },
];
