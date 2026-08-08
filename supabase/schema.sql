-- ============================================================
-- TankSplit — Supabase schema
-- Run this in the Supabase SQL editor (Project > SQL Editor)
-- ============================================================

-- Profiles: one row per authenticated user, mirrors auth.users
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  avatar_url text,
  telegram_chat_id text,          -- set once the user links their Telegram bot
  telegram_link_code text,        -- temporary 6-digit code shown while linking
  created_at timestamptz not null default now()
);

-- Groups: a riding group (e.g. "Morning Scooty Squad")
create table groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references profiles(id),
  created_at timestamptz not null default now()
);

-- Group membership (many-to-many: a user can be in multiple groups)
create table group_members (
  group_id uuid not null references groups(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

-- Expenses: one fuel fill-up, paid by one member of a group
create table expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  paid_by uuid not null references profiles(id),
  amount numeric(10,2) not null check (amount > 0),
  description text,
  expense_date date not null default current_date,
  created_at timestamptz not null default now()
);

-- Expense shares: which members this specific fill-up is split between,
-- and their individual cut. Rows here are inserted by the payer at
-- expense-creation time (manual member selection, per your spec).
create table expense_shares (
  expense_id uuid not null references expenses(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  share_amount numeric(10,2) not null check (share_amount >= 0),
  primary key (expense_id, user_id)
);

-- Settlements: manual "Settle Up" actions that record a payment
-- between two members of a group, zeroing out their balance.
create table settlements (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  from_user uuid not null references profiles(id),
  to_user uuid not null references profiles(id),
  amount numeric(10,2) not null check (amount > 0),
  note text,
  settled_at timestamptz not null default now()
);

-- ============================================================
-- View: pairwise net balance per group
-- Positive `net_amount` means from_user owes to_user.
-- ============================================================
create or replace view group_balances as
with debts as (
  -- every non-payer in a share owes the payer their share_amount
  select
    e.group_id,
    es.user_id as from_user,
    e.paid_by as to_user,
    es.share_amount as amount
  from expenses e
  join expense_shares es on es.expense_id = e.id
  where es.user_id <> e.paid_by
),
all_movements as (
  select group_id, from_user, to_user, amount from debts
  union all
  select group_id, from_user, to_user, amount from settlements
),
netted as (
  select
    group_id,
    least(from_user, to_user) as user_a,
    greatest(from_user, to_user) as user_b,
    sum(case when from_user < to_user then amount else -amount end) as net_amount
  from all_movements
  group by group_id, least(from_user, to_user), greatest(from_user, to_user)
)
select
  group_id,
  case when net_amount >= 0 then user_a else user_b end as owed_by,
  case when net_amount >= 0 then user_b else user_a end as owed_to,
  abs(net_amount) as amount
from netted
where net_amount <> 0;

-- ============================================================
-- Row Level Security
-- ============================================================
alter table profiles enable row level security;
alter table groups enable row level security;
alter table group_members enable row level security;
alter table expenses enable row level security;
alter table expense_shares enable row level security;
alter table settlements enable row level security;

-- Profiles: readable by anyone signed in (needed to show member names),
-- editable only by the owner.
create policy "profiles are viewable by authenticated users"
  on profiles for select using (auth.role() = 'authenticated');
create policy "users can update own profile"
  on profiles for update using (auth.uid() = id);
create policy "users can insert own profile"
  on profiles for insert with check (auth.uid() = id);

-- Groups: visible/editable only to members
create policy "members can view their groups"
  on groups for select using (
    exists (select 1 from group_members gm where gm.group_id = id and gm.user_id = auth.uid())
  );
create policy "authenticated users can create groups"
  on groups for insert with check (auth.uid() = created_by);

-- Group members: visible to other members of the same group
create policy "members can view group rosters"
  on group_members for select using (
    exists (select 1 from group_members gm where gm.group_id = group_members.group_id and gm.user_id = auth.uid())
  );
create policy "members can add themselves via invite"
  on group_members for insert with check (auth.uid() = user_id);

-- Expenses: visible/editable only to members of that group
create policy "members can view group expenses"
  on expenses for select using (
    exists (select 1 from group_members gm where gm.group_id = expenses.group_id and gm.user_id = auth.uid())
  );
create policy "members can add expenses"
  on expenses for insert with check (
    auth.uid() = paid_by
    and exists (select 1 from group_members gm where gm.group_id = expenses.group_id and gm.user_id = auth.uid())
  );

-- Expense shares
create policy "members can view expense shares"
  on expense_shares for select using (
    exists (
      select 1 from expenses e
      join group_members gm on gm.group_id = e.group_id
      where e.id = expense_shares.expense_id and gm.user_id = auth.uid()
    )
  );
create policy "payer can insert shares for their expense"
  on expense_shares for insert with check (
    exists (select 1 from expenses e where e.id = expense_shares.expense_id and e.paid_by = auth.uid())
  );

-- Settlements
create policy "members can view group settlements"
  on settlements for select using (
    exists (select 1 from group_members gm where gm.group_id = settlements.group_id and gm.user_id = auth.uid())
  );
create policy "members can record settlements they're party to"
  on settlements for insert with check (
    auth.uid() = from_user or auth.uid() = to_user
  );
