// Edge Function: admin-users
// ล็อกอินด้วย username และจัดการผู้ใช้ (เพิ่ม/แก้/ลบ) โดยแอดมินในแอป ไม่ต้องเข้า Supabase Dashboard
// verify_jwt = false เพราะ action login เรียกก่อนมี token และแอปใช้ publishable key; action อื่นตรวจ token ในโค้ดเอง
import { createClient } from 'npm:@supabase/supabase-js@2';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const EMAIL_DOMAIN = 'hampresso.app'; // อีเมลสมมติสำหรับระบบ Auth ไม่มีการส่งอีเมลจริง
const admin = createClient(URL_, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const fail = (msg: string, status = 400) => json({ error: msg }, status);

const USERNAME = /^[a-z0-9._-]{3,30}$/;
const normUser = (v: unknown) => String(v ?? '').trim().toLowerCase();
const okPass = (v: unknown) => typeof v === 'string' && v.length >= 8 && v.length <= 72;
const ROLES = ['admin', 'staff'];

async function passwordLogin(email: string, password: string) {
  const r = await fetch(`${URL_}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: ANON, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const j = await r.json().catch(() => ({}));
  return r.ok ? j : null;
}

async function caller(req: Request) {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  const { data: m } = await admin.from('members').select('user_id, username, role, login_email').eq('user_id', data.user.id).maybeSingle();
  return m;
}
async function adminCount() {
  const { count } = await admin.from('members').select('user_id', { count: 'exact', head: true }).eq('role', 'admin');
  return count ?? 0;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return fail('method not allowed', 405);
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return fail('คำขอไม่ถูกต้อง'); }
  const action = String(b.action || '');

  // ---- ล็อกอินด้วย username (ไม่เปิดเผยอีเมลของระบบ) ----
  if (action === 'login') {
    const username = normUser(b.username), password = String(b.password ?? '');
    const bad = () => fail('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 401);
    if (!USERNAME.test(username) || !password) return bad();
    const { data: m } = await admin.from('members').select('user_id, username, role, login_email').eq('username', username).maybeSingle();
    if (!m) return bad();
    const s = await passwordLogin(m.login_email, password);
    if (!s) return bad();
    return json({ session: s, username: m.username, role: m.role });
  }

  // ---- action อื่นต้องมี token ของสมาชิก ----
  const me = await caller(req);
  if (!me) return fail('ต้องเข้าสู่ระบบก่อน', 401);

  if (action === 'change_password') {   // เปลี่ยนรหัสผ่านของตัวเอง (ต้องใส่รหัสเดิม)
    if (!okPass(b.password)) return fail('รหัสผ่านใหม่ต้องยาว 8 ตัวอักษรขึ้นไป');
    if (!(await passwordLogin(me.login_email, String(b.current ?? '')))) return fail('รหัสผ่านเดิมไม่ถูกต้อง', 403);
    const { error } = await admin.auth.admin.updateUserById(me.user_id, { password: String(b.password) });
    return error ? fail('เปลี่ยนรหัสผ่านไม่สำเร็จ', 500) : json({ ok: true });
  }

  if (me.role !== 'admin') return fail('เฉพาะแอดมินเท่านั้น', 403);

  if (action === 'create') {
    const username = normUser(b.username), role = String(b.role || 'staff');
    if (!USERNAME.test(username)) return fail('ชื่อผู้ใช้ใช้ได้เฉพาะ a-z ตัวเลข . _ - ยาว 3–30 ตัว');
    if (!okPass(b.password)) return fail('รหัสผ่านต้องยาว 8 ตัวอักษรขึ้นไป');
    if (!ROLES.includes(role)) return fail('บทบาทไม่ถูกต้อง');
    const { data: dup } = await admin.from('members').select('user_id').eq('username', username).maybeSingle();
    if (dup) return fail('ชื่อผู้ใช้นี้ถูกใช้แล้ว');
    const email = `${username}@${EMAIL_DOMAIN}`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: String(b.password), email_confirm: true, user_metadata: { username } });
    if (error || !data.user) return fail('สร้างผู้ใช้ไม่สำเร็จ: ' + (error?.message || 'unknown'), 500);
    const { error: e2 } = await admin.from('members').insert({ user_id: data.user.id, username, login_email: email, role, name: username });
    if (e2) { await admin.auth.admin.deleteUser(data.user.id); return fail('สร้างผู้ใช้ไม่สำเร็จ', 500); }
    return json({ ok: true, user_id: data.user.id });
  }

  if (action === 'update') {
    const id = String(b.user_id || '');
    const { data: t } = await admin.from('members').select('user_id, role').eq('user_id', id).maybeSingle();
    if (!t) return fail('ไม่พบผู้ใช้', 404);
    const patch: Record<string, string> = {};
    if (b.role !== undefined) {
      if (!ROLES.includes(String(b.role))) return fail('บทบาทไม่ถูกต้อง');
      if (t.role === 'admin' && b.role !== 'admin' && (await adminCount()) <= 1) return fail('ต้องมีแอดมินอย่างน้อย 1 คน');
      patch.role = String(b.role);
    }
    if (b.username !== undefined) {
      const u = normUser(b.username);
      if (!USERNAME.test(u)) return fail('ชื่อผู้ใช้ใช้ได้เฉพาะ a-z ตัวเลข . _ - ยาว 3–30 ตัว');
      const { data: dup } = await admin.from('members').select('user_id').eq('username', u).neq('user_id', id).maybeSingle();
      if (dup) return fail('ชื่อผู้ใช้นี้ถูกใช้แล้ว');
      patch.username = u; patch.name = u;
    }
    if (b.password !== undefined) {
      if (!okPass(b.password)) return fail('รหัสผ่านต้องยาว 8 ตัวอักษรขึ้นไป');
      const { error } = await admin.auth.admin.updateUserById(id, { password: String(b.password) });
      if (error) return fail('เปลี่ยนรหัสผ่านไม่สำเร็จ', 500);
    }
    if (Object.keys(patch).length) {
      const { error } = await admin.from('members').update(patch).eq('user_id', id);
      if (error) return fail('บันทึกไม่สำเร็จ', 500);
    }
    return json({ ok: true });
  }

  if (action === 'delete') {
    const id = String(b.user_id || '');
    if (id === me.user_id) return fail('ลบบัญชีของตัวเองไม่ได้');
    const { data: t } = await admin.from('members').select('user_id, role').eq('user_id', id).maybeSingle();
    if (!t) return fail('ไม่พบผู้ใช้', 404);
    if (t.role === 'admin' && (await adminCount()) <= 1) return fail('ต้องมีแอดมินอย่างน้อย 1 คน');
    const { error } = await admin.auth.admin.deleteUser(id);   // members ถูกลบตามด้วย cascade
    return error ? fail('ลบไม่สำเร็จ', 500) : json({ ok: true });
  }

  return fail('ไม่รู้จักคำสั่ง');
});
