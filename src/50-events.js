/* ---------- events ---------- */
document.addEventListener('click',function(e){
  var el=e.target.closest('[data-act]');if(!el)return;
  var a=el.getAttribute('data-act'),v=el.getAttribute('data-v'),id=el.getAttribute('data-id');
  if(isStaff()&&/^(addmenu|delmenu|addaddon|deladdon|addhol|delhol)$/.test(a)){toast(signedIn()?'ผู้ช่วยแก้เมนูและวันหยุดไม่ได้ ให้แอดมินเป็นคนแก้':'เข้าสู่ระบบด้วยบัญชีแอดมินก่อนจึงจะแก้ได้');return}
  if(a==='theme'){toggleTheme();return}
  if(a==='nav'){S.screen=v;S.sheet=false;if(v==='settings')loadUsers();
    if(v==='reports')fixRep();
    render();window.scrollTo(0,0);return}
  if(a==='dayprev'||a==='daynext'){var days=openDays(),w=S.workDate,t=null;
    if(a==='dayprev'){for(var i=days.length-1;i>=0;i--){if(days[i]<w){t=days[i];break}}}
    else{for(var j=0;j<days.length;j++){if(days[j]>w){t=days[j];break}}}
    if(t)setDay(t);return}
  if(a==='tag'){var dm=S.days[S.workDate]||(S.days[S.workDate]={tags:[]});var ix=dm.tags.indexOf(v);if(ix>=0)dm.tags.splice(ix,1);else dm.tags.push(v);
    if(!dm.tags.length)delete S.days[S.workDate];persist();markDay(S.workDate);render();return}
  if(a==='backfill'){S.backfill=!S.backfill;render();return}
  if(a==='cat'){S.cat=v;render();return}
  if(a==='mtab'){S.mtab=v;S.delAsk=null;render();return}
  if(a==='pick'){var pm=MAP[id];if(pm&&pm.hot==null&&pm.ice==null){toast('ยังไม่ได้ตั้งราคา ไปตั้งที่ ตั้งค่า > '+CATS[pm.cat]);return}if(F&&F.editId){var ef=F;F=newForm(id,{temp:ef.temp,sweet:ef.sweet,addons:ef.addons,qty:ef.qty,cust:ef.cust,note:ef.note,pay:ef.pay});
      if(isBk(MAP[id])){F.addons=[];F.sweet='normal'}
      F.disc=ef.disc;F.time=ef.time;F.editId=ef.editId;F.orig=ef.orig;F.origKey=ef.origKey;S.sheet=true;render();return}
    F=newForm(id);S.sheet=true;render();return}
  if(a==='custmode'){S.custMode=!S.custMode;S.custEdit=null;render();return}
  if(a==='custedit'){S.custEdit={from:v,val:v,ask:false};render();setTimeout(function(){var i=document.getElementById('custnew');if(i){i.focus();i.select()}},30);return}
  if(a==='custcancel'){S.custEdit=null;render();return}
  if(a==='custsave'){var ce=S.custEdit;if(!ce)return;var nv=(ce.val||'').trim();
    if(!nv){toast('ใส่ชื่อใหม่ก่อนนะ');return}
    if(nv===ce.from){S.custEdit=null;render();return}
    var taken=S.orders.some(function(o){return o.cust&&o.cust!==ce.from&&o.cust.toLowerCase()===nv.toLowerCase()});
    if(taken&&!ce.ask){ce.ask=true;render();return}
    var cn=renameCustomer(ce.from,nv);if(F&&F.cust===ce.from)F.cust=nv;
    S.custEdit=null;render();toast('แก้ชื่อเป็น '+nv+' แล้ว ('+cn+' รายการ)');return}
  if(a==='favstart'){var fv=favOf(v);if(fv){F=newForm(fv.item,{temp:fv.temp,sweet:fv.sweet,addons:fv.addons,cust:v});S.sheet=true;render()}return}
  if(a==='usefav'){var f2=favOf(F.cust);if(f2){F.item=f2.item;F.temp=f2.temp;F.sweet=f2.sweet;F.addons=f2.addons;render()}return}
  if(a==='edit'){var eo=S.orders.filter(function(o){return o.id===id})[0];
    if(eo&&MAP[eo.item]){F=newForm(eo.item,{temp:eo.temp,sweet:eo.sweet,addons:eo.addons,qty:eo.qty,cust:eo.cust,note:eo.note,pay:eo.pay});
      F.disc=eo.disc||0;F.editId=eo.id;F.orig=eo;F.origKey=coreKey(F);F.time=eo.time||'';S.screen='record';S.workDate=eo.date;S.sheet=true;render();window.scrollTo(0,0)}return}
  if(a==='repeat'){var src=S.orders.filter(function(o){return o.id===id})[0];
    if(src&&MAP[src.item]){F=newForm(src.item,{temp:src.temp,sweet:src.sweet,addons:src.addons,qty:src.qty,cust:src.cust,note:src.note,pay:src.pay});S.screen='record';S.sheet=true;render();window.scrollTo(0,0)}return}
  if(a==='closesheet'){S.sheet=false;render();return}
  if(a==='canceledit'){F=null;S.sheet=false;render();toast('ยกเลิกการแก้ไขแล้ว');return}
  if(a==='temp'){F.temp=v;render();return}
  if(a==='sweet'){F.sweet=v;render();return}
  if(a==='addon'){var ix2=F.addons.indexOf(v);if(ix2>=0)F.addons.splice(ix2,1);else F.addons.push(v);render();return}
  if(a==='qty'){F.qty=Math.max(1,F.qty+Number(el.getAttribute('data-d')));render();return}
  if(a==='qtyset'){F.qty=Number(v);render();return}
  if(a==='cust'){F.cust=F.cust===v?'':v;render();return}
  if(a==='pay'){F.pay=v;render();return}
  if(a==='addbill'){F.addBill=!F.addBill;var lo=dayOrders(S.workDate).slice(-1)[0];if(F.addBill&&lo){F.cust=lo.cust;F.pay=lo.pay}render();return}
  if(a==='save'){
    var m=MAP[F.item],now=new Date(),hh=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
    var priceNow=net(F),costNow=unitCost(F);
    if(F.editId){
      var tg=S.orders.filter(function(o){return o.id===F.editId})[0];if(!tg){tg=F.orig;S.orders.push(tg)}
      tg.item=F.item;tg.temp=F.temp;tg.sweet=F.sweet;tg.addons=F.addons.slice();tg.qty=F.qty;tg.cust=F.cust.trim();tg.note=F.note.trim();
      tg.pay=F.pay;tg.disc=F.disc||0;tg.price=priceNow;tg.cost=costNow;tg.time=F.time||null;
      DB.putOrder(tg);markOrder(tg.id,'put');toast('แก้ไขแล้ว '+m.name+' ×'+F.qty);F=null;S.sheet=false;render();return}
    var last=dayOrders(S.workDate).slice(-1)[0];
    var b=F.addBill&&last?last.bill:uuid();
    var time=S.backfill?(F.time||null):(S.workDate===todayStr()?hh:null);
    var line={id:uuid(),ts:Date.now(),date:S.workDate,bill:b,item:F.item,temp:F.temp,sweet:F.sweet,addons:F.addons.slice(),qty:F.qty,cust:F.cust.trim(),note:F.note.trim(),pay:F.pay,disc:F.disc||0,price:priceNow,cost:costNow,time:time,by:signedIn()?(S.sync.session.username||''):''};
    S.orders.push(line);S.lastPay=F.pay;DB.putOrder(line);markOrder(line.id,'put');persist();
    toast('บันทึกแล้ว บิล '+billNo(line)+' · '+m.name+' ×'+F.qty);
    F=null;S.sheet=false;render();return}
  if(a==='del'){var idn=id;var rm=S.orders.filter(function(o){return o.id===idn})[0];
    if(rm){S.orders=S.orders.filter(function(o){return o.id!==idn});S.lastDel=rm;DB.delOrder(idn);markOrder(idn,'del');render();toast('ลบรายการแล้ว','เลิกทำ','undo')}return}
  if(a==='undo'){if(S.lastDel){S.orders.push(S.lastDel);DB.putOrder(S.lastDel);markOrder(S.lastDel.id,'put');S.lastDel=null;render();toast('เอารายการกลับมาแล้ว')}return}
  if(a==='copy'){var L=dayOrders(S.workDate),A=agg(L);
    var txt='Hampresso '+fmtDate(S.workDate)+'\nรวม '+A.cups+' แก้ว '+baht(A.rev)+' (โอน '+baht(A.pay.transfer)+')\n'+L.map(function(o,i){return (i+1)+'. '+lineText(o).plain}).join('\n');
    try{navigator.clipboard.writeText(txt).then(function(){toast('คัดลอกสรุปแล้ว')},function(){toast('คัดลอกไม่ได้ ลองเลือกข้อความเอง')})}catch(err){toast('คัดลอกไม่ได้ ลองเลือกข้อความเอง')}
    return}
  if(a==='repstep'){if(v){S.rep.key=v;render()}return}
  if(a==='repyear'){S.rep.vy=+v;render();return}
  if(a==='repmonth'){S.rep.key=v;S.rep.vy=+v.slice(0,4);render();return}
  if(a==='repmode'){S.rep.mode=v;S.rep.key='';S.rep.vy=null;fixRep();render();return}
  if(a==='mergemode'){S.mergeMode=!S.mergeMode;S.mergeSel={};S.mergeDate=S.workDate;render();return}
  if(a==='mergetoggle'){var mo=S.orders.filter(function(o){return o.id===id})[0];
    if(mo){if(S.mergeSel[mo.bill])delete S.mergeSel[mo.bill];else S.mergeSel[mo.bill]=true;render()}return}
  if(a==='mergecust'){dayOrders(S.workDate).forEach(function(o){if(o.cust===v)S.mergeSel[o.bill]=true});render();return}
  if(a==='domerge'){
    var mls=dayOrders(S.workDate).filter(function(o){return S.mergeSel[o.bill]}),mb={};mls.forEach(function(o){mb[o.bill]=1});
    if(Object.keys(mb).length<2){toast('เลือกอย่างน้อย 2 บิล');return}
    var target=mls[0].bill,prevB=[];   // the earliest chosen bill keeps its number
    mls.forEach(function(o){if(o.bill!==target){prevB.push({id:o.id,bill:o.bill});o.bill=target;DB.putOrder(o);markOrder(o.id,'put')}});
    S.lastMerge=prevB;S.mergeMode=false;S.mergeSel={};render();toast('รวม '+Object.keys(mb).length+' บิลเป็นบิลเดียวแล้ว','เลิกทำ','undomerge');return}
  if(a==='undomerge'){
    if(S.lastMerge){S.lastMerge.forEach(function(p){var o=S.orders.filter(function(x){return x.id===p.id})[0];if(o){o.bill=p.bill;DB.putOrder(o);markOrder(o.id,'put')}});S.lastMerge=null;render();toast('คืนบิลเดิมแล้ว')}return}
  if(a==='repcopy'){var CA=agg(repList()),CP=repPrevList(),ctx=repSummaryText(CA,CP?agg(CP):null);
    try{navigator.clipboard.writeText(ctx).then(function(){toast('คัดลอกสรุปรายงานแล้ว')},function(){toast('คัดลอกไม่ได้ ลองเลือกข้อความเอง')})}catch(err){toast('คัดลอกไม่ได้ ลองเลือกข้อความเอง')}
    return}
  if(a==='repdetail'){S.rep.detail=(v==='true');render();return}
  if(a==='addhol'){var hd=document.getElementById('hdate').value,hn=document.getElementById('hname').value.trim();
    if(!hd||!hn){toast('ใส่วันที่และชื่อวันหยุดก่อนนะ');return}
    HOL[hd]=hn;cfgChanged('hol',hd);render();toast('เพิ่มวันหยุดแล้ว');return}
  if(a==='delhol'){delete HOL[v];cfgChanged('hol',v,'del');render();return}
  if(a==='addmenu'){var an=(document.getElementById('nm-'+v).value||'').trim(),ah=document.getElementById('nh-'+v).value,ai=v==='bakery'?'':document.getElementById('ni-'+v).value;
    if(!an){toast('ใส่ชื่อเมนูก่อนนะ');return}
    if(ah===''&&ai===''){toast('ใส่ราคาอย่างน้อยหนึ่งแบบ (ร้อนหรือเย็น)');return}
    if(S.menu.some(function(m){return m.cat===v&&m.name.toLowerCase()===an.toLowerCase()})){toast('มีเมนูชื่อนี้ในหมวดนี้แล้ว');return}
    var nm={id:uuid(),cat:v,name:an,hot:ah===''?null:Math.max(0,Number(ah)),ice:ai===''?null:Math.max(0,Number(ai)),rec:false,active:true,cost:null},at=-1;
    S.menu.forEach(function(m,i){if(m.cat===v)at=i});if(at<0)S.menu.push(nm);else S.menu.splice(at+1,0,nm);
    refreshMaps();cfgChanged('menu',nm.id);render();toast('เพิ่มเมนูแล้ว');return}
  if(a==='delmenu'){var dm0=MAP[id];if(!dm0)return;
    if(S.orders.some(function(o){return o.item===id})){S.delAsk=null;toast('ลบไม่ได้ เมนูนี้มีรายการขายแล้ว ปิด "ขายอยู่" แทนเพื่อซ่อนจากหน้าจด');render();return}
    if(S.delAsk!==id){S.delAsk=id;render();return}
    S.delAsk=null;S.menu=S.menu.filter(function(m){return m.id!==id});refreshMaps();cfgChanged('menu',id,'del');render();toast('ลบเมนูแล้ว');return}
  if(a==='addaddon'){var xn=(document.getElementById('an-name').value||'').trim(),xp=document.getElementById('an-price').value,xc=document.getElementById('an-cost').value;
    if(!xn){toast('ใส่ชื่อ add-on ก่อนนะ');return}
    if(S.addons.some(function(x){return x.name.toLowerCase()===xn.toLowerCase()})){toast('มี add-on ชื่อนี้แล้ว');return}
    var na={id:uuid(),name:xn,price:xp===''?0:Math.max(0,Number(xp)||0),cost:xc===''?null:Math.max(0,Number(xc)||0),special:false,active:true};
    S.addons.push(na);refreshMaps();cfgChanged('addons',na.id);render();toast('เพิ่ม add-on แล้ว');return}
  if(a==='deladdon'){var da=AMAP[id];if(!da)return;
    if(S.orders.some(function(o){return o.addons.indexOf(id)>=0})){S.delAsk=null;toast('ลบไม่ได้ add-on นี้มีรายการขายแล้ว ปิด "ขายอยู่" แทนเพื่อซ่อนจากหน้าจด');render();return}
    if(S.delAsk!==id){S.delAsk=id;render();return}
    S.delAsk=null;S.addons=S.addons.filter(function(x){return x.id!==id});refreshMaps();cfgChanged('addons',id,'del');render();toast('ลบ add-on แล้ว');return}
  if(a==='setavatar'){chooseAvatar(id);return}
  if(a==='avdel'){if(S.sync.role!=='admin')return;
    if(S.delAsk!==id){S.delAsk=id;render();return}
    S.delAsk=null;rest('DELETE','avatars?id=in.('+id+')',undefined,'return=minimal').then(function(){return pullAvatars()}).then(function(){render();toast('ลบรูปแล้ว')},function(){toast('ลบรูปไม่สำเร็จ')});return}
  if(a==='signin'){var em=(document.getElementById('sync-user').value||'').trim().toLowerCase(),pw=document.getElementById('sync-pw').value||'';
    if(!em||!pw){toast('ใส่ชื่อผู้ใช้และรหัสผ่านก่อนนะ');return}
    S.sync.userDraft=em;S.sync.loginErr='';S.sync.state='busy';render();
    signIn(em,pw).then(function(){toast('เข้าสู่ระบบแล้ว กำลังซิงค์')},function(err){S.sync.loginErr=thaiAuthErr(err);S.sync.state='off'}).then(function(){render()});return}
  if(a==='useradd'){var nn=(document.getElementById('nu-name').value||'').trim().toLowerCase(),np=document.getElementById('nu-pw').value||'',nr=document.getElementById('nu-role').value;
    if(!/^[a-z0-9._-]{3,30}$/.test(nn)){toast('ชื่อผู้ใช้ใช้ได้เฉพาะ a-z ตัวเลข . _ - ยาว 3–30 ตัว');return}
    if(np.length<8){toast('รหัสผ่านต้องยาว 8 ตัวอักษรขึ้นไป');return}
    userAct({action:'create',username:nn,password:np,role:nr},'เพิ่มผู้ใช้ '+nn+' แล้ว');return}
  if(a==='userpw'){var pe=document.getElementById('pw-'+id),pv=pe?pe.value:'';
    if(pv.length<8){toast('รหัสผ่านใหม่ต้องยาว 8 ตัวอักษรขึ้นไป');return}
    userAct({action:'update',user_id:id,password:pv},'ตั้งรหัสผ่านใหม่แล้ว');return}
  if(a==='userrole'){userAct({action:'update',user_id:id,role:v},'เปลี่ยนบทบาทแล้ว');return}
  if(a==='userdel'){if(S.delAsk===id){userAct({action:'delete',user_id:id},'ลบผู้ใช้แล้ว')}else{S.delAsk=id;render()}return}
  if(a==='mypw'){var cc=document.getElementById('cp-cur').value||'',cn=document.getElementById('cp-new').value||'';
    if(!cc||cn.length<8){toast('ใส่รหัสผ่านเดิม และรหัสผ่านใหม่ 8 ตัวอักษรขึ้นไป');return}
    userAct({action:'change_password',current:cc,password:cn},'เปลี่ยนรหัสผ่านแล้ว');return}
  if(a==='signout'){S.sync.session=null;S.sync.role=null;S.sync.state='off';saveOutbox();render();toast('ออกจากระบบแล้ว ข้อมูลในเครื่องยังอยู่');return}
  if(a==='syncnow'){toast('กำลังซิงค์...');syncNow(true);return}
  if(a==='dlbackup'){S.lastBackup=todayStr();persist();var ok=download('hampresso-backup-'+todayStr()+'.json',JSON.stringify(snapshot()),'application/json');toast(ok?'ดาวน์โหลดไฟล์สำรองแล้ว':'ดาวน์โหลดไม่ได้ ลองเปิดแอปใน Safari หรือ Chrome');render();return}
  if(a==='dlcsv'){var ok2=download('hampresso-sales-'+todayStr()+'.csv',csvText(),'text/csv;charset=utf-8');toast(ok2?'ดาวน์โหลดรายการขายแล้ว':'ดาวน์โหลดไม่ได้ ลองเปิดแอปใน Safari หรือ Chrome');return}
  if(a==='cancelimport'){S.pendingImport=null;render();return}
  if(a==='doimport'){var pi=S.pendingImport;if(!pi)return;var pm=S.menu.map(function(m){return m.id}),ph=Object.keys(HOL);applyState(pi.d);markAllLocal();markAllCfg(pm,ph);DB.replaceAll(S.orders,kvSnapshot());S.pendingImport=null;F=null;S.workDate=pickDefaultDay();S.rep.key='';fixRep();render();toast('นำเข้าข้อมูลแล้ว '+S.orders.length+' รายการ');return}
  if(a==='loaddemo'){if(loadDemo()){render();toast('โหลดข้อมูลตัวอย่างแล้ว')}return}
  if(a==='cleardemo'){clearDemo();render();toast('ลบข้อมูลตัวอย่างแล้ว');return}
});
document.addEventListener('input',function(e){
  var el=e.target,k=el.getAttribute&&el.getAttribute('data-in');if(!k)return;
  if(isStaff()&&/^(mprice|mname|mcost|aprice|acost|aname|aflag|mflag)$/.test(k))return;
  if(k==='qty'&&F){F.qty=Math.max(1,parseInt(el.value,10)||1);var t=document.getElementById('tot');if(t)t.textContent=baht(net(F))}
  else if(k==='disc'&&F){F.disc=Math.max(0,Number(el.value)||0);var t2=document.getElementById('tot');if(t2)t2.textContent=baht(net(F))}
  else if(k==='cust'&&F){F.cust=el.value}
  else if(k==='note'&&F){F.note=el.value}
  else if(k==='ftime'&&F){F.time=el.value}
  else if(k==='custnew'&&S.custEdit){S.custEdit.val=el.value;if(S.custEdit.ask){S.custEdit.ask=false;var ak=document.getElementById('custask');if(ak)ak.remove();var sb=document.querySelector('[data-act=custsave]');if(sb)sb.textContent='บันทึกชื่อ'}}
  else if(k==='mprice'){var m=MAP[el.getAttribute('data-id')];m[el.getAttribute('data-f')]=el.value===''?null:Math.max(0,Number(el.value));cfgChanged('menu',m.id)}
  else if(k==='mname'){var nv=el.value.trim();if(nv){MAP[el.getAttribute('data-id')].name=nv;cfgChanged('menu',el.getAttribute('data-id'))}}
  else if(k==='mcost'){MAP[el.getAttribute('data-id')].cost=el.value===''?null:Math.max(0,Number(el.value));cfgChanged('menu',el.getAttribute('data-id'))}
  else if(k==='aname'){var anv=el.value.trim();if(anv){AMAP[el.getAttribute('data-id')].name=anv;cfgChanged('addons',el.getAttribute('data-id'))}}
  else if(k==='aprice'){AMAP[el.getAttribute('data-id')].price=Math.max(0,Number(el.value)||0);cfgChanged('addons',el.getAttribute('data-id'))}
  else if(k==='acost'){AMAP[el.getAttribute('data-id')].cost=Math.max(0,Number(el.value)||0);cfgChanged('addons',el.getAttribute('data-id'))}
});
document.addEventListener('change',function(e){
  var el=e.target,k=el.getAttribute&&el.getAttribute('data-in');
  if(isStaff()&&/^(mcat|mdsweet|mflag|mname|aname|aflag)$/.test(k))return;
  if(el.id==='avfile'&&el.files&&el.files[0]){uploadAvatar(el.files[0]);el.value='';return}
  if(el.id==='impfile'&&el.files&&el.files[0]){var file=el.files[0],fr=new FileReader();
    fr.onload=function(){try{var d=parseImport(String(fr.result||''));S.pendingImport={d:d,name:file.name,n:d.orders.length};render()}catch(err){S.pendingImport=null;toast('อ่านไฟล์ไม่ได้ ตรวจว่าเป็นไฟล์สำรองของ Hampresso')}};
    fr.readAsText(file);return}
  if(!k)return;
  if(k==='datepick'&&el.value){setDay(el.value)}
  else if(k==='repkey'){if(el.value){S.rep.key=el.value;fixRep();render()}}
  else if(k==='mname'){if(!el.value.trim()){el.value=MAP[el.getAttribute('data-id')].name}}
  else if(k==='aname'){if(!el.value.trim()){el.value=AMAP[el.getAttribute('data-id')].name}}
  else if(k==='aflag'){AMAP[el.getAttribute('data-id')][el.getAttribute('data-f')]=el.checked;cfgChanged('addons',el.getAttribute('data-id'));render()}
  else if(k==='mdsweet'){var dm=MAP[el.getAttribute('data-id')];dm.ds=el.value==='normal'?null:el.value;cfgChanged('menu',dm.id)}
  else if(k==='mcat'){var mm=MAP[el.getAttribute('data-id')];mm.cat=el.value;if(el.value==='bakery'){if(mm.hot==null)mm.hot=mm.ice;mm.ice=null}cfgChanged('menu',mm.id);render()}
  else if(k==='mflag'){MAP[el.getAttribute('data-id')][el.getAttribute('data-f')]=el.checked;cfgChanged('menu',el.getAttribute('data-id'))}
});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&S.sheet){S.sheet=false;render()}
  if(e.key==='Enter'&&e.target&&e.target.id==='sync-pw'){var b=document.querySelector('[data-act=signin]');if(b)b.click()}});

window.addEventListener('online',function(){scheduleSync(300)});
document.addEventListener('visibilitychange',function(){if(!document.hidden)scheduleSync(300)});
setInterval(function(){if(!document.hidden&&signedIn())syncNow()},60000);
init();
