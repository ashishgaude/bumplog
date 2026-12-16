alter table bumplog.prescriptions
add column if not exists image_path text;

alter table bumplog.prescriptions
add column if not exists appointment_id uuid references bumplog.appointments(id) on delete set null;

create index if not exists idx_prescriptions_family_appointment
on bumplog.prescriptions(family_id, appointment_id);
