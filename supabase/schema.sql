create extension if not exists pgcrypto;

create table users (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  pin text not null,
  balance int not null default 0,
  created_at timestamptz default now()
);
create table flights (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  origin text not null,
  destination text not null,
  depart_at timestamptz not null,
  gate text default 'TBA',
  status text default 'Scheduled',
  price int not null default 100
);
create table bookings (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null,
  user_id uuid references users(id),
  flight_id uuid references flights(id),
  passenger_name text not null,
  seat text not null,
  status text not null default 'pending',
  price int not null,
  reject_reason text,
  passport text,
  bags int default 0,
  meal text default 'none',
  created_at timestamptz default now()
);
create unique index one_seat_per_flight on bookings(flight_id, seat) where status <> 'rejected';
create table transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id),
  amount int not null,
  description text not null,
  created_at timestamptz default now()
);

-- Atomic balance change: negative amount = charge, positive = deposit/refund.
create or replace function charge(p_user uuid, p_amount int, p_desc text) returns boolean as $$
begin
  update users set balance = balance + p_amount where id = p_user and balance + p_amount >= 0;
  if not found then return false; end if;
  insert into transactions(user_id, amount, description) values (p_user, p_amount, p_desc);
  return true;
end; $$ language plpgsql;

-- Only the server (service role key) touches the tables.
alter table users enable row level security;
alter table flights enable row level security;
alter table bookings enable row level security;
alter table transactions enable row level security;

insert into flights (code, origin, destination, depart_at, gate, price) values
 ('FC101','Flight Center','Bali', now() + interval '1 hour','A1',120),
 ('FC202','Flight Center','Tokyo', now() + interval '2 hours','A2',200),
 ('FC303','Flight Center','Paris', now() + interval '3 hours','B1',150),
 ('FC404','Flight Center','New York', now() + interval '4 hours','B2',250);
