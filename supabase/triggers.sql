-- ============================================================
-- TankSplit — server-side notification triggers
-- Run this AFTER schema.sql, in the Supabase SQL editor.
-- Requires the `pg_net` extension (enable via Database > Extensions).
-- ============================================================

create extension if not exists pg_net;

-- Store the notify-expense function URL + service role key as DB settings
-- so the trigger can call it. Replace the placeholders, then run this block.
-- (Supabase project settings > Edge Functions gives you the base URL.)
alter database postgres set app.notify_function_url = 'https://<your-project-ref>.supabase.co/functions/v1/notify-expense';
alter database postgres set app.service_role_key = '<your-service-role-key>';

create or replace function notify_on_expense()
returns trigger
language plpgsql
security definer
as $$
begin
  perform net.http_post(
    url := current_setting('app.notify_function_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.service_role_key')
    ),
    body := jsonb_build_object(
      'type', 'expense',
      'groupId', new.group_id,
      'actorId', new.paid_by,
      'amount', new.amount,
      'description', new.description
    )
  );
  return new;
end;
$$;

create or replace function notify_on_settlement()
returns trigger
language plpgsql
security definer
as $$
begin
  perform net.http_post(
    url := current_setting('app.notify_function_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.service_role_key')
    ),
    body := jsonb_build_object(
      'type', 'settlement',
      'groupId', new.group_id,
      'actorId', new.from_user,
      'amount', new.amount
    )
  );
  return new;
end;
$$;

drop trigger if exists trg_notify_expense on expenses;
create trigger trg_notify_expense
  after insert on expenses
  for each row execute function notify_on_expense();

drop trigger if exists trg_notify_settlement on settlements;
create trigger trg_notify_settlement
  after insert on settlements
  for each row execute function notify_on_settlement();
