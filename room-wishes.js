// Roommates' wishlists are separate from your personal preferences and kitchen.
(()=>{
'use strict';
const endpoint=location.hostname.endsWith('github.io')?'https://shijian-kitchen-atlas-26.grassy-lamb-0152.chatgpt.site/api/room-wishes':'/api/room-wishes';
const prefix='shijian.room-wishes.v1',langKey='shijian.language.v1';
const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const put=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
const valid=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let lang=get(langKey,'zh'),room=get(prefix,null),members=[],mine='',online=false,working=false,error='',name='',chosen=new Set(),search='',limit=48,memberPicks=new Set(),context=null,partyPicks=[];
let modalMode='',inviteToken=null;
if(!valid(room?.token)||!valid(room?.memberKey)) room=null;
if(room)members=Array.isArray(room.members)?room.members:[];
const t=(zh,en)=>lang==='en'?en:zh;
for(const [d,en] of Object.entries(window.rwEnglishNames||{}))english[d]=en;
const dishName=d=>t(names[d]||'未知菜品',window.rwEnglishNames?.[d]||english[d]||names[d]||'Unknown dish');
const title=()=>t('室友许愿单','Roommate wishlists');
const availableIds=()=>libraryIds67().filter(d=>recipes[d]&&names[d]&&!isCustom(d));
const hasId=d=>recipes[d]&&typeof names[d]==='string'&&!isCustom(d);
function message(e){return e?.message==='not_found'?t('邀请已失效或不存在。','Invitation not found.'):t('暂时无法联网同步，请重试。','Could not sync. Please try again.')}
async function request(action,extra={},target=room){
 if(!target)throw new Error('no_room');
 const resp=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token:target.token,memberKey:target.memberKey,...extra}),cache:'no-store'});
 const data=await resp.json();if(!resp.ok)throw new Error(data.error||'unavailable');
 return data;
}
function take(data){
 members=data.members||[];mine=data.mine;online=true;error='';
 if(room){room.members=members;room.mine=mine;put(prefix,room)}
}
if(room)mine=room.mine||'';
async function refresh(){if(!room||working)return;try{take(await request('read'))}catch(e){online=false;error=message(e)}}
function invite(){
 let url=new URL(location.href);
 url.hash='wish='+room.token;url.search='?v=room1';return url.href;
}
function beginEdit(){const m=members.find(x=>x.id===mine);name=m?.name||'';chosen=new Set((m?.dishes||[]).filter(hasId));search='';limit=48}
function saveFrame(){return document.querySelector('#rwSearch')?.value??search}
function memberList(){
 return members.length?members.map(m=>'<details class="rwMember"><summary>'+safe(m.name)+' · '+m.dishes.length+' '+t('道','dishes')+(m.id===mine?' · '+t('我','Me'):'')+'</summary><div class="rwLikes">'+m.dishes.filter(hasId).map(d=>'<span>'+safe(dishName(d))+'</span>').join('')+'</div></details>').join(''):'<p>'+t('还没有成员提交许愿单。','No wishlists submitted yet.')+'</p>';
}
function cards(){
 const q=search.trim().toLowerCase();
 const ids=availableIds().filter(d=>!q||[names[d],dishName(d),window.rwEnglishNames?.[d],...ordered[d].map(i=>catalog[i].name+' '+(catalog[i].en||''))].join(' ').toLowerCase().includes(q));
 return {count:ids.length,html:ids.slice(0,limit).map(d=>'<button class="rwDish '+(chosen.has(d)?'on':'')+'" aria-pressed="'+chosen.has(d)+'" onclick="rwToggleDish('+d+',this)">'+photo(d)+'<b>'+safe(dishName(d))+'</b><span class="rwTick">'+(chosen.has(d)?'✓':'＋')+'</span></button>').join('')};
}
function renderRoom(){
 modalMode='room';const link=room?invite():'';
 if(!room){openBox(title(),'<section class="rwPanel"><p>'+t('建立室友许愿单，再把邀请链接发给大家。每个人填写自己的口味，不影响普通智能安排。','Create a roommate wishlist group and share the invite. Everyone records their own tastes; ordinary meal planning is unaffected.')+'</p><button class="primary" onclick="rwCreate()" '+(working?'disabled':'')+'>'+t('创建许愿单','Create group')+'</button><p>'+t('已有邀请？','Already have an invite?')+'</p><input id="rwInvite" placeholder="'+t('粘贴邀请链接','Paste invite link')+'"><button class="secondary" onclick="rwJoinInput()">'+t('加入','Join')+'</button><p role="status">'+safe(error)+'</p></section>',false);return}
 const list=cards();
 openBox(title(),'<section class="rwPanel"><div class="rwRow"><span class="rwSync">'+(online?t('已同步','Synced'):t('未连接 · 本地缓存','Offline · cached'))+'</span><button class="secondary" onclick="rwCopy()">'+t('复制邀请链接','Copy invitation')+'</button><button class="secondary" onclick="rwRefresh()">'+t('刷新','Refresh')+'</button></div><p>'+t('邀请链接只与室友分享；持有链接的人可查看成员昵称及喜欢的菜。','Share this invitation only with housemates. Anyone with the link can see members’ nicknames and favourite dishes.')+'</p><p role="status" id="rwMessage">'+safe(error)+'</p></section><details class="rwPanel" open><summary>'+t('成员口味','Members’ favourites')+' · '+members.length+'</summary>'+memberList()+'</details><section class="rwPanel"><h3>'+t('我的许愿单','My wishlist')+'</h3><label>'+t('昵称','Nickname')+' <input id="rwName" maxlength="30" value="'+safe(name)+'" oninput="rwName(this.value)" placeholder="'+t('例如：小王','e.g. Alex')+'"></label><p>'+t('点选爱吃的菜；未选不代表不喜欢。','Select dishes you enjoy. Unselected dishes are not treated as dislikes.')+'</p><input id="rwSearch" type="search" placeholder="'+t('搜索中英文菜名或食材','Search dishes or ingredients')+'" value="'+safe(search)+'" oninput="rwSearch(this.value)"><div class="rwMeta"><b id="rwCount">'+chosen.size+' '+t('道已选','selected')+'</b><button class="link" onclick="rwOnlySelected()">'+t('只看已选','Show selected')+'</button></div><div id="rwGrid" class="rwGrid">'+list.html+'</div><button id="rwMore" class="secondary wide" '+(list.count<=limit?'hidden':'')+' onclick="rwMore()">'+t('加载更多','Load more')+'</button><div class="rwFoot"><button class="primary" onclick="rwSave()" '+(working?'disabled':'')+'>'+t('保存我的许愿单','Save my wishlist')+'</button><button class="link" onclick="rwOther()">'+t('换一个人填写','Fill in as another person')+'</button></div></section><button class="link" onclick="rwLeave()">'+t('退出这个许愿单','Leave this group')+'</button>',false);
}
let selectedOnly=false;
function renderCards(){
 const el=document.querySelector('#rwGrid');if(!el)return;
 if(selectedOnly){el.innerHTML=[...chosen].filter(hasId).map(d=>'<button class="rwDish on" aria-pressed="true" onclick="rwToggleDish('+d+',this)">'+photo(d)+'<b>'+safe(dishName(d))+'</b><span class="rwTick">✓</span></button>').join('');document.querySelector('#rwMore').hidden=true;}
 else{const list=cards();el.innerHTML=list.html;document.querySelector('#rwMore').hidden=list.count<=limit}
 document.querySelector('#rwCount').textContent=chosen.size+' '+t('道已选','selected');
}
window.rwOpen=async()=>{selectedOnly=false;if(room){await refresh();beginEdit()}renderRoom()};
window.rwCreate=async()=>{if(working)return;working=true;renderRoom();let r={token:random(),memberKey:random()};try{let data=await request('create',{},r);room=r;take(data);beginEdit()}catch(e){error=message(e)}finally{working=false;renderRoom()}};
async function join(token){if(!valid(token)){error=t('邀请链接格式错误。','Invalid invite link.');renderRoom();return}if(working)return;working=true;let r=room?.token===token?room:{token,memberKey:random()};try{let data=await request('read',{},r);room=r;take(data);beginEdit()}catch(e){error=message(e)}finally{working=false;renderRoom()}}
window.rwJoinInput=()=>{let value=document.querySelector('#rwInvite')?.value||'';join(value.match(/(?:wish=)?([a-f0-9]{64})(?:$|[&#])/i)?.[1]?.toLowerCase())};
window.rwCopy=async()=>{try{await navigator.clipboard.writeText(invite());error=t('已复制。','Copied.')}catch{prompt(t('复制邀请链接','Copy invitation'),invite())}document.querySelector('#rwMessage').textContent=error};
window.rwRefresh=async()=>{search=saveFrame();await refresh();renderRoom()};
window.rwName=v=>{name=v};
window.rwSearch=v=>{search=v;selectedOnly=false;limit=48;renderCards()};
window.rwMore=()=>{limit+=48;renderCards()};
window.rwOnlySelected=()=>{selectedOnly=!selectedOnly;renderCards()};
window.rwToggleDish=(d,el)=>{if(chosen.has(d))chosen.delete(d);else chosen.add(d);el.classList.toggle('on',chosen.has(d));el.setAttribute('aria-pressed',String(chosen.has(d)));el.querySelector('.rwTick').textContent=chosen.has(d)?'✓':'＋';document.querySelector('#rwCount').textContent=chosen.size+' '+t('道已选','selected')};
window.rwSave=async()=>{if(working||!room)return;if(!name.trim()){document.querySelector('#rwMessage').textContent=t('请先填写昵称。','Enter your nickname first.');document.querySelector('#rwName').focus();return}working=true;try{take(await request('save',{name:name.trim(),dishes:[...chosen]}));error=t('已保存并同步。','Saved and synced.')}catch(e){error=message(e)}finally{working=false;renderRoom()}};
window.rwOther=()=>{if(!room)return;room.memberKey=random();room.mine='';mine='';put(prefix,room);beginEdit();renderRoom()};
window.rwLeave=()=>{if(!confirm(t('退出后本设备不再显示该组口味，其他人数据仍保留。','Leave this group on this device? Other members’ wishlists remain.')))return;room=null;members=[];mine='';partyPicks=[];put(prefix,null);renderRoom();render()};
function attendanceKey(i){return prefix+'.attend.'+room?.token+'.'+stamp+'.'+i}
const selfId='personal-preferences';
const isMember=id=>id===selfId||members.some(m=>m.id===id);
function attendance(i){return room?get(attendanceKey(i),[]).filter(isMember):[]}
function selected(kind,i){return kind==='party'?partyPicks.filter(isMember):attendance(i)}
const personNames=ids=>ids.map(id=>id===selfId?t('我','Me'):members.find(m=>m.id===id)?.name).filter(Boolean);
function votes(ids){const map=new Map();members.filter(m=>ids.includes(m.id)).forEach(m=>new Set(m.dishes).forEach(d=>{if(hasId(d))map.set(d,(map.get(d)||0)+1)}));return map}
function eligible(d,ids){
 if(!hasId(d)||pizzaDish(d))return false;
 const own=ids.includes(selfId)||ids.includes(mine);
 if(own&&(pref66(d)===3||hasCucumber(d)))return false;
 const tools=needs(d).filter(tool);
 if(tools.some(id=>state(id)===1))return false;
 if((recipes[d].fire||needsFry(d)||tools.includes(14))&&tools.some(id=>[14,17,18,19,20,21,22,36,37].includes(id)&&state(id)!==2))return false;
 return true;
}
function rank(ids,predicate,avoid=[]){
 const v=votes(ids);
 return [...v.keys()].filter(d=>eligible(d,ids)&&predicate(d)&&!avoid.includes(d)).sort((a,b)=>v.get(b)-v.get(a)||(ids.includes(selfId)||ids.includes(mine)?Number(pref66(b)===1)-Number(pref66(a)===1):0)||a-b);
}
function candidate(i,ids,avoid=[]){
 if(!ids.length)return null;
 const targets=i%3===0?d=>(onMorningShelf(d)||d===28)&&!part(byName.短粒米,d)&&![19,384,330,333].includes(d)&&!isPasta(d):d=>menuStages(d).some(s=>s===2||s===4)&&d!==335&&!(draft.prefs.light&&!lightFilter68(d));
 // Keep cooking constraints. No forced dish if the actual diners' wishes conflict with available tools or diet settings.
 return rank(ids,targets,avoid)[0]??null;
}
function chooseScreen(){
 modalMode='select';const {kind,i}=context;
 const meal=kind==='party'?t('临时一餐 · 聚餐','One-off meal / gathering'):t(slotTitle(i),['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][Math.floor(i/3)]+' '+['breakfast','lunch','dinner'][i%3]);
 const visibleMembers=members.some(m=>m.id===mine)?members:[{id:selfId,name:t('我（个人口味）','Me (personal preferences)'),dishes:[]},...members];
 const chips=visibleMembers.map(m=>'<button class="rwPerson '+(memberPicks.has(m.id)?'on':'')+'" aria-pressed="'+memberPicks.has(m.id)+'" onclick="rwToggleMember(\''+m.id+'\',this)">'+safe(m.name)+' <small>'+m.dishes.length+' '+t('道','dishes')+'</small></button>').join('');
 openBox(t('这餐谁来吃？','Who is eating?')+' · '+meal,'<div class="rwPanel"><p>'+t('只参考勾选成员的口味，其他成员不参与。未指定时，照常使用你的个人喜好。','Only the selected diners’ favourites affect this meal. With no diners selected, your normal personal preferences are used.')+'</p>'+(!room?'<button class="primary" onclick="rwOpen()">'+t('先建立或加入许愿单','Create or join a wishlist group')+'</button>':'<div class="rwPeople">'+chips+'</div>')+'<p id="rwPeopleCount">'+memberPicks.size+' '+t('位成员','diners')+'</p><div class="rwRow"><button class="primary" onclick="rwRecommend()">'+t('按所选成员推荐','Recommend for selected diners')+'</button><button class="secondary" onclick="rwClear()">'+t('不指定 · 按我的口味','No selection · my preferences')+'</button></div>'+(room?'<button class="link" onclick="rwOpen()">'+t('查看室友许愿单','View room wishlists')+'</button>':'')+'</div>',false);
}
window.rwSelectMeal=async(kind,i=0)=>{context={kind,i};if(room)await refresh();memberPicks=new Set(selected(kind,i));chooseScreen()};
window.rwToggleMember=(id,el)=>{if(memberPicks.has(id))memberPicks.delete(id);else memberPicks.add(id);el.classList.toggle('on',memberPicks.has(id));el.setAttribute('aria-pressed',String(memberPicks.has(id)));document.querySelector('#rwPeopleCount').textContent=memberPicks.size+' '+t('位成员','diners')};
function clearSelection(){if(context.kind==='party')partyPicks=[];else if(room)put(attendanceKey(context.i),[])}
window.rwClear=()=>{clearSelection();pop.close();render()};
window.rwRecommend=()=>{
 const {kind,i}=context,ids=[...memberPicks].filter(isMember);
 if(!ids.length){window.rwClear();return}
 if(kind==='week'){
  const previous=draft.cells[i],fav=candidate(i,ids),d=fav??basePick(i);
  if(d==null){alert(t('没有符合目前设置的推荐菜。','No eligible dish matches the current settings.'));return}
  if(!confirm(t('将按 '+ids.length+' 人重新搭配这一餐，其他餐次不变。','Replan this meal for '+ids.length+' diners? Other meals will not change.')))return;
  put(attendanceKey(i),ids);
  const meal=asMeal(i,ids.length,[d]);draft.cells[i]={...meal,locked:true,study:!!previous?.study};draft.edited=true;assemble(draft.cells[i],i);
  // A favourite vegetable can replace the matching side, not the main dish.
  const m=draft.cells[i],veg=rank(ids,d=>menuStages(d).includes(3),m.dishes)[0];
  if(veg!=null&&!m.dishes.some(x=>votes(ids).has(x)&&menuStages(x).includes(3))){let j=m.dishes.findIndex((x,j)=>j>0&&menuStages(x).includes(3));if(j>=0){let old=m.dishes[j],n=portions(m,old);m.dishes[j]=veg;delete m.portions[old];m.portions[veg]=n}}
  draft.message=fav!=null?t('已参考所选成员的口味推荐这一餐。','Meal recommended using selected diners’ favourites.'):t('所选成员的喜爱菜暂无合适主菜，沿用个人偏好搭配。','No eligible favourite main dish; normal personal preferences used.');
 }else{
  if(!confirm(t('按 '+ids.length+' 人重新推荐聚餐菜品？','Replan this gathering for '+ids.length+' diners?')))return;
  partyPicks=ids;
  arrange(ids.length,banquet.style,(banquet.recommendVariant||0));
  const used=new Set();let matches=0;
  for(const row of banquet.rows){const [stage,old]=row,cs=banquet.style===1?'中餐':banquet.style===2?'西餐':banquet.style===3?'日料':'全部';
   let d=rank(ids,d=>partyStages63(d,banquet.style).includes(stage)&&([0,5].includes(stage)||cs==='全部'||kitchenMatch(d,cs)),[...used])[0];
   if(d!=null){row[1]=d;matches++}used.add(row[1]);
  }
  if(banquet.style)banquet.rows=partySuggest70();else if(banquet.rows[0])banquet.rows[0][2]=ids.length;
  delete banquet.recommended70;delete banquet.portionPct71;banquet.manual=true;
  if(!matches)alert(t('没有符合当前餐型及厨具设置的许愿菜，使用普通搭配。','No favourites match the current meal style and equipment; regular recommendations used.'));
 }
 pop.close();render();
};
const basePick=pickDish;
pickDish=function(i,...args){const ids=attendance(i);return ids.length?(candidate(i,ids,args[1]||[])??basePick(i,...args)):basePick(i,...args)};
const baseAssemble=assemble;
assemble=function(m,i){if(draft?.cells?.[i]===m){const ids=attendance(i);if(ids.length)m.people=ids.length}return baseAssemble(m,i)};
const baseCell=renderCell;
renderCell=function(i){const ids=attendance(i),label=ids.length?personNames(ids).join('、'):t('选择用餐成员','Choose diners');return baseCell(i).replace(/<\/div>\s*$/,'<button class="rwDiners" onclick="rwSelectMeal(\'week\','+i+')">'+safe(label)+' ›</button></div>')};
const baseNav=freezeNav;
freezeNav=function(){return baseNav().replace(/<\/div>\s*$/,'<button class="rwNav" onclick="rwOpen()">'+title()+'</button></div>')};
const baseParty=party;
party=function(){const ids=selected('party',0);return '<div class="rwParty"><button class="secondary" onclick="rwSelectMeal(\'party\')">'+safe(ids.length?personNames(ids).join('、'):t('选择用餐成员','Choose diners'))+' ›</button></div>'+baseParty()};
const style=document.createElement('style');style.textContent='.rwPanel{border:1px solid #d7d8cb;border-radius:14px;padding:14px;margin:10px 0;background:#fffefa}.rwPanel input{border:1px solid #c9cbbf;border-radius:9px;padding:9px 10px;font:inherit;max-width:100%;color:#254b38;background:white}.rwPanel input[type=search]{width:100%}.rwRow,.rwMeta,.rwFoot,.rwPeople{display:flex;align-items:center;flex-wrap:wrap;gap:8px}.rwMeta{justify-content:space-between;margin:10px 0}.rwGrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.rwDish{position:relative;text-align:left;border:1px solid #d7d8cb;border-radius:11px;overflow:hidden;background:#fffefa;line-height:1.3;min-width:0}.rwDish img{aspect-ratio:1.5;object-fit:cover}.rwDish b{display:block;padding:8px;font-size:13px;overflow-wrap:anywhere}.rwDish.on,.rwPerson.on{border-color:#28503a;box-shadow:inset 0 0 0 2px #28503a;background:#e9f0e7}.rwTick{position:absolute;top:5px;right:5px;border-radius:30px;background:white;color:#214832;font-weight:bold;padding:4px 9px}.rwFoot{position:sticky;bottom:0;background:#fffefa;padding:10px 0;margin-top:6px;border-top:1px solid #ddd}.rwMember{margin:8px 0;padding:10px}.rwLikes{display:flex;flex-wrap:wrap;gap:5px}.rwLikes span{background:#edf0e7;border-radius:7px;padding:3px 7px;font-size:13px}.rwPerson,.rwDiners,.rwNav{padding:7px 11px;border-radius:9px;border:1px solid #bdc8b9;color:#28503c;background:#f0f3eb;font-size:13px;font-weight:600}.rwDiners{display:block;margin:5px 0 0;max-width:100%;text-wrap:wrap;text-align:left}.rwParty{margin:10px 0}.rwSync{color:#28503a;font-weight:bold}.rwLanguage{margin:16px 0}.rwLanguage .on{background:#284b38;color:white}.rwLanguage p{font-size:13px}.rwLanguage button{margin-right:8px}@media(max-width:600px){.rwGrid{grid-template-columns:repeat(2,minmax(0,1fr))}.rwPanel{padding:10px}.rwFoot .primary{white-space:normal}}';
document.head.append(style);
window.rwSetLanguage=v=>{lang=v;put(langKey,v);if(v==='zh')restoreHeader();document.documentElement.lang=v==='en'?'en':'zh-CN';document.title=v==='en'?'Shijian · Kitchen atlas':'食间 · 厨艺地图';if(pop.open)pop.close();render()};
function languagePanel(){return '<section class="rwPanel rwLanguage"><h3>'+t('显示语言','Display language')+'</h3><button class="secondary '+(lang==='zh'?'on':'')+'" onclick="rwSetLanguage(\'zh\')">简体中文</button><button class="secondary '+(lang==='en'?'on':'')+'" onclick="rwSetLanguage(\'en\')">English</button><p>'+t('英文版覆盖主要界面、菜谱、备料、食材与原理课程；部分旧版说明仍在逐项核对。','English covers the main interface, recipes, ingredients, preparation and core cooking lessons. Some legacy and dynamically generated instructions are still being reviewed. UK, Australian and US shopping terms are included where they differ.')+'</p></section>'}
const baseRender=render;
render=function(...a){const result=baseRender.apply(this,a);if(view===2&&!document.querySelector('.rwLanguage'))main.insertAdjacentHTML('afterbegin',languagePanel());return result};
const exact=new Map(Object.entries({'每周选菜':'Weekly meals','选菜':'Meals','菜谱库':'Recipe library','菜谱':'Recipes','原理课堂':'Cooking lessons','课堂':'Lessons','备料采购':'Shopping','采购':'Shopping','我的厨房':'My kitchen','厨房':'Kitchen','本周实操':'Cooking practice','实操':'Practice','设置':'Settings','智能周菜单':'Weekly meal plan','临时一餐 · 聚餐':'One-off meal / gathering','一起做饭':'Cook together','提前备菜':'Meal prep','我的冷冻库':'Freezer','我的口味':'My preferences','进阶名菜':'Advanced dishes','许愿单':'Wishlists','全部':'All','早餐':'Breakfast','午餐':'Lunch','晚餐':'Dinner','中餐':'Chinese','西餐':'Western','日料':'Japanese','韩餐':'Korean','东南亚':'Southeast Asian','海鲜':'Seafood','快餐小吃':'Fast food & snacks','饭粉面':'Rice & noodles','蔬菜':'Vegetables','饮料':'Drinks','烘焙':'Baking','甜点':'Desserts','配餐':'Sides','我的组合':'My combinations','已有':'Owned','缺少':'Missing','没有':'Not owned','待确认':'To check','看做法':'View recipe','看营养':'Nutrition','智能换':'Smart swap','智能换菜':'Smart swap','添加菜品':'Add dish','更多 ›':'More ›','加入这顿':'Add to meal','全麦':'Wholemeal','食间':'Shijian','厨艺地图':'Kitchen atlas','关闭':'Close','取消':'Cancel','保存':'Save','搜索':'Search','总计':'Total','看明细':'Details','每人营养':'Nutrition per person','能量':'Energy','蛋白质':'Protein','碳水':'Carbohydrate','脂肪':'Fat','膳食纤维':'Fibre','推荐采购':'Recommended shopping'}));
for(const d of Object.keys(window.rwEnglishNames||{})){if(names[d])exact.set(names[d],window.rwEnglishNames[d])}
const translated=new WeakMap();
const translatedAttrs=new WeakMap();
function restoreHeader(){const w=document.createTreeWalker(document.querySelector('header'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(translated.has(n)){n.nodeValue=translated.get(n);translated.delete(n)}}for(const el of document.querySelector('header').querySelectorAll('[aria-label],[title],[alt],[placeholder]')){const attrs=translatedAttrs.get(el);if(attrs){for(const [a,v] of Object.entries(attrs))el.setAttribute(a,v);translatedAttrs.delete(el)}}}
for(const [zh,en] of Object.entries(window.rwEnglishSteps?.exact||{}))exact.set(zh,en);
for(const [zh,en] of Object.entries(window.rwReviewedEnglish?.exact||{}))exact.set(zh,en);
// Keep catalogue keys, option values and stored room data in their original language.
for(const [i,c] of catalog.entries())if(c?.name&&tool(i)&&!exact.has(c.name))exact.set(c.name,moveEnglish(i));
// Accept typography variations of reviewed translations, not approximate wording.
const normEN=s=>String(s).replace(/　/g,' ').replace(/\s+/g,' ').replace(/\s*([。！？；])$/,'').replace(/[（]/g,'(').replace(/[）]/g,')').trim();
const normalizedEN=new Map(),ambiguousEN=new Set();
for(const [zh,en] of exact){const key=normEN(zh);if(normalizedEN.has(key)&&normalizedEN.get(key)!==en){ambiguousEN.add(key);normalizedEN.delete(key)}else if(!ambiguousEN.has(key))normalizedEN.set(key,en)}
function reviewedLookup(s){return window.rwReviewedRender?.uiLabel(s)||exact.get(s)||normalizedEN.get(normEN(s))}
function stepText(k,depth=0){
 if(depth>8||!k)return null;
 const review=window.rwReviewedRender;
 const direct=reviewedLookup(k);if(direct)return direct;
 // Original single-paragraph instructions may also appear in the meal schedule.
 // Join only fully reviewed action clauses, preserving their original order.
 if(k.length>12){
  // Prefer the longest complete reviewed sentences; only compose if all text is covered.
  const marks=[...k.matchAll(/[。！？；]\s*/g)].map(m=>m.index+m[0].length);
  if(marks.length>1||marks.some(x=>x<k.length)){
   const ends=[...new Set([...marks,k.length])].sort((a,b)=>b-a),memo=new Map();
   const joinFrom=i=>{if(i===k.length)return '';if(memo.has(i))return memo.get(i);for(const end of ends){if(end<=i)continue;const en=reviewedLookup(k.slice(i,end).trim());if(!en)continue;const tail=joinFrom(end);if(tail!==null){const val=en+(tail?' '+tail:'');memo.set(i,val);return val}}memo.set(i,null);return null};
   const result=joinFrom(0);if(result)return result;
  }
  if(typeof splitAction74==='function'){const clauses=splitAction74(k);if(clauses.length>1){const values=clauses.map(x=>reviewedLookup(x));if(values.every(Boolean))return values.join(' ')}}
 }
 const lookup=v=>!/[\u3400-\u9fff]/.test(v)?v:reviewedLookup(v)||review?.prep(v)||review?.list(v)||review?.interfaceText?.(v)||stepText(v,depth+1);
 const ui=review?.uiText?.(k,lookup);if(ui)return ui;
 const viewRecipe=k.match(/^查看(.+?)的(\d+)种做法$/);
 if(viewRecipe){const en=lookup(viewRecipe[1]);if(en)return 'View '+viewRecipe[2]+' methods for '+en}
 const viewSingle=k.match(/^查看(.+?)做法$/);
 if(viewSingle){const en=lookup(viewSingle[1]);if(en)return 'View recipe for '+en}
 const dishPhoto=k.match(/^(.+?)成品示意$/);
 if(dishPhoto){const en=lookup(dishPhoto[1]);if(en)return 'Finished dish reference: '+en}
 const wish=k.match(/^(.+?)想学$/);
 if(wish){const en=lookup(wish[1]);if(en)return 'Want to learn '+en}
 // The figure caption's bold title, separator and caption are separate DOM text nodes.
 // Only translate a composite when every Chinese segment has an exact reviewed translation.
 const arrow=k.match(/^(.+?)\s*›$/);
 if(arrow){const en=stepText(arrow[1])||lookup(arrow[1]);if(en)return en+' ›'}
 const parenthetical=k.match(/^(.+?)（(.+)）$/);
 if(parenthetical){const left=lookup(parenthetical[1]),right=lookup(parenthetical[2]);if(left&&right)return left===right?left:left+' ('+right+')'}
 const fig=k.match(/^([·•]\s*)(.+)$/);
 if(fig){const en=lookup(fig[2].trim());if(en)return fig[1]+en}
 for(const [re,sep] of [[/\s*→\s*/,' → '],[/\s*＋\s*/,' + '],[/\s*\/\s+/,' / ']]){const pieces=k.split(re);if(pieces.length>1){const v=pieces.map(lookup);if(v.every(Boolean))return v.join(sep)}}
 const parts=k.split(/\s+·\s+/);
 if(parts.length>1){const values=parts.map(lookup);if(values.every(Boolean))return values.join(' · ')}
 const sourceImage=k.match(/^(.+?)示意图?$/);
 if(sourceImage){const en=lookup(sourceImage[1]);if(en)return en+' illustration'}
 const lesson=k.match(/^在原理课堂看「(.+)」$/);
 if(lesson){const en=lookup(lesson[1]);if(en)return 'Explore in cooking lessons: '+en}
 const zoom=k.match(/^放大(.+)操作图$/);
 if(zoom){const en=lookup(zoom[1]);if(en)return 'Enlarge illustration: '+en}
 const marked=k.match(/^(✓\s*)(.+)$/);
 if(marked){const en=lookup(marked[2]);if(en)return marked[1]+en}
 const ref=k.match(/^(K2-CUL-\d+\s*·\s*)(.+)$/);
 if(ref){const en=lookup(ref[2]);if(en)return ref[1]+en}
 return review?.prep(k)||review?.list(k)||review?.interfaceText?.(k)||null;
}
// The exporter uses the same reviewed text without changing stored values or the DOM.
window.rwLocaliseText=s=>lang==='en'?(reviewedLookup(String(s))||stepText(String(s))||String(s)):String(s);
// Native browser prompts bypass DOM localisation; localise messages but keep return values unchanged.
for(const key of ['alert','confirm','prompt']){
 const native=window[key];if(typeof native!=='function')continue;
 window[key]=function(message,...args){return native.call(window,window.rwLocaliseText(message),...args)};
}
// The visible title is localised; modal navigation continues to use the original title.
function originalModalTitle(){
 const n=h.firstChild;
 return n&&translated.has(n)?translated.get(n):h.textContent;
}
function restoreModalTitle(){const raw=originalModalTitle();if(raw!==h.textContent)h.textContent=raw}
const originalOpenBox=openBox;
openBox=function(...args){restoreModalTitle();return originalOpenBox.apply(this,args)};
const originalRememberBox=rememberBox;
rememberBox=function(...args){const snapshot=originalRememberBox.apply(this,args);snapshot.name=originalModalTitle();return snapshot};
const originalCloseAddPicker=closeAddPicker79;
closeAddPicker79=function(...args){restoreModalTitle();return originalCloseAddPicker.apply(this,args)};
function translate(root){
 if(lang!=='en'||!root)return;
 for(const el of root.querySelectorAll('[aria-label],[title],[alt],[placeholder]')){if(el.closest('.rwPanel,.rwDish,.rwDiners,.rwParty'))continue;for(const a of ['aria-label','title','alt','placeholder']){const raw=el.getAttribute(a);if(!raw||!/[\u3400-\u9fff]/.test(raw))continue;const k=raw.trim(),en=reviewedLookup(k)||stepText(k);if(en&&en!==raw){const prev=translatedAttrs.get(el)||{};if(!(a in prev))prev[a]=raw;translatedAttrs.set(el,prev);el.setAttribute(a,en)}}}
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
 while(n=w.nextNode()){const p=n.parentElement;if(!p||p.closest('.rwPanel,.rwDish,.rwDiners,.rwParty,script,style,textarea,input'))continue;const raw=n.nodeValue,k=raw.trim();if(!/[\u3400-\u9fff]/.test(k))continue;const en=reviewedLookup(k)||stepText(k);if(en&&en!==k){
  // A select with an implicit value must retain the original value for event handlers.
  if(p.tagName==='OPTION'&&!p.hasAttribute('value'))p.setAttribute('value',p.value);
  if(!translated.has(n))translated.set(n,raw);n.nodeValue=raw.replace(k,window.rwReviewedRender?.temperatures(en)||en)
 }}
}
// Render split headings without leaving a Chinese prefix next to an English title.
function headingEnglish(root){
 if(lang!=='en'||!root)return;
 for(const h of root.querySelectorAll('h1')) {
  const headings={'Build your ownNoodles':'Build your own noodles','Build your ownSushi':'Build your own sushi','一周菜单':'Weekly meal plan','WeeklyMeal plan':'Weekly meal plan','临时一餐':'One-off meal','One-offmeal':'One-off meal','备料与采购':'Prep and shopping','备料与Shopping':'Prep and shopping','Prep andShopping':'Prep and shopping','本周实操':'This week’s cooking practice','本周Practice':'This week’s cooking practice','This week’sPractice':'This week’s cooking practice','我的冷冻库':'My freezer','我的Freezer':'My freezer','提前备菜':'Meal prep','AdvanceMeal prep':'Meal prep','我的菜谱':'Recipe library','我的菜谱库':'Recipe library','我的Recipe library':'Recipe library','我的Recipes':'Recipe library','我的厨房':'My kitchen','我的Kitchen':'My kitchen','原理课堂':'Cooking lessons','CookingLessons':'Cooking lessons','Chinese dumplings and bunsScience':'The science of Chinese dough and dumplings','Chinese dumplings and buns Science':'The science of Chinese dough and dumplings','中式面点科学':'The science of Chinese dough and dumplings','阅读Settings':'Reading settings','ReadingSettings':'Reading settings','Reading Settings':'Reading settings'};
  const k=h.textContent.trim(),en=headings[k];
  if(en&&k!==en)h.textContent=en;
 }
}
let pending=false;
const watch={childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','alt','placeholder']};
function translatePage(){
 if(lang!=='en')return;
 observer.disconnect();
 try{translate(document.querySelector('header'));headingEnglish(main);translate(main);headingEnglish(main);if(pop.open)translate(pop)}
 finally{observer.observe(document.body,watch)}
}
const observer=new MutationObserver(()=>{if(pending||lang!=='en')return;pending=true;queueMicrotask(()=>{pending=false;translatePage()})});
observer.observe(document.body,watch);
document.documentElement.lang=lang==='en'?'en':'zh-CN';document.title=lang==='en'?'Shijian · Kitchen atlas':'食间 · 厨艺地图';
render();translatePage();
const token=location.hash.match(/^#wish=([a-f0-9]{64})$/)?.[1];
if(token){history.replaceState(null,'',location.pathname+location.search);inviteToken=token;
 // Explicit confirmation avoids silently leaving another household.
 setTimeout(()=>{if(confirm(t('加入室友许愿单？','Join this roommate wishlist group?')))join(inviteToken)},120)}
if(room)refresh();
window.addEventListener('focus',()=>{if(room)refresh()});
setInterval(()=>{if(room&&!document.hidden&&!working)refresh()},15000);
})();
