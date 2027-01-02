/* Explicit, resumable offline download. Public data only. */
(()=>{
'use strict';
const current=document.currentScript, root=new URL('./',current.src), appCache='shijian-public-app-v1', photoCache='shijian-photo-packs-v3';
const packSizes=[414154,410378,405854,407288,410802,414546,418240,24110,469863,469865,469866,469865,469867,404614,413170,407256,391320,402640,402914,401586,395444,414890,402550,417068,407912,412218,416876,261370,311892,400886,289218,306960,378210,367468,313094,413378,320718,327662,371544,265576,316080,294550,254518,376914,374854,385302,404980,84372,402500,402512,395066,404118,377022,409760,399412,411922,398054,364224,400550,369882,419142,416230,387862,413038,407390,405888,405544,414320,401490,200992,1029048,1030308,1040156,1036712,1047336,1029170,1014996,1039340,1046434,48540,1047772,509948,1026450,1036864,1049644,1048578,1045764,1046984,1016120,1039288,1046676,1030068,1042286,381224];
const bbqSizes={"bbq-photos/audit-chicken_probe.webp":45200,"bbq-photos/audit-corn_husk.webp":44472,"bbq-photos/audit-eggplant_brush.webp":83906,"bbq-photos/audit-eggplant_grill.webp":63694,"bbq-photos/audit-eggplant_score.webp":61532,"bbq-photos/audit-flare_up.webp":21840,"bbq-photos/audit-galbi_grill.webp":92834,"bbq-photos/audit-gizzard_baste.webp":42592,"bbq-photos/audit-grate_clean.webp":69832,"bbq-photos/audit-lid_close.webp":20902,"bbq-photos/audit-lobster_brush.webp":53958,"bbq-photos/audit-mushroom_grill3.webp":115184,"bbq-photos/audit-mushroom_grill4.webp":50598,"bbq-photos/audit-onion_griddle.webp":42342,"bbq-photos/audit-oyster_grill.webp":53934,"bbq-photos/audit-pork_belly_turn.webp":73132,"bbq-photos/audit-salmon_lift.webp":92954,"bbq-photos/audit-scallop_grill.webp":71112,"bbq-photos/audit-steak_turn.webp":65942,"bbq-photos/audit-veg_grill.webp":56688,"bbq-photos/audit-wing_grill.webp":88238,"bbq-photos/audit-yakitori_grill.webp":61988,"bbq-photos/beef.webp":45596,"bbq-photos/beef_finish.webp":62220,"bbq-photos/chive_raw.webp":110812,"bbq-photos/chives_2.webp":23228,"bbq-photos/chives_5.webp":18668,"bbq-photos/chives_skewers.webp":78800,"bbq-photos/corn.webp":37418,"bbq-photos/corn2.webp":45260,"bbq-photos/corn_brush.webp":52256,"bbq-photos/heat_zone.webp":49314,"bbq-photos/lamb.webp":41396,"bbq-photos/lamb2.webp":77942,"bbq-photos/lotus2_2.webp":5996,"bbq-photos/lotus_finish.webp":52954,"bbq-photos/potatoes.webp":71156,"bbq-photos/prawn_grill.webp":93744,"bbq-photos/prawns2.webp":59896,"bbq-photos/sausage2.webp":32302,"bbq-photos/sausage_grill.webp":57486,"bbq-photos/sausage_probe.webp":32656,"bbq-photos/shiitake_finish.webp":48964,"bbq-photos/shiitake_grill.webp":89830,"bbq-photos/skewer_grill.webp":31864,"bbq-photos/squid.webp":43578,"bbq-photos/squid_score.webp":23096,"bbq-photos/squidgrill.webp":39714,"bbq-photos/tofu.webp":49808};
const sizes=[...packSizes,...Object.values(bbqSizes)], bytes=sizes.reduce((a,b)=>a+b,0), urls=[...packSizes.map((_,i)=>new URL('assets/p'+String(i).padStart(2,'0')+'.bin',root).href),...Object.keys(bbqSizes).map(p=>new URL(p,root).href)];
const en=()=>{try{return JSON.parse(localStorage.getItem('shijian.language.v1'))==='en'}catch(_){return false}};
const t=(zh,english)=>en()?english:zh;
let registration=null, support='caches' in window && window.isSecureContext, swSupport='serviceWorker' in navigator, running=false, n=0, totalBytes=0, ready=false, message='', error=false;
const appURLs=()=>[root.href,...[...document.querySelectorAll('script[src],link[rel="stylesheet"][href]')].map(el=>el.src||el.href).filter(raw=>{const u=new URL(raw);return u.origin===root.origin&&u.pathname.startsWith(root.pathname)})];
if(support&&swSupport){navigator.serviceWorker.getRegistration(root.href).then(existing=>{if(existing){registration=existing;refresh()}return navigator.serviceWorker.register(new URL('offline-sw.js',root).href,{scope:root.href,updateViaCache:'none'})}).then(async r=>{registration=r;await refresh();try{await navigator.serviceWorker.ready;await refresh()}catch(_){}}).catch(()=>{swSupport=false;refresh()})}else if(support){refresh()}
function panel(){
  try{if(typeof view==='undefined'||view!==2)return;}catch(_){return;}
  const main=document.querySelector('main');if(!main||main.querySelector('#offline-public-panel'))return;
  const sec=document.createElement('section');sec.id='offline-public-panel';sec.className='rwPanel';sec.style.cssText='margin:16px 0;padding:17px;border:1px solid #d8dfd3;border-radius:16px;background:#f7f9f4';
  sec.innerHTML='<h3 id="offline-title"></h3><p id="offline-detail" style="margin:8px 0;font-size:14px"></p><button class="primary" id="offline-start" type="button"></button><progress id="offline-progress" aria-label="Download progress" style="display:block;width:100%;height:9px;margin:12px 0 6px;accent-color:#305943"></progress><p role="status" id="offline-status" style="font-size:13px;margin:0"></p>';
  const language=main.querySelector('.rwLanguage');if(language)language.insertAdjacentElement('afterend',sec);else main.prepend(sec);
  sec.querySelector('button').addEventListener('click',download);paint();
}
function paint(){
 const sec=document.getElementById('offline-public-panel');if(!sec)return;
 sec.querySelector('#offline-title').textContent=t('离线下载 · 加速图片','Offline download · faster photos');
 sec.querySelector('#offline-detail').textContent=t('一次下载整套菜谱与现有图片（图片约52 MB，建议 Wi-Fi）。之后优先读取本机缓存；多人同步仍需要联网。','Download the recipes and existing photos once (about 52 MB of photos; Wi-Fi recommended). Photos then load from this device; shared kitchen sync still requires internet.');
 const b=sec.querySelector('button');b.disabled=running||!support;b.textContent=running?t('正在下载…','Downloading…'):ready?t('检查更新','Check for updates'):n?t('继续下载','Resume download'):t('下载完整离线资料','Download for offline use');
 const p=sec.querySelector('progress');p.max=bytes;p.value=totalBytes;
 const info=sec.querySelector('#offline-status');info.style.color=error?'#a33c29':'#315643';
 info.textContent=!support?t('当前浏览器不支持离线缓存，请使用 Safari、Chrome 或 Edge 的正常浏览窗口。','Offline storage is unavailable here. Use a normal Safari, Chrome or Edge window.'):message||(ready?(registration?.active?t('已下载完整资料；浏览器可能在存储不足时清理缓存。','Ready for offline use. The browser may clear cached files if storage runs low.'):t('图片已缓存；当前浏览器需要联网打开网页。','Photos cached; this browser still needs internet to open the site.')):t('已缓存 '+n+'/'+sizes.length+' 个图片包／文件','Cached '+n+'/'+sizes.length+' photo packs/files'));
}
async function refresh(){
 try{const photo=await caches.open(photoCache), app=await caches.open(appCache);
 const hits=await Promise.all(urls.map(u=>photo.match(u)));n=hits.filter(Boolean).length;totalBytes=hits.reduce((sum,h,i)=>sum+(h?sizes[i]:0),0);
 const appHits=await Promise.all(appURLs().map(u=>app.match(u)));ready=n===sizes.length&&appHits.every(Boolean)&&((await appHits[0].text()).includes(current.getAttribute('src').split('/').pop()));
 }catch(_){error=true;message=t('无法读取本机缓存。','Could not read local storage.')}paint();
}
async function download(){
 if(running||!support)return;running=true;ready=false;error=false;message=t('准备离线资料…','Preparing offline files…');paint();
 try{
   if(swSupport&&registration){try{await registration.update()}catch(_){}}
   if(swSupport&&!registration?.active){await Promise.race([navigator.serviceWorker.ready,new Promise(resolve=>setTimeout(resolve,2500))]);}
   if(navigator.storage?.persist)try{await navigator.storage.persist()}catch(_){}
   const photo=await caches.open(photoCache),app=await caches.open(appCache);
   for(const u of appURLs()){
     const r=await fetch(u,{cache:'reload'});if(!r.ok||r.type==='opaque')throw Error('app '+r.status);await app.put(u,r);
   }
   await refresh();message='';paint();
   let next=0,fail=0;
   async function worker(){while(next<urls.length){const i=next++,u=urls[i];try{
     const cached=await photo.match(u);if(cached){if((await cached.blob()).size===sizes[i])continue;await photo.delete(u);}
     const r=await fetch(u,{cache:'force-cache'});if(!r.ok||r.type==='opaque')throw Error('pack '+r.status);
     const a=await r.clone().arrayBuffer();if(a.byteLength!==sizes[i])throw Error('pack size mismatch');
     await photo.put(u,r);n++;totalBytes+=sizes[i];paint();
   }catch(_){fail++;}}}
   await Promise.all(Array.from({length:4},worker));
   await refresh();
   if(ready){message=registration?.active?t('下载完成。离线时仍可选菜、智能换菜和查看菜谱与原有图片。','Download complete. You can choose and swap dishes and view recipes and existing photos offline.'):t('图片已缓存，打开网页仍需联网（当前浏览器无法启用完整离线）。','Photos cached. This browser still needs internet to open the website.');}
   else{error=true;message=t('还有 '+(sizes.length-n)+' 个图片包／文件或应用文件未完成，请恢复联网后点击继续下载。','Some files are still missing. Reconnect and select Resume download.');}
 }catch(_){error=true;message=t('下载暂未完成，请检查网络和设备存储，再点击继续下载。','Download incomplete. Check your connection and device storage, then resume.');}
 finally{running=false;paint()}
}
if(typeof render==='function'){const original=render;render=function(...args){const result=original.apply(this,args);panel();return result}}
panel();
window.addEventListener('online',()=>{if(support&&!running)refresh()});
})();
