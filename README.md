# BumpLog

A personal pregnancy tracker built with Vite + React + Supabase.

## Local setup

1. Install:

   ```bash
   npm install
   ```

2. Create env:

   ```bash
   cp .env.example .env
   ```

3. Add values:

   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_AUTH_USERNAME_DOMAIN` (optional, default: `bumplog.local`)
   - `VITE_SUPABASE_STORAGE_BUCKET` (optional, default: `bumplog-files`)

4. Run migrations from [migrations/](/Users/ashish/my-projects/bumplog/supabase/migrations) in order:
   - [20261216202500_init_bumplog_schema.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261216202500_init_bumplog_schema.sql)
   - [20261216202600_add_app_users_table.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261216202600_add_app_users_table.sql)
   - [20261216204000_restrict_access_to_app_users.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261216204000_restrict_access_to_app_users.sql)
   - [20261216210000_prescription_image_and_appointment.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261216210000_prescription_image_and_appointment.sql)
   - [20261216213000_remove_family_model.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261216213000_remove_family_model.sql)
   - [20261216214500_remove_reminders_and_monthly_budgets.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261216214500_remove_reminders_and_monthly_budgets.sql)
   - [20261216220000_setup_storage_bucket.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261216220000_setup_storage_bucket.sql)
   - [20261216221500_switch_storage_to_private_signed_urls.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261216221500_switch_storage_to_private_signed_urls.sql)
   - [20261216223000_remove_manual_timeline_entries.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261216223000_remove_manual_timeline_entries.sql)
   - [20261216224000_add_test_scan_image_upload.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261216224000_add_test_scan_image_upload.sql)
   - [20261216224500_add_test_scan_result_image_upload.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261216224500_add_test_scan_result_image_upload.sql)
   - [20261216225000_add_tests_scan_optional_appointment_link.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261216225000_add_tests_scan_optional_appointment_link.sql)
   - [20261216230000_enable_test_scan_due_time.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261216230000_enable_test_scan_due_time.sql)
   - [20261216230500_enable_expense_spent_time.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261216230500_enable_expense_spent_time.sql)
   - [20261217082000_add_test_scan_receipt_image_upload.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261217082000_add_test_scan_receipt_image_upload.sql)
   - [20261217090000_add_appointment_questions.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261217090000_add_appointment_questions.sql)
   - [20261217101500_add_prescription_datetime.sql](/Users/ashish/my-projects/bumplog/supabase/migrations/20261217101500_add_prescription_datetime.sql)

   [schema.sql](/Users/ashish/my-projects/bumplog/supabase/schema.sql) is kept as a reference snapshot only.

5. Run:

   ```bash
   npm run dev
   ```

### Auth mode

The app now uses username/password sign-in:
- username `ashish` maps to email `ashish@bumplog.local` (or your configured domain)
- you can also enter a full email directly as username
- only users allowlisted in `bumplog.app_users` with `is_active=true` can access app data
- prescriptions support selecting multiple files (images/PDFs) per submission (stored in Supabase Storage and linked to an appointment)
- prescriptions now support a dedicated date + time field
- tests/scans can optionally include multiple uploaded request/result files (images/PDFs)
- tests/scans can optionally include multiple uploaded receipt files (images/PDFs)
- tests/scans can optionally be linked to an appointment
- appointments support attaching a question list and storing answers later
- tests/scans due schedule now supports date + time
- expenses now support date + time
- expenses can optionally be linked to an appointment or test/scan
- uploaded files are stored in a private bucket and opened with signed URLs (multiple links render when a record has multiple files)
- the app now uses a single-user ownership model (`owner_user_id`), with no family tables in active schema after the latest migration
- reminders and monthly budgets have been removed from both UI and database
- timeline is auto-generated from appointments, tests/scans, prescriptions, documents, notes, and expenses (no manual timeline table/entries)

Allowlist a user (run as admin in SQL Editor):

```sql
insert into bumplog.app_users (user_id, username, full_name, is_active)
values ('<auth_user_uuid>', 'ashish', 'Ashish', true)
on conflict (user_id) do update
set username = excluded.username,
    full_name = excluded.full_name,
    is_active = excluded.is_active;
```

## Build

```bash
npm run build
```

## Deploy to GitHub Pages

Repository name is configured as `bumplog` via Vite `base: "/bumplog/"`.

1. Ensure repository remote is set.
2. Deploy:

   ```bash
   npm run deploy
   ```

This publishes the production build from `dist/` to the `gh-pages` branch.
