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
var SWEET={none:'ไม่หวาน',verylow:'หวานน้อยมาก',less:'หวานน้อย',normal:'หวานปกติ',more:'หวานมาก'};
var CATS={coffee:'Coffee',tea:'Tea',non:'Non-Coffee',bakery:'Bakery'};
var CATLIST=['coffee','tea','non','bakery'];
function isBk(m){return !!m&&m.cat==='bakery'}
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
 repeat:'<path d="M17 2l3 3-3 3M4 11V9a4 4 0 014-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 01-4 4H4"/>',
 moon:'<path d="M20 14.500A8 8 0 019.500 4a8 8 0 1010.500 10.500z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M19.100 4.900l-1.400 1.400M6.300 17.700l-1.400 1.400"/>'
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
