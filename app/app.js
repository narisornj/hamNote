(function(){
'use strict';
var DB={db:null,ok:false,
 open:function(){var self=this;return new Promise(function(res){try{var rq=indexedDB.open('hampresso',1);
   rq.onupgradeneeded=function(){rq.result.createObjectStore('orders',{keyPath:'id'});rq.result.createObjectStore('kv')};
   rq.onsuccess=function(){self.db=rq.result;self.ok=true;res()};rq.onerror=function(){res()};rq.onblocked=function(){res()}}catch(e){res()}})},
 loadAll:function(){var self=this;return new Promise(function(res){if(!self.ok){res({orders:[],kv:{}});return}
   var out={orders:[],kv:{}};var t=self.db.transaction(['orders','kv'],'readonly');
   t.objectStore('orders').getAll().onsuccess=function(e){out.orders=e.target.result};
   t.objectStore('kv').openCursor().onsuccess=function(e){var cur=e.target.result;if(cur){out.kv[cur.key]=cur.value;cur.continue()}};
   t.oncomplete=function(){res(out)};t.onerror=function(){res({orders:[],kv:{}})}})},
 write:function(fn){if(!this.ok)return;try{var t=this.db.transaction(['orders','kv'],'readwrite');fn(t.objectStore('orders'),t.objectStore('kv'));
   t.onerror=t.onabort=function(){S.saveErr=true}}catch(e){S.saveErr=true}},
 putOrder:function(o){this.write(function(os){os.put(o)})},
 delOrder:function(id){this.write(function(os){os.delete(id)})},
 replaceAll:function(orders,kvObj){this.write(function(os,kv){os.clear();kv.clear();orders.forEach(function(o){os.put(o)});Object.keys(kvObj).forEach(function(k){kv.put(kvObj[k],k)})})}
};
var THD=['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
var THM=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
var THMF=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
var HOL0={'2026-10-13':'วันนวมินทรมหาราช','2026-10-23':'วันปิยมหาราช','2026-12-05':'วันพ่อแห่งชาติ','2026-12-10':'วันรัฐธรรมนูญ','2026-12-31':'วันสิ้นปี',
 '2027-01-01':'วันขึ้นปีใหม่','2027-04-06':'วันจักรี','2027-04-13':'สงกรานต์','2027-04-14':'สงกรานต์','2027-04-15':'สงกรานต์','2027-05-01':'วันแรงงาน','2027-05-04':'วันฉัตรมงคล',
 '2027-06-03':'วันพระราชินี','2027-07-28':'วันเฉลิมฯ ร.10','2027-08-12':'วันแม่แห่งชาติ','2027-10-13':'วันนวมินทรมหาราช','2027-10-23':'วันปิยมหาราช','2027-12-05':'วันพ่อแห่งชาติ','2027-12-10':'วันรัฐธรรมนูญ','2027-12-31':'วันสิ้นปี'};
var HOL=Object.assign({},HOL0);
var SWEET={none:'ไม่หวาน',less:'หวานน้อย',normal:'หวานปกติ',more:'หวานมาก'};
var CATS={coffee:'Coffee',tea:'Tea',non:'Non-Coffee'};
var KINDS={sat:'เสาร์',sun:'อาทิตย์',hol:'วันหยุดนักขัตฤกษ์',extra:'เปิดพิเศษ'};
var TAGS={rain:'ฝนตก',event:'อีเวนต์ใกล้ร้าน',road:'ปิดถนน',hot:'อากาศร้อนจัด'};
var PAY={cash:'เงินสด',transfer:'โอน'};

var I={
 note:'<path d="M4 20l4-1 11-11-3-3L5 16l-1 4z"/><path d="M14 7l3 3"/>',
 book:'<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3V4z"/><path d="M9 9h6M9 13h6"/>',
 chart:'<path d="M5 20V11M11 20V5M17 20v-7M3 20h18"/>',
 cup:'<path d="M5 8h12v5a5 5 0 01-5 5h-2a5 5 0 01-5-5V8z"/><path d="M17 10h1.5a2 2 0 010 4H17M9 3v2M13 3v2"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>',
 left:'<path d="M15 5l-7 7 7 7"/>', right:'<path d="M9 5l7 7-7 7"/>', trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
 copy:'<rect x="9" y="9" width="11" height="11" rx="3"/><path d="M5 15V6a2 2 0 012-2h9"/>',
 repeat:'<path d="M17 2l3 3-3 3M4 11V9a4 4 0 014-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 01-4 4H4"/>'
};
function ic(n){return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+I[n]+'</svg>'}
var THUMB='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 10h4v11H2zM8 10l4-8c1.7 0 2.8 1.2 2.4 3L14 9h6a2 2 0 012 2.4l-1.6 8A2 2 0 0118.4 21H8z"/></svg>';

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function baht(n){return '฿'+Math.round(n).toLocaleString('en-US')}
function pd(s){var p=s.split('-').map(Number);return new Date(p[0],p[1]-1,p[2])}
function ds(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function fmtDate(s){var d=pd(s);return THD[d.getDay()]+' '+d.getDate()+' '+THM[d.getMonth()]+' '+(d.getFullYear()+543)}
function fmtShort(s){var d=pd(s);return d.getDate()+' '+THM[d.getMonth()]}
function monthLabel(k){var p=k.split('-');return THMF[+p[1]-1]+' '+(+p[0]+543)}
function daysDiff(a,b){return Math.round((pd(b)-pd(a))/86400000)}
function dayKind(s){var d=pd(s).getDay();
  if(HOL[s])return {k:'hol',label:HOL[s]};
  if(d===6)return {k:'sat',label:'วันเสาร์'};
  if(d===0)return {k:'sun',label:'วันอาทิตย์'};
  return {k:'extra',label:'เปิดพิเศษ'}}
function niceMax(v){var p=Math.pow(10,Math.floor(Math.log10(v)));var n=v/p;return (n<=1?1:n<=2?2:n<=5?5:10)*p}
function fmtN(v){return Number.isInteger(v)?String(v):v.toFixed(1)}
function sum(a){return a.reduce(function(s,x){return s+x},0)}
function todayStr(){return ds(new Date())}

/* ---------- data ---------- */
var MENU0=[
['coffee','Espresso',35,null,0,12],['coffee','Es Yen',null,50,0,14],['coffee','Americano',40,45,1,13],['coffee','Americano Coconut',null,60,0,22],
['coffee','Americano Honey Lemon',null,65,0,20],['coffee','Cappuccino',50,60,0,20],['coffee','Latte',50,55,1,19],['coffee','Mocha',50,60,0,24],
['coffee','Caramel Macchiato',null,60,0,24],['coffee','Oliang',null,40,0,13],['coffee','Oliang + Milk',null,45,0,16],
['tea','Pure Matcha',null,55,1,24],['tea','Matcha Coconut',null,60,1,29],['tea','Matcha Latte',null,60,1,28],['tea','Matcha Pink Latte',null,60,0,29],
['tea','Matcha Honey Lemon',null,70,1,30],['tea','Pure Hojicha',null,55,0,20],['tea','Hojicha Latte',null,60,0,24],['tea','Thai Tea',null,40,0,14],['tea','Green Tea',null,40,0,12],
['non','Honey Lemon (Soda)',40,50,1,14],['non','Cocoa',40,50,1,18],['non','Caramel Milk',35,40,0,15],['non','Ovaltine',35,40,0,15],['non','Pink Milk',35,40,0,14],
['non','Green/Red Syrup Soda',null,40,0,10],['non','Punch',null,50,0,18]
];
var WEIGHTS=[3,1.5,14,3,3,8,12,6,6,3,1, 7,6,10,5,6,3,4,8,1.5, 8,6,4,5,5,4,1];
var ADDONS0=[{id:'a1',name:'Shot',price:20,cost:8},{id:'a2',name:'Matcha',price:20,cost:12},{id:'a3',name:'Oat Milk',price:0,cost:8},{id:'a4',name:'Honey',price:10,cost:3},
 {id:'a5',name:'Brown Sugar',price:10,cost:2},{id:'a6',name:'Soda',price:10,cost:3},{id:'a7',name:'Chocolate crack crack',price:20,cost:10,special:true}];

var S={orders:[],menu:[],addons:[],days:{},nextId:1,nextBill:1,lastBackup:null,lastPay:'cash',
  workDate:todayStr(),screen:'record',cat:'coffee',sheet:false,backfill:false,lastDel:null,pendingImport:null,wipeAsk:false,saveErr:false,
  rep:{mode:'month',key:'',detail:false}};
var F=null, MAP={}, AMAP={};

function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function buildDemo(){
  var menu=MENU0.map(function(r,i){return {id:'m'+(i+1),cat:r[0],name:r[1],hot:r[2],ice:r[3],rec:!!r[4],active:true,cost:r[5]}});
  var addons=ADDONS0.map(function(a){return Object.assign({},a)});
  var amap={};addons.forEach(function(a){amap[a.id]=a});
  var r=rng(2026);
  function pick(arr,w){var s=sum(w)*r(),i=0;for(;i<arr.length-1;i++){s-=w[i];if(s<0)break}return arr[i]}
  var hours=[9,10,11,12,13,14,15,16,17],hw=[3,6,8,7,9,13,12,8,4];
  var days=[];
  for(var d=new Date(2026,9,3);d<=new Date(2026,11,6);d.setDate(d.getDate()+1)){var s=ds(d);if(d.getDay()===6||d.getDay()===0||HOL0[s])days.push(s)}
  var orders=[],id=1,bill=1,dayMeta={};
  days.forEach(function(day,k){
    var kind=dayKind(day).k;
    var tg=[];if(r()<0.2)tg.push('rain');if(r()<0.1)tg.push('event');if(r()<0.06)tg.push('hot');
    if(tg.length)dayMeta[day]={tags:tg,demo:true};
    var mult=(tg.indexOf('rain')>=0?0.72:1)*(tg.indexOf('event')>=0?1.25:1);
    var base=kind==='sun'?36:kind==='sat'?30:26;
    var cnt=Math.round((base+k*0.35+r()*9)*mult);
    var rg=['คุณเม้ง','พี่นุ่น','น้องฟ้า','เฮียโจ้','คุณแอน','พี่บอย'],rw=[5,4,3,3,2,2];
    if(day<'2026-10-26'){rg.push('พี่ต้อง');rw.push(4)}
    var times=[];
    for(var i=0;i<cnt;i++){var h=pick(hours,hw),mm=Math.floor(r()*60);times.push(String(h).padStart(2,'0')+':'+String(mm).padStart(2,'0'))}
    times.sort();
    if(day==='2026-12-06')times=times.slice(0,Math.round(cnt*0.6));
    var prev=null;
    times.forEach(function(t){
      var m=pick(menu,WEIGHTS);
      var temp=m.hot==null?'ice':m.ice==null?'hot':(r()<0.72?'ice':'hot');
      var black=/^(Espresso|Americano)/.test(m.name);
      var sweet=black?pick(['none','less','normal'],[65,15,20]):pick(['normal','less','none','more'],[45,25,20,10]);
      var ad=[];
      if(r()<0.14)ad.push(pick(addons,[4,2,3,3,2,2,1]).id);
      var qty=pick([1,2,3],[78,17,5]);
      var b,cust,pay;
      if(prev&&r()<0.28){b=prev.bill;cust=prev.cust;pay=prev.pay}
      else{b=bill++;cust=r()<0.24?pick(rg,rw):'';pay=r()<0.62?'cash':'transfer'}
      var gross=(m[temp]+sum(ad.map(function(x){return amap[x].price})))*qty;
      var disc=r()<0.03?pick([5,10],[1,1]):0;
      var cost=(m.cost+sum(ad.map(function(x){return amap[x].cost})))*qty;
      var o={id:id++,date:day,bill:b,item:m.id,temp:temp,sweet:sweet,addons:ad,qty:qty,cust:cust,note:'',pay:pay,disc:disc,price:gross-disc,cost:cost,time:t,demo:true};
      prev=o;orders.push(o);
    });
  });
  return {orders:orders,menu:menu,addons:addons,days:dayMeta,holidays:Object.assign({},HOL0),nextId:id,nextBill:bill,lastBackup:null,lastPay:'cash'};
}
function defaultMenu(){return MENU0.map(function(r,i){return {id:'m'+(i+1),cat:r[0],name:r[1],hot:r[2],ice:r[3],rec:!!r[4],active:true,cost:null}})}
function defaultAddons(){return ADDONS0.map(function(a){var c=Object.assign({},a);c.cost=null;return c})}
function normalizeState(d){
  var m=d.meta||d;
  var orders=(d.orders||[]).map(function(o){o.addons=o.addons||[];o.pay=o.pay||'cash';o.disc=o.disc||0;o.qty=o.qty||1;o.bill=o.bill==null?o.id:o.bill;if(o.cost===undefined)o.cost=null;return o});
  var maxId=orders.reduce(function(a,o){return Math.max(a,o.id)},0),maxBill=orders.reduce(function(a,o){return Math.max(a,o.bill)},0);
  return {orders:orders,menu:d.menu&&d.menu.length?d.menu:defaultMenu(),addons:d.addons&&d.addons.length?d.addons:defaultAddons(),
    days:d.days||{},holidays:d.holidays||HOL0,nextId:Math.max(m.nextId||1,maxId+1),nextBill:Math.max(m.nextBill||1,maxBill+1),
    lastBackup:m.lastBackup||null,lastPay:m.lastPay||'cash'};
}
function applyState(d){
  d=normalizeState(d);
  S.orders=d.orders;S.menu=d.menu;S.addons=d.addons;S.days=d.days;S.nextId=d.nextId;S.nextBill=d.nextBill;S.lastBackup=d.lastBackup;S.lastPay=d.lastPay;
  HOL=Object.assign({},d.holidays);refreshMaps();
}
function refreshMaps(){MAP={};S.menu.forEach(function(m){MAP[m.id]=m});AMAP={};S.addons.forEach(function(a){AMAP[a.id]=a})}
function kvSnapshot(){return {menu:S.menu,addons:S.addons,days:S.days,holidays:HOL,meta:{nextId:S.nextId,nextBill:S.nextBill,lastBackup:S.lastBackup,lastPay:S.lastPay}}}
function snapshot(){var k=kvSnapshot();return {app:'hampresso',version:3,exportedAt:new Date().toISOString(),orders:S.orders,menu:k.menu,addons:k.addons,days:k.days,holidays:k.holidays,meta:k.meta}}
function persist(){var k=kvSnapshot();DB.write(function(os,kv){Object.keys(k).forEach(function(key){kv.put(k[key],key)})})}
function hasDemo(){return S.orders.some(function(o){return o.demo})}
function loadDemo(){
  if(S.orders.length){toast('ต้องไม่มีรายการจริงอยู่ จึงจะโหลดข้อมูลตัวอย่างได้');return false}
  var d=buildDemo();
  S.orders=d.orders;S.days=Object.assign({},S.days,d.days);S.nextId=d.nextId;S.nextBill=d.nextBill;
  DB.write(function(os){d.orders.forEach(function(o){os.put(o)})});persist();
  S.workDate='2026-12-06';S.rep={mode:'month',key:'2026-12',detail:false};return true;
}
function clearDemo(){
  var ids=S.orders.filter(function(o){return o.demo}).map(function(o){return o.id});
  S.orders=S.orders.filter(function(o){return !o.demo});
  Object.keys(S.days).forEach(function(k){if(S.days[k].demo)delete S.days[k]});
  DB.write(function(os){ids.forEach(function(id){os.delete(id)})});persist();
  S.workDate=pickDefaultDay();S.rep.key='';fixRep();
}
function isOpenDay(s){var d=pd(s).getDay();return d===6||d===0||!!HOL[s]}
function pickDefaultDay(){
  var t=todayStr();if(isOpenDay(t))return t;
  var last=S.orders.reduce(function(m,o){return o.date>m?o.date:m},'');if(last)return last;
  var d=new Date();for(var i=0;i<14;i++){d.setDate(d.getDate()+1);var s=ds(d);if(isOpenDay(s))return s}
  return t;
}
function fixRep(){var o=repOptions(),r=S.rep;
  if(r.mode==='day'&&o.days.indexOf(r.key)<0)r.key=o.days[o.days.length-1]||'';
  if(r.mode==='month'&&o.months.indexOf(r.key)<0)r.key=o.months[o.months.length-1]||''}
function init(){
  DB.open().then(function(){return DB.loadAll()}).then(function(d){
    if(d.kv&&d.kv.menu)applyState({orders:d.orders,menu:d.kv.menu,addons:d.kv.addons,days:d.kv.days,holidays:d.kv.holidays,meta:d.kv.meta});
    else{applyState({});persist()}
    S.workDate=pickDefaultDay();fixRep();render();
    try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
  });
}
function download(name,text,type){
  try{var b=new Blob([text],{type:type});var u=URL.createObjectURL(b);var a=document.createElement('a');a.href=u;a.download=name;
    document.body.appendChild(a);a.click();document.body.removeChild(a);setTimeout(function(){URL.revokeObjectURL(u)},4000);return true}catch(e){return false}
}
function csvText(){
  var rows=['date,bill,time,menu,category,temp,sweetness,addons,qty,customer,payment,discount,price,cost,note'].concat(S.orders.slice().sort(function(x,y){return x.date<y.date?-1:x.date>y.date?1:x.id-y.id}).map(function(o){var mm=MAP[o.item]||{name:'',cat:''};
    return [o.date,o.bill,o.time||'',mm.name,mm.cat,o.temp,o.sweet,o.addons.map(function(i){return AMAP[i]?AMAP[i].name:''}).join('+'),o.qty,o.cust,o.pay,o.disc||0,o.price,o.cost==null?'':o.cost,o.note].map(csvCell).join(',')}));
  return '﻿'+rows.join('\r\n');
}
function openDays(){
  var set={};S.orders.forEach(function(o){set[o.date]=1});set[S.workDate]=1;
  var d=new Date();d.setDate(d.getDate()-120);
  for(var i=0;i<640;i++){var s=ds(d);if(isOpenDay(s))set[s]=1;d.setDate(d.getDate()+1)}
  return Object.keys(set).sort();
}
function dayOrders(date){return S.orders.filter(function(o){return o.date===date}).sort(function(a,b){return a.id-b.id})}
function dayBills(date){var seen=[];dayOrders(date).forEach(function(o){if(seen.indexOf(o.bill)<0)seen.push(o.bill)});return seen}
function billNo(o){return dayBills(o.date).indexOf(o.bill)+1}
function billLines(o){return S.orders.filter(function(x){return x.date===o.date&&x.bill===o.bill})}
function gross(f){var m=MAP[f.item];return (m[f.temp]+sum(f.addons.map(function(id){return AMAP[id]?AMAP[id].price:0}))) * f.qty}
function coreKey(f){return [f.item,f.temp,f.addons.slice().sort().join('+'),f.qty,f.disc||0].join('|')}
function net(f){if(f.orig&&coreKey(f)===f.origKey)return f.orig.price;return Math.max(0,gross(f)-(f.disc||0))}
function unitCost(f){if(f.orig&&coreKey(f)===f.origKey)return f.orig.cost==null?null:f.orig.cost;var m=MAP[f.item];if(m.cost==null)return null;
  return (m.cost+sum(f.addons.map(function(id){return AMAP[id]?(AMAP[id].cost||0):0}))) * f.qty}
function lineText(o){
  var m=MAP[o.item]||{name:'(เมนูที่ลบแล้ว)'};
  var t=m.name+' '+(o.temp==='hot'?'ร้อน':'เย็น')+' '+SWEET[o.sweet];
  var ad=o.addons.map(function(id){return AMAP[id]?AMAP[id].name:''}).filter(Boolean);
  return {main:t+' ×'+o.qty,sub:ad.length?'+ '+ad.join(', '):'',plain:t+(ad.length?' +'+ad.join('+'):'')+' '+o.qty+(o.cust?' ('+o.cust+')':'')};
}
function regulars(){
  var c={};S.orders.forEach(function(o){if(o.cust)c[o.cust]=(c[o.cust]||0)+o.qty});
  return Object.keys(c).sort(function(a,b){return c[b]-c[a]});
}
function recentRegulars(){
  var latest=S.orders.length?S.orders.reduce(function(m,o){return o.date>m?o.date:m},'0'):todayStr();
  var c={};S.orders.forEach(function(o){if(o.cust&&daysDiff(o.date,latest)<=35)c[o.cust]=(c[o.cust]||0)+o.qty});
  return Object.keys(c).sort(function(a,b){return c[b]-c[a]});
}
function favOf(name){
  var c={},best=null;
  S.orders.forEach(function(o){var m=MAP[o.item];if(o.cust!==name||!m||!m.active||m[o.temp]==null)return;
    var k=[o.item,o.temp,o.sweet,o.addons.join('+')].join('|');c[k]=c[k]||{n:0,o:o};c[k].n++;if(!best||c[k].n>best.n)best=c[k]});
  return best?{item:best.o.item,temp:best.o.temp,sweet:best.o.sweet,addons:best.o.addons.slice(),n:best.n}:null;
}
function favText(f){var m=MAP[f.item];return m.name+' '+(f.temp==='hot'?'ร้อน':'เย็น')+' '+SWEET[f.sweet]}
function sameFav(f,fav){return f.item===fav.item&&f.temp===fav.temp&&f.sweet===fav.sweet&&f.addons.slice().sort().join()===fav.addons.slice().sort().join()}
function needBackup(){return S.orders.length>0&&(!S.lastBackup||daysDiff(S.lastBackup,todayStr())>7)}

/* ---------- aggregation ---------- */
function agg(list){
  var A={rev:0,cost:0,revC:0,costLines:0,itemRevC:{},itemCupsC:{},cups:0,lines:list.length,item:{},profit:{},cat:{},temp:{hot:0,ice:0},sweet:{},addon:{},addonRev:0,cust:{},hour:{},day:{},month:{},kind:{},
    pay:{cash:0,transfer:0},disc:0,discN:0,bills:{}};
  list.forEach(function(o){
    var m=MAP[o.item];var cat=m?m.cat:'coffee';
    A.rev+=o.price;A.cups+=o.qty;if(o.cost!=null){A.cost+=o.cost;A.revC+=o.price;A.costLines++;A.profit[o.item]=(A.profit[o.item]||0)+(o.price-o.cost);A.itemRevC[o.item]=(A.itemRevC[o.item]||0)+o.price;A.itemCupsC[o.item]=(A.itemCupsC[o.item]||0)+o.qty}
    A.item[o.item]=(A.item[o.item]||0)+o.qty;
    A.cat[cat]=(A.cat[cat]||0)+o.qty;
    A.temp[o.temp]+=o.qty;
    A.sweet[o.sweet]=(A.sweet[o.sweet]||0)+o.qty;
    o.addons.forEach(function(a){A.addon[a]=(A.addon[a]||0)+o.qty;if(AMAP[a])A.addonRev+=AMAP[a].price*o.qty});
    if(o.cust){var c=A.cust[o.cust]||(A.cust[o.cust]={cups:0,rev:0,days:{},last:''});c.cups+=o.qty;c.rev+=o.price;c.days[o.date]=1;if(o.date>c.last)c.last=o.date}
    if(o.time){var h=+o.time.slice(0,2);A.hour[h]=(A.hour[h]||0)+o.qty}
    A.day[o.date]=(A.day[o.date]||0)+o.price;
    var mk=o.date.slice(0,7);A.month[mk]=(A.month[mk]||0)+o.price;
    A.pay[o.pay||'cash']+=o.price;
    if(o.disc){A.disc+=o.disc;A.discN++}
    var bk=o.date+'|'+o.bill;var b=A.bills[bk]||(A.bills[bk]={cups:0,rev:0,items:{}});b.cups+=o.qty;b.rev+=o.price;b.items[o.item]=1;
  });
  Object.keys(A.day).forEach(function(d){var k=dayKind(d).k;var e=A.kind[k]||(A.kind[k]={rev:0,n:0});e.rev+=A.day[d];e.n++});
  return A;
}
function repList(){var r=S.rep;
  if(r.mode==='day')return S.orders.filter(function(o){return o.date===r.key});
  if(r.mode==='month')return S.orders.filter(function(o){return o.date.slice(0,7)===r.key});
  return S.orders}
function repOptions(){var a=agg(S.orders);return {days:Object.keys(a.day).sort(),months:Object.keys(a.month).sort()}}
function repPrevList(){var r=S.rep,o=repOptions();
  if(r.mode==='day'){var i=o.days.indexOf(r.key);return i>0?S.orders.filter(function(x){return x.date===o.days[i-1]}):null}
  if(r.mode==='month'){var j=o.months.indexOf(r.key);return j>0?S.orders.filter(function(x){return x.date.slice(0,7)===o.months[j-1]}):null}
  return null}

/* ---------- chart helpers ---------- */
function barsHTML(rows,fmt){
  var mx=Math.max.apply(null,rows.map(function(r){return r.v}).concat([1]));var top=mx;var max=niceMax(mx);
  var every=rows.length>14?2:1;
  return '<div class="chart"><div class="yax"><span>'+fmt(max)+'</span><span>'+fmt(max/2)+'</span><span>0</span></div><div class="plot"><div class="bars"><i class="gl" style="top:0"></i><i class="gl" style="top:50%"></i>'+
   rows.map(function(r){return '<div class="barw" title="'+esc(r.t)+'"><div class="bar'+(r.v===top?' top':'')+'" style="height:'+(r.v/max*100)+'%">'+(r.v===top?'<em>'+fmt(r.v)+'</em>':'')+'</div></div>'}).join('')+
   '</div><div class="xax">'+rows.map(function(r,i){return '<span>'+(i%every===0?esc(r.l):'')+'</span>'}).join('')+'</div></div></div>';
}
function rankHTML(rows,cls,unit){
  var mx=Math.max.apply(null,rows.map(function(r){return r.v}).concat([1]));
  return rows.map(function(r,i){return '<div class="rk'+(r.slow?' slow':'')+'"><span class="rn">'+(i+1)+'</span><span class="nm">'+esc(r.l)+'</span><div class="tr"><i class="'+(r.c||cls)+'" style="width:'+(r.v/mx*100)+'%"></i></div><b>'+(unit?unit(r.v):r.v)+'</b></div>'}).join('');
}
function donutHTML(parts,center){
  var tot=sum(parts.map(function(p){return p.v}))||1,off=0;
  var segs=parts.map(function(p){var pc=p.v/tot*100;var s='<circle r="15.9155" cx="21" cy="21" fill="none" style="stroke:'+p.c+'" stroke-width="7" stroke-dasharray="'+pc+' '+(100-pc)+'" stroke-dashoffset="'+(25-off)+'"/>';off+=pc;return s}).join('');
  return '<div class="donut"><svg viewBox="0 0 42 42" role="img" aria-label="สัดส่วนตามหมวด"><circle r="15.9155" cx="21" cy="21" fill="none" style="stroke:var(--surface2)" stroke-width="7"/>'+segs+
   '<text x="21" y="22.5" text-anchor="middle" style="fill:var(--ink);font-family:var(--font-display);font-weight:700;font-size:7px">'+center+'</text></svg><ul>'+
   parts.map(function(p){return '<li><i style="background:'+p.c+'"></i>'+esc(p.l)+'<b>'+p.v+' <small>('+Math.round(p.v/tot*100)+'%)</small></b></li>'}).join('')+'</ul></div>';
}
function splitHTML(a,b,la,lb,ca,cb){
  var t=(a+b)||1;
  return '<div class="split"><div style="width:'+(a/t*100)+'%;background:'+ca+'">'+la+'</div><div style="width:'+(b/t*100)+'%;background:'+cb+'">'+lb+'</div></div>';
}

/* ---------- views ---------- */
var NAV=[['record','จดออร์เดอร์','note'],['today','สมุดวันนี้','book'],['reports','รายงาน','chart'],['settings','ตั้งค่า','gear']];
function renderNav(){
  document.getElementById('tabs').innerHTML=NAV.map(function(n){return '<button data-act="nav" data-v="'+n[0]+'"'+(S.screen===n[0]?' aria-current="page"':'')+'>'+ic(n[2])+'<span>'+n[1]+'</span></button>'}).join('');
}
function renderBubble(){
  var L=dayOrders(S.workDate);var cups=sum(L.map(function(o){return o.qty}));
  document.getElementById('bubble').textContent=L.length?('วันนี้ขายไปแล้ว '+cups+' แก้ว สู้ ๆ นะ'):'ยังไม่มีออร์เดอร์ เริ่มจดกันเลย';
}
function dayBar(){
  var L=dayOrders(S.workDate),k=dayKind(S.workDate);
  var cups=sum(L.map(function(o){return o.qty})),rev=sum(L.map(function(o){return o.price}));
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
   '<span class="nm">'+esc(m.name)+'</span><span class="pr"><span class="'+(m.hot==null?'off':'')+'">ร้อน '+(m.hot==null?'-':m.hot)+'</span><span class="'+(m.ice==null?'off':'')+'">เย็น '+(m.ice==null?'-':m.ice)+'</span></span></button>';
}
function panelInner(){
  if(!F)return '<div class="empty"><svg class="mascot lg" aria-hidden="true"><use href="#ham"/></svg><p>แตะเมนูทางซ้าย<br>เพื่อเริ่มจดออร์เดอร์</p></div>';
  var m=MAP[F.item];
  function tb(t,l){var p=m[t];return '<button class="seg'+(F.temp===t?' on':'')+'" data-act="temp" data-v="'+t+'"'+(p==null?' disabled':'')+'>'+l+'<small>'+(p==null?'ไม่มีขาย':'฿'+p)+'</small></button>'}
  var sw=Object.keys(SWEET).map(function(k){return '<button class="chip sw'+(F.sweet===k?' on':'')+'" data-act="sweet" data-v="'+k+'">'+SWEET[k]+'</button>'}).join('');
  var ad=S.addons.map(function(a){var on=F.addons.indexOf(a.id)>=0;return '<button class="chip'+(on?' on':'')+(a.special?' sp':'')+'" data-act="addon" data-v="'+a.id+'" aria-pressed="'+on+'">'+esc(a.name)+'<small>+'+a.price+'</small></button>'}).join('');
  var q=[1,2,3,4,5,6].map(function(n){return '<button class="chip'+(F.qty===n?' on':'')+'" data-act="qtyset" data-v="'+n+'">'+n+'</button>'}).join('');
  var cu=recentRegulars().slice(0,5).map(function(n){return '<button class="chip cu'+(F.cust===n?' on':'')+'" data-act="cust" data-v="'+esc(n)+'">'+esc(n)+'</button>'}).join('');
  var fav=F.cust?favOf(F.cust):null;
  var favBtn=fav&&!sameFav(F,fav)?'<button class="chip fav" data-act="usefav" style="margin-top:8px">เมนูโปรดของ '+esc(F.cust)+': '+esc(favText(fav))+' · ใช้เลย</button>':'';
  var nextN=dayBills(S.workDate).length+1;
  var last=dayOrders(S.workDate).slice(-1)[0];
  var billChip=last&&!F.editId?'<button class="chip'+(F.addBill?' on':'')+'" data-act="addbill" aria-pressed="'+F.addBill+'">เพิ่มในบิลล่าสุด (บิล '+billNo(last)+' · '+sum(billLines(last).map(function(o){return o.qty}))+' แก้ว)</button>':'';
  var payChips=Object.keys(PAY).map(function(k){return '<button class="chip'+(F.pay===k?' on':'')+'" data-act="pay" data-v="'+k+'">'+PAY[k]+'</button>'}).join('');
  return '<div class="inner"><div class="head"><svg class="mascot sm" aria-hidden="true"><use href="#ham"/></svg><div style="flex:1;min-width:0"><h2>'+esc(m.name)+'</h2><span class="pill '+m.cat+'">'+CATS[m.cat]+'</span>'+(F.editId?' <span class="pill extra">แก้ไขรายการ</span>':'')+'</div>'+
   '<button class="ib" data-act="closesheet" aria-label="ปิด">'+ic('x')+'</button></div>'+
   '<div class="fld"><span class="lb">ร้อน / เย็น</span><div class="segs">'+tb('hot','ร้อน')+tb('ice','เย็น')+'</div></div>'+
   '<div class="fld"><span class="lb">ระดับหวาน</span><div class="chips">'+sw+'</div></div>'+
   '<div class="fld"><span class="lb">Add-on</span><div class="chips">'+ad+'</div></div>'+
   '<div class="fld"><span class="lb">จำนวนแก้ว</span><div class="qty"><button class="ib" data-act="qty" data-d="-1" aria-label="ลดหนึ่งแก้ว">'+ic('minus')+'</button><input id="qtyin" data-in="qty" type="number" inputmode="numeric" min="1" value="'+F.qty+'" aria-label="จำนวนแก้ว"><button class="ib" data-act="qty" data-d="1" aria-label="เพิ่มหนึ่งแก้ว">'+ic('plus')+'</button></div><div class="qtyq">'+q+'</div></div>'+
   '<div class="fld"><label for="cust">ชื่อลูกค้า (ถ้ามี)</label><input class="txt" id="cust" data-in="cust" list="regs" value="'+esc(F.cust)+'" placeholder="เช่น คุณเม้ง" autocomplete="off"><datalist id="regs">'+regulars().map(function(n){return '<option value="'+esc(n)+'">'}).join('')+'</datalist>'+(cu?'<div class="chips" style="margin-top:8px">'+cu+'</div>':'')+favBtn+'</div>'+
   '<div class="fld"><span class="lb">จ่ายด้วย</span><div class="chips">'+payChips+'</div></div>'+
   '<div class="row2"><div class="fld"><label for="disc">ส่วนลด (฿)</label><input class="txt" id="disc" data-in="disc" type="number" inputmode="numeric" min="0" value="'+(F.disc||'')+'" placeholder="0"></div>'+
   (S.backfill||F.editId?'<div class="fld"><label for="ftime">เวลา (ถ้าจำได้)</label><input class="txt" id="ftime" data-in="ftime" type="time" value="'+esc(F.time)+'"></div>':'<div class="fld"><label for="note">โน้ต</label><input class="txt" id="note" data-in="note" value="'+esc(F.note)+'" placeholder="เช่น แยกน้ำแข็ง"></div>')+'</div>'+
   (billChip?'<div class="fld"><span class="lb">บิล</span><div class="chips">'+billChip+'</div></div>':'')+
   '<div class="sumrow"><span>รวมรายการนี้</span><b id="tot" class="num">'+baht(net(F))+'</b></div>'+
   '<button class="btn save" data-act="save">'+(F.editId?'บันทึกการแก้ไข':F.addBill&&last?'บันทึกเข้าบิล '+billNo(last):'บันทึกออร์เดอร์ (บิล '+nextN+')')+'</button></div>';
}
function rowBtns(o){
  return '<button class="rbtn" data-act="edit" data-id="'+o.id+'" aria-label="แก้ไขรายการ" title="แก้ไขรายการ">'+ic('note')+'</button>'+
   '<button class="rbtn" data-act="repeat" data-id="'+o.id+'" aria-label="ซ้ำรายการนี้" title="ซ้ำรายการนี้">'+ic('repeat')+'</button>'+
   '<button class="delbtn" data-act="del" data-id="'+o.id+'" aria-label="ลบรายการ">'+ic('trash')+'</button>';
}
function favBar(){
  var names=recentRegulars().slice(0,6);if(!names.length)return '';
  return '<section class="card favbar"><h2>ลูกค้าประจำ แตะเพื่อจดเมนูโปรด</h2><div class="chips">'+names.map(function(n){var f=favOf(n);
    return '<button class="chip cu" data-act="favstart" data-v="'+esc(n)+'"'+(f?'':' disabled')+'><b>'+esc(n)+'</b>'+(f?'<small>'+esc(favText(f))+'</small>':'')+'</button>'}).join('')+'</div></section>';
}
function viewRecord(){
  var menu=S.menu.filter(function(m){return m.active&&(S.cat==='rec'?m.rec:m.cat===S.cat)});
  var tabs=[['coffee','Coffee'],['tea','Tea'],['non','Non-Coffee'],['rec','แนะนำ']].map(function(c){return '<button class="cat '+c[0]+'" data-act="cat" data-v="'+c[0]+'" aria-pressed="'+(S.cat===c[0])+'">'+c[1]+'</button>'}).join('');
  var all=dayOrders(S.workDate),recent=all.slice(-5).reverse();
  var rhtml=recent.length?'<ul>'+recent.map(function(o){var lt=lineText(o);var n=all.indexOf(o)+1;
    return '<li><span class="n num">'+n+'</span><span class="t">'+esc(lt.main)+(o.cust?'<span class="cust">'+esc(o.cust)+'</span>':'')+'</span><span class="num">'+baht(o.price)+'</span>'+rowBtns(o)+'</li>'}).join('')+'</ul>':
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
   '<div class="kpi k2"><span class="l">จำนวนแก้ว</span><b class="num">'+A.cups+'</b><span class="s">'+Object.keys(A.bills).length+' บิล</span></div>'+
   '<div class="kpi k3"><span class="l">เงินโอน</span><b class="num">'+baht(A.pay.transfer)+'</b><span class="s">เงินสด '+baht(A.pay.cash)+'</span></div>'+
   '<div class="kpi k4"><span class="l">ขายดีวันนี้</span><b style="font-size:17px">'+(top?esc(MAP[top].name):'-')+'</b><span class="s">'+(top?A.item[top]+' แก้ว':'')+'</span></div></div>';
  var rows=L.map(function(o,i){var lt=lineText(o);var multi=billLines(o).length>1;
    var sub=[multi?'บิล '+billNo(o):'',lt.sub,o.pay==='transfer'?'โอน':'',o.disc?'ลด '+o.disc:'',o.note,o.time].filter(Boolean).join(' · ');
    return '<li><span class="n num">'+(i+1)+'.</span><span class="tx">'+esc(lt.main)+(o.cust?'<span class="cust">'+esc(o.cust)+'</span>':'')+(sub?'<span class="sub">'+esc(sub)+'</span>':'')+'</span><span class="pc">'+baht(o.price)+'</span>'+rowBtns(o)+'</li>'}).join('');
  var body=L.length?'<ol>'+rows+'</ol>':'<div class="empty"><svg class="mascot lg" aria-hidden="true"><use href="#bun"/></svg><p>หน้านี้ยังว่างอยู่<br>ไปที่ "จดออร์เดอร์" เพื่อเริ่มจดนะ</p></div>';
  return dayBar()+backupBanner()+tiles+'<section class="paper"><div class="ph"><h2>สมุดวันที่ '+fmtShort(S.workDate)+'</h2><button class="btn ghost small" data-act="copy">'+ic('copy')+' คัดลอกเป็นข้อความ</button></div>'+body+'</section>';
}
function delta(cur,prev){
  if(!prev||!prev.rev)return '';
  var p=Math.round((cur-prev)/prev*100);
  return '<span class="delta '+(p>=0?'up':'dn')+'">'+(p>=0?'▲ +':'▼ ')+p+'% จากช่วงก่อน</span>';
}
function viewReports(){
  var o=repOptions(),r=S.rep;
  var keyOpts=r.mode==='day'?o.days.slice().reverse().map(function(d){return [d,fmtDate(d)]}):r.mode==='month'?o.months.slice().reverse().map(function(m){return [m,monthLabel(m)]}):[];
  var sel=keyOpts.length?'<select class="sel" id="repkey" data-in="repkey" aria-label="เลือกช่วงเวลา">'+keyOpts.map(function(k){return '<option value="'+k[0]+'"'+(k[0]===r.key?' selected':'')+'>'+esc(k[1])+'</option>'}).join('')+'</select>':'';
  var A=agg(repList()),P=repPrevList(),PA=P?agg(P):null;
  var ndays=Object.keys(A.day).length,nbills=Object.keys(A.bills).length;
  var modes='<div class="modes" role="group" aria-label="ช่วงเวลา">'+[['day','รายวัน'],['month','รายเดือน'],['all','ทั้งหมด']].map(function(m){return '<button data-act="repmode" data-v="'+m[0]+'" aria-pressed="'+(r.mode===m[0])+'">'+m[1]+'</button>'}).join('')+'</div>';
  var depth='<div class="modes" role="group" aria-label="ระดับรายละเอียด">'+[[false,'สรุปสั้น'],[true,'ดูละเอียด']].map(function(m){return '<button data-act="repdetail" data-v="'+m[0]+'" aria-pressed="'+(r.detail===m[0])+'">'+m[1]+'</button>'}).join('')+'</div>';
  var bar='<div class="repbar">'+modes+sel+depth+'</div>';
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
  }else if(r.mode==='month'){
    var rows2=Object.keys(A.day).sort().map(function(d){return {l:String(pd(d).getDate()),v:A.day[d],t:fmtDate(d)+' · '+baht(A.day[d])}});
    trend=barsHTML(rows2,function(v){return baht(v)});ttl='ยอดขายรายวันขาย';
  }else{
    var rows3=Object.keys(A.month).sort().map(function(m){return {l:THM[+m.slice(5)-1],v:A.month[m],t:monthLabel(m)+' · '+baht(A.month[m])}});
    trend=barsHTML(rows3,function(v){return baht(v)});ttl='ยอดขายรายเดือน';
  }
  var head=bar+tiles+insight+'<section class="card"><h2>'+ttl+'</h2>'+trend+'</section>';
  if(!r.detail)return head+'<p class="note" style="text-align:center">กด "ดูละเอียด" เพื่อดูอันดับเมนู กำไร บิล การชำระเงิน และลูกค้าประจำ</p>';

  var catParts=['coffee','tea','non'].map(function(c){return {l:CATS[c],v:A.cat[c]||0,c:c==='coffee'?'var(--peach)':c==='tea'?'var(--mint)':'var(--sky)'}});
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
   (tgRows.length>1?'<section class="card"><h2>ยอดเฉลี่ยต่อวัน แยกตามแท็กวัน</h2>'+rankHTML(tgRows,'pk',function(v){return baht(v)})+'<p class="note">เทียบวันฝนตก อีเวนต์ ปิดถนน กับวันปกติ (วันหนึ่งมีได้หลายแท็ก)</p></section>':'')+
   '</div>';
}
function viewSettings(){
  var secs=['coffee','tea','non'].map(function(c){
    var rows=S.menu.filter(function(m){return m.cat===c}).map(function(m){
      return '<div class="mrow"><span class="nm">'+esc(m.name)+'</span>'+
       '<input type="number" inputmode="numeric" min="0" data-in="mprice" data-id="'+m.id+'" data-f="hot" value="'+(m.hot==null?'':m.hot)+'" placeholder="ร้อน" aria-label="ราคาร้อน '+esc(m.name)+'">'+
       '<input type="number" inputmode="numeric" min="0" data-in="mprice" data-id="'+m.id+'" data-f="ice" value="'+(m.ice==null?'':m.ice)+'" placeholder="เย็น" aria-label="ราคาเย็น '+esc(m.name)+'">'+
       '<input type="number" inputmode="numeric" min="0" data-in="mcost" data-id="'+m.id+'" value="'+(m.cost==null?'':m.cost)+'" placeholder="ต้นทุน" aria-label="ต้นทุน '+esc(m.name)+'">'+
       '<span class="flags"><label class="sw"><input type="checkbox" data-in="mflag" data-id="'+m.id+'" data-f="active"'+(m.active?' checked':'')+'>ขายอยู่</label><label class="sw"><input type="checkbox" data-in="mflag" data-id="'+m.id+'" data-f="rec"'+(m.rec?' checked':'')+'>แนะนำ</label></span></div>'}).join('');
    return '<section class="card"><h2><span class="pill '+c+'">'+CATS[c]+'</span></h2>'+rows+'</section>';
  }).join('');
  var ad='<section class="card"><h2><span class="pill">Add-on</span></h2>'+S.addons.map(function(a){return '<div class="arow"><span class="nm">'+esc(a.name)+(a.special?' <span class="pill hol">Special</span>':'')+'</span><input type="number" inputmode="numeric" min="0" data-in="aprice" data-id="'+a.id+'" value="'+a.price+'" placeholder="ราคา" aria-label="ราคา '+esc(a.name)+'"><input type="number" inputmode="numeric" min="0" data-in="acost" data-id="'+a.id+'" value="'+(a.cost==null?'':a.cost)+'" placeholder="ต้นทุน" aria-label="ต้นทุน '+esc(a.name)+'"></div>'}).join('')+'</section>';
  var hdays=Object.keys(HOL).sort().filter(function(d){return d>='2026-10-01'});
  var hol='<section class="card"><h2><span class="pill hol">วันหยุดนักขัตฤกษ์ที่ร้านเปิด</span></h2>'+hdays.map(function(d){return '<div class="hrow"><span class="d">'+fmtDate(d)+'</span><span style="flex:1;min-width:0;overflow-wrap:anywhere">'+esc(HOL[d])+'</span><button class="rbtn" data-act="delhol" data-v="'+d+'" aria-label="ลบวันหยุด">'+ic('x')+'</button></div>'}).join('')+
   '<div class="row2" style="margin-top:10px"><div class="fld"><label for="hdate">วันที่</label><input class="txt" id="hdate" type="date"></div><div class="fld"><label for="hname">ชื่อวันหยุด</label><input class="txt" id="hname" placeholder="เช่น วันวิสาขบูชา"></div></div>'+
   '<button class="btn ghost small" data-act="addhol" style="margin-top:8px">เพิ่มวันหยุด</button><p class="note">มีวันหยุดวันที่คงที่ของปี 2569–2570 ให้แล้ว วันพระใหญ่ที่เปลี่ยนทุกปีต้องเพิ่มเอง</p></section>';
  var pi=S.pendingImport;
  var bk='<section class="card"><h2>สำรองและนำเข้าข้อมูล</h2><p class="note" style="margin:0 0 10px">'+(S.lastBackup?'สำรองล่าสุดเมื่อ '+fmtDate(S.lastBackup):'ยังไม่เคยสำรอง')+' · ข้อมูลเก็บในเครื่องนี้ ควรเก็บไฟล์สำรองไว้อีกที่ด้วย เช่น Google Drive หรือส่งเข้า LINE ตัวเอง</p>'+
   '<div class="chips"><button class="btn small" data-act="dlbackup">ดาวน์โหลดไฟล์สำรอง (JSON)</button><button class="btn ghost small" data-act="dlcsv">ดาวน์โหลดรายการขาย (CSV)</button></div>'+
   '<div class="fld" style="margin-top:14px"><label for="impfile">นำเข้าจากไฟล์สำรอง (.json)</label><input type="file" id="impfile" accept=".json,application/json"></div>'+
   (pi?'<div class="banner" style="margin-top:10px"><p>ไฟล์ '+esc(pi.name)+' มี '+pi.n+' รายการ นำเข้าแล้วข้อมูลในเครื่องนี้จะถูกแทนที่ทั้งหมด</p><button class="btn small" data-act="doimport">แทนที่ข้อมูลเดิม</button><button class="btn ghost small" data-act="cancelimport">ยกเลิก</button></div>':'')+'</section>';
  var dm=hasDemo()?'<button class="btn ghost small" data-act="cleardemo">ลบข้อมูลตัวอย่าง</button>':(S.orders.length?'<p class="note" style="margin:0">โหลดข้อมูลตัวอย่างได้เมื่อยังไม่มีรายการจริง</p>':'<button class="btn ghost small" data-act="loaddemo">โหลดข้อมูลตัวอย่าง</button>');
  var reset='<section class="card"><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><svg class="mascot" aria-hidden="true"><use href="#bun"/></svg><div style="flex:1;min-width:200px"><b>ข้อมูลตัวอย่าง</b><p class="note" style="margin:2px 0 8px">ไว้ลองดูรายงาน ลบทิ้งได้โดยไม่กระทบรายการจริง</p>'+dm+'</div></div>'+
   '<div style="margin-top:16px;border-top:1.5px dashed var(--line);padding-top:12px"><b>ล้างข้อมูลทั้งหมด</b><p class="note" style="margin:2px 0 8px">ลบรายการขาย เมนูที่แก้ ต้นทุน และวันหยุดที่เพิ่มเอง กลับไปเริ่มใหม่ ควรดาวน์โหลดไฟล์สำรองก่อน</p><button class="btn ghost small" data-act="wipe">'+(S.wipeAsk?'กดอีกครั้งเพื่อล้างทั้งหมด':'ล้างข้อมูลทั้งหมด')+'</button></div></section>';
  return backupBanner()+'<div class="card"><div style="display:flex;gap:10px;align-items:center"><svg class="mascot sm" aria-hidden="true"><use href="#ham"/></svg><p style="margin:0">เมนูและตั้งค่า: ปิด "ขายอยู่" เมื่อของหมด เมนูจะหายจากหน้าจดแต่ยังอยู่ในรายงาน ราคาที่แก้ไม่กระทบยอดเก่า ต้นทุนที่กรอกใช้คำนวณกำไรของรายการที่จดหลังจากนี้</p></div></div><div class="grid2">'+secs+ad+hol+bk+'</div>'+reset;
}

function render(){
  renderNav();renderBubble();
  var b=document.getElementById('demobadge');if(b)b.hidden=!hasDemo();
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
  return {item:id,temp:temp,sweet:b.sweet||'normal',addons:(b.addons||[]).slice(),qty:b.qty||1,cust:b.cust||'',note:b.note||'',pay:b.pay||S.lastPay||'cash',disc:0,addBill:false,time:''}}
function setDay(d){S.workDate=d;F=null;S.sheet=false;render()}
function parseImport(txt){
  var d=JSON.parse(txt);
  if(!d||!Array.isArray(d.orders)||!Array.isArray(d.menu))throw new Error('bad');
  return d;
}
function csvCell(v){v=String(v==null?'':v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}

/* ---------- events ---------- */
document.addEventListener('click',function(e){
  var el=e.target.closest('[data-act]');if(!el)return;
  var a=el.getAttribute('data-act'),v=el.getAttribute('data-v'),id=el.getAttribute('data-id');
  if(a==='nav'){S.screen=v;S.sheet=false;
    if(v==='reports')fixRep();
    render();window.scrollTo(0,0);return}
  if(a==='dayprev'||a==='daynext'){var days=openDays(),w=S.workDate,t=null;
    if(a==='dayprev'){for(var i=days.length-1;i>=0;i--){if(days[i]<w){t=days[i];break}}}
    else{for(var j=0;j<days.length;j++){if(days[j]>w){t=days[j];break}}}
    if(t)setDay(t);return}
  if(a==='tag'){var dm=S.days[S.workDate]||(S.days[S.workDate]={tags:[]});var ix=dm.tags.indexOf(v);if(ix>=0)dm.tags.splice(ix,1);else dm.tags.push(v);
    if(!dm.tags.length)delete S.days[S.workDate];persist();render();return}
  if(a==='backfill'){S.backfill=!S.backfill;render();return}
  if(a==='cat'){S.cat=v;render();return}
  if(a==='pick'){F=newForm(id);S.sheet=true;render();return}
  if(a==='favstart'){var fv=favOf(v);if(fv){F=newForm(fv.item,{temp:fv.temp,sweet:fv.sweet,addons:fv.addons,cust:v});S.sheet=true;render()}return}
  if(a==='usefav'){var f2=favOf(F.cust);if(f2){F.item=f2.item;F.temp=f2.temp;F.sweet=f2.sweet;F.addons=f2.addons;render()}return}
  if(a==='edit'){var eo=S.orders.filter(function(o){return o.id===Number(id)})[0];
    if(eo&&MAP[eo.item]){F=newForm(eo.item,{temp:eo.temp,sweet:eo.sweet,addons:eo.addons,qty:eo.qty,cust:eo.cust,note:eo.note,pay:eo.pay});
      F.disc=eo.disc||0;F.editId=eo.id;F.orig=eo;F.origKey=coreKey(F);F.time=eo.time||'';S.screen='record';S.workDate=eo.date;S.sheet=true;render();window.scrollTo(0,0)}return}
  if(a==='repeat'){var src=S.orders.filter(function(o){return o.id===Number(id)})[0];
    if(src&&MAP[src.item]){F=newForm(src.item,{temp:src.temp,sweet:src.sweet,addons:src.addons,qty:src.qty,cust:src.cust,note:src.note,pay:src.pay});S.screen='record';S.sheet=true;render();window.scrollTo(0,0)}return}
  if(a==='closesheet'){S.sheet=false;render();return}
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
      var tg=F.orig;tg.item=F.item;tg.temp=F.temp;tg.sweet=F.sweet;tg.addons=F.addons.slice();tg.qty=F.qty;tg.cust=F.cust.trim();tg.note=F.note.trim();
      tg.pay=F.pay;tg.disc=F.disc||0;tg.price=priceNow;tg.cost=costNow;tg.time=F.time||null;
      DB.putOrder(tg);toast('แก้ไขแล้ว '+m.name+' ×'+F.qty);F=null;S.sheet=false;render();return}
    var last=dayOrders(S.workDate).slice(-1)[0];
    var b=F.addBill&&last?last.bill:S.nextBill++;
    var time=S.backfill?(F.time||null):(S.workDate===todayStr()?hh:null);
    var line={id:S.nextId++,date:S.workDate,bill:b,item:F.item,temp:F.temp,sweet:F.sweet,addons:F.addons.slice(),qty:F.qty,cust:F.cust.trim(),note:F.note.trim(),pay:F.pay,disc:F.disc||0,price:priceNow,cost:costNow,time:time};
    S.orders.push(line);S.lastPay=F.pay;DB.putOrder(line);persist();
    toast('บันทึกแล้ว บิล '+billNo(line)+' · '+m.name+' ×'+F.qty);
    F=null;S.sheet=false;render();return}
  if(a==='del'){var idn=Number(id);var rm=S.orders.filter(function(o){return o.id===idn})[0];
    if(rm){S.orders=S.orders.filter(function(o){return o.id!==idn});S.lastDel=rm;DB.delOrder(idn);render();toast('ลบรายการแล้ว','เลิกทำ','undo')}return}
  if(a==='undo'){if(S.lastDel){S.orders.push(S.lastDel);DB.putOrder(S.lastDel);S.lastDel=null;render();toast('เอารายการกลับมาแล้ว')}return}
  if(a==='copy'){var L=dayOrders(S.workDate),A=agg(L);
    var txt='Hampresso '+fmtDate(S.workDate)+'\nรวม '+A.cups+' แก้ว '+baht(A.rev)+' (โอน '+baht(A.pay.transfer)+')\n'+L.map(function(o,i){return (i+1)+'. '+lineText(o).plain}).join('\n');
    try{navigator.clipboard.writeText(txt).then(function(){toast('คัดลอกสรุปแล้ว')},function(){toast('คัดลอกไม่ได้ ลองเลือกข้อความเอง')})}catch(err){toast('คัดลอกไม่ได้ ลองเลือกข้อความเอง')}
    return}
  if(a==='repmode'){S.rep.mode=v;S.rep.key='';fixRep();render();return}
  if(a==='repdetail'){S.rep.detail=(v==='true');render();return}
  if(a==='addhol'){var hd=document.getElementById('hdate').value,hn=document.getElementById('hname').value.trim();
    if(!hd||!hn){toast('ใส่วันที่และชื่อวันหยุดก่อนนะ');return}
    HOL[hd]=hn;persist();render();toast('เพิ่มวันหยุดแล้ว');return}
  if(a==='delhol'){delete HOL[v];persist();render();return}
  if(a==='dlbackup'){S.lastBackup=todayStr();persist();var ok=download('hampresso-backup-'+todayStr()+'.json',JSON.stringify(snapshot()),'application/json');toast(ok?'ดาวน์โหลดไฟล์สำรองแล้ว':'ดาวน์โหลดไม่ได้ ลองเปิดแอปใน Safari หรือ Chrome');render();return}
  if(a==='dlcsv'){var ok2=download('hampresso-sales-'+todayStr()+'.csv',csvText(),'text/csv;charset=utf-8');toast(ok2?'ดาวน์โหลดรายการขายแล้ว':'ดาวน์โหลดไม่ได้ ลองเปิดแอปใน Safari หรือ Chrome');return}
  if(a==='cancelimport'){S.pendingImport=null;render();return}
  if(a==='doimport'){var pi=S.pendingImport;if(!pi)return;applyState(pi.d);DB.replaceAll(S.orders,kvSnapshot());S.pendingImport=null;F=null;S.workDate=pickDefaultDay();S.rep.key='';fixRep();render();toast('นำเข้าข้อมูลแล้ว '+S.orders.length+' รายการ');return}
  if(a==='loaddemo'){if(loadDemo()){render();toast('โหลดข้อมูลตัวอย่างแล้ว')}return}
  if(a==='cleardemo'){clearDemo();render();toast('ลบข้อมูลตัวอย่างแล้ว');return}
  if(a==='wipe'){
    if(S.wipeAsk){S.wipeAsk=false;applyState({});DB.replaceAll([],kvSnapshot());F=null;S.lastDel=null;S.workDate=pickDefaultDay();S.rep={mode:'month',key:'',detail:false};render();toast('ล้างข้อมูลแล้ว')}
    else{S.wipeAsk=true;render()}return}
});
document.addEventListener('input',function(e){
  var el=e.target,k=el.getAttribute&&el.getAttribute('data-in');if(!k)return;
  if(k==='qty'&&F){F.qty=Math.max(1,parseInt(el.value,10)||1);var t=document.getElementById('tot');if(t)t.textContent=baht(net(F))}
  else if(k==='disc'&&F){F.disc=Math.max(0,Number(el.value)||0);var t2=document.getElementById('tot');if(t2)t2.textContent=baht(net(F))}
  else if(k==='cust'&&F){F.cust=el.value}
  else if(k==='note'&&F){F.note=el.value}
  else if(k==='ftime'&&F){F.time=el.value}
  else if(k==='mprice'){var m=MAP[el.getAttribute('data-id')];m[el.getAttribute('data-f')]=el.value===''?null:Math.max(0,Number(el.value));persist()}
  else if(k==='mcost'){MAP[el.getAttribute('data-id')].cost=el.value===''?null:Math.max(0,Number(el.value));persist()}
  else if(k==='aprice'){AMAP[el.getAttribute('data-id')].price=Math.max(0,Number(el.value)||0);persist()}
  else if(k==='acost'){AMAP[el.getAttribute('data-id')].cost=Math.max(0,Number(el.value)||0);persist()}
});
document.addEventListener('change',function(e){
  var el=e.target,k=el.getAttribute&&el.getAttribute('data-in');
  if(el.id==='impfile'&&el.files&&el.files[0]){var file=el.files[0],fr=new FileReader();
    fr.onload=function(){try{var d=parseImport(String(fr.result||''));S.pendingImport={d:d,name:file.name,n:d.orders.length};render()}catch(err){S.pendingImport=null;toast('อ่านไฟล์ไม่ได้ ตรวจว่าเป็นไฟล์สำรองของ Hampresso')}};
    fr.readAsText(file);return}
  if(!k)return;
  if(k==='datepick'&&el.value){setDay(el.value)}
  else if(k==='repkey'){S.rep.key=el.value;render()}
  else if(k==='mflag'){MAP[el.getAttribute('data-id')][el.getAttribute('data-f')]=el.checked;persist()}
});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&S.sheet){S.sheet=false;render()}});

init();
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}
})();
