-- หมวด Bakery (ขนม) ราคาเดียว เก็บใน price_hot และไม่มีร้อน/เย็น
-- ผ่อนเงื่อนไข "ต้องมีราคา" เพื่อให้เมนูที่ยังไม่ตั้งราคาซิงค์ได้
alter table public.menu_items drop constraint menu_items_category_check;
alter table public.menu_items add  constraint menu_items_category_check
  check (category in ('coffee','tea','non','bakery'));
alter table public.menu_items drop constraint menu_items_check;

-- เมนูเริ่มต้นของหมวด Bakery (ราคา/ต้นทุนตั้งในแอป) id คงที่เหมือนที่แอปใช้
insert into public.menu_items (id, category, name, price_hot, price_ice, recommended, active, cost, sort) values
  ('12926dcd-d3cd-5ef5-97e2-f3691a020843', 'bakery', 'Brownie',     null, null, false, true, null, 280),
  ('923061e0-bd72-57ce-9296-c3efaa33353b', 'bakery', 'Soft Cookie', null, null, false, true, null, 290)
on conflict (id) do nothing;
