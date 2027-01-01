/* Cache only public static site files; never cache or intercept shared kitchen APIs. */
'use strict';
const APP_CACHE='shijian-public-app-v1', PHOTO_CACHE='shijian-photo-packs-v3';
const ROOT=new URL(self.registration.scope);
const APP_FILES=new Set(['','index.html','atlas.css','atlas.js','shared-kitchen.js','kitchen-enhancements.js','recipe-names-en.js','recipe-steps-en.js','recipe-english-reviewed.js','recipe-english-render.js','room-wishes.js','offline-cache.js','assets/photo-loader.js']);
const PACK_SIZES=[414154,410378,405854,407288,410802,414546,418240,24110,469863,469865,469866,469865,469867,404614,413170,407256,391320,402640,402914,401586,395444,414890,402550,417068,407912,412218,416876,261370,311892,400886,289218,306960,378210,367468,313094,413378,320718,327662,371544,265576,316080,294550,254518,376914,374854,385302,404980,84372,402500,402512,395066,404118,377022,409760,399412,411922,398054,364224,400550,369882,419142,416230,387862,413038,407390,405888,405544,414320,401490,200992,1029048,1030308,1040156,1036712,1047336,1029170,1014996,1039340,1046434,48540,1047772,509948,1026450,1036864,1049644,1048578,1045764,1046984,1016120,1039288,1046676,1030068,1042286,381224];
const packId=p=>{const m=/^assets\/p(\d{2})\.bin$/.exec(p);return m&&Number(m[1])<PACK_SIZES.length?Number(m[1]):-1};
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function photo(request,id){
  const cache=await caches.open(PHOTO_CACHE), hit=await cache.match(request);
  if(hit)return hit;
  const response=await fetch(request);
  if(response.ok && response.type!=='opaque'){
    const copy=response.clone();
    try{if((await copy.arrayBuffer()).byteLength===PACK_SIZES[id])await cache.put(request,response.clone())}catch(_){}
  }
  return response;
}
async function staticFile(request){
  const cache=await caches.open(APP_CACHE);
  if(new URL(request.url).search){const hit=await cache.match(request);if(hit)return hit;}
  try{const response=await fetch(request);if(response.ok&&response.type!=='opaque'){try{await cache.put(request,response.clone())}catch(_){}}return response;}
  catch(error){const hit=await cache.match(request);if(hit)return hit;throw error;}
}
async function navigation(request){
  const cache=await caches.open(APP_CACHE);
  const fallback=()=>cache.match(ROOT.href);
  const fetchPage=(async()=>{const r=await fetch(request);if(!r.ok)return (await fallback())||r;try{await cache.put(ROOT.href,r.clone())}catch(_){}return r;})();
  try{return await Promise.race([fetchPage,new Promise((resolve,reject)=>setTimeout(async()=>{const hit=await fallback();if(hit)resolve(hit);else fetchPage.then(resolve,reject)},2000))]);}catch(e){const hit=await fallback();if(hit)return hit;throw e;}
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET'||req.headers.has('range'))return;
  const u=new URL(req.url);
  if(u.origin!==ROOT.origin||!u.pathname.startsWith(ROOT.pathname))return;
  const path=u.pathname.slice(ROOT.pathname.length),id=packId(path);
  if(id>=0&&!u.search)e.respondWith(photo(req,id));
  else if((path===''||path==='index.html')&&req.mode==='navigate')e.respondWith(navigation(req));
  else if(APP_FILES.has(path)&&path!==''&&path!=='index.html')e.respondWith(staticFile(req));
});
