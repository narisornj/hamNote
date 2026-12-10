function showUpdate(reg){
  if(document.getElementById('updatebar')||!reg.waiting)return;
  var b=document.createElement('div');b.id='updatebar';b.setAttribute('role','status');
  b.innerHTML='<svg class="mascot sm" aria-hidden="true"><use href="#bun"/></svg><span>มีเวอร์ชันใหม่ของแอป</span><button class="tbtn" type="button">อัปเดต</button><button class="tbtn ghost" type="button" aria-label="ปิด">ภายหลัง</button>';
  var bs=b.querySelectorAll('button');
  bs[0].onclick=function(){bs[0].disabled=true;bs[0].textContent='กำลังอัปเดต…';reg.waiting.postMessage('SKIP_WAITING')};
  bs[1].onclick=function(){b.remove()};
  document.body.appendChild(b);
}
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
  var swReload=false;
  navigator.serviceWorker.addEventListener('controllerchange',function(){if(swReload)return;swReload=true;location.reload()});
  window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').then(function(reg){
    var had=!!navigator.serviceWorker.controller;
    if(reg.waiting&&had)showUpdate(reg);
    reg.addEventListener('updatefound',function(){var w=reg.installing;if(!w)return;
      w.addEventListener('statechange',function(){if(w.state==='installed'&&navigator.serviceWorker.controller)showUpdate(reg)})});
    // look for a new version whenever the app comes back to the foreground, and hourly
    document.addEventListener('visibilitychange',function(){if(!document.hidden)reg.update().catch(function(){})});
    setInterval(function(){reg.update().catch(function(){})},3600000);
  }).catch(function(){})})}
