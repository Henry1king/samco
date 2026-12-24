export type MemberService = {
  id: string;
  name: string;
  summary: string;
  availability: 'coming-soon';
  category: 'financial' | 'energy' | 'support';
};

// Presentation data only. Replace this catalog with the client's service API
// when the corresponding backend endpoints and availability rules are ready.
export const memberServices: MemberService[] = [
  {
    id: 'savings',
    name: 'Savings',
    summary: 'View savings products, deposits and your verified balance.',
    availability: 'coming-soon',
    category: 'financial',
  },
  {
    id: 'shares',
    name: 'Shares',
    summary: 'Review share subscriptions and cooperative ownership details.',
    availability: 'coming-soon',
    category: 'financial',
  },
  {
    id: 'solar',
    name: 'Solar solutions',
    summary: 'Explore cooperative solar products and contribution plans.',
    availability: 'coming-soon',
    category: 'energy',
  },
  {
    id: 'loans',
    name: 'Member loans',
    summary: 'Find information about loan applications and repayment activity.',
    availability: 'coming-soon',
    category: 'financial',
  },
];
