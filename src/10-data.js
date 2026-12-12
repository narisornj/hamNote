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

var LEGACY={"m1": "6bbb8ae9-c2d3-5105-8039-bd3f597c4b29", "m2": "bd171fb0-612d-533f-b20b-41de0b0ebd09", "m3": "aaeb99dc-d0fe-5324-9a27-931576bd79f0", "m4": "720e0310-6696-51bf-9a5d-e846b6a097b2", "m5": "baaa6a0b-fd23-50be-b8fe-baee9f27bb8a", "m6": "ae411d68-2a07-583a-9c59-555da3980815", "m7": "329a9fb1-2964-5771-921e-e984a64f7493", "m8": "b3e07d55-0f14-593f-8eb5-ad02a682f215", "m9": "4be0f0f3-b729-5438-a5b8-e61015324c9c", "m10": "28c2bd29-43e3-5180-b523-1fb03cafd741", "m11": "643b2f72-fe25-5f03-a00f-af664d49e37d", "m12": "f57a5cfc-02bd-5b5e-a2ce-3951fa6b0d13", "m13": "44a90416-4420-51a1-a055-883a7e4adb5b", "m14": "5f3a0e53-c647-5ad7-8ab8-6e98885b3e82", "m15": "372480e9-03a2-5a6d-a764-7355da3e347a", "m16": "325b3cad-6461-5f46-9c95-a2f8f097a56b", "m17": "d14aed55-6a76-51b9-909e-dda7f796c718", "m18": "a91fbfbe-ec8b-5460-855a-796564c04891", "m19": "6ac168d5-4419-5288-b78e-b1327135418b", "m20": "89b251fd-54cb-59a3-a07a-7cb8bcb2c881", "m21": "722edb59-db6e-5428-9515-220d4459ed55", "m22": "110e8a7d-7f58-5828-a0be-013aa5c8bdf4", "m23": "5b54aada-20ff-594c-ac5d-3b887b1564dc", "m24": "cb3d3623-26f0-5018-a7af-c172513cc2c6", "m25": "37801316-7be6-5347-8b69-9fde770d0fcf", "m26": "3cce8456-b3ce-5708-b0fb-9e1763386b97", "m27": "1349a364-71d8-549a-bd84-0eded539f2b8", "a1": "e0c98881-289a-5a24-a6b4-b48b7bfa5cf2", "a2": "2a448a66-a3e6-523c-b951-2d1c94560b06", "a3": "1b46b5f2-dda4-54cd-a906-b8cb33c1765f", "a4": "0191d98e-73fc-5804-a5e8-6af7c2174c43", "a5": "a0b1969e-89ff-57eb-b558-43b1210fea01", "a6": "1635fb24-1e91-526b-a66f-14f31fb47e79", "a7": "4438ab67-35fe-5aec-a274-aee76ea23d47"};
var S={orders:[],menu:[],addons:[],days:{},lastBackup:null,lastPay:'cash',
  workDate:todayStr(),screen:'record',cat:'coffee',sheet:false,backfill:false,lastDel:null,pendingImport:null,saveErr:false,
  rep:{mode:'month',key:'',detail:false}};
var F=null, MAP={}, AMAP={};
S.mergeMode=false;S.mergeSel={};S.mergeDate='';S.lastMerge=null;   // "รวมบิล" on the day's page: mergeSel = chosen bill ids

function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function buildDemo(){
  var menu=MENU0.map(function(r,i){return {id:LEGACY['m'+(i+1)],cat:r[0],name:r[1],hot:r[2],ice:r[3],rec:!!r[4],active:true,cost:r[5]}});
  var addons=ADDONS0.map(function(a){return Object.assign({},a,{id:LEGACY[a.id]})});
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
var BAKERY0=[{id:'12926dcd-d3cd-5ef5-97e2-f3691a020843',name:'Brownie'},{id:'923061e0-bd72-57ce-9296-c3efaa33353b',name:'Soft Cookie'}];
function bakeryItems(){return BAKERY0.map(function(b){return {id:b.id,cat:'bakery',name:b.name,hot:null,ice:null,rec:false,active:true,cost:null}})}
function defaultMenu(){return MENU0.map(function(r,i){return {id:LEGACY['m'+(i+1)],cat:r[0],name:r[1],hot:r[2],ice:r[3],rec:!!r[4],active:true,cost:null,ds:/^(Espresso|Americano|Latte|Pure Matcha|Matcha Latte)$/.test(r[1])?'none':null}}).concat(bakeryItems())}
function ensureBakery(){
  if(S.bakeryDone)return;
  var have={};S.menu.forEach(function(m){have[m.id]=1});var add=bakeryItems().filter(function(b){return !have[b.id]});
  S.bakeryDone=true;if(add.length){S.menu=S.menu.concat(add);refreshMaps();add.forEach(function(b){cfgChanged('menu',b.id)})}else persist()}
function defaultAddons(){return ADDONS0.map(function(a){var c=Object.assign({},a,{id:LEGACY[a.id]});c.cost=null;return c})}
function hash4(str){var h1=1779033703,h2=3144134277,h3=1013904242,h4=2773480762;
  for(var i=0,k;i<str.length;i++){k=str.charCodeAt(i);h1=h2^Math.imul(h1^k,597399067);h2=h3^Math.imul(h2^k,2869860233);h3=h4^Math.imul(h3^k,951274213);h4=h1^Math.imul(h4^k,2716044179)}
  h1=Math.imul(h3^(h1>>>18),597399067);h2=Math.imul(h4^(h2>>>22),2869860233);h3=Math.imul(h1^(h3>>>17),951274213);h4=Math.imul(h2^(h4>>>19),2716044179);
  return [(h1^h2^h3^h4)>>>0,(h2^h1)>>>0,(h3^h1)>>>0,(h4^h1)>>>0]}
function hashUuid(str){var w=hash4(str),h=w.map(function(x){return ('00000000'+x.toString(16)).slice(-8)}).join('');
  return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-a'+h.slice(17,20)+'-'+h.slice(20,32)}
function uuid(){if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();
  var b=new Uint8Array(16);crypto.getRandomValues(b);b[6]=b[6]&15|64;b[8]=b[8]&63|128;
  var h=Array.prototype.map.call(b,function(x){return ('0'+x.toString(16)).slice(-2)}).join('');
  return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)}
function ordCmp(a,b){return (a.ts||0)-(b.ts||0)||(a.id<b.id?-1:a.id>b.id?1:0)}
/* รหัสรุ่นเก่า (เลขรัน, m1, a1) -> UUID แบบคงที่ เพื่อรองรับข้อมูลและไฟล์สำรองเก่า */
function migrateIds(d){var ch=false;
  (d.menu||[]).forEach(function(m){if(LEGACY[m.id]){m.id=LEGACY[m.id];ch=true}});
  (d.addons||[]).forEach(function(a){if(LEGACY[a.id]){a.id=LEGACY[a.id];ch=true}});
  (d.orders||[]).forEach(function(o,i){
    if(LEGACY[o.item]){o.item=LEGACY[o.item];ch=true}
    o.addons=o.addons.map(function(a){if(LEGACY[a]){ch=true;return LEGACY[a]}return a});
    if(typeof o.bill==='number'){o.bill=hashUuid('legacy-bill:'+o.bill);ch=true}
    if(typeof o.id==='number'){o.ts=o.ts||(Date.parse(o.date+'T00:00:00')+o.id);o.id=hashUuid('legacy-order:'+o.id+':'+o.date+':'+o.item);ch=true}
    if(o.bill==null)o.bill=o.id;
    if(o.ts==null){o.ts=Date.parse(o.date+'T00:00:00')+i;ch=true}
  });
  return ch}
function normalizeState(d){
  var m=d.meta||d;
  var orders=(d.orders||[]).map(function(o){o.addons=o.addons||[];o.pay=o.pay||'cash';o.disc=o.disc||0;o.qty=o.qty||1;o.bill=o.bill==null?o.id:o.bill;if(o.cost===undefined)o.cost=null;return o});
  var out={orders:orders,menu:d.menu&&d.menu.length?d.menu:defaultMenu(),addons:d.addons&&d.addons.length?d.addons:defaultAddons(),
    days:d.days||{},holidays:d.holidays||HOL0,lastBackup:m.lastBackup||null,lastPay:m.lastPay||'cash',bakeryDone:!!m.bakery};
  out.migrated=migrateIds(out);
  return out;
}
function applyState(d){
  d=normalizeState(d);
  S.orders=d.orders;S.menu=d.menu;S.addons=d.addons;S.days=d.days;S.lastBackup=d.lastBackup;S.lastPay=d.lastPay;S.bakeryDone=d.bakeryDone;S.migrated=d.migrated;
  HOL=Object.assign({},d.holidays);refreshMaps();
}
function refreshMaps(){MAP={};S.menu.forEach(function(m){MAP[m.id]=m});AMAP={};S.addons.forEach(function(a){AMAP[a.id]=a})}
function kvSnapshot(){return {menu:S.menu,addons:S.addons,avatars:S.avatars,days:S.days,holidays:HOL,meta:{lastBackup:S.lastBackup,lastPay:S.lastPay,bakery:!!S.bakeryDone},sync:persistSync(),outbox:S.outbox}}
function snapshot(){var k=kvSnapshot();return {app:'hampresso',version:4,exportedAt:new Date().toISOString(),orders:S.orders,menu:k.menu,addons:k.addons,days:k.days,holidays:k.holidays,meta:k.meta}}
function persist(){var k=kvSnapshot();DB.write(function(os,kv){Object.keys(k).forEach(function(key){kv.put(k[key],key)})})}
function hasDemo(){return S.orders.some(function(o){return o.demo})}
function loadDemo(){
  if(S.orders.length){toast('ต้องไม่มีรายการจริงอยู่ จึงจะโหลดข้อมูลตัวอย่างได้');return false}
  var d=buildDemo();migrateIds(d);
  S.orders=d.orders;S.days=Object.assign({},S.days,d.days);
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
  if(r.mode==='day'&&!/^\d{4}-\d{2}-\d{2}$/.test(r.key||''))r.key=o.days[o.days.length-1]||'';   // any calendar date is allowed (a day with no sales just shows empty)
  if(r.mode==='week')r.key=/^\d{4}-\d{2}-\d{2}$/.test(r.key||'')?weekKey(r.key):(o.weeks[o.weeks.length-1]||'');   // any date -> its Monday
  if(r.mode==='month'&&!/^\d{4}-\d{2}$/.test(r.key||''))r.key=o.months[o.months.length-1]||''}
