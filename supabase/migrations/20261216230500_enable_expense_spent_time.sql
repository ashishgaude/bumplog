alter table bumplog.expenses
alter column spent_on type timestamptz
using case
  when spent_on is null then null
  else spent_on::timestamptz
end;
