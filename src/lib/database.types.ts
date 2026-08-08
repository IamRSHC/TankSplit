// Hand-written to match supabase/schema.sql.
// Once the project is live, regenerate with:
//   npx supabase gen types typescript --project-id <id> > src/lib/database.types.ts

export interface Profile {
  id: string
  full_name: string
  avatar_url: string | null
  telegram_chat_id: string | null
  telegram_link_code: string | null
  created_at: string
}

export interface Group {
  id: string
  name: string
  created_by: string
  created_at: string
}

export interface GroupMember {
  group_id: string
  user_id: string
  joined_at: string
}

export interface Expense {
  id: string
  group_id: string
  paid_by: string
  amount: number
  description: string | null
  expense_date: string
  created_at: string
}

export interface ExpenseShare {
  expense_id: string
  user_id: string
  share_amount: number
}

export interface Settlement {
  id: string
  group_id: string
  from_user: string
  to_user: string
  amount: number
  note: string | null
  settled_at: string
}

export interface GroupBalance {
  group_id: string
  owed_by: string
  owed_to: string
  amount: number
}

// Minimal Database shape for supabase-js generics.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Database = any
