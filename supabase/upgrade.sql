-- Run once in the Supabase SQL Editor (for the existing database).
alter table bookings add column if not exists passport text;
alter table bookings add column if not exists bags int default 0;
alter table bookings add column if not exists meal text default 'none';
-- Optional: clear old test bookings (they use the old 6-seat layout).
-- delete from bookings; 
grant all on all tables in schema public to service_role;
