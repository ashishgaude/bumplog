alter table bumplog.tests_scans
add column if not exists appointment_id uuid references bumplog.appointments(id) on delete set null;

create index if not exists idx_tests_scans_owner_appointment
on bumplog.tests_scans(owner_user_id, appointment_id);
