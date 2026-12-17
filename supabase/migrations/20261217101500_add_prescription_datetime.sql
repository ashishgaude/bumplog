alter table bumplog.prescriptions
add column if not exists prescribed_at timestamptz;
