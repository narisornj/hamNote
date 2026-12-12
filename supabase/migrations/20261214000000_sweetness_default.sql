-- 1) ระดับหวานใหม่ "หวานน้อยมาก" (verylow)  2) หวานเริ่มต้นรายเมนู (หน้าจดออร์เดอร์เลือกให้อัตโนมัติ)
alter table public.orders drop constraint if exists orders_sweetness_check;
alter table public.orders add constraint orders_sweetness_check
  check (sweetness in ('none','verylow','less','normal','more'));

alter table public.menu_items add column default_sweet text
  check (default_sweet in ('none','verylow','less','normal','more'));   -- ว่าง = หวานปกติ

-- เมนูที่ลูกค้าเกือบทั้งหมดสั่งไม่หวาน
update public.menu_items set default_sweet = 'none'
 where name in ('Espresso','Americano','Latte','Pure Matcha','Matcha Latte') and default_sweet is null;
