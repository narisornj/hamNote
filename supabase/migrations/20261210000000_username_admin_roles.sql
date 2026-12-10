-- ผู้ใช้ล็อกอินด้วย username + รหัสผ่าน และจัดการผู้ใช้เองในแอป (ผ่าน Edge Function admin-users)
-- บทบาท: admin (เจ้าของร้าน) และ staff (ผู้ช่วย) เปลี่ยนชื่อบทบาท owner -> admin

alter table public.members drop constraint members_role_check;
update public.members set role = 'admin' where role = 'owner';
alter table public.members add constraint members_role_check check (role in ('admin','staff'));

alter table public.members add column username    text;
alter table public.members add column login_email text;   -- อีเมลของระบบ Auth ที่ใช้ล็อกอินจริง (ไม่แสดงให้ผู้ใช้)
update public.members m set login_email = u.email from auth.users u where u.id = m.user_id;
update public.members set username = 'admin' where username is null;   -- บัญชีเดิม ตั้งชื่อเริ่มต้น เปลี่ยนได้ในแอป
alter table public.members alter column username    set not null;
alter table public.members alter column login_email set not null;
alter table public.members add constraint members_username_format check (username ~ '^[a-z0-9._-]{3,30}$');
create unique index members_username_key on public.members (lower(username));

-- ฟังก์ชันตรวจสิทธิ์: owner -> admin (นโยบาย RLS เดิมอ้างตาม oid จึงใช้ต่อได้)
alter function private.is_owner() rename to is_admin;
create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.members where user_id = auth.uid() and role = 'admin') $$;

-- ผู้ใช้เพิ่ม/แก้/ลบผ่าน Edge Function (service role) เท่านั้น ไม่เปิดให้เขียนตารางตรง ๆ
drop policy if exists members_owner on public.members;
-- สมาชิกอ่านรายชื่อได้ แต่ไม่เห็นคอลัมน์ login_email
revoke select on public.members from authenticated;
grant  select (user_id, username, role, name, created_at) on public.members to authenticated;
