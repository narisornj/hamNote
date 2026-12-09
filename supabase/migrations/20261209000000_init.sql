-- Hampresso Note: โครงสร้างฐานข้อมูลสำหรับ Supabase (Postgres)
-- ร้านเดียว หลายผู้ใช้ (owner = เจ้าของ, staff = ผู้ช่วยจดออร์เดอร์)
-- เงินเก็บเป็นบาทจำนวนเต็ม  cost เป็น null ได้ (ยังไม่ได้กรอกต้นทุน)
-- ทุกตารางที่ซิงค์มี updated_at และ deleted_at (ลบแบบซ่อน) เพื่อให้เครื่องอื่นดึงเฉพาะที่เปลี่ยนได้

-- ---------- สิทธิ์ผู้ใช้ ----------
-- ฟังก์ชันตรวจสิทธิ์อยู่ในสคีมา private (ไม่เปิดสู่ REST API)
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table public.members (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  role       text not null check (role in ('owner','staff')),
  name       text not null default '',
  created_at timestamptz not null default now()
);

create or replace function private.is_member() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.members where user_id = auth.uid()) $$;

create or replace function private.is_owner() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.members where user_id = auth.uid() and role = 'owner') $$;

revoke execute on function private.is_member() from public, anon;
revoke execute on function private.is_owner()  from public, anon;
grant  execute on function private.is_member() to authenticated;
grant  execute on function private.is_owner()  to authenticated;

-- ---------- เมนูและ add-on ----------
create table public.menu_items (
  id          uuid primary key default gen_random_uuid(),
  category    text not null check (category in ('coffee','tea','non')),
  name        text not null,
  price_hot   integer check (price_hot  >= 0),
  price_ice   integer check (price_ice  >= 0),
  recommended boolean not null default false,
  active      boolean not null default true,
  cost        integer check (cost >= 0),
  sort        integer not null default 0,
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  check (price_hot is not null or price_ice is not null)
);

create table public.addons (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  price      integer not null default 0 check (price >= 0),
  cost       integer check (cost >= 0),
  special    boolean not null default false,
  active     boolean not null default true,
  sort       integer not null default 0,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- ---------- รายการขาย ----------
-- id สร้างจากเครื่องที่จด (UUID) ไม่ชนกันแม้จดออฟไลน์หลายเครื่อง
-- bill_id: รายการที่ใช้ค่าเดียวกัน = บิลเดียวกัน (เลขบิลต่อวันให้แอปเรียงเอง)
-- price/cost: ราคาสุทธิและต้นทุนที่บันทึก ณ ตอนจด (ไม่เปลี่ยนตามราคาเมนูใหม่)
create table public.orders (
  id         uuid primary key,
  sale_date  date not null,
  bill_id    uuid not null,
  item_id    uuid not null references public.menu_items(id),
  temp       text not null check (temp in ('hot','ice')),
  sweetness  text not null check (sweetness in ('none','less','normal','more')),
  addon_ids  uuid[] not null default '{}',
  qty        integer not null default 1 check (qty between 1 and 99),
  customer   text not null default '',
  note       text not null default '',
  pay        text not null default 'cash' check (pay in ('cash','transfer')),
  discount   integer not null default 0 check (discount >= 0),
  price      integer not null check (price >= 0),
  cost       integer check (cost >= 0),
  order_time time,
  is_demo    boolean not null default false,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index orders_sale_date_idx on public.orders (sale_date) where deleted_at is null;
create index orders_bill_idx      on public.orders (bill_id);
create index orders_item_idx      on public.orders (item_id);
create index orders_customer_idx  on public.orders (customer) where customer <> '' and deleted_at is null;
create index orders_updated_idx   on public.orders (updated_at);
create index orders_created_by_idx on public.orders (created_by);

-- ---------- ข้อมูลรายวัน (ฝนตก อีเวนต์ ฯลฯ) และวันหยุด ----------
create table public.sale_days (
  sale_date  date primary key,
  tags       text[] not null default '{}' check (tags <@ array['rain','event','road','hot']),
  is_demo    boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.holidays (
  holiday_date date primary key,
  name         text not null,
  updated_at   timestamptz not null default now()
);

-- ---------- updated_at อัตโนมัติ ----------
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = public as $$ begin new.updated_at = now(); return new; end $$;

create trigger t_menu_items before update on public.menu_items for each row execute function public.touch_updated_at();
create trigger t_addons     before update on public.addons     for each row execute function public.touch_updated_at();
create trigger t_orders     before update on public.orders     for each row execute function public.touch_updated_at();
create trigger t_sale_days  before update on public.sale_days  for each row execute function public.touch_updated_at();
create trigger t_holidays   before update on public.holidays   for each row execute function public.touch_updated_at();

-- ---------- Row Level Security ----------
alter table public.members    enable row level security;
alter table public.menu_items enable row level security;
alter table public.addons     enable row level security;
alter table public.orders     enable row level security;
alter table public.sale_days  enable row level security;
alter table public.holidays   enable row level security;

-- members: ทุกคนในร้านดูรายชื่อได้ จัดการได้เฉพาะ owner
create policy members_read  on public.members for select to authenticated using (private.is_member());
create policy members_owner on public.members for all    to authenticated using (private.is_owner()) with check (private.is_owner());

-- เมนู/add-on/วันหยุด: สมาชิกอ่านได้ owner แก้ได้
create policy menu_read  on public.menu_items for select to authenticated using (private.is_member());
create policy menu_write on public.menu_items for all    to authenticated using (private.is_owner()) with check (private.is_owner());
create policy addon_read  on public.addons for select to authenticated using (private.is_member());
create policy addon_write on public.addons for all    to authenticated using (private.is_owner()) with check (private.is_owner());
create policy hol_read  on public.holidays for select to authenticated using (private.is_member());
create policy hol_write on public.holidays for all    to authenticated using (private.is_owner()) with check (private.is_owner());

-- รายการขายและข้อมูลรายวัน: สมาชิกทุกคนอ่าน/เพิ่ม/แก้ได้ (ลบจริงได้เฉพาะ owner; ปกติใช้ deleted_at)
create policy orders_read   on public.orders for select to authenticated using (private.is_member());
create policy orders_insert on public.orders for insert to authenticated with check (private.is_member());
create policy orders_update on public.orders for update to authenticated using (private.is_member()) with check (private.is_member());
create policy orders_delete on public.orders for delete to authenticated using (private.is_owner());
create policy days_read   on public.sale_days for select to authenticated using (private.is_member());
create policy days_insert on public.sale_days for insert to authenticated with check (private.is_member());
create policy days_update on public.sale_days for update to authenticated using (private.is_member()) with check (private.is_member());
create policy days_delete on public.sale_days for delete to authenticated using (private.is_owner());

-- ไม่ให้บทบาท anon (คนที่ไม่ได้ล็อกอิน) แตะข้อมูลเลย
revoke all on all tables    in schema public from anon;
revoke all on all functions in schema public from anon;

-- ---------- มุมมองสำหรับรายงาน (ใช้สิทธิ์ของผู้เรียก จึงติด RLS) ----------
create view public.v_order_lines with (security_invoker = true) as
select o.id, o.sale_date, o.bill_id, o.order_time, o.qty, o.pay, o.discount, o.price, o.cost,
       o.temp, o.sweetness, o.customer, o.note, o.is_demo,
       m.name as menu_name, m.category,
       extract(dow from o.sale_date)::int as dow
from public.orders o join public.menu_items m on m.id = o.item_id
where o.deleted_at is null;

create view public.v_daily_summary with (security_invoker = true) as
select sale_date,
       sum(qty)              as cups,
       sum(price)            as revenue,
       count(distinct bill_id) as bills,
       sum(cost) filter (where cost is not null)  as cost_known,
       sum(price) filter (where cost is not null) as revenue_with_cost
from public.orders where deleted_at is null
group by sale_date;

revoke all on public.v_order_lines, public.v_daily_summary from anon;
