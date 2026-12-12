/* ---------- views ---------- */
var NAV=[['record','จดออร์เดอร์','note'],['today','สมุดวันนี้','book'],['reports','รายงาน','chart'],['settings','ตั้งค่า','gear']];
function renderNav(){
  document.getElementById('tabs').innerHTML=NAV.map(function(n){return '<button data-act="nav" data-v="'+n[0]+'"'+(S.screen===n[0]?' aria-current="page"':'')+'>'+ic(n[2])+'<span>'+n[1]+'</span></button>'}).join('');
}
function renderBubble(){
  var L=dayOrders(S.workDate);var cups=sum(L.filter(function(o){return !isBk(MAP[o.item])}).map(function(o){return o.qty}));
  document.getElementById('bubble').textContent=L.length?('วันนี้ขายไปแล้ว '+cups+' แก้ว สู้ ๆ นะ'):'ยังไม่มีออร์เดอร์ เริ่มจดกันเลย';
}
function dayBar(){
  var L=dayOrders(S.workDate),k=dayKind(S.workDate);
  var cups=sum(L.filter(function(o){return !isBk(MAP[o.item])}).map(function(o){return o.qty})),rev=sum(L.map(function(o){return o.price}));
  var normal=k.k!=='extra';
  var tg=(S.days[S.workDate]||{}).tags||[];
  return '<section class="card daybar" aria-label="วันขาย">'+
   '<button class="ib" data-act="dayprev" aria-label="วันขายก่อนหน้า">'+ic('left')+'</button>'+
   '<div class="dayinfo"><b>'+fmtDate(S.workDate)+'</b><span class="row"><span class="pill '+k.k+'">'+esc(k.label)+'</span>'+(normal?'':'<span>ปกติร้านปิด วันนี้เปิดพิเศษ</span>')+'</span></div>'+
   '<button class="ib" data-act="daynext" aria-label="วันขายถัดไป">'+ic('right')+'</button>'+
   '<label class="datepick">ไปวันที่<input type="date" id="datepick" data-in="datepick" value="'+S.workDate+'"></label>'+
   '<div class="daystats num"><span class="stat"><b>'+cups+'</b> แก้ว</span><span class="stat"><b>'+baht(rev)+'</b></span><span class="stat"><b>'+dayBills(S.workDate).length+'</b> บิล</span></div>'+
   '<div class="dtags"><span class="lbl">วันนี้มี:</span>'+Object.keys(TAGS).map(function(t){var on=tg.indexOf(t)>=0;return '<button class="chip tg'+(on?' on':'')+'" data-act="tag" data-v="'+t+'" aria-pressed="'+on+'">'+TAGS[t]+'</button>'}).join('')+
   '<button class="chip bf'+(S.backfill?' on':'')+'" data-act="backfill" aria-pressed="'+S.backfill+'" style="margin-left:auto">โหมดจดย้อนหลัง</button></div>'+
   (S.backfill?'<p class="note" style="flex-basis:100%;margin:0">กำลังจดย้อนหลัง ระบบจะไม่ประทับเวลา และใส่เวลาเองได้ในฟอร์ม (เว้นว่างได้)</p>':'')+
   '</section>';
}
function tileHTML(m){
  var sel=F&&F.item===m.id;
  return '<button class="tile '+m.cat+'" data-act="pick" data-id="'+m.id+'" aria-pressed="'+(sel?'true':'false')+'">'+
   (m.rec?'<span class="badge" title="เมนูแนะนำ">'+THUMB+'</span>':'')+
   '<span class="nm">'+esc(m.name)+'</span>'+(isBk(m)?'<span class="pr"><span class="'+(m.hot==null?'off':'')+'">'+(m.hot==null?'ยังไม่ตั้งราคา':'฿ '+m.hot)+'</span></span>':'<span class="pr"><span class="'+(m.hot==null?'off':'')+'">ร้อน '+(m.hot==null?'-':m.hot)+'</span><span class="'+(m.ice==null?'off':'')+'">เย็น '+(m.ice==null?'-':m.ice)+'</span></span>')+'</button>';
}
function panelInner(){
  if(!F){var av=signedIn()?myAvatar():null;
    return '<div class="empty"><img class="mascot-img" src="'+(av?avatarUri(av.svg):'icons/ham-2.svg')+'" alt="" width="130" height="130">'+(signedIn()?'<b class="avname">'+esc(S.sync.session.username||'')+'</b>':'')+'<p>แตะเมนูทางซ้าย<br>เพื่อเริ่มจดออร์เดอร์</p></div>'}
  var m=MAP[F.item];
  function tb(t,l){var p=m[t];return '<button class="seg'+(F.temp===t?' on':'')+'" data-act="temp" data-v="'+t+'"'+(p==null?' disabled':'')+'>'+l+'<small>'+(p==null?'ไม่มีขาย':'฿'+p)+'</small></button>'}
  var sw=Object.keys(SWEET).map(function(k){return '<button class="chip sw'+(F.sweet===k?' on':'')+'" data-act="sweet" data-v="'+k+'">'+SWEET[k]+'</button>'}).join('');
  var ad=S.addons.filter(function(a){return a.active!==false||F.addons.indexOf(a.id)>=0}).map(function(a){var on=F.addons.indexOf(a.id)>=0;return '<button class="chip'+(on?' on':'')+(a.special?' sp':'')+'" data-act="addon" data-v="'+a.id+'" aria-pressed="'+on+'">'+esc(a.name)+'<small>+'+a.price+'</small></button>'}).join('');
  var q=[1,2,3,4,5,6].map(function(n){return '<button class="chip'+(F.qty===n?' on':'')+'" data-act="qtyset" data-v="'+n+'">'+n+'</button>'}).join('');
  var cu=recentRegulars().slice(0,5).map(function(n){return '<button class="chip cu'+(F.cust===n?' on':'')+'" data-act="cust" data-v="'+esc(n)+'">'+esc(n)+'</button>'}).join('');
  var fav=F.cust?favOf(F.cust):null;
  var favBtn=fav&&!sameFav(F,fav)?'<button class="chip fav" data-act="usefav" style="margin-top:8px">เมนูโปรดของ '+esc(F.cust)+': '+esc(favText(fav))+' · ใช้เลย</button>':'';
  var nextN=dayBills(S.workDate).length+1;
  var last=dayOrders(S.workDate).slice(-1)[0];
  var NOTE='<div class="fld"><label for="note">โน้ต</label><input class="txt" id="note" data-in="note" value="'+esc(F.note)+'" placeholder="เช่น แยกน้ำแข็ง"></div>';
  var billChip=last&&!F.editId?'<button class="chip'+(F.addBill?' on':'')+'" data-act="addbill" aria-pressed="'+F.addBill+'">เพิ่มในบิลล่าสุด (บิล '+billNo(last)+' · '+sum(billLines(last).map(function(o){return o.qty}))+' แก้ว)</button>':'';
  var payChips=Object.keys(PAY).map(function(k){return '<button class="chip'+(F.pay===k?' on':'')+'" data-act="pay" data-v="'+k+'">'+PAY[k]+'</button>'}).join('');
  return '<div class="inner"><div class="head"><svg class="mascot sm" aria-hidden="true"><use href="#ham"/></svg><div style="flex:1;min-width:0"><h2>'+esc(m.name)+'</h2><span class="pill '+m.cat+'">'+CATS[m.cat]+'</span>'+(F.editId?' <span class="pill extra">แก้ไขรายการ</span>':'')+'</div>'+
   '<button class="ib" data-act="closesheet" aria-label="ปิด">'+ic('x')+'</button></div>'+
   (isBk(m)?'<div class="fld"><span class="lb">ราคา</span><b class="num">'+(m.hot==null?'ยังไม่ตั้งราคา (ตั้งที่ ตั้งค่า > Bakery)':'฿'+m.hot)+'</b></div>':
    '<div class="fld"><span class="lb">ร้อน / เย็น</span><div class="segs">'+tb('hot','ร้อน')+tb('ice','เย็น')+'</div></div>'+
    '<div class="fld"><span class="lb">ระดับหวาน</span><div class="chips">'+sw+'</div></div>'+
    '<div class="fld"><span class="lb">Add-on</span><div class="chips">'+ad+'</div></div>')+
   '<div class="fld"><span class="lb">'+(isBk(m)?'จำนวน (ชิ้น)':'จำนวนแก้ว')+'</span><div class="qty"><button class="ib" data-act="qty" data-d="-1" aria-label="ลดหนึ่งแก้ว">'+ic('minus')+'</button><input id="qtyin" data-in="qty" type="number" inputmode="numeric" min="1" value="'+F.qty+'" aria-label="จำนวนแก้ว"><button class="ib" data-act="qty" data-d="1" aria-label="เพิ่มหนึ่งแก้ว">'+ic('plus')+'</button></div><div class="qtyq">'+q+'</div></div>'+
   '<div class="fld"><label for="cust">ชื่อลูกค้า (ถ้ามี)</label><input class="txt" id="cust" data-in="cust" list="regs" value="'+esc(F.cust)+'" placeholder="เช่น คุณเม้ง" autocomplete="off"><datalist id="regs">'+regulars().map(function(n){return '<option value="'+esc(n)+'">'}).join('')+'</datalist>'+(cu?'<div class="chips" style="margin-top:8px">'+cu+'</div>':'')+favBtn+'</div>'+
   '<div class="fld"><span class="lb">จ่ายด้วย</span><div class="chips">'+payChips+'</div></div>'+
   '<div class="row2"><div class="fld"><label for="disc">ส่วนลด (฿)</label><input class="txt" id="disc" data-in="disc" type="number" inputmode="numeric" min="0" value="'+(F.disc||'')+'" placeholder="0"></div>'+
   (S.backfill||F.editId?'<div class="fld"><label for="ftime">เวลา (ถ้าจำได้)</label><input class="txt" id="ftime" data-in="ftime" type="time" value="'+esc(F.time)+'"></div></div>'+NOTE:NOTE+'</div>')+
   (billChip?'<div class="fld"><span class="lb">บิล</span><div class="chips">'+billChip+'</div></div>':'')+
   '<div class="sumrow"><span>รวมรายการนี้</span><b id="tot" class="num">'+baht(net(F))+'</b></div>'+
   (F.editId?'<div class="savebar"><button class="btn save" data-act="save">บันทึกการแก้ไข</button><button class="btn cancel" data-act="canceledit">ยกเลิก</button></div>':
    '<button class="btn save" data-act="save">'+(F.addBill&&last?'บันทึกเข้าบิล '+billNo(last):'บันทึกออร์เดอร์ (บิล '+nextN+')')+'</button>')+'</div>';
}
function rowBtns(o){
  return '<button class="rbtn" data-act="edit" data-id="'+o.id+'" aria-label="แก้ไขรายการ" title="แก้ไขรายการ">'+ic('note')+'</button>'+
   '<button class="rbtn" data-act="repeat" data-id="'+o.id+'" aria-label="ซ้ำรายการนี้" title="ซ้ำรายการนี้">'+ic('repeat')+'</button>'+
   '<button class="delbtn" data-act="del" data-id="'+o.id+'" aria-label="ลบรายการ">'+ic('trash')+'</button>';
}
function favBar(){
  var cm=S.custMode,ce=S.custEdit,names=cm?recentRegulars(true).slice(0,60):recentRegulars().slice(0,6);if(!names.length)return '';
  var head='<div class="favhead"><h2>'+(cm?'แก้ชื่อลูกค้า แตะชื่อที่ต้องการแก้':'ลูกค้าประจำ แตะเพื่อจดเมนูโปรด')+'</h2><button class="btn ghost small" data-act="custmode">'+(cm?'เสร็จ':'✎ แก้ชื่อ')+'</button></div>';
  var chips=names.map(function(n){var f=favOf(n);
    if(cm)return '<button class="chip cu'+(ce&&ce.from===n?' on':'')+'" data-act="custedit" data-v="'+esc(n)+'"><b>'+esc(n)+'</b><small>✎ '+custCount(n)+' รายการ</small></button>';
    return '<button class="chip cu" data-act="favstart" data-v="'+esc(n)+'"'+(f?'':' disabled')+'><b>'+esc(n)+'</b>'+(f?'<small>'+esc(favText(f))+'</small>':'')+'</button>'}).join('');
  var ed='';
  if(cm&&ce)ed='<div class="custedit"><label for="custnew">ชื่อใหม่ของ “'+esc(ce.from)+'” (แก้ในออร์เดอร์ '+custCount(ce.from)+' รายการ)</label><div class="mrow2"><input class="txt" id="custnew" data-in="custnew" maxlength="40" value="'+esc(ce.val)+'" autocomplete="off">'+
    '<button class="btn small" data-act="custsave">'+(ce.ask?'ยืนยันรวมชื่อ':'บันทึกชื่อ')+'</button><button class="btn ghost small" data-act="custcancel">ยกเลิก</button></div>'+
    (ce.ask?'<p class="note" id="custask">มีลูกค้าชื่อนี้อยู่แล้ว กด "ยืนยันรวมชื่อ" เพื่อรวมประวัติเข้าด้วยกัน</p>':'')+'</div>';
  return '<section class="card favbar">'+head+'<div class="chips">'+chips+'</div>'+ed+'</section>';
}
function viewRecord(){
  var menu=S.menu.filter(function(m){return m.active&&(S.cat==='rec'?m.rec:m.cat===S.cat)});
  var tabs=[['coffee','Coffee'],['tea','Tea'],['non','Non-Coffee'],['bakery','Bakery'],['rec','แนะนำ']].map(function(c){return '<button class="cat '+c[0]+'" data-act="cat" data-v="'+c[0]+'" aria-pressed="'+(S.cat===c[0])+'">'+c[1]+'</button>'}).join('');
  var all=dayOrders(S.workDate),recent=all.slice(-5).reverse();
  var mb=multiBy();
  var rhtml=recent.length?'<ul>'+recent.map(function(o){var lt=lineText(o);var n=all.indexOf(o)+1;
    return '<li><span class="n num">'+n+'</span><span class="t">'+esc(lt.main)+(o.cust?'<span class="cust">'+esc(o.cust)+'</span>':'')+([lt.sub,byTxt(o,mb)].filter(Boolean).join(' · ')?'<span class="sub">'+esc([lt.sub,byTxt(o,mb)].filter(Boolean).join(' · '))+'</span>':'')+'</span><span class="num">'+baht(o.price)+'</span>'+rowBtns(o)+'</li>'}).join('')+'</ul>':
    '<div class="empty"><svg class="mascot" aria-hidden="true"><use href="#bun"/></svg><p>ยังไม่มีรายการของวันนี้</p></div>';
  return dayBar()+'<div class="rec-grid"><div>'+favBar()+'<div class="cats" role="group" aria-label="หมวดเมนู">'+tabs+'</div><div class="tiles">'+menu.map(tileHTML).join('')+'</div>'+
   '<section class="card recent"><h2>จดล่าสุด</h2>'+rhtml+'</section></div>'+
   '<aside class="panel'+(S.sheet?' open':'')+'" id="panel" aria-label="รายละเอียดออร์เดอร์">'+panelInner()+'</aside></div>';
}
function backupBanner(){
  if(!needBackup())return '';
  return '<div class="banner"><svg class="mascot sm" aria-hidden="true"><use href="#bun"/></svg><p>'+(S.lastBackup?'สำรองข้อมูลล่าสุดเมื่อ '+fmtShort(S.lastBackup)+' ผ่านมานานแล้ว':'ยังไม่เคยสำรองข้อมูลเลย')+' ข้อมูลอยู่ในเครื่องนี้เครื่องเดียว</p><button class="btn small" data-act="nav" data-v="settings">ไปสำรองข้อมูล</button></div>';
}
function viewToday(){
  var L=dayOrders(S.workDate),A=agg(L);
  var top=Object.keys(A.item).sort(function(a,b){return A.item[b]-A.item[a]})[0];
  var tiles='<div class="sumtiles"><div class="kpi k1"><span class="l">ยอดขาย</span><b class="num">'+baht(A.rev)+'</b></div>'+
   '<div class="kpi k2"><span class="l">จำนวนแก้ว</span><b class="num">'+A.cups+'</b><span class="s">'+Object.keys(A.bills).length+' บิล'+(A.pieces?' · ขนม '+A.pieces+' ชิ้น':'')+'</span></div>'+
   '<div class="kpi k3"><span class="l">เงินโอน</span><b class="num">'+baht(A.pay.transfer)+'</b><span class="s">เงินสด '+baht(A.pay.cash)+'</span></div>'+
   '<div class="kpi k4"><span class="l">ขายดีวันนี้</span><b style="font-size:17px">'+(top?esc(MAP[top].name):'-')+'</b><span class="s">'+(top?A.item[top]+' แก้ว':'')+'</span></div></div>';
  var mm=S.mergeMode;
  var mb=multiBy();
  var rows=L.map(function(o,i){var lt=lineText(o);var multi=billLines(o).length>1;
    var sub=[multi?'บิล '+billNo(o):'',lt.sub,o.pay==='transfer'?'โอน':'',o.disc?'ลด '+o.disc:'',o.note,o.time,byTxt(o,mb)].filter(Boolean).join(' · ');
    return '<li><span class="n num">'+(i+1)+'.</span><span class="tx">'+esc(lt.main)+(o.cust?'<span class="cust">'+esc(o.cust)+'</span>':'')+(sub?'<span class="sub">'+esc(sub)+'</span>':'')+'</span><span class="pc">'+baht(o.price)+'</span>'+(mm?'<input type="checkbox" class="mck" data-act="mergetoggle" data-id="'+o.id+'"'+(S.mergeSel[o.bill]?' checked':'')+' aria-label="เลือกรายการนี้">':rowBtns(o))+'</li>'}).join('');
  rows=mm?rows.replace(/<li>/g,'<li class="mrg">'):rows;
  var body=L.length?'<ol>'+rows+'</ol>':'<div class="empty"><svg class="mascot lg" aria-hidden="true"><use href="#bun"/></svg><p>หน้านี้ยังว่างอยู่<br>ไปที่ "จดออร์เดอร์" เพื่อเริ่มจดนะ</p></div>';
  var nb=Object.keys(S.mergeSel).filter(function(b){return S.mergeSel[b]}).length,nl=L.filter(function(o){return S.mergeSel[o.bill]}).length;
  var custs={};dayBills(S.workDate).forEach(function(b){var seen={};L.filter(function(o){return o.bill===b&&o.cust}).forEach(function(o){if(!seen[o.cust]){seen[o.cust]=1;custs[o.cust]=(custs[o.cust]||0)+1}})});
  var chips=Object.keys(custs).filter(function(c){return custs[c]>1}).map(function(c){return '<button class="chip" data-act="mergecust" data-v="'+esc(c)+'">เลือกทั้งหมดของ '+esc(c)+' ('+custs[c]+' บิล)</button>'}).join('');
  var mbar=mm?'<div class="mergebar"><p>แตะรายการที่ลูกค้าสั่งพร้อมกัน (เลือกได้กี่บิลก็ได้) แล้วกด "รวมเป็นบิลเดียว"</p>'+(chips?'<div class="chips">'+chips+'</div>':'')+
    '<div class="mrow2"><span>เลือก '+nb+' บิล · '+nl+' รายการ</span><button class="btn small" data-act="domerge"'+(nb<2?' disabled':'')+'>รวมเป็นบิลเดียว</button><button class="btn ghost small" data-act="mergemode">ยกเลิก</button></div></div>':'';
  var mbtn=!mm&&dayBills(S.workDate).length>1?'<button class="btn ghost small" data-act="mergemode">รวมบิล</button>':'';
  return dayBar()+backupBanner()+tiles+'<section class="paper"><div class="ph"><h2>สมุดวันที่ '+fmtShort(S.workDate)+'</h2><span class="phb">'+mbtn+'<button class="btn ghost small" data-act="copy">'+ic('copy')+' คัดลอกเป็นข้อความ</button></span></div>'+mbar+body+'</section>';
}
function delta(cur,prev){
  if(!prev)return '';
  var p=Math.round((cur-prev)/prev*100);
  return '<span class="delta '+(p>=0?'up':'dn')+'">'+(p>=0?'▲ +':'▼ ')+p+'% จากช่วงก่อน</span>';
}
function viewReports(){
  var o=repOptions(),r=S.rep;
  var keyOpts=r.mode==='day'?o.days.slice().reverse().map(function(d){return [d,fmtDate(d)]}):r.mode==='week'?o.weeks.slice().reverse().map(function(w){return [w,weekLabel(w)]}):r.mode==='month'?o.months.slice().reverse().map(function(m){return [m,monthLabel(m)]}):[];
  // day / week: a calendar plus arrows that jump to the previous / next period that has sales
  var sel='',monthRow='';
  if((r.mode==='day'||r.mode==='week')&&o.days.length){
    var keys=r.mode==='day'?o.days:o.weeks,pv=keys.filter(function(d){return d<r.key}).pop(),nx=keys.filter(function(d){return d>r.key})[0],wk=r.mode==='week';
    sel='<div class="daypick"><button class="btn ghost small" data-act="repstep" data-v="'+(pv||'')+'"'+(pv?'':' disabled')+' aria-label="'+(wk?'สัปดาห์':'วัน')+'ที่มียอดขายก่อนหน้า">‹</button>'+
      '<input type="date" class="sel" id="repkey" data-in="repkey" aria-label="เลือกวันที่'+(wk?' (ระบบแสดงทั้งสัปดาห์ของวันนั้น)':'')+'" value="'+esc(r.key)+'" min="'+(wk?o.weeks[0]:o.days[0])+'" max="'+o.days[o.days.length-1]+'">'+
      '<button class="btn ghost small" data-act="repstep" data-v="'+(nx||'')+'"'+(nx?'':' disabled')+' aria-label="'+(wk?'สัปดาห์':'วัน')+'ที่มียอดขายถัดไป">›</button>'+(wk&&r.key?'<span class="daylbl">'+esc(weekLabel(r.key))+'</span>':'')+'</div>'}
  // month: year arrows and 12 month buttons (months with no sales are greyed out)
  if(r.mode==='month'&&o.months.length){
    var yrs=o.months.map(function(m){return +m.slice(0,4)}),y0=Math.min.apply(null,yrs),y1=Math.max.apply(null,yrs),vy=S.rep.vy||+r.key.slice(0,4);
    vy=Math.min(Math.max(vy,y0),y1);
    monthRow='<div class="monthpick"><div class="yrbar"><button class="btn ghost small" data-act="repyear" data-v="'+(vy-1)+'"'+(vy>y0?'':' disabled')+' aria-label="ปีก่อนหน้า">‹</button><b>'+(vy+543)+'</b><button class="btn ghost small" data-act="repyear" data-v="'+(vy+1)+'"'+(vy<y1?'':' disabled')+' aria-label="ปีถัดไป">›</button></div>'+
      '<div class="mchips">'+THM.map(function(n,i){var m=vy+'-'+(i<9?'0':'')+(i+1),has=o.months.indexOf(m)>=0;
        return '<button class="mchip" data-act="repmonth" data-v="'+m+'" aria-pressed="'+(r.key===m)+'"'+(has?'':' disabled')+'>'+n+'</button>'}).join('')+'</div></div>'}
  var A=agg(repList()),P=repPrevList(),PA=P?agg(P):null;
  var ndays=Object.keys(A.day).length,nbills=Object.keys(A.bills).length;
  var modes='<div class="modes" role="group" aria-label="ช่วงเวลา">'+[['day','รายวัน'],['week','รายสัปดาห์'],['month','รายเดือน'],['all','ทั้งหมด']].map(function(m){return '<button data-act="repmode" data-v="'+m[0]+'" aria-pressed="'+(r.mode===m[0])+'">'+m[1]+'</button>'}).join('')+'</div>';
  var depth='<div class="modes" role="group" aria-label="ระดับรายละเอียด">'+[[false,'สรุปสั้น'],[true,'ดูละเอียด']].map(function(m){return '<button data-act="repdetail" data-v="'+m[0]+'" aria-pressed="'+(r.detail===m[0])+'">'+m[1]+'</button>'}).join('')+'</div>';
  var bar='<div class="repbar">'+modes+sel+depth+(A.lines?'<button class="btn ghost small" data-act="repcopy">คัดลอกสรุป</button>':'')+'</div>'+monthRow;
  if(!A.lines)return bar+'<div class="card empty"><svg class="mascot lg"><use href="#bun"/></svg><p>ยังไม่มีข้อมูลในช่วงนี้</p>'+(S.orders.length?'':'<button class="btn ghost small" data-act="loaddemo">ลองดูด้วยข้อมูลตัวอย่าง</button>')+'</div>';

  var profit=A.revC-A.cost;
  var k4=r.mode==='day'?{l:'จำนวนบิล',v:nbills,s:A.lines+' รายการในสมุด'}:{l:'วันที่เปิดขาย',v:ndays,s:'เฉลี่ย '+baht(A.rev/ndays)+'/วัน'};
  var tiles='<div class="sumtiles"><div class="kpi k1"><span class="l">ยอดขาย</span><b class="num">'+baht(A.rev)+'</b>'+delta(A.rev,PA&&PA.rev)+'</div>'+
   '<div class="kpi k2"><span class="l">จำนวนแก้ว</span><b class="num">'+A.cups+'</b>'+delta(A.cups,PA&&PA.cups)+'</div>'+
   (A.costLines?'<div class="kpi k3"><span class="l">กำไรขั้นต้น</span><b class="num">'+baht(profit)+'</b><span class="s">'+Math.round(profit/A.revC*100)+'% ของยอดขาย'+(A.revC<A.rev?' (เฉพาะรายการที่มีต้นทุน)':'')+'</span></div>':'<div class="kpi k3"><span class="l">กำไรขั้นต้น</span><b class="num">—</b><span class="s">ใส่ต้นทุนในหน้าตั้งค่า</span></div>')+
   '<div class="kpi k4"><span class="l">'+k4.l+'</span><b class="num">'+k4.v+'</b><span class="s">'+k4.s+'</span></div></div>';

  var items=S.menu.map(function(m){return {m:m,v:A.item[m.id]||0}});
  var ranked=items.filter(function(x){return x.v>0}).sort(function(a,b){return b.v-a.v});
  var slow=items.filter(function(x){return x.m.active}).sort(function(a,b){return a.v-b.v}).slice(0,5);
  var peak=null;Object.keys(A.hour).forEach(function(h){if(peak===null||A.hour[h]>A.hour[peak])peak=h});
  var tot=A.temp.hot+A.temp.ice;
  var ins=[];
  if(ranked[0])ins.push('เมนูขายดีสุดคือ <b>'+esc(ranked[0].m.name)+'</b> '+ranked[0].v+' แก้ว ('+Math.round(ranked[0].v/A.cups*100)+'% ของทั้งหมด)');
  var t5=ranked.slice(0,5).filter(function(x){return A.itemRevC[x.m.id]}).map(function(x){return {n:x.m.name,mg:(A.profit[x.m.id]||0)/A.itemRevC[x.m.id]}}).sort(function(a,b){return a.mg-b.mg});
  if(t5.length>1)ins.push('ใน 5 เมนูขายดี กำไรต่ำสุดคือ <b>'+esc(t5[0].n)+'</b> (กำไร '+Math.round(t5[0].mg*100)+'%)');
  if(peak!==null)ins.push('ช่วงที่คนสั่งเยอะสุดคือ <b>'+String(peak).padStart(2,'0')+':00–'+String(+peak+1).padStart(2,'0')+':00</b>');
  ins.push('เย็น <b>'+Math.round(A.temp.ice/tot*100)+'%</b> · ร้อน <b>'+Math.round(A.temp.hot/tot*100)+'%</b> · โอน <b>'+Math.round(A.pay.transfer/A.rev*100)+'%</b> ของยอดขาย');
  var zero=slow.filter(function(x){return x.v===0}).map(function(x){return x.m.name});
  var low=slow.slice(0,3).map(function(x){return x.m.name+' ('+x.v+')'});
  ins.push(zero.length?'ยังไม่มีคนสั่ง: <b>'+esc(zero.join(', '))+'</b>':'ขายน้อยสุด: <b>'+esc(low.join(', '))+'</b>');
  var ink=Object.keys(A.kind);
  if(ink.length>1){var best=ink.sort(function(a,b){return A.kind[b].rev/A.kind[b].n-A.kind[a].rev/A.kind[a].n})[0];ins.push('วันที่ยอดเฉลี่ยสูงสุดคือ <b>'+KINDS[best]+'</b> '+baht(A.kind[best].rev/A.kind[best].n)+'/วัน')}
  var AL=agg(S.orders),latest=Object.keys(AL.day).sort().pop();
  var quiet=Object.keys(AL.cust).filter(function(n){var c=AL.cust[n];return Object.keys(c.days).length>=3&&daysDiff(c.last,latest)>=21}).sort(function(a,b){return AL.cust[b].cups-AL.cust[a].cups});
  if(quiet.length)ins.push('ลูกค้าประจำที่หายไปนาน: <b>'+esc(quiet.map(function(n){return n+' (มาล่าสุด '+fmtShort(AL.cust[n].last)+')'}).join(', '))+'</b>');
  var insight='<section class="card insights"><svg class="mascot" aria-hidden="true"><use href="#ham"/></svg><div><h2>สิ่งที่น่าสนใจ</h2><ul>'+ins.map(function(t){return '<li>'+t+'</li>'}).join('')+'</ul></div></section>';

  var trend,ttl;
  if(r.mode==='day'){
    var hs=Object.keys(A.hour).map(Number);
    if(hs.length){var lo=Math.min(9,Math.min.apply(null,hs)),hi=Math.max(17,Math.max.apply(null,hs)),rows=[];
      for(var h=lo;h<=hi;h++)rows.push({l:String(h),v:A.hour[h]||0,t:h+':00 · '+(A.hour[h]||0)+' แก้ว'});
      trend=barsHTML(rows,fmtN)}else trend='<p class="note">วันนี้ไม่มีเวลาประทับ (จดย้อนหลัง)</p>';
    ttl='จำนวนแก้วรายชั่วโมง';
  }else if(r.mode==='month'||r.mode==='week'){
    var rows2=Object.keys(A.day).sort().map(function(d){return {l:String(pd(d).getDate()),v:A.day[d],t:fmtDate(d)+' · '+baht(A.day[d])}});
    trend=barsHTML(rows2,function(v){return baht(v)});ttl=r.mode==='week'?'ยอดขายรายวันในสัปดาห์':'ยอดขายรายวันขาย';
  }else{
    var rows3=Object.keys(A.month).sort().map(function(m){return {l:THM[+m.slice(5)-1],v:A.month[m],t:monthLabel(m)+' · '+baht(A.month[m])}});
    trend=barsHTML(rows3,function(v){return baht(v)});ttl='ยอดขายรายเดือน';
  }
  var head=bar+tiles+insight+'<section class="card"><h2>'+ttl+'</h2>'+trend+'</section>';
  if(!r.detail)return head+'<p class="note" style="text-align:center">กด "ดูละเอียด" เพื่อดูอันดับเมนู กำไร บิล การชำระเงิน และลูกค้าประจำ</p>';

  var catParts=CATLIST.map(function(c){return {l:CATS[c],v:A.cat[c]||0,c:c==='coffee'?'var(--peach)':c==='tea'?'var(--mint)':c==='non'?'var(--sky)':'var(--butter)'}});
  var top8=ranked.slice(0,8).map(function(x){return {l:x.m.name,v:x.v,c:x.m.cat==='tea'?'tea':x.m.cat==='non'?'non':''}});
  var sweetRows=Object.keys(SWEET).map(function(k){return {l:SWEET[k],v:A.sweet[k]||0,c:'lav'}});
  var addRows=S.addons.map(function(a){return {l:a.name,v:A.addon[a.id]||0,c:'pk'}}).sort(function(a,b){return b.v-a.v});
  var kindRows=Object.keys(A.kind).map(function(k){return {l:KINDS[k]+' ('+A.kind[k].n+' วัน)',v:Math.round(A.kind[k].rev/A.kind[k].n),c:'pk'}}).sort(function(a,b){return b.v-a.v});
  var custs=Object.keys(A.cust).map(function(n){return {l:n,v:A.cust[n].cups,rev:A.cust[n].rev,last:A.cust[n].last}}).sort(function(a,b){return b.v-a.v}).slice(0,5);
  var custHTML=custs.length?custs.map(function(c,i){return '<div class="rk"><span class="rn">'+(i+1)+'</span><span class="nm">'+esc(c.l)+'<br><small style="color:var(--muted)">'+baht(c.rev)+' · มาล่าสุด '+fmtShort(c.last)+'</small></span><div class="tr"><i class="pk" style="width:'+(c.v/custs[0].v*100)+'%"></i></div><b>'+c.v+'</b></div>'}).join(''):'<p class="note">ยังไม่มีลูกค้าที่ใส่ชื่อ</p>';
  var bl=Object.keys(A.bills).map(function(k){return A.bills[k]});
  var multi=bl.filter(function(b){return b.cups>=2}).length;
  var pairs={};
  bl.forEach(function(b){var ids=Object.keys(b.items).sort();for(var i=0;i<ids.length;i++)for(var j=i+1;j<ids.length;j++){var k=ids[i]+'+'+ids[j];pairs[k]=(pairs[k]||0)+1}});
  var pairRows=Object.keys(pairs).sort(function(a,b){return pairs[b]-pairs[a]}).slice(0,5).map(function(k){var p=k.split('+');return {l:MAP[p[0]].name+' + '+MAP[p[1]].name,v:pairs[k],c:'lav'}});
  var pbl='<section class="card"><h2>บิล</h2><div class="sumtiles" style="grid-template-columns:1fr 1fr"><div class="kpi k4"><span class="l">แก้วต่อบิล</span><b class="num">'+(A.cups/nbills).toFixed(1)+'</b></div><div class="kpi k1"><span class="l">ยอดต่อบิล</span><b class="num">'+baht(A.rev/nbills)+'</b></div></div>'+
   '<p class="note">บิลที่สั่งตั้งแต่ 2 แก้ว: '+multi+' จาก '+nbills+' บิล ('+Math.round(multi/nbills*100)+'%) · เฉลี่ยต่อแก้ว '+baht(A.rev/A.cups)+'</p>'+
   (pairRows.length?'<h2 style="margin-top:14px">เมนูที่สั่งในบิลเดียวกัน (ครั้ง)</h2>'+rankHTML(pairRows,'lav'):'')+'</section>';
  var payc='<section class="card"><h2>วิธีจ่ายเงิน</h2>'+splitHTML(A.pay.cash,A.pay.transfer,'สด '+baht(A.pay.cash),'โอน '+baht(A.pay.transfer),'var(--mint)','var(--sky)')+
   '<div class="legend"><span>เงินสด '+Math.round(A.pay.cash/A.rev*100)+'%</span><span>โอน '+Math.round(A.pay.transfer/A.rev*100)+'%</span></div>'+
   '<p class="note">ส่วนลดรวม '+baht(A.disc)+' ('+A.discN+' รายการ) · ใช้เทียบยอดโอนกับสเตตเมนต์ธนาคาร</p></section>';
  var profRows=items.filter(function(x){return A.itemRevC[x.m.id]}).map(function(x){return {l:x.m.name,v:Math.round(A.profit[x.m.id]||0),c:x.m.cat==='tea'?'tea':x.m.cat==='non'?'non':''}}).sort(function(a,b){return b.v-a.v}).slice(0,8);
  var perCup=ranked.filter(function(x){return A.itemRevC[x.m.id]}).slice(0,6).map(function(x){var rev=A.itemRevC[x.m.id],p=A.profit[x.m.id]||0;return {l:x.m.name+' · '+Math.round(p/rev*100)+'%',v:Math.round(p/A.itemCupsC[x.m.id]),c:'pk'}});
  var profc='<section class="card"><h2>กำไรรวมแยกเมนู (฿)</h2>'+rankHTML(profRows,'',function(v){return baht(v)})+'<h2 style="margin-top:14px">กำไรต่อแก้ว ของเมนูขายดี (อัตรากำไร)</h2>'+rankHTML(perCup,'pk',function(v){return baht(v)})+'<p class="note">กำไรขั้นต้น = ยอดขาย − ต้นทุนวัตถุดิบที่กรอกในหน้าตั้งค่า (ยังไม่รวมค่าเช่า/แรงงาน)</p></section>';
  if(!A.costLines)profc='<section class="card"><h2>กำไรแยกเมนู</h2><div class="empty"><svg class="mascot" aria-hidden="true"><use href="#ham"/></svg><p>ยังไม่มีต้นทุน ใส่ต้นทุนต่อแก้วในหน้าตั้งค่า<br>รายการที่จดหลังจากนั้นจะคำนวณกำไรให้</p></div></section>';
  var tg={};Object.keys(A.day).forEach(function(d){var t=(S.days[d]||{}).tags||[];if(!t.length)t=['none'];t.forEach(function(x){var e=tg[x]||(tg[x]={rev:0,n:0});e.rev+=A.day[d];e.n++})});
  var tgRows=Object.keys(tg).map(function(k){return {l:(k==='none'?'วันปกติ (ไม่มีแท็ก)':TAGS[k])+' ('+tg[k].n+' วัน)',v:Math.round(tg[k].rev/tg[k].n),c:k==='none'?'':'pk'}}).sort(function(a,b){return b.v-a.v});
  var extra='';
  if(A.costLines&&r.mode!=='day'){var pm=r.mode==='all'?A.monthP:A.dayP,pk=Object.keys(pm).sort();
    if(pk.length>1)extra+='<section class="card"><h2>'+(r.mode==='all'?'กำไรขั้นต้นรายเดือน':'กำไรขั้นต้นรายวันขาย')+'</h2>'+barsHTML(pk.map(function(k){return {l:r.mode==='all'?THM[+k.slice(5)-1]:String(pd(k).getDate()),v:Math.max(0,pm[k]),t:(r.mode==='all'?monthLabel(k):fmtDate(k))+' · '+baht(pm[k])}}),function(v){return baht(v)})+'<p class="note">นับเฉพาะรายการที่มีต้นทุน</p></section>'}
  if(r.detail){var by={},bn=0;repList().forEach(function(o){var k=o.by||'(ไม่ระบุ)';var e=by[k]||(by[k]={cups:0,bills:{}});e.cups+=o.qty;e.bills[o.bill]=1;if(!by[k].c){by[k].c=1;bn++}});
    if(bn>1)extra+='<section class="card"><h2>ผู้จดออร์เดอร์</h2>'+barsHTML(Object.keys(by).sort(function(a,b){return by[b].cups-by[a].cups}).map(function(k){return {l:k,v:by[k].cups,t:k+' · '+by[k].cups+' แก้ว · '+Object.keys(by[k].bills).length+' บิล'}}),fmtN)+'<p class="note">จำนวนแก้วที่แต่ละคนจดในช่วงที่เลือก ออร์เดอร์ที่จดก่อนเริ่มเก็บชื่อจะอยู่ใน "(ไม่ระบุ)"</p></section>'}
  var hk=Object.keys(A.hour).map(Number);
  if(r.mode!=='day'&&hk.length){var hlo=Math.min(9,Math.min.apply(null,hk)),hhi=Math.max(17,Math.max.apply(null,hk)),hrows=[];
    for(var hh=hlo;hh<=hhi;hh++)hrows.push({l:String(hh),v:A.hour[hh]||0,t:hh+':00 · '+(A.hour[hh]||0)+' แก้ว'});
    extra+='<section class="card"><h2>ช่วงเวลาที่ขายดี (แก้วต่อชั่วโมง)</h2>'+barsHTML(hrows,fmtN)+'<p class="note">รวมทุกวันในช่วงที่เลือก เฉพาะรายการที่มีเวลา</p></section>'}
  return head+'<div class="grid2">'+
   '<section class="card"><h2>เมนูขายดี (แก้ว)</h2>'+rankHTML(top8,'')+'</section>'+
   '<section class="card"><h2>เมนูขายน้อยสุด (แก้ว)</h2>'+rankHTML(slow.map(function(x){return {l:x.m.name,v:x.v,slow:true,c:'lav'}}),'lav')+'<p class="note">ใช้ตัดสินใจปรับราคา ปรับสูตร หรือเลิกขาย</p></section>'+
   profc+pbl+
   '<section class="card"><h2>สัดส่วนตามหมวด</h2>'+donutHTML(catParts,A.cups)+'</section>'+
   '<section class="card"><h2>ร้อน กับ เย็น</h2>'+splitHTML(A.temp.ice,A.temp.hot,'เย็น '+A.temp.ice,'ร้อน '+A.temp.hot,'var(--sky)','var(--peach)')+'<div class="legend"><span>เย็น '+Math.round(A.temp.ice/tot*100)+'%</span><span>ร้อน '+Math.round(A.temp.hot/tot*100)+'%</span></div><h2 style="margin-top:16px">ระดับหวาน (แก้ว)</h2>'+rankHTML(sweetRows,'lav')+'</section>'+
   payc+
   '<section class="card"><h2>Add-on ที่ลูกค้าเลือก</h2>'+rankHTML(addRows,'pk')+'<p class="note">รายได้เสริมจาก add-on '+baht(A.addonRev)+'</p></section>'+
   '<section class="card"><h2>ลูกค้าประจำ Top 5 (แก้ว)</h2>'+custHTML+'</section>'+
   (kindRows.length>1?'<section class="card"><h2>ยอดเฉลี่ยต่อวัน แยกประเภทวัน</h2>'+rankHTML(kindRows,'pk',function(v){return baht(v)})+'<p class="note">ดูว่าการเปิดวันหยุดนักขัตฤกษ์คุ้มเมื่อเทียบกับเสาร์ อาทิตย์หรือไม่</p></section>':'')+
   extra+
   (tgRows.length>1?'<section class="card"><h2>ยอดเฉลี่ยต่อวัน แยกตามแท็กวัน</h2>'+rankHTML(tgRows,'pk',function(v){return baht(v)})+'<p class="note">เทียบวันฝนตก อีเวนต์ ปิดถนน กับวันปกติ (วันหนึ่งมีได้หลายแท็ก)</p></section>':'')+
   '</div>';
}
// read-only copy of a settings fragment (helpers cannot change the menu): inputs disabled, delete buttons removed
function lockHTML(h){return h.replace(/<(input|select) /g,'<$1 disabled ').replace(/<button class="btn ghost small" data-act="del(?:menu|addon)"[^>]*>[^<]*<\/button>/g,'')}
function viewSettings(){
  var ro=isStaff();
  var secsBy={};CATLIST.forEach(function(c){
    var rows=S.menu.filter(function(m){return m.cat===c}).map(function(m){
      var h='<div class="mrow'+(c==='bakery'?' bk':'')+'"><input class="txt nm" data-in="mname" data-id="'+m.id+'" value="'+esc(m.name)+'" maxlength="60" aria-label="ชื่อเมนู">'+
       (c==='bakery'?'<input type="number" inputmode="numeric" min="0" data-in="mprice" data-id="'+m.id+'" data-f="hot" value="'+(m.hot==null?'':m.hot)+'" placeholder="ราคา" aria-label="ราคา '+esc(m.name)+'">':
       '<input type="number" inputmode="numeric" min="0" data-in="mprice" data-id="'+m.id+'" data-f="hot" value="'+(m.hot==null?'':m.hot)+'" placeholder="ร้อน" aria-label="ราคาร้อน '+esc(m.name)+'">'+
       '<input type="number" inputmode="numeric" min="0" data-in="mprice" data-id="'+m.id+'" data-f="ice" value="'+(m.ice==null?'':m.ice)+'" placeholder="เย็น" aria-label="ราคาเย็น '+esc(m.name)+'">')+
       '<input type="number" inputmode="numeric" min="0" data-in="mcost" data-id="'+m.id+'" value="'+(m.cost==null?'':m.cost)+'" placeholder="ต้นทุน" aria-label="ต้นทุน '+esc(m.name)+'">'+
       '<span class="flags"><label class="sw"><input type="checkbox" data-in="mflag" data-id="'+m.id+'" data-f="active"'+(m.active?' checked':'')+'>ขายอยู่</label><label class="sw"><input type="checkbox" data-in="mflag" data-id="'+m.id+'" data-f="rec"'+(m.rec?' checked':'')+'>แนะนำ</label>'+
       (c==='bakery'?'':'<label class="dsl">หวานเริ่มต้น <select class="txt cat" data-in="mdsweet" data-id="'+m.id+'" aria-label="หวานเริ่มต้น '+esc(m.name)+'">'+Object.keys(SWEET).map(function(k){return '<option value="'+k+'"'+(k===(m.ds||'normal')?' selected':'')+'>'+SWEET[k]+'</option>'}).join('')+'</select></label>')+
       '<select class="txt cat" data-in="mcat" data-id="'+m.id+'" aria-label="หมวด '+esc(m.name)+'">'+CATLIST.map(function(k){return '<option value="'+k+'"'+(k===m.cat?' selected':'')+'>'+CATS[k]+'</option>'}).join('')+'</select>'+
       '<button class="btn ghost small" data-act="delmenu" data-id="'+m.id+'">'+(S.delAsk===m.id?'กดอีกครั้งเพื่อลบ':'ลบ')+'</button></span></div>';
      return ro?lockHTML(h):h}).join('');
    secsBy[c]='<section class="card"><h2><span class="pill '+c+'">'+CATS[c]+'</span></h2>'+rows+
     '<div class="addmenu"><b>เพิ่มเมนูใน '+CATS[c]+'</b><div class="frow '+(c==='bakery'?'f3m':'f4m')+'"><div class="fld"><label for="nm-'+c+'">ชื่อเมนู</label><input class="txt" id="nm-'+c+'" maxlength="60" placeholder="เช่น Matcha Latte"></div>'+
     (c==='bakery'?'<div class="fld"><label for="nh-'+c+'">ราคา (฿)</label><input class="txt" id="nh-'+c+'" type="number" inputmode="numeric" min="0"></div>':'<div class="fld"><label for="nh-'+c+'">ร้อน (฿)</label><input class="txt" id="nh-'+c+'" type="number" inputmode="numeric" min="0" placeholder="ไม่มี"></div><div class="fld"><label for="ni-'+c+'">เย็น (฿)</label><input class="txt" id="ni-'+c+'" type="number" inputmode="numeric" min="0" placeholder="ไม่มี"></div>')+
     '<button class="btn small" data-act="addmenu" data-v="'+c+'">เพิ่มเมนู</button></div></div></section>';
    if(ro)secsBy[c]=secsBy[c].replace(/<div class="addmenu">[\s\S]*<\/section>$/,'</section>');
  });
  var ad='<section class="card"><h2><span class="pill">Add-on</span></h2>'+S.addons.map(function(a){return '<div class="arow"><input class="txt nm" data-in="aname" data-id="'+a.id+'" value="'+esc(a.name)+'" maxlength="40" aria-label="ชื่อ add-on"><input type="number" inputmode="numeric" min="0" data-in="aprice" data-id="'+a.id+'" value="'+a.price+'" placeholder="ราคา" aria-label="ราคา '+esc(a.name)+'"><input type="number" inputmode="numeric" min="0" data-in="acost" data-id="'+a.id+'" value="'+(a.cost==null?'':a.cost)+'" placeholder="ต้นทุน" aria-label="ต้นทุน '+esc(a.name)+'">'+
    '<span class="flags"><label class="sw"><input type="checkbox" data-in="aflag" data-id="'+a.id+'" data-f="active"'+(a.active!==false?' checked':'')+'>ขายอยู่</label><label class="sw"><input type="checkbox" data-in="aflag" data-id="'+a.id+'" data-f="special"'+(a.special?' checked':'')+'>Special</label>'+
    '<button class="btn ghost small" data-act="deladdon" data-id="'+a.id+'">'+(S.delAsk===a.id?'กดอีกครั้งเพื่อลบ':'ลบ')+'</button></span></div>'}).join('')+
    '<div class="addmenu"><b>เพิ่ม Add-on</b><div class="frow f4m"><div class="fld"><label for="an-name">ชื่อ</label><input class="txt" id="an-name" maxlength="40" placeholder="เช่น Whipped Cream"></div><div class="fld"><label for="an-price">ราคา (฿)</label><input class="txt" id="an-price" type="number" inputmode="numeric" min="0" placeholder="0"></div><div class="fld"><label for="an-cost">ต้นทุน (฿)</label><input class="txt" id="an-cost" type="number" inputmode="numeric" min="0" placeholder="ไม่บังคับ"></div><button class="btn small" data-act="addaddon">เพิ่ม Add-on</button></div></div></section>';
  if(ro)ad=lockHTML(ad.replace(/<div class="addmenu">[\s\S]*<\/section>$/,'</section>'));
  var mt=S.mtab||'coffee';
  var mtabs='<div class="cats" role="tablist" aria-label="หมวดเมนู">'+[['coffee','Coffee'],['tea','Tea'],['non','Non-Coffee'],['bakery','Bakery'],['addon','Add-on']].map(function(c){var n=c[0]==='addon'?S.addons.length:S.menu.filter(function(m){return m.cat===c[0]}).length;
    return '<button class="cat '+c[0]+'" role="tab" data-act="mtab" data-v="'+c[0]+'" aria-pressed="'+(mt===c[0])+'" aria-selected="'+(mt===c[0])+'">'+c[1]+' <span class="cnt">'+n+'</span></button>'}).join('')+'</div>';
  var hdays=Object.keys(HOL).sort().filter(function(d){return d>='2026-10-01'});
  var hol='<section class="card"><h2><span class="pill hol">วันหยุดนักขัตฤกษ์ที่ร้านเปิด</span></h2>'+hdays.map(function(d){return '<div class="hrow"><span class="d">'+fmtDate(d)+'</span><span style="flex:1;min-width:0;overflow-wrap:anywhere">'+esc(HOL[d])+'</span><button class="rbtn" data-act="delhol" data-v="'+d+'" aria-label="ลบวันหยุด">'+ic('x')+'</button></div>'}).join('')+
   '<div class="row2" style="margin-top:10px"><div class="fld"><label for="hdate">วันที่</label><input class="txt" id="hdate" type="date"></div><div class="fld"><label for="hname">ชื่อวันหยุด</label><input class="txt" id="hname" placeholder="เช่น วันวิสาขบูชา"></div></div>'+
   '<button class="btn ghost small" data-act="addhol" style="margin-top:8px">เพิ่มวันหยุด</button><p class="note">มีวันหยุดวันที่คงที่ของปี 2569–2570 ให้แล้ว วันพระใหญ่ที่เปลี่ยนทุกปีต้องเพิ่มเอง</p></section>';
  if(ro)hol=hol.replace(/<button class="rbtn"[^>]*>[\s\S]*?<\/button>/g,'').replace(/<div class="row2" style="margin-top:10px">[\s\S]*?<p class="note">/,'<p class="note">');
  var pi=S.pendingImport;
  var bk='<section class="card"><h2>สำรองและนำเข้าข้อมูล</h2><p class="note" style="margin:0 0 10px">'+(S.lastBackup?'สำรองล่าสุดเมื่อ '+fmtDate(S.lastBackup):'ยังไม่เคยสำรอง')+' · ข้อมูลเก็บในเครื่องนี้ ควรเก็บไฟล์สำรองไว้อีกที่ด้วย เช่น Google Drive หรือส่งเข้า LINE ตัวเอง</p>'+
   '<div class="chips"><button class="btn small" data-act="dlbackup">ดาวน์โหลดไฟล์สำรอง (JSON)</button><button class="btn ghost small" data-act="dlcsv">ดาวน์โหลดรายการขาย (CSV)</button></div>'+
   '<div class="fld" style="margin-top:14px"><label for="impfile">นำเข้าจากไฟล์สำรอง (.json)</label><input type="file" id="impfile" accept=".json,application/json"></div>'+
   (pi?'<div class="banner" style="margin-top:10px"><p>ไฟล์ '+esc(pi.name)+' มี '+pi.n+' รายการ นำเข้าแล้วข้อมูลในเครื่องนี้จะถูกแทนที่ทั้งหมด</p><button class="btn small" data-act="doimport">แทนที่ข้อมูลเดิม</button><button class="btn ghost small" data-act="cancelimport">ยกเลิก</button></div>':'')+'</section>';
  // sample data is only offered back for removal (it blocks syncing); the "wipe everything" section was removed now that the shop uses real data
  var reset=hasDemo()?'<section class="card"><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><svg class="mascot" aria-hidden="true"><use href="#bun"/></svg><div style="flex:1;min-width:200px"><b>ข้อมูลตัวอย่าง</b><p class="note" style="margin:2px 0 8px">มีข้อมูลตัวอย่างค้างอยู่ในเครื่องนี้ และซิงค์ไม่ได้จนกว่าจะลบ ลบทิ้งได้โดยไม่กระทบรายการจริง</p><button class="btn ghost small" data-act="cleardemo">ลบข้อมูลตัวอย่าง</button></div></div></section>':'';
  return backupBanner()+syncCard()+'<div class="card"><div style="display:flex;gap:10px;align-items:center"><svg class="mascot sm" aria-hidden="true"><use href="#ham"/></svg><p style="margin:0">เมนูและตั้งค่า: ปิด "ขายอยู่" เมื่อของหมด เมนูจะหายจากหน้าจดแต่ยังอยู่ในรายงาน ราคาที่แก้ไม่กระทบยอดเก่า ต้นทุนที่กรอกใช้คำนวณกำไรของรายการที่จดหลังจากนี้</p></div></div>'+(ro?'<div class="banner"><p>'+(signedIn()?'บัญชีผู้ช่วยดูเมนู ราคา ต้นทุน และวันหยุดได้อย่างเดียว ถ้าต้องแก้ ให้แอดมินเป็นคนแก้ (จดออร์เดอร์ได้ตามปกติ)':'ยังไม่ได้เข้าสู่ระบบ ดูเมนู ราคา ต้นทุน และวันหยุดได้อย่างเดียว เข้าสู่ระบบด้วยบัญชีแอดมินด้านบนเพื่อแก้ไข')+'</p></div>':'')+mtabs+(mt==='addon'?ad:secsBy[mt])+'<div class="grid2">'+hol+bk+'</div>'+reset;
}

function render(){
  if(S.screen!=='record'){S.custMode=false;S.custEdit=null}
  if(S.mergeMode&&(S.screen!=='today'||S.mergeDate!==S.workDate)){S.mergeMode=false;S.mergeSel={}}
  renderNav();renderBubble();
  var b=document.getElementById('demobadge');if(b)b.hidden=!hasDemo();
  renderSyncBadge();renderThemeBtn();
  var v=document.getElementById('view');
  var warn=(!DB.ok||S.saveErr)?'<div class="banner"><p>เบราว์เซอร์นี้บันทึกข้อมูลถาวรไม่ได้ (อาจเปิดแบบส่วนตัว) ข้อมูลจะหายเมื่อปิดหน้านี้ ควรดาวน์โหลดไฟล์สำรองบ่อย ๆ</p></div>':'';
  v.innerHTML=warn+(S.screen==='record'?viewRecord():S.screen==='today'?viewToday():S.screen==='reports'?viewReports():viewSettings());
  document.getElementById('backdrop').classList.toggle('on',S.sheet&&S.screen==='record');
}
function toast(msg,label,act){
  var t=document.getElementById('toast');
  t.innerHTML='<svg class="mascot sm" aria-hidden="true"><use href="#bun"/></svg><span>'+esc(msg)+'</span>'+(label?'<button class="tbtn" data-act="'+act+'">'+esc(label)+'</button>':'');
  t.style.pointerEvents=label?'auto':'none';
  t.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(function(){t.classList.remove('show');t.style.pointerEvents='none'},label?6500:2300);
}
function newForm(id,b){var m=MAP[id];b=b||{};
  var temp=b.temp&&m[b.temp]!=null?b.temp:(m.ice!=null?'ice':'hot');
  return {item:id,temp:temp,sweet:b.sweet||m.ds||'normal',addons:(b.addons||[]).slice(),qty:b.qty||1,cust:b.cust||'',note:b.note||'',pay:b.pay||S.lastPay||'cash',disc:0,addBill:false,time:''}}
function setDay(d){S.workDate=d;F=null;S.sheet=false;render()}
function parseImport(txt){
  var d=JSON.parse(txt);
  if(!d||!Array.isArray(d.orders)||!Array.isArray(d.menu))throw new Error('bad');
  return d;
}
function csvCell(v){v=String(v==null?'':v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
