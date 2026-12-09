"""สร้าง supabase/seed.sql (เมนู, add-on, วันหยุดตั้งต้น) และตารางแปลงรหัสเมนูในแอป -> UUID
รัน:  python3 tools/gen_seed.py
UUID ของเมนูคงที่ (uuid5) เพื่อให้ไฟล์สำรองกับโค้ดซิงค์ในอนาคตอ้างถึงเมนูเดียวกันได้เสมอ"""
import uuid, pathlib
NS = uuid.UUID('7a1d5d0e-4a9a-4c59-9f3e-0a4a6e6f1a11')   # ห้ามเปลี่ยน
def uid(kind, key): return str(uuid.uuid5(NS, f'{kind}:{key}'))

MENU = [
 ('coffee','Espresso',35,None,0,12),('coffee','Es Yen',None,50,0,14),('coffee','Americano',40,45,1,13),('coffee','Americano Coconut',None,60,0,22),
 ('coffee','Americano Honey Lemon',None,65,0,20),('coffee','Cappuccino',50,60,0,20),('coffee','Latte',50,55,1,19),('coffee','Mocha',50,60,0,24),
 ('coffee','Caramel Macchiato',None,60,0,24),('coffee','Oliang',None,40,0,13),('coffee','Oliang + Milk',None,45,0,16),
 ('tea','Pure Matcha',None,55,1,24),('tea','Matcha Coconut',None,60,1,29),('tea','Matcha Latte',None,60,1,28),('tea','Matcha Pink Latte',None,60,0,29),
 ('tea','Matcha Honey Lemon',None,70,1,30),('tea','Pure Hojicha',None,55,0,20),('tea','Hojicha Latte',None,60,0,24),('tea','Thai Tea',None,40,0,14),('tea','Green Tea',None,40,0,12),
 ('non','Honey Lemon (Soda)',40,50,1,14),('non','Cocoa',40,50,1,18),('non','Caramel Milk',35,40,0,15),('non','Ovaltine',35,40,0,15),('non','Pink Milk',35,40,0,14),
 ('non','Green/Red Syrup Soda',None,40,0,10),('non','Punch',None,50,0,18)]
ADDONS = [('Shot',20,8,0),('Matcha',20,12,0),('Oat Milk',0,8,0),('Honey',10,3,0),('Brown Sugar',10,2,0),('Soda',10,3,0),('Chocolate crack crack',20,10,1)]
HOL = {'2026-10-13':'วันนวมินทรมหาราช','2026-10-23':'วันปิยมหาราช','2026-12-05':'วันพ่อแห่งชาติ','2026-12-10':'วันรัฐธรรมนูญ','2026-12-31':'วันสิ้นปี',
 '2027-01-01':'วันขึ้นปีใหม่','2027-04-06':'วันจักรี','2027-04-13':'สงกรานต์','2027-04-14':'สงกรานต์','2027-04-15':'สงกรานต์','2027-05-01':'วันแรงงาน','2027-05-04':'วันฉัตรมงคล',
 '2027-06-03':'วันพระราชินี','2027-07-28':'วันเฉลิมฯ ร.10','2027-08-12':'วันแม่แห่งชาติ','2027-10-13':'วันนวมินทรมหาราช','2027-10-23':'วันปิยมหาราช','2027-12-05':'วันพ่อแห่งชาติ','2027-12-10':'วันรัฐธรรมนูญ','2027-12-31':'วันสิ้นปี'}
def q(s): return "'" + s.replace("'", "''") + "'"
def n(v): return 'null' if v is None else str(v)

if __name__ == '__main__':
    L = ['-- สร้างโดย tools/gen_seed.py ห้ามแก้ด้วยมือ ต้นทุน (cost) ใส่ไว้ว่างให้เจ้าของกรอกเอง',
         '-- ราคาตามเมนูร้าน ต้นทุนในโค้ดต้นแบบเป็นตัวเลขสมมติ จึงไม่นำมาใส่ที่นี่', '',
         'insert into public.menu_items (id, category, name, price_hot, price_ice, recommended, sort) values']
    L.append(',\n'.join(f"  ('{uid('menu', f'm{i+1}')}', {q(c)}, {q(nm)}, {n(h)}, {n(ic)}, {'true' if r else 'false'}, {(i+1)*10})"
                        for i, (c, nm, h, ic, r, _) in enumerate(MENU)) + '\non conflict (id) do nothing;\n')
    L.append('insert into public.addons (id, name, price, special, sort) values')
    L.append(',\n'.join(f"  ('{uid('addon', f'a{i+1}')}', {q(nm)}, {p}, {'true' if s else 'false'}, {(i+1)*10})"
                        for i, (nm, p, _, s) in enumerate(ADDONS)) + '\non conflict (id) do nothing;\n')
    L.append('insert into public.holidays (holiday_date, name) values')
    L.append(',\n'.join(f"  ('{d}', {q(nm)})" for d, nm in sorted(HOL.items())) + '\non conflict (holiday_date) do nothing;\n')
    p = pathlib.Path(__file__).resolve().parent.parent / 'supabase' / 'seed.sql'
    p.write_text('\n'.join(L), encoding='utf-8'); print('wrote', p)
