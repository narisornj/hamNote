/* ---------- ซิงค์กับ Supabase (REST ตรง ๆ ไม่ใช้ไลบรารี) ใช้แบบออฟไลน์ก่อน: จดในเครื่องเสมอ แล้วส่งขึ้นเมื่อมีเน็ต ---------- */
var CFG=window.HAMPRESSO_CONFIG||{};
var SYNC_ON=!!(CFG.supabaseUrl&&CFG.supabaseKey),SEQ=0,refreshing=null;
S.users=null;S.delAsk=null;S.userBusy=false;S.avatars=[];
S.sync={session:null,role:null,since:null,last:null,state:'off',err:'',loginErr:'',userDraft:'',busy:null,again:false,timer:null,fails:0,bad:{}};
function newOutbox(){return {orders:{},days:{},menu:{},addons:{},hol:{}}}
S.outbox=newOutbox();
function stamp(){return Date.now()*1000+(SEQ++%1000)}
function persistSync(){return {session:S.sync.session,role:S.sync.role,since:S.sync.since,last:S.sync.last,avatarId:S.sync.avatarId||null}}
function saveOutbox(){DB.write(function(os,kv){kv.put(S.outbox,'outbox');kv.put(persistSync(),'sync')})}
function signedIn(){return SYNC_ON&&!!S.sync.session}
// signed in as a helper (not the owner): the database only lets owners change menu, prices, add-ons and holidays
// menu, prices, add-ons and holidays can be edited only by a signed-in admin (when sync is set up): helpers and signed-out visitors see them read-only
function isStaff(){return SYNC_ON&&!(signedIn()&&S.sync.role==='admin')}
function markOrder(id,k){if(!SYNC_ON)return;delete S.sync.bad['orders:'+id];S.outbox.orders[id]={k:k,n:stamp()};saveOutbox();scheduleSync(1500)}
function markDay(date){if(!SYNC_ON)return;S.outbox.days[date]=stamp();saveOutbox();scheduleSync(1500)}
// menu/add-on/holiday edits are queued per item (kind: 'menu' | 'addons' | 'hol'), so two devices editing different items never overwrite each other
function cfgChanged(kind,id,k){persist();if(!SYNC_ON||!kind)return;delete S.sync.bad[kind+':'+id];S.outbox[kind][id]={k:k||'put',n:stamp()};saveOutbox();scheduleSync(2500)}
// queue every menu item, add-on and holiday (used after restoring a backup); prev* = what existed before, so removed ones get deleted on the server too
function markAllCfg(prevMenu,prevHol){if(!SYNC_ON)return;var ob=S.outbox;
  S.menu.forEach(function(m){ob.menu[m.id]={k:'put',n:stamp()}});S.addons.forEach(function(a){ob.addons[a.id]={k:'put',n:stamp()}});
  Object.keys(HOL).forEach(function(d){ob.hol[d]={k:'put',n:stamp()}});
  (prevMenu||[]).forEach(function(id){if(!MAP[id])ob.menu[id]={k:'del',n:stamp()}});
  (prevHol||[]).forEach(function(d){if(HOL[d]==null)ob.hol[d]={k:'del',n:stamp()}});saveOutbox();scheduleSync(800)}
// outboxes saved by older versions had a single "cfg" flag meaning "push the whole menu"
function normalizeOutbox(ob){var n=newOutbox();ob=ob||{};['orders','days','menu','addons','hol'].forEach(function(k){if(ob[k])n[k]=ob[k]});
  if(ob.cfg){S.menu.forEach(function(m){n.menu[m.id]={k:'put',n:stamp()}});S.addons.forEach(function(a){n.addons[a.id]={k:'put',n:stamp()}});Object.keys(HOL).forEach(function(d){n.hol[d]={k:'put',n:stamp()}})}
  return n}
function markAllLocal(){if(!SYNC_ON)return;
  S.orders.forEach(function(o){if(!o.demo)S.outbox.orders[o.id]={k:'put',n:stamp()}});
  Object.keys(S.days).forEach(function(d){if(!S.days[d].demo)S.outbox.days[d]=stamp()});saveOutbox();scheduleSync(800)}
function pendingCount(){return Object.keys(S.outbox.orders).length+Object.keys(S.outbox.days).length+Object.keys(S.outbox.menu).length+Object.keys(S.outbox.addons).length+Object.keys(S.outbox.hol).length}
function typing(){var a=document.activeElement;return !!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))}
// after a failed sync, try again by itself: 3s, 6s, 12s ... up to 60s (with some jitter); a success resets it
function retryLater(){var f=S.sync.fails=(S.sync.fails||0)+1;scheduleSync(Math.min(60000,(CFG.retryBaseMs||3000)*Math.pow(2,f-1))*(0.8+Math.random()*0.4))}
function scheduleSync(ms){if(!signedIn())return;clearTimeout(S.sync.timer);S.sync.timer=setTimeout(function(){syncNow()},ms);renderSyncBadge()}
function isNetErr(e){return !!e&&e.name==='TypeError'&&/fetch|network|load failed|internet/i.test(String(e.message))}
function thaiAuthErr(e){var m=String(e&&e.message||e);
  if(/Invalid login/i.test(m))return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
  if(isNetErr(e))return 'ต่อเน็ตไม่ได้ ลองใหม่เมื่อมีสัญญาณ';
  return m.slice(0,160)}

function authFetch(path,body){
  return fetch(CFG.supabaseUrl+'/auth/v1/'+path,{method:'POST',headers:{apikey:CFG.supabaseKey,'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){
    return r.json().then(function(j){if(!r.ok){var e=new Error(j.error_description||j.msg||j.message||('HTTP '+r.status));e.status=r.status;throw e}return j})})}
function setSession(j){S.sync.session={access:j.access_token,refresh:j.refresh_token,exp:j.expires_at?j.expires_at*1000:Date.now()+(j.expires_in||3600)*1000,uid:(j.user&&j.user.id)||(S.sync.session&&S.sync.session.uid),username:S.sync.session&&S.sync.session.username,email:(j.user&&j.user.email)||(S.sync.session&&S.sync.session.email)}}
function authLost(){S.sync.session=null;S.sync.role=null;saveOutbox();var e=new Error('auth');e.auth=true;return e}
function ensureToken(force){var s=S.sync.session;if(!s)return Promise.reject(authLost());
  if(!force&&s.exp-Date.now()>60000)return Promise.resolve(s.access);
  if(!refreshing)refreshing=authFetch('token?grant_type=refresh_token',{refresh_token:s.refresh}).then(function(j){setSession(j);saveOutbox();return S.sync.session.access},function(e){
    if(e.status>=400&&e.status<500)throw authLost();throw e}).then(function(v){refreshing=null;return v},function(e){refreshing=null;throw e});
  return refreshing}
function rest(method,path,body,prefer,retried){
  return ensureToken().then(function(tok){
    var h={apikey:CFG.supabaseKey,Authorization:'Bearer '+tok,'Content-Type':'application/json'};if(prefer)h.Prefer=prefer;
    return fetch(CFG.supabaseUrl+'/rest/v1/'+path,{method:method,headers:h,body:body===undefined?undefined:JSON.stringify(body)}).then(function(r){
      if(r.status===401&&!retried)return ensureToken(true).then(function(){return rest(method,path,body,prefer,true)});
      if(r.status===401)throw authLost();
      return r.text().then(function(t){if(!r.ok){var er=new Error(r.status+' '+t.slice(0,160));er.status=r.status;throw er}return t?JSON.parse(t):null})})})}
function fetchRole(){return rest('GET','members?select=role&user_id=eq.'+S.sync.session.uid).then(function(rows){
  if(!rows||!rows.length){S.sync.session=null;S.sync.role=null;saveOutbox();throw new Error('บัญชีนี้ถูกลบหรือไม่ได้เป็นสมาชิกของร้านแล้ว ให้แอดมินตรวจสอบ')}
  S.sync.role=rows[0].role})}
// ---- avatars: SVG pictures uploaded by an admin; every user picks one ----
var AV_MAX=150000;
function avatarUri(svg){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)}   // shown only through <img>, so scripts inside an SVG never run
function myAvatar(){var id=S.sync.avatarId;return id?(S.avatars.filter(function(a){return a.id===id})[0]||null):null}
function pullAvatars(){
  var before=JSON.stringify([S.avatars,S.sync.avatarId]);
  return rest('GET','avatars?select=id,name,svg&order=created_at.asc').then(function(rows){S.avatars=rows||[];
    return rest('GET','members?select=avatar_id&user_id=eq.'+S.sync.session.uid)}).then(function(m){S.sync.avatarId=(m&&m[0]&&m[0].avatar_id)||null;
    var ch=before!==JSON.stringify([S.avatars,S.sync.avatarId]);if(ch){persist();saveOutbox()}return ch})}
function chooseAvatar(id){
  var prev=S.sync.avatarId;S.sync.avatarId=id||null;saveOutbox();render();
  rest('POST','rpc/set_my_avatar',{p_avatar:id||null}).then(function(){toast('เปลี่ยนรูปประจำตัวแล้ว')},function(e){
    S.sync.avatarId=prev;saveOutbox();render();toast(isNetErr(e)?'ต้องออนไลน์ถึงจะเปลี่ยนรูปได้':'เปลี่ยนรูปไม่สำเร็จ')})}
// returns an error message, or '' when the text is a plain, script-free SVG
function checkSvg(t){
  if(!t||t.length>AV_MAX)return 'ไฟล์ใหญ่เกินไป (ไม่เกิน 150 KB)';
  if(/<script|<foreignObject|<iframe|<!ENTITY|javascript:|\son[a-z]+\s*=/i.test(t))return 'ไฟล์ SVG นี้มีสคริปต์หรือส่วนที่ไม่ปลอดภัย';
  var d;try{d=new DOMParser().parseFromString(t,'image/svg+xml')}catch(e){return 'อ่านไฟล์ SVG ไม่ได้'}
  if(d.getElementsByTagName('parsererror').length||!d.documentElement||d.documentElement.localName!=='svg')return 'ไม่ใช่ไฟล์ SVG ที่ถูกต้อง';
  return ''}
function uploadAvatar(file){
  if(S.sync.role!=='admin')return;
  if(!/\.svg$/i.test(file.name)){toast('ใช้ได้เฉพาะไฟล์ .svg');return}
  var fr=new FileReader();
  fr.onload=function(){var t=String(fr.result||''),er=checkSvg(t);if(er){toast(er);return}
    rest('POST','avatars',[{name:file.name.replace(/\.svg$/i,'').slice(0,40),svg:t}],'return=minimal').then(function(){return pullAvatars()}).then(function(){render();toast('อัปโหลดรูปแล้ว')},function(e){toast('อัปโหลดไม่สำเร็จ'+(isNetErr(e)?' (ต้องออนไลน์)':''))})};
  fr.onerror=function(){toast('อ่านไฟล์ไม่ได้')};fr.readAsText(file)}
function avatarCard(){
  if(!signedIn())return '';
  var admin=S.sync.role==='admin',cur=S.sync.avatarId||'';
  function opt(id,src,label,del){return '<div class="avo"><button class="avopt" data-act="setavatar" data-id="'+id+'" aria-pressed="'+(cur===id)+'" aria-label="'+esc(label)+'"><img src="'+src+'" alt="" width="56" height="56"></button>'+
    (del?'<button class="btn ghost small" data-act="avdel" data-id="'+id+'">'+(S.delAsk===id?'ยืนยันลบ':'ลบ')+'</button>':'')+'</div>'}
  var opts=opt('','icons/ham-2.svg','รูปเริ่มต้น',false)+S.avatars.map(function(a){return opt(a.id,avatarUri(a.svg),a.name||'รูป',admin)}).join('');
  return '<section class="card"><h2>รูปประจำตัว</h2><div class="avgrid">'+opts+'</div>'+
    (S.avatars.length?'':'<p class="note">ยังไม่มีรูปให้เลือก'+(admin?'':' ให้แอดมินอัปโหลดรูปก่อน')+'</p>')+
    (admin?'<div class="fld" style="margin-top:12px"><label for="avfile">อัปโหลดรูป (.svg ไม่เกิน 150 KB)</label><input type="file" id="avfile" accept=".svg,image/svg+xml"></div><p class="note">รูปจะแสดงในกรอบขนาดคงที่ ไม่ว่าไฟล์จะใหญ่แค่ไหน</p>':'')+'</section>'}
function fnCall(body,needAuth){
  return (needAuth?ensureToken():Promise.resolve(CFG.supabaseKey)).then(function(tok){
    return fetch(CFG.supabaseUrl+'/functions/v1/admin-users',{method:'POST',headers:{apikey:CFG.supabaseKey,Authorization:'Bearer '+tok,'Content-Type':'application/json'},body:JSON.stringify(body)})}).then(function(r){
    return r.json().catch(function(){return {}}).then(function(j){if(!r.ok||j.error){var e=new Error(j.error||('HTTP '+r.status));e.status=r.status;throw e}return j})})}
function signIn(username,pw){
  return fnCall({action:'login',username:username,password:pw},false).then(function(j){
    setSession(j.session);S.sync.session.username=j.username;S.sync.role=j.role;
    if(S.sync.since==null)markAllLocal();saveOutbox();S.sync.state='idle';scheduleSync(200);loadUsers()})}
function roleLabel(r){return r==='admin'?'แอดมิน (เจ้าของร้าน)':'ผู้ช่วย'}
function loadUsers(){
  if(!signedIn()||S.sync.role!=='admin'){S.users=null;return Promise.resolve()}
  return rest('GET','members?select=user_id,username,role,created_at&order=created_at.asc').then(function(rows){S.users=rows;if(S.screen==='settings'&&!typing())render()},function(){})}
function userAct(body,okMsg,after){
  if(S.userBusy)return;S.userBusy=true;
  fnCall(body,true).then(function(){toast(okMsg);if(after)after();return loadUsers()},function(e){toast(e.message||'ไม่สำเร็จ')}).then(function(){S.userBusy=false;S.delAsk=null;render()})}

function chunk(a,n){var o=[];for(var i=0;i<a.length;i+=n)o.push(a.slice(i,i+n));return o}
function orderRow(o){return {id:o.id,sale_date:o.date,bill_id:o.bill,item_id:o.item,temp:o.temp,sweetness:o.sweet,addon_ids:o.addons,qty:o.qty,customer:o.cust||'',note:o.note||'',
  pay:o.pay,discount:o.disc||0,price:o.price,cost:o.cost==null?null:o.cost,order_time:o.time||null,created_by_name:o.by||null,created_at:new Date(o.ts||Date.now()).toISOString(),deleted_at:null}}
function localOrder(r){return {id:r.id,date:r.sale_date,bill:r.bill_id,item:r.item_id,temp:r.temp,sweet:r.sweetness,addons:r.addon_ids||[],qty:r.qty,cust:r.customer||'',note:r.note||'',
  pay:r.pay,disc:r.discount||0,price:r.price,cost:r.cost==null?null:r.cost,time:r.order_time?String(r.order_time).slice(0,5):null,by:r.created_by_name||'',ts:Date.parse(r.created_at)}}
function sameOrder(a,b){return ['date','bill','item','temp','sweet','qty','cust','note','pay','disc','price','cost','time'].every(function(k){return a[k]===b[k]})&&a.addons.join()===b.addons.join()&&(a.by||'')===(b.by||'')}

// a request the server rejected as invalid for this row (not "try again later"): retrying the same row can never succeed
function invalidReq(e){return !!e&&e.status>=400&&e.status<500&&[401,408,429].indexOf(e.status)<0}
// upsert items [{key,id,row}] in chunks; if a chunk is rejected as invalid, send its rows one at a time so one bad row cannot block the rest.
// rows that are still rejected are remembered in S.sync.bad (skipped until edited again) and reported after the sync.
function upsertRows(path,items,onOk){
  items=items.filter(function(it){return !S.sync.bad[it.key]});
  var p=Promise.resolve(),pre='resolution=merge-duplicates,return=minimal';
  chunk(items,200).forEach(function(c){p=p.then(function(){
    return rest('POST',path,c.map(function(i){return i.row}),pre).then(function(){c.forEach(onOk)},function(e){
      if(!invalidReq(e))throw e;
      var q=Promise.resolve();
      c.forEach(function(it){q=q.then(function(){return rest('POST',path,[it.row],pre).then(function(){onOk(it)},function(e2){if(!invalidReq(e2))throw e2;S.sync.bad[it.key]=String(e2.message).slice(0,120)})})});
      return q})})});
  return p}
// queue -> server for one config kind (put rows via upsertRows, deletes via del(chunkOfIds)); an edit made while the request was in flight stays queued
function pushCfg(p,kind,table,conflict,rowOf,del){
  var q=S.outbox[kind],snap={},puts=[],dels=[];
  Object.keys(q).forEach(function(id){var e=q[id];snap[id]=e.n;
    if(e.k==='del')dels.push(id);else{var row=rowOf(id);if(row)puts.push({key:kind+':'+id,id:id,row:row});else delete q[id]}});
  function done(id){if(q[id]&&q[id].n===snap[id])delete q[id]}
  p=p.then(function(){return upsertRows(table+'?on_conflict='+conflict,puts,function(it){done(it.id)})});
  chunk(dels,100).forEach(function(c){p=p.then(function(){return del(c)}).then(function(){c.forEach(done)})});
  return p}
function pushAll(){
  var ob=S.outbox,byId={};S.orders.forEach(function(o){byId[o.id]=o});
  var puts=[],dels=[],snap={};
  Object.keys(ob.orders).forEach(function(id){var e=ob.orders[id];snap[id]=e.n;
    if(e.k==='del')dels.push(id);else if(byId[id])puts.push(byId[id]);else delete ob.orders[id]});
  function done(id){if(ob.orders[id]&&ob.orders[id].n===snap[id])delete ob.orders[id]}
  var p=Promise.resolve();
  p=p.then(function(){return upsertRows('orders?on_conflict=id',puts.map(function(o){return {key:'orders:'+o.id,id:o.id,row:orderRow(o)}}),function(it){done(it.id)})});
  chunk(dels,100).forEach(function(c){p=p.then(function(){return rest('PATCH','orders?id=in.('+c.join(',')+')',{deleted_at:new Date().toISOString()},'return=minimal').then(function(){c.forEach(done)})})});
  var dates=Object.keys(ob.days);
  if(dates.length){var dsnap={};dates.forEach(function(d){dsnap[d]=ob.days[d]});
    p=p.then(function(){return rest('POST','sale_days?on_conflict=sale_date',dates.map(function(d){return {sale_date:d,tags:(S.days[d]&&S.days[d].tags)||[]}}),'resolution=merge-duplicates,return=minimal').then(function(){dates.forEach(function(d){if(ob.days[d]===dsnap[d])delete ob.days[d]})})})}
  if(S.sync.role!=='admin'){ob.menu={};ob.addons={};ob.hol={}}
  else{
    var soft=function(table){return function(c){return rest('PATCH',table+'?id=in.('+c.join(',')+')',{deleted_at:new Date().toISOString()},'return=minimal')}};
    p=pushCfg(p,'menu','menu_items','id',function(id){var m=MAP[id];return m&&{id:m.id,category:m.cat,name:m.name,price_hot:m.hot==null?null:m.hot,price_ice:m.ice==null?null:m.ice,recommended:!!m.rec,active:m.active!==false,cost:m.cost==null?null:m.cost,default_sweet:m.ds||null,sort:(S.menu.indexOf(m)+1)*10,deleted_at:null}},soft('menu_items'));
    p=pushCfg(p,'addons','addons','id',function(id){var a=AMAP[id];return a&&{id:a.id,name:a.name,price:a.price||0,cost:a.cost==null?null:a.cost,special:!!a.special,active:a.active!==false,sort:(S.addons.indexOf(a)+1)*10,deleted_at:null}},soft('addons'));
    p=pushCfg(p,'hol','holidays','holiday_date',function(d){return HOL[d]!=null&&{holiday_date:d,name:HOL[d]}},function(c){return rest('DELETE','holidays?holiday_date=in.('+c.join(',')+')',undefined,'return=minimal')})}
  return p.then(function(){saveOutbox()})}

function pullPaged(table,since){var out=[],limit=1000;
  function next(cur){var q=table+'?select=*&order=updated_at.asc&limit='+limit+(cur?'&updated_at=gte.'+encodeURIComponent(cur):'');
    return rest('GET',q).then(function(rows){out=out.concat(rows);if(rows.length<limit)return out;var last=rows[rows.length-1].updated_at;return last===cur?out:next(last)})}
  return next(since)}
function pullConfig(first){
  return Promise.all([rest('GET','menu_items?select=*&order=sort.asc'),rest('GET','addons?select=*&order=sort.asc'),rest('GET','holidays?select=*')]).then(function(r){
    var before=JSON.stringify([S.menu,S.addons,HOL]),ob=S.outbox,keep=false;
    // server rows win except items with a local edit that has not been sent yet (those stay as they are here); deleted rows disappear
    function merge(local,rows,dirty,conv){
      var byId={};local.forEach(function(x){byId[x.id]=x});var out=[],seen={};
      rows.forEach(function(x){seen[x.id]=1;
        if(dirty[x.id]){if(byId[x.id])out.push(byId[x.id]);return}
        if(x.deleted_at)return;
        var n=conv(x),l=byId[x.id];
        if(first&&S.sync.role==='admin'&&l&&l.cost!=null&&n.cost==null){n.cost=l.cost;dirty[x.id]={k:'put',n:stamp()};keep=true}
        out.push(n)});
      local.forEach(function(l){if(!seen[l.id]&&dirty[l.id]&&dirty[l.id].k!=='del')out.push(l)});
      return out}
    if(r[0].length){   // an empty server means "not set up yet": keep what is here
      S.menu=merge(S.menu,r[0],ob.menu,function(x){return {id:x.id,cat:x.category,name:x.name,hot:x.price_hot,ice:x.price_ice,rec:x.recommended,active:x.active,cost:x.cost,ds:x.default_sweet||null}});
      S.addons=merge(S.addons,r[1],ob.addons,function(x){return {id:x.id,name:x.name,price:x.price,cost:x.cost,special:x.special,active:x.active}});
      var h={};r[2].forEach(function(x){if(!ob.hol[x.holiday_date])h[x.holiday_date]=x.name});
      Object.keys(ob.hol).forEach(function(d){if(ob.hol[d].k!=='del'&&HOL[d]!=null)h[d]=HOL[d]});
      HOL=h;refreshMaps();persist();
      if(keep)saveOutbox()}
    return before!==JSON.stringify([S.menu,S.addons,HOL])})}
function pullAll(){
  var first=S.sync.since==null,since=S.sync.since||{},changed=false,newO=since.o||null,newD=since.d||null;
  var cfgP=pullConfig(first);
  return cfgP.then(function(c){changed=c;return pullPaged('orders',since.o)}).then(function(rows){
    var byId={};S.orders.forEach(function(o,i){byId[o.id]=i});
    rows.forEach(function(r){if(!newO||r.updated_at>newO)newO=r.updated_at;
      if(S.outbox.orders[r.id])return;
      var i=byId[r.id];
      if(r.deleted_at){if(i!==undefined&&S.orders[i]){S.orders[i]=null;DB.delOrder(r.id);changed=true}return}
      var o=localOrder(r);if(!MAP[o.item])return;
      if(i!==undefined&&S.orders[i]){if(!sameOrder(S.orders[i],o)){o.ts=S.orders[i].ts||o.ts;S.orders[i]=o;DB.putOrder(o);changed=true}}
      else{byId[r.id]=S.orders.length;S.orders.push(o);DB.putOrder(o);changed=true}});
    S.orders=S.orders.filter(Boolean);
    return pullPaged('sale_days',since.d)}).then(function(rows){
    rows.forEach(function(r){if(!newD||r.updated_at>newD)newD=r.updated_at;
      if(S.outbox.days[r.sale_date])return;var cur=S.days[r.sale_date];
      if(r.tags&&r.tags.length){if(!cur||cur.tags.join()!==r.tags.join()){S.days[r.sale_date]={tags:r.tags.slice()};changed=true}}
      else if(cur){delete S.days[r.sale_date];changed=true}});
    S.sync.since={o:newO||'1970-01-01T00:00:00+00:00',d:newD||'1970-01-01T00:00:00+00:00'};
    persist();return changed})}

function syncNow(manual){
  if(!signedIn())return Promise.resolve();
  if(hasDemo()){S.sync.state='err';S.sync.err='ลบข้อมูลตัวอย่างก่อน จึงจะซิงค์ได้';renderSyncBadge();return Promise.resolve()}
  if(S.sync.busy){S.sync.again=true;return S.sync.busy}
  if(navigator.onLine===false){S.sync.state='offline';renderSyncBadge();return Promise.resolve()}
  S.sync.state='busy';S.sync.err='';renderSyncBadge();
  var changed=false;
  var avCh=false;
  S.sync.busy=fetchRole().then(function(){return pullAvatars().then(function(c){avCh=c},function(){})}).then(function(){return pushAll()}).then(function(){return pullAll()}).then(function(c){changed=c||avCh;S.sync.fails=0;S.sync.state='ok';S.sync.last=new Date().toISOString();
    var nb=Object.keys(S.sync.bad).length;if(nb){S.sync.state='err';S.sync.err='มี '+nb+' รายการที่เซิร์ฟเวอร์ไม่รับ (ข้อมูลไม่ถูกต้อง) แก้ไขรายการนั้นแล้วระบบจะลองส่งใหม่'}
    saveOutbox();loadUsers()}).catch(function(e){
    if(e&&e.auth){S.sync.state='off';S.sync.err='';S.sync.loginErr='หมดอายุการเข้าสู่ระบบ ให้เข้าสู่ระบบใหม่ (ข้อมูลในเครื่องยังอยู่ และรอส่งต่อหลังเข้าสู่ระบบ)'}
    else if(isNetErr(e)||navigator.onLine===false){S.sync.state='offline';retryLater()}
    else{S.sync.state='err';S.sync.err=String(e&&e.message||e).slice(0,160);if(!invalidReq(e))retryLater();if(!S.sync.session){S.sync.loginErr=S.sync.err;S.sync.state='off';S.sync.err=''}}
    manual&&S.sync.state==='err'&&toast('ซิงค์ไม่สำเร็จ: '+S.sync.err);
  }).then(function(){S.sync.busy=null;
    if(!typing()&&(changed||S.screen==='settings'))render();else renderSyncBadge();
    if(S.sync.again){S.sync.again=false;scheduleSync(500)}});
  return S.sync.busy}

function syncLabel(){var s=S.sync,n=pendingCount();
  if(s.state==='busy')return 'กำลังซิงค์...';
  if(s.state==='offline')return 'ออฟไลน์'+(n?' · รอส่ง '+n:'');
  if(s.state==='err')return 'ซิงค์ไม่สำเร็จ';
  return n?'รอส่ง '+n+' รายการ':'ซิงค์แล้ว'}
function curTheme(){var t=document.documentElement.getAttribute('data-theme');if(t==='light'||t==='dark')return t;
  return window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}
function renderThemeBtn(){var t=curTheme(),b=document.getElementById('themebtn');
  if(b){b.innerHTML=ic(t==='dark'?'sun':'moon');var l=t==='dark'?'เปลี่ยนเป็นโหมดสว่าง':'เปลี่ยนเป็นโหมดมืด';b.setAttribute('aria-label',l);b.title=l}
  var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',t==='dark'?'#2A1A17':'#E65747')}
function toggleTheme(){var n=curTheme()==='dark'?'light':'dark';document.documentElement.setAttribute('data-theme',n);
  try{localStorage.setItem('hampresso-theme',n)}catch(e){}renderThemeBtn()}
if(window.matchMedia)try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){renderThemeBtn()})}catch(e){}
function renderSyncBadge(){var b=document.getElementById('syncbadge');if(!b)return;
  b.hidden=!signedIn();if(b.hidden)return;
  b.textContent='☁ '+syncLabel();b.className='syncbadge '+(S.sync.state==='err'?'err':S.sync.state==='offline'||pendingCount()?'wait':'ok')}
function syncCard(){
  if(!SYNC_ON)return '';var s=S.sync;
  if(!s.session)return '<section class="card"><h2>ซิงค์ข้อมูลหลายเครื่อง</h2><p class="note" style="margin:0 0 10px">ไม่บังคับ แอปจดและทำรายงานได้ตามปกติโดยไม่ต้องเข้าสู่ระบบ เข้าสู่ระบบเมื่ออยากให้ทุกเครื่องเห็นข้อมูลเดียวกันและมีข้อมูลสำรองบนคลาวด์ ใช้ชื่อผู้ใช้และรหัสผ่านที่แอดมิน (เจ้าของร้าน) สร้างให้</p>'+
    '<div class="fld"><label for="sync-user">ชื่อผู้ใช้</label><input class="txt" type="text" id="sync-user" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" value="'+esc(s.userDraft||'')+'"></div>'+
    '<div class="fld"><label for="sync-pw">รหัสผ่าน</label><input class="txt" type="password" id="sync-pw" autocomplete="current-password"></div>'+
    (s.loginErr?'<p class="note" style="color:var(--bad);margin:6px 0">'+esc(s.loginErr)+'</p>':'')+
    '<button class="btn small" data-act="signin"'+(s.state==='busy'?' disabled':'')+'>'+(s.state==='busy'?'กำลังเข้าสู่ระบบ...':'เข้าสู่ระบบ')+'</button></section>';
  var n=pendingCount();
  return '<section class="card"><h2>ซิงค์ข้อมูลหลายเครื่อง</h2><p style="margin:0 0 4px"><b>'+esc(s.session.username||s.session.email||'')+'</b> · '+roleLabel(s.role)+'</p>'+
    '<p class="note" style="margin:0 0 10px">สถานะ: '+esc(syncLabel())+(s.state==='err'&&s.err?' ('+esc(s.err)+')':'')+(s.last?' · ล่าสุด '+new Date(s.last).toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit'}):'')+
    (n?' · รอส่ง '+n+' รายการ':'')+(s.role!=='admin'?'<br>ผู้ช่วยจดออร์เดอร์ได้ แต่ดูเมนู ราคา และต้นทุนได้อย่างเดียว แอดมินเป็นคนแก้':'')+'</p>'+
    '<p class="note" style="margin:0 0 10px">ซิงค์ให้อัตโนมัติ ไม่ต้องกดอะไร จดตอนไม่มีเน็ตได้ ข้อมูลจะถูกส่งเมื่อกลับมาออนไลน์</p>'+
    '<div class="chips">'+(s.state==='err'?'<button class="btn small" data-act="syncnow">ลองซิงค์ใหม่</button>':'')+'<button class="btn ghost small" data-act="signout">ออกจากระบบ</button></div></section>'+avatarCard()+usersCard()}
function usersCard(){
  if(!signedIn())return '';var s=S.sync;
  var mine='<section class="card"><h2>เปลี่ยนรหัสผ่านของฉัน</h2><div class="frow f3"><div class="fld"><label for="cp-cur">รหัสผ่านเดิม</label><input class="txt" type="password" id="cp-cur" autocomplete="current-password"></div>'+
    '<div class="fld"><label for="cp-new">รหัสผ่านใหม่ (8 ตัวอักษรขึ้นไป)</label><input class="txt" type="password" id="cp-new" autocomplete="new-password"></div>'+
    '<button class="btn small" data-act="mypw">เปลี่ยนรหัสผ่าน</button></div></section>';
  if(s.role!=='admin')return mine;
  var me=s.session.uid;
  var rows=(S.users||[]).map(function(u){var self=u.user_id===me,other=u.role==='admin'?'staff':'admin';
    return '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 0;border-top:1.5px dashed var(--line)">'+
      '<b style="flex:1;min-width:120px">'+esc(u.username)+(self?' (คุณ)':'')+'</b><span class="pill">'+roleLabel(u.role)+'</span>'+
      '<input class="txt" type="password" id="pw-'+u.user_id+'" placeholder="รหัสผ่านใหม่" autocomplete="new-password" style="width:170px;min-height:40px;padding:6px 10px">'+
      '<button class="btn ghost small" data-act="userpw" data-id="'+u.user_id+'">ตั้งรหัสผ่านใหม่</button>'+
      (self?'':'<button class="btn ghost small" data-act="userrole" data-id="'+u.user_id+'" data-v="'+other+'">เปลี่ยนเป็น'+(other==='admin'?'แอดมิน':'ผู้ช่วย')+'</button>'+
        '<button class="btn ghost small" data-act="userdel" data-id="'+u.user_id+'">'+(S.delAsk===u.user_id?'กดอีกครั้งเพื่อลบ':'ลบ')+'</button>')+'</div>'}).join('');
  return '<section class="card"><h2>ผู้ใช้ในระบบ</h2><p class="note" style="margin:0 0 6px">แอดมินเพิ่ม ลบ และตั้งรหัสผ่านให้ผู้ใช้ได้ที่นี่ ไม่ต้องเข้า Supabase ผู้ใช้แต่ละคนมีชื่อผู้ใช้ รหัสผ่าน และบทบาท</p>'+
    (S.users?rows:'<p class="note">กำลังโหลด...</p>')+
    '<div style="margin-top:14px"><b>เพิ่มผู้ใช้ใหม่</b><div class="frow f4">'+
    '<div class="fld"><label for="nu-name">ชื่อผู้ใช้ (a-z ตัวเลข . _ - ยาว 3–30 ตัว)</label><input class="txt" type="text" id="nu-name" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off"></div>'+
    '<div class="fld"><label for="nu-pw">รหัสผ่าน (8 ตัวอักษรขึ้นไป)</label><input class="txt" type="password" id="nu-pw" autocomplete="new-password"></div>'+
    '<div class="fld"><label for="nu-role">บทบาท</label><select class="txt" id="nu-role"><option value="admin">แอดมิน (เจ้าของร้าน)</option><option value="staff">ผู้ช่วย</option></select></div>'+
    '<button class="btn small" data-act="useradd">เพิ่มผู้ใช้</button></div>'+
    '<p class="note">แอดมินแก้เมนู ราคา และจัดการผู้ใช้ได้ ผู้ช่วยจดออร์เดอร์ได้อย่างเดียว</p></div></section>'+mine}
function init(){
  DB.open().then(function(){return DB.loadAll()}).then(function(d){
    if(d.kv&&d.kv.menu)applyState({orders:d.orders,menu:d.kv.menu,addons:d.kv.addons,days:d.kv.days,holidays:d.kv.holidays,meta:d.kv.meta});
    else{applyState({});persist()}
    S.outbox=normalizeOutbox(d.kv&&d.kv.outbox);
    if(d.kv&&d.kv.sync){var sy=d.kv.sync;S.sync.session=sy.session||null;S.sync.role=sy.role||null;S.sync.since=sy.since||null;S.sync.last=sy.last||null;S.sync.avatarId=sy.avatarId||null}
    S.avatars=(d.kv&&d.kv.avatars)||[];
    ensureBakery();
    if(S.migrated)DB.replaceAll(S.orders,kvSnapshot());
    S.sync.state=signedIn()?'idle':'off';
    S.workDate=pickDefaultDay();fixRep();render();
    try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
    if(signedIn())scheduleSync(400);
  });
}
function download(name,text,type){
  try{var b=new Blob([text],{type:type});var u=URL.createObjectURL(b);var a=document.createElement('a');a.href=u;a.download=name;
    document.body.appendChild(a);a.click();document.body.removeChild(a);setTimeout(function(){URL.revokeObjectURL(u)},4000);return true}catch(e){return false}
}
function csvText(){
  var rows=['date,bill,time,menu,category,temp,sweetness,addons,qty,customer,payment,discount,price,cost,note'].concat(S.orders.slice().sort(function(x,y){return x.date<y.date?-1:x.date>y.date?1:ordCmp(x,y)}).map(function(o){var mm=MAP[o.item]||{name:'',cat:''};
    return [o.date,billNo(o),o.time||'',mm.name,mm.cat,o.temp,o.sweet,o.addons.map(function(i){return AMAP[i]?AMAP[i].name:''}).join('+'),o.qty,o.cust,o.pay,o.disc||0,o.price,o.cost==null?'':o.cost,o.note].map(csvCell).join(',')}));
  return '﻿'+rows.join('\r\n');
}
function openDays(){
  var set={};S.orders.forEach(function(o){set[o.date]=1});set[S.workDate]=1;
  var d=new Date();d.setDate(d.getDate()-120);
  for(var i=0;i<640;i++){var s=ds(d);if(isOpenDay(s))set[s]=1;d.setDate(d.getDate()+1)}
  return Object.keys(set).sort();
}
function dayOrders(date){return S.orders.filter(function(o){return o.date===date}).sort(ordCmp)}
function dayBills(date){var seen=[];dayOrders(date).forEach(function(o){if(seen.indexOf(o.bill)<0)seen.push(o.bill)});return seen}
function billNo(o){return dayBills(o.date).indexOf(o.bill)+1}
function billLines(o){return S.orders.filter(function(x){return x.date===o.date&&x.bill===o.bill})}
function gross(f){var m=MAP[f.item];return (m[f.temp]+sum(f.addons.map(function(id){return AMAP[id]?AMAP[id].price:0}))) * f.qty}
function coreKey(f){return [f.item,f.temp,f.addons.slice().sort().join('+'),f.qty,f.disc||0].join('|')}
function net(f){if(f.orig&&coreKey(f)===f.origKey)return f.orig.price;return Math.max(0,gross(f)-(f.disc||0))}
function unitCost(f){if(f.orig&&coreKey(f)===f.origKey)return f.orig.cost==null?null:f.orig.cost;var m=MAP[f.item];if(m.cost==null)return null;
  return (m.cost+sum(f.addons.map(function(id){return AMAP[id]?(AMAP[id].cost||0):0}))) * f.qty}
// who recorded an order: shown only when more than one person has recorded orders
function multiBy(){var s={},n=0;S.orders.forEach(function(o){if(o.by&&!s[o.by]){s[o.by]=1;n++}});return n>1}
function byTxt(o,mb){return mb&&o.by?'✎ '+o.by:''}
function lineText(o){
  var m=MAP[o.item]||{name:'(เมนูที่ลบแล้ว)'};
  var t=isBk(m)?m.name:m.name+' '+(o.temp==='hot'?'ร้อน':'เย็น')+' '+SWEET[o.sweet];
  var ad=o.addons.map(function(id){return AMAP[id]?AMAP[id].name:''}).filter(Boolean);
  return {main:t+' ×'+o.qty,sub:ad.length?'+ '+ad.join(', '):'',plain:t+(ad.length?' +'+ad.join('+'):'')+' '+o.qty+(o.cust?' ('+o.cust+')':'')};
}
function regulars(){
  var c={};S.orders.forEach(function(o){if(o.cust)c[o.cust]=(c[o.cust]||0)+o.qty});
  return Object.keys(c).sort(function(a,b){return c[b]-c[a]});
}
function recentRegulars(all){
  var latest=S.orders.length?S.orders.reduce(function(m,o){return o.date>m?o.date:m},'0'):todayStr();
  var c={};S.orders.forEach(function(o){if(o.cust&&(all||daysDiff(o.date,latest)<=35))c[o.cust]=(c[o.cust]||0)+o.qty});
  return Object.keys(c).sort(function(a,b){return c[b]-c[a]});
}
// rename a customer everywhere: every order with that name gets the new one and is queued to sync
function renameCustomer(from,to){var n=0;
  S.orders.forEach(function(o){if((o.cust||'')===from){o.cust=to;DB.putOrder(o);n++;
    if(SYNC_ON&&!o.demo){delete S.sync.bad['orders:'+o.id];S.outbox.orders[o.id]={k:'put',n:stamp()}}}});
  if(SYNC_ON&&n){saveOutbox();scheduleSync(1500)}
  return n}
function custCount(name){return S.orders.filter(function(o){return o.cust===name}).length}
function favOf(name){
  var c={},best=null;
  S.orders.forEach(function(o){var m=MAP[o.item];if(o.cust!==name||!m||!m.active||m[o.temp]==null)return;
    var k=[o.item,o.temp,o.sweet,o.addons.join('+')].join('|');c[k]=c[k]||{n:0,o:o};c[k].n++;if(!best||c[k].n>best.n)best=c[k]});
  return best?{item:best.o.item,temp:best.o.temp,sweet:best.o.sweet,addons:best.o.addons.slice(),n:best.n}:null;
}
function favText(f){var m=MAP[f.item];if(isBk(m))return m.name;return m.name+' '+(f.temp==='hot'?'ร้อน':'เย็น')+' '+SWEET[f.sweet]}
function sameFav(f,fav){return f.item===fav.item&&f.temp===fav.temp&&f.sweet===fav.sweet&&f.addons.slice().sort().join()===fav.addons.slice().sort().join()}
function needBackup(){return S.orders.length>0&&(!S.lastBackup||daysDiff(S.lastBackup,todayStr())>7)}
