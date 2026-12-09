"""แปลงไฟล์สำรองของแอป (hampresso-backup-*.json) เป็น SQL สำหรับนำเข้า Supabase
ใช้:  python3 tools/backup_to_sql.py ไฟล์สำรอง.json > import.sql
แล้วรัน import.sql ใน Supabase SQL Editor (หลังรัน migration และ seed แล้ว)
รันซ้ำได้โดยไม่ซ้ำซ้อน (upsert ด้วย UUID ที่คำนวณจากรหัสเดิม) ข้ามข้อมูลตัวอย่าง (demo)"""
import json, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from gen_seed import uid, q, n
import re, hashlib
UUID = re.compile(r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
def ident(kind, v):
    """รหัสแบบ UUID (ไฟล์สำรองรุ่นใหม่) ใช้ตามเดิม รหัสเก่า (m3, a1, เลขรัน) แปลงเป็น uuid5"""
    return v if isinstance(v, str) and UUID.match(v) else uid(kind, v)

def main(path):
    d = json.load(open(path, encoding='utf-8'))
    if d.get('app') != 'hampresso': sys.exit('ไม่ใช่ไฟล์สำรองของ Hampresso')
    out = ['begin;']
    menu_ids = {}
    for i, m in enumerate(d.get('menu', [])):
        mid = ident('menu', m['id']); menu_ids[m['id']] = mid
        out.append(f"insert into public.menu_items (id, category, name, price_hot, price_ice, recommended, active, cost, sort) values "
                   f"('{mid}', {q(m['cat'])}, {q(m['name'])}, {n(m.get('hot'))}, {n(m.get('ice'))}, {str(bool(m.get('rec'))).lower()}, "
                   f"{str(m.get('active', True)).lower()}, {n(m.get('cost'))}, {(i+1)*10}) "
                   "on conflict (id) do update set category=excluded.category, name=excluded.name, price_hot=excluded.price_hot, "
                   "price_ice=excluded.price_ice, recommended=excluded.recommended, active=excluded.active, cost=excluded.cost, sort=excluded.sort;")
    addon_ids = {}
    for i, a in enumerate(d.get('addons', [])):
        aid = ident('addon', a['id']); addon_ids[a['id']] = aid
        out.append(f"insert into public.addons (id, name, price, cost, special, sort) values ('{aid}', {q(a['name'])}, {a['price']}, {n(a.get('cost'))}, "
                   f"{str(bool(a.get('special'))).lower()}, {(i+1)*10}) on conflict (id) do update set name=excluded.name, price=excluded.price, "
                   "cost=excluded.cost, special=excluded.special, sort=excluded.sort;")
    for date, name in sorted((d.get('holidays') or {}).items()):
        out.append(f"insert into public.holidays (holiday_date, name) values ('{date}', {q(name)}) on conflict (holiday_date) do update set name=excluded.name;")
    for date, v in sorted((d.get('days') or {}).items()):
        if v.get('demo'): continue
        tags = ','.join(q(t) for t in v.get('tags', []))
        out.append(f"insert into public.sale_days (sale_date, tags) values ('{date}', array[{tags}]::text[]) on conflict (sale_date) do update set tags=excluded.tags;")
    cnt = 0
    for o in sorted(d.get('orders', []), key=lambda x: (x['date'], x['id'])):
        if o.get('demo'): continue
        if o['item'] not in menu_ids: sys.exit(f"รายการ {o['id']} อ้างเมนูที่ไม่มีในไฟล์: {o['item']}")
        adds = ','.join(f"'{addon_ids[a]}'" for a in o.get('addons', []) if a in addon_ids)
        t = f"'{o['time']}'" if o.get('time') else 'null'
        out.append("insert into public.orders (id, sale_date, bill_id, item_id, temp, sweetness, addon_ids, qty, customer, note, pay, discount, price, cost, order_time) values "
                   f"('{ident('order', o['id'])}', '{o['date']}', '{ident('bill', o['bill'])}', '{menu_ids[o['item']]}', {q(o['temp'])}, {q(o['sweet'])}, "
                   f"array[{adds}]::uuid[], {o['qty']}, {q(o.get('cust',''))}, {q(o.get('note',''))}, {q(o.get('pay','cash'))}, {o.get('disc',0)}, {o['price']}, {n(o.get('cost'))}, {t}) "
                   "on conflict (id) do update set sale_date=excluded.sale_date, bill_id=excluded.bill_id, item_id=excluded.item_id, temp=excluded.temp, "
                   "sweetness=excluded.sweetness, addon_ids=excluded.addon_ids, qty=excluded.qty, customer=excluded.customer, note=excluded.note, pay=excluded.pay, "
                   "discount=excluded.discount, price=excluded.price, cost=excluded.cost, order_time=excluded.order_time;")
        cnt += 1
    out.append('commit;')
    out.append(f'-- นำเข้ารายการขาย {cnt} รายการ')
    print('\n'.join(out))

if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
