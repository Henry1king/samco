-- Seed 002: initial cooperative policy settings.
-- Every value below comes from the blueprint's "Proposed initial value" table and is marked 'proposed'.
-- SAMCOS must confirm them against the registered bye-laws, then a Super Admin marks them 'confirmed'.
-- Values the blueprint does NOT give (interest rates, loan rules, withdrawal policy, dividend method...)
-- are deliberately NOT seeded. Safe to run repeatedly.

INSERT INTO system_settings (key, value, description, status) VALUES
  ('organisation.name',                 '"Solar Access Multipurpose Cooperative Society Ltd"', 'Registered name', 'confirmed'),
  ('organisation.slogan',               '"Together for Sustainable Energy and Shared Prosperity."', 'Official slogan', 'confirmed'),
  ('system.currency',                   '"NGN"',            'Currency for all amounts', 'confirmed'),
  ('system.timezone',                   '"Africa/Lagos"',   'Time zone shown to users (stored times are UTC)', 'confirmed'),
  ('membership.founding_member_target', '20',               'Founding membership target (members)', 'proposed'),
  ('membership.entrance_fee',           '5000.00',          'Non-refundable entrance fee (NGN)', 'proposed'),
  ('shares.initial_capital_target',     '50000000.00',      'Initial share capital target (NGN)', 'proposed'),
  ('shares.value_per_share',            '1000.00',          'Value per share (NGN)', 'proposed'),
  ('shares.max_member_participation_percent', '20',         'Maximum initial capital participation per member (%)', 'proposed'),
  ('savings.minimum_regular_contribution', '5000.00',       'Regular minimum savings contribution (NGN)', 'proposed'),
  ('solar.minimum_package_contribution',  '5000.00',        'Solar package contribution, 5,000 and above (NGN)', 'proposed'),
  ('contributions.minimum_other_product', '5000.00',        'Other product contribution, 5,000 and above (NGN)', 'proposed'),
  ('governance.voting_rule',            '"one_member_one_vote"', 'Voting rights (separate from shareholding)', 'proposed')
ON CONFLICT (key) DO NOTHING;
