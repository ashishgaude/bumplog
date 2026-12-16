drop policy if exists "Users manage own reminders" on bumplog.reminders;
drop policy if exists "Users manage own monthly budgets" on bumplog.monthly_budgets;
drop policy if exists "Members can view reminders" on bumplog.reminders;
drop policy if exists "Editors can manage reminders" on bumplog.reminders;
drop policy if exists "Members can view monthly budgets" on bumplog.monthly_budgets;
drop policy if exists "Editors can manage monthly budgets" on bumplog.monthly_budgets;

drop trigger if exists set_reminders_updated_at on bumplog.reminders;
drop trigger if exists set_monthly_budgets_updated_at on bumplog.monthly_budgets;

drop index if exists idx_reminders_family_reminder_at;
drop index if exists idx_monthly_budgets_family_month;
drop index if exists idx_reminders_owner_reminder_at;
drop index if exists idx_monthly_budgets_owner_month;

drop table if exists bumplog.reminders;
drop table if exists bumplog.monthly_budgets;

drop type if exists bumplog.reminder_channel;
drop type if exists bumplog.reminder_status;
