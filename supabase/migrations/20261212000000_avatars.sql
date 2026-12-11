-- รูปประจำตัว: แอดมินอัปโหลดไฟล์ SVG เก็บเป็นข้อความในตาราง ผู้ใช้ทุกคนเลือกรูปของตัวเองได้
create table public.avatars (
  id         uuid primary key default gen_random_uuid(),
  name       text not null default '',
  svg        text not null check (octet_length(svg) <= 200000),
  created_at timestamptz not null default now()
);
alter table public.avatars enable row level security;
create policy avatars_read  on public.avatars for select to authenticated using (private.is_member());
create policy avatars_write on public.avatars for all    to authenticated using (private.is_admin()) with check (private.is_admin());

-- รูปที่แต่ละคนเลือก (ลบรูปแล้วกลับเป็นรูปเริ่มต้น)
alter table public.members add column avatar_id uuid references public.avatars(id) on delete set null;
grant select (avatar_id) on public.members to authenticated;

-- ผู้ใช้เปลี่ยนได้เฉพาะรูปของตัวเอง (ไม่เปิดให้เขียนตาราง members ตรง ๆ)
create or replace function public.set_my_avatar(p_avatar uuid) returns void
language plpgsql security definer set search_path = public as
$$
begin
  if p_avatar is not null and not exists (select 1 from public.avatars where id = p_avatar) then
    raise exception 'avatar not found';
  end if;
  update public.members set avatar_id = p_avatar where user_id = auth.uid();
end
$$;
revoke execute on function public.set_my_avatar(uuid) from public, anon;
grant  execute on function public.set_my_avatar(uuid) to authenticated;
