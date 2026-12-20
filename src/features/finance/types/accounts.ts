export const accountTypes = ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'] as const;

export type AccountType = (typeof accountTypes)[number];

export type AccountResponse = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  type: AccountType;
  parentId: string | null;
  organizationId: string;
  isActive: boolean;
  isSystemAccount: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};

export type CreateAccountRequest = {
  code: string;
  name: string;
  type: AccountType;
  parentId?: string | null;
  description?: string | null;
};

export type UpdateAccountRequest = {
  name?: string | null;
  description?: string | null;
};

export type DeactivateAccountResponse = {
  message: string;
};

export type AccountBalanceResponse = {
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: AccountType;
  totalDebits: number;
  totalCredits: number;
  balance: number;
};
