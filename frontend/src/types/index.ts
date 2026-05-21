export interface User {
  id: string;
  name: string;
  email: string | null;
  created_at: string;
}

export interface Group {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

export interface MemberOut extends User {
  joined_at: string;
}

export interface GroupWithMembers extends Group {
  members: MemberOut[];
}

export interface ShareIn {
  user_id: string;
  amount: string;
}

export interface TransactionCreate {
  payer_id: string;
  description: string;
  currency: string;
  date: string;
  shares: ShareIn[];
}

export interface Share {
  user_id: string;
  amount: string;
}

export interface Transaction {
  id: string;
  group_id: string;
  payer_id: string;
  description: string;
  currency: string;
  total_amount: string;
  date: string;
  created_at: string;
  shares: Share[];
}

export interface Transfer {
  from_user_id: string;
  to_user_id: string;
  amount: string;
  currency: string;
}

export interface RawBalance {
  user_id: string;
  balance: string;
}

export interface UserGroupBalance {
  currency: string;
  amount: string;
}

export interface UserGroupSummary {
  group_id: string;
  group_name: string;
  group_description: string | null;
  balances: UserGroupBalance[];
}

export interface BalanceOut {
  transfers: Transfer[];
  raw_balances: RawBalance[];
}
