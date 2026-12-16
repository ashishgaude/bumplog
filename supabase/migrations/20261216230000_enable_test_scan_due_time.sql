alter table bumplog.tests_scans
alter column due_on type timestamptz
using case
  when due_on is null then null
  else due_on::timestamptz
end;
