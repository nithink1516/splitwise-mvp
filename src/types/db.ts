export type AppGroup = {
  id: string;
  name: string;
  created_at: string | null;
  invite_code?: string | null;
};

export type AppExpense = {
  id: string;
  group_id: string | null;
  description: string;
  amount: number;
  created_by: string | null; // user id of payer
  created_at: string | null;
};

export type AppExpenseSplit = {
  expense_id: string;
  user_id: string;
  share_amount: number;
  created_at: string | null;
};

export type AppGroupMember = {
  group_id: string;
  user_id: string;
  role: string | null;
  joined_at: string | null;
};


