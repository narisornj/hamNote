-- สร้างโดย tools/gen_seed.py ห้ามแก้ด้วยมือ ต้นทุน (cost) ใส่ไว้ว่างให้เจ้าของกรอกเอง
-- ราคาตามเมนูร้าน ต้นทุนในโค้ดต้นแบบเป็นตัวเลขสมมติ จึงไม่นำมาใส่ที่นี่

insert into public.menu_items (id, category, name, price_hot, price_ice, recommended, sort) values
  ('6bbb8ae9-c2d3-5105-8039-bd3f597c4b29', 'coffee', 'Espresso', 35, null, false, 10),
  ('bd171fb0-612d-533f-b20b-41de0b0ebd09', 'coffee', 'Es Yen', null, 50, false, 20),
  ('aaeb99dc-d0fe-5324-9a27-931576bd79f0', 'coffee', 'Americano', 40, 45, true, 30),
  ('720e0310-6696-51bf-9a5d-e846b6a097b2', 'coffee', 'Americano Coconut', null, 60, false, 40),
  ('baaa6a0b-fd23-50be-b8fe-baee9f27bb8a', 'coffee', 'Americano Honey Lemon', null, 65, false, 50),
  ('ae411d68-2a07-583a-9c59-555da3980815', 'coffee', 'Cappuccino', 50, 60, false, 60),
  ('329a9fb1-2964-5771-921e-e984a64f7493', 'coffee', 'Latte', 50, 55, true, 70),
  ('b3e07d55-0f14-593f-8eb5-ad02a682f215', 'coffee', 'Mocha', 50, 60, false, 80),
  ('4be0f0f3-b729-5438-a5b8-e61015324c9c', 'coffee', 'Caramel Macchiato', null, 60, false, 90),
  ('28c2bd29-43e3-5180-b523-1fb03cafd741', 'coffee', 'Oliang', null, 40, false, 100),
  ('643b2f72-fe25-5f03-a00f-af664d49e37d', 'coffee', 'Oliang + Milk', null, 45, false, 110),
  ('f57a5cfc-02bd-5b5e-a2ce-3951fa6b0d13', 'tea', 'Pure Matcha', null, 55, true, 120),
  ('44a90416-4420-51a1-a055-883a7e4adb5b', 'tea', 'Matcha Coconut', null, 60, true, 130),
  ('5f3a0e53-c647-5ad7-8ab8-6e98885b3e82', 'tea', 'Matcha Latte', null, 60, true, 140),
  ('372480e9-03a2-5a6d-a764-7355da3e347a', 'tea', 'Matcha Pink Latte', null, 60, false, 150),
  ('325b3cad-6461-5f46-9c95-a2f8f097a56b', 'tea', 'Matcha Honey Lemon', null, 70, true, 160),
  ('d14aed55-6a76-51b9-909e-dda7f796c718', 'tea', 'Pure Hojicha', null, 55, false, 170),
  ('a91fbfbe-ec8b-5460-855a-796564c04891', 'tea', 'Hojicha Latte', null, 60, false, 180),
  ('6ac168d5-4419-5288-b78e-b1327135418b', 'tea', 'Thai Tea', null, 40, false, 190),
  ('89b251fd-54cb-59a3-a07a-7cb8bcb2c881', 'tea', 'Green Tea', null, 40, false, 200),
  ('722edb59-db6e-5428-9515-220d4459ed55', 'non', 'Honey Lemon (Soda)', 40, 50, true, 210),
  ('110e8a7d-7f58-5828-a0be-013aa5c8bdf4', 'non', 'Cocoa', 40, 50, true, 220),
  ('5b54aada-20ff-594c-ac5d-3b887b1564dc', 'non', 'Caramel Milk', 35, 40, false, 230),
  ('cb3d3623-26f0-5018-a7af-c172513cc2c6', 'non', 'Ovaltine', 35, 40, false, 240),
  ('37801316-7be6-5347-8b69-9fde770d0fcf', 'non', 'Pink Milk', 35, 40, false, 250),
  ('3cce8456-b3ce-5708-b0fb-9e1763386b97', 'non', 'Green/Red Syrup Soda', null, 40, false, 260),
  ('1349a364-71d8-549a-bd84-0eded539f2b8', 'non', 'Punch', null, 50, false, 270)
on conflict (id) do nothing;

insert into public.addons (id, name, price, special, sort) values
  ('e0c98881-289a-5a24-a6b4-b48b7bfa5cf2', 'Shot', 20, false, 10),
  ('2a448a66-a3e6-523c-b951-2d1c94560b06', 'Matcha', 20, false, 20),
  ('1b46b5f2-dda4-54cd-a906-b8cb33c1765f', 'Oat Milk', 0, false, 30),
  ('0191d98e-73fc-5804-a5e8-6af7c2174c43', 'Honey', 10, false, 40),
  ('a0b1969e-89ff-57eb-b558-43b1210fea01', 'Brown Sugar', 10, false, 50),
  ('1635fb24-1e91-526b-a66f-14f31fb47e79', 'Soda', 10, false, 60),
  ('4438ab67-35fe-5aec-a274-aee76ea23d47', 'Chocolate crack crack', 20, true, 70)
on conflict (id) do nothing;

insert into public.holidays (holiday_date, name) values
  ('2026-10-13', 'วันนวมินทรมหาราช'),
  ('2026-10-23', 'วันปิยมหาราช'),
  ('2026-12-05', 'วันพ่อแห่งชาติ'),
  ('2026-12-10', 'วันรัฐธรรมนูญ'),
  ('2026-12-31', 'วันสิ้นปี'),
  ('2027-01-01', 'วันขึ้นปีใหม่'),
  ('2027-04-06', 'วันจักรี'),
  ('2027-04-13', 'สงกรานต์'),
  ('2027-04-14', 'สงกรานต์'),
  ('2027-04-15', 'สงกรานต์'),
  ('2027-05-01', 'วันแรงงาน'),
  ('2027-05-04', 'วันฉัตรมงคล'),
  ('2027-06-03', 'วันพระราชินี'),
  ('2027-07-28', 'วันเฉลิมฯ ร.10'),
  ('2027-08-12', 'วันแม่แห่งชาติ'),
  ('2027-10-13', 'วันนวมินทรมหาราช'),
  ('2027-10-23', 'วันปิยมหาราช'),
  ('2027-12-05', 'วันพ่อแห่งชาติ'),
  ('2027-12-10', 'วันรัฐธรรมนูญ'),
  ('2027-12-31', 'วันสิ้นปี')
on conflict (holiday_date) do nothing;
