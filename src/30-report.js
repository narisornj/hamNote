/* ---------- aggregation ---------- */
function agg(list){
  var A={rev:0,cost:0,revC:0,costLines:0,pieces:0,itemRevC:{},itemCupsC:{},cups:0,lines:list.length,item:{},profit:{},cat:{},temp:{hot:0,ice:0},sweet:{},addon:{},addonRev:0,cust:{},hour:{},day:{},month:{},dayP:{},monthP:{},kind:{},
    pay:{cash:0,transfer:0},disc:0,discN:0,bills:{}};
  list.forEach(function(o){
    var m=MAP[o.item];var cat=m?m.cat:'coffee';
    var bk=cat==='bakery';A.rev+=o.price;if(bk)A.pieces+=o.qty;else A.cups+=o.qty;if(o.cost!=null){A.cost+=o.cost;A.revC+=o.price;A.costLines++;A.profit[o.item]=(A.profit[o.item]||0)+(o.price-o.cost);A.itemRevC[o.item]=(A.itemRevC[o.item]||0)+o.price;A.itemCupsC[o.item]=(A.itemCupsC[o.item]||0)+o.qty}
    A.item[o.item]=(A.item[o.item]||0)+o.qty;
    A.cat[cat]=(A.cat[cat]||0)+o.qty;
    if(!bk){A.temp[o.temp]+=o.qty;A.sweet[o.sweet]=(A.sweet[o.sweet]||0)+o.qty}
    o.addons.forEach(function(a){A.addon[a]=(A.addon[a]||0)+o.qty;if(AMAP[a])A.addonRev+=AMAP[a].price*o.qty});
    if(o.cust){var c=A.cust[o.cust]||(A.cust[o.cust]={cups:0,rev:0,days:{},last:''});c.cups+=o.qty;c.rev+=o.price;c.days[o.date]=1;if(o.date>c.last)c.last=o.date}
    if(o.time){var h=+o.time.slice(0,2);A.hour[h]=(A.hour[h]||0)+o.qty}
    A.day[o.date]=(A.day[o.date]||0)+o.price;
    var mk=o.date.slice(0,7);A.month[mk]=(A.month[mk]||0)+o.price;
    if(o.cost!=null){A.dayP[o.date]=(A.dayP[o.date]||0)+o.price-o.cost;A.monthP[mk]=(A.monthP[mk]||0)+o.price-o.cost}
    A.pay[o.pay||'cash']+=o.price;
    if(o.disc){A.disc+=o.disc;A.discN++}
    var bk=o.date+'|'+o.bill;var b=A.bills[bk]||(A.bills[bk]={cups:0,rev:0,items:{}});b.cups+=o.qty;b.rev+=o.price;b.items[o.item]=1;
  });
  Object.keys(A.day).forEach(function(d){var k=dayKind(d).k;var e=A.kind[k]||(A.kind[k]={rev:0,n:0});e.rev+=A.day[d];e.n++});
  return A;
}
// weeks run Monday-Sunday; a week is identified by its Monday (yyyy-mm-dd)
function weekKey(d){var x=pd(d);x.setDate(x.getDate()-((x.getDay()+6)%7));return ds(x)}
function weekLabel(k){var e=pd(k);e.setDate(e.getDate()+6);return fmtShort(k)+' – '+fmtShort(ds(e))+' '+(e.getFullYear()+543)}
function repList(){var r=S.rep;
  if(r.mode==='day')return S.orders.filter(function(o){return o.date===r.key});
  if(r.mode==='week')return S.orders.filter(function(o){return weekKey(o.date)===r.key});
  if(r.mode==='month')return S.orders.filter(function(o){return o.date.slice(0,7)===r.key});
  return S.orders}
function repOptions(){var a=agg(S.orders),days=Object.keys(a.day).sort(),w={};days.forEach(function(d){w[weekKey(d)]=1});
  return {days:days,weeks:Object.keys(w).sort(),months:Object.keys(a.month).sort()}}
function repPrevList(){var r=S.rep,o=repOptions();
  if(r.mode==='day'){var pd1=o.days.filter(function(d){return d<r.key}).pop();return pd1?S.orders.filter(function(x){return x.date===pd1}):null}
  if(r.mode==='week'){var pw=o.weeks.filter(function(d){return d<r.key}).pop();return pw?S.orders.filter(function(x){return weekKey(x.date)===pw}):null}
  if(r.mode==='month'){var pm=o.months.filter(function(d){return d<r.key}).pop();return pm?S.orders.filter(function(x){return x.date.slice(0,7)===pm}):null}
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

function repLabel(){var r=S.rep;return r.mode==='day'?fmtDate(r.key):r.mode==='week'?weekLabel(r.key):r.mode==='month'?monthLabel(r.key):'ทั้งหมด'}
// plain-text summary of the report on screen, for pasting into LINE
function repSummaryText(A,PA){
  var L=['Hampresso '+repLabel(),'ยอดขาย '+baht(A.rev)+' · '+A.cups+' แก้ว'+(A.pieces?' · ขนม '+A.pieces+' ชิ้น':'')+' · '+Object.keys(A.bills).length+' บิล'];
  if(A.costLines){var pr=A.revC-A.cost;L.push('กำไรขั้นต้น '+baht(pr)+' ('+Math.round(pr/A.revC*100)+'%)')}
  if(PA&&PA.rev){var p=Math.round((A.rev-PA.rev)/PA.rev*100);L.push('เทียบช่วงก่อน '+(p>=0?'+':'')+p+'%')}
  L.push('โอน '+baht(A.pay.transfer)+' · เงินสด '+baht(A.pay.cash));
  var top=S.menu.map(function(m){return {n:m.name,v:A.item[m.id]||0}}).filter(function(x){return x.v>0}).sort(function(a,b){return b.v-a.v}).slice(0,5);
  if(top.length){L.push('ขายดี:');top.forEach(function(x,i){L.push((i+1)+'. '+x.n+' '+x.v)})}
  return L.join('\n')}
