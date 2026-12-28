export type OrganizationSettings = {
  id: string;
  orgSlug: string;
  name: string;
  description: string | null;
  legalName: string;
  tradeName: string;
  baseCurrency: string;
  defaultTaxGroupId?: string | null;
  fiscalYearStart: string;
  timezone: string;
  logoUrl: string | null;
  status: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';
  inventoryCostingMethod: 'FIFO' | 'WEIGHTED_AVERAGE';
  inventoryGlPostingEnabled: boolean;
  createdAt: string;
};

export type SettingsChanges = Partial<
  Omit<OrganizationSettings, 'id' | 'orgSlug' | 'status' | 'createdAt'>
>;
