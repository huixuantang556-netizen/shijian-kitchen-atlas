// One kitchen inventory, with a cookware view and a pantry purchase view.
// Existing recipe/media assets and stored menu records are intentionally retained.
(()=>{
 let tab='tools', query='', filter=0, foodMode='首购优先';
 const statuses=['待确认','缺少','已有'], remoteStatuses=['待确认','没有','已有'];
 const key='shijian.unified-kitchen.v1', detailsKey='shijian.kitchen-details.v1';
 const idFor=i=>catalog[i].name==='高压锅'?'pressure':String(i);
 const allTools=()=>[...new Set([...groups.at(-1)[1],...familyTools51().map(t=>t.id==='pressure'?byName['高压锅']:+t.id)])].filter(i=>catalog[i]&&tool(i));
 const oldGo=go, oldRender=render, oldStock=setStock, oldStatusBar=statusBar, oldMoveRefresh=moveRefresh, oldOwned=moveOwned;
 const guest=()=>window.kitchenGuestAdapter;
 const remote=i=>guest()?.joined()?guest().get(i):familyCloud54?.member?familyCloud54.answers?.[idFor(i)]:null;
 const localDetails=()=>read(detailsKey)||{};
 const stateFor=i=>{const a=remote(i);return a?Math.max(0,remoteStatuses.indexOf(a.status)):Number(data.tools[i])||0};
 const remember=()=>{try{localStorage.setItem(key,'true')}catch{}};
 function migrate(){
  if(!data||read(key))return;
  const prior=read('home.family.tools.v1')||{};let changed=false;
  for(const i of allTools()){
   if(data.tools[i]===1||data.tools[i]===2)continue;
   const a=prior[idFor(i)], n=remoteStatuses.indexOf(a?.status);
   if(n>0||movePlan.checked.includes(i)){data.tools[i]=n>0?n:2;changed=true}
  }
  remember();if(changed)persist();
 }
 function saveLocal(i,s){data.tools[i]=s;const checked=new Set(movePlan.checked);s===2?checked.add(i):checked.delete(i);movePlan.checked=[...checked];persistMove();persist()}
 function applyRemote(){
  if(!data||!familyCloud54?.member)return;
  let changed=false;
  for(const i of allTools()){
   const a=remote(i);if(!a)continue;const n=remoteStatuses.indexOf(a.status);if(n<0)continue;
   if(data.tools[i]!==n){if(!read('shijian.kitchen-before-shared.v1'))try{localStorage.setItem('shijian.kitchen-before-shared.v1',JSON.stringify(data.tools))}catch{}data.tools[i]=n;changed=true}
  }
  if(changed)persist();return changed
 }
 function status(i){
  const localOnly=guest()?.joined()&&!guest().supports(i);
  return '<div class="status ukStatus" role="group" aria-label="'+caps(catalog[i].name)+'盘点状态">'+statuses.map((t,j)=>'<button aria-label="'+caps(catalog[i].name+t)+'" aria-pressed="'+(stateFor(i)===j)+'" class="'+(stateFor(i)===j?'on '+['','buy','have'][j]:'')+'" onclick="setStock('+i+','+j+')">'+t+'</button>').join('')+'</div>'+(localOnly?'<small class="ukLocal">仅本机</small>':'')
 }
 statusBar=i=>tool(i)?status(i):oldStatusBar(i);
 function updateVisible(){
  applyRemote();
  const el=document.querySelector('#ukToolResults');
  if(el)el.innerHTML=toolResults();
  const summary=document.querySelector('#ukSummary');if(summary)summary.innerHTML=summaryText();
 }
 setStock=async(i,s)=>{
  if(!tool(i))return oldStock(i,s);
  migrate();
  if(guest()?.joined()&&guest().supports(i)){guest().set(i,{status:remoteStatuses[s]});return}
  if(!guest()&&familyCloud54?.member){
   try{const a=remote(i)||{};await familyPutItem54(idFor(i),remoteStatuses[s],a.note||'',a.revision||0);saveLocal(i,s);familyRefresh54();if(view!==4)render()}
   catch(e){alert('没有同步成功：'+e.message);familyLoad54(true)}return
  }
  saveLocal(i,s);if(view===4)updateVisible();else render()
 };
 moveOwned=x=>tool(x.i)?stateFor(x.i)===2:oldOwned(x);
 const toolGroups=[['刀具与切配',[23,24,25,26,27,28]],['称重与量取',[33,30,31]],['煮饭与卷制',[14,15,16]],['油炸与测温',[17,18,19,20,21,22]],['餐具与拌糊',[29,32]],['炙烤',[36,37]],['煎炒与煮面',moreKit]];
 function row(i){
  const valid=new Set(moveDishIds()), ds=[...new Set(catalog[i].uses)].filter(d=>valid.has(d)), a=remote(i)||localDetails()[idFor(i)]||{}, unsynced=guest()?.joined()&&guest().supports(i)&&!remote(i)&&stateFor(i)!==0;
  return '<div class="item ukTool" data-tool="'+i+'"><button class="ukThumb shopThumb56" onclick="showGuide('+i+')" aria-label="'+caps(catalog[i].name)+'选购指南">'+movePic(i)+'</button><div class="ukInfo"><b>'+caps(catalog[i].name)+'</b><small lang="en-AU">'+caps(moveEnglish(i))+'</small><small class="ukExamples">'+caps(ds.slice(0,3).map(d=>names[d]).join(' / '))+(ds.length>3?'…':'')+'</small><div class="ukLinks"><button onclick="ukUses('+i+')">能做哪些菜 · '+ds.length+' 道 ›</button><button onclick="ukDetails('+i+')">数量与备注 ›</button></div>'+((a.qty||a.note)?'<small>'+caps([a.qty?a.qty+' 件':'',a.note].filter(Boolean).join(' · '))+'</small>':'')+(unsynced?'<small class="ukLocal">本机旧记录 · 可导入共享</small>':'')+'</div><div class="ukMark">'+status(i)+'</div></div>'
 }
 function summaryText(){const all=allTools(), count=n=>all.filter(i=>stateFor(i)===n).length;return '<strong>已有 '+(count(2)+data.extra.length)+' 种厨具</strong><span>'+count(1)+' 种缺少 · '+count(0)+' 种待确认</span>'}
 function toolResults(){
  const all=allTools(), shown=all.filter(i=>(filter===0||stateFor(i)===[-1,2,1,0][filter])&&(!query||(catalog[i].name+moveEnglish(i)).toLowerCase().includes(query.toLowerCase())));
  const assigned=new Set(), sets=toolGroups.map(([n,ids])=>[n,ids.filter(i=>shown.includes(i)&&!assigned.has(i)&&(assigned.add(i),true))]);sets.push(['其他厨具',shown.filter(i=>!assigned.has(i))]);
  return '<div class="ukFilters filters">'+['全部','已有','缺少','待确认'].map((t,j)=>'<button class="secondary '+(filter===j?'on':'')+'" aria-pressed="'+(filter===j)+'" onclick="ukFilter('+j+')">'+t+'</button>').join('')+'</div>'+sets.filter(x=>x[1].length).map(([title,ids])=>'<section class="shop ukGroup"><h3>'+title+' <small>'+ids.length+' 项</small></h3>'+ids.map(row).join('')+'</section>').join('')+(shown.length?'':'<p class="empty">没有符合此筛选的厨具。</p>')+'<details class="shop"><summary>其他已有厨具'+(data.extra.length?' · '+data.extra.length+' 件':'')+'</summary><p class="quiet">食谱未列出的自定义厨具仅保存在本机。</p><div class="chips">'+data.extra.map((v,j)=>'<button class="chip ok" onclick="if(confirm(\'移除这件厨具？\')){data.extra.splice('+j+',1);commit()}">'+caps(v)+' ×</button>').join('')+'</div><form class="action" onsubmit="event.preventDefault();addExtra(this.elements.other.value)"><input name="other" required maxlength="36" placeholder="例如：烤箱"><button class="secondary">添加</button></form></details>'
 }
 function foodResults(){
  const rows=moveRows().filter(x=>!tool(x.i)), q=moveQuery.trim().toLowerCase(), categories=moveClasses.filter(c=>c!=='厨具'), active=categories.includes(movePlan.tab)?movePlan.tab:'全部';
  const shown=rows.filter(x=>(q||foodMode==='全部'||foodMode==='首购优先'&&movePriority(x)||foodMode==='尚未准备'&&!moveOwned(x))&&(active==='全部'||active===x.category)&&(!q||(x.c.name+moveEnglish(x.i)).toLowerCase().includes(q)));
  return '<p id="moveCounts">已选 '+selectedMove().length+' 道菜 · '+rows.length+' 种食材／耗材 · 当前显示 '+shown.length+' 项</p><div class="fzNav">'+['全部','首购优先','尚未准备'].map(t=>fbtn(t,"ukFoodMode('"+t+"')",foodMode===t)).join('')+'</div><div class="fzNav">'+categories.map(t=>fbtn(t+' '+rows.filter(x=>t==='全部'||t===x.category).length,"movePlan.tab='"+t+"';persistMove();moveRefresh()",t===active)).join('')+'</div>'+ (shown.length?categories.slice(1).filter(t=>shown.some(x=>x.category===t)).map(t=>'<h3 class="moveGroup">'+t+'</h3>'+moveRowList(shown.filter(x=>x.category===t))).join(''):'<p class="empty">没有匹配的食材。</p>')
 }
 function panel(){return familyPanel51()}
 function toolsView(){return '<div class="ukIntro"><h2>厨具盘点</h2><input type="search" aria-label="搜索厨具" placeholder="搜索厨具／英文名" value="'+caps(query)+'" oninput="ukQuery(this.value)"></div><div id="ukToolResults">'+toolResults()+'</div>'}
 function foodView(){return '<section class="fc"><div class="ukIntro"><h2>常用食材采购</h2><button class="secondary" onclick="ukCopyFood()">复制未备食材</button></div><p class="quiet">首购量是参考包装规格；新鲜食材按近期菜单购买，不必一次买齐。展开食材可看用途、菜谱和储存建议。</p><details><summary>按计划做的菜调整推荐范围</summary><div class="fzNav">'+fbtn('全选菜谱','bulkMove(true)',true)+fbtn('清空选择','bulkMove(false)')+'</div><input type="search" placeholder="搜菜名或菜系" oninput="filterMoveDishes(this.value)" value="'+caps(moveDishQuery)+'"><div id="moveDishList" class="moveChoices">'+moveDishList()+'</div></details><input type="search" aria-label="搜索食材" placeholder="搜索食材、调味料／英文名" value="'+caps(moveQuery)+'" oninput="moveQuery=this.value;movePlan.tab=\'全部\';moveRefresh()"></section><section class="fc" id="moveResults">'+foodResults()+'</section>'}
 kitchen=()=>{migrate();applyRemote();return '<div class="fz movePage ukPage"><section class="ukOverview"><div id="ukSummary">'+summaryText()+'</div><div class="ukAction"><button class="secondary" onclick="editPantry()">登记本周食材</button><button class="primary" onclick="prep()">查看本周采购缺口</button></div></section>'+panel()+'<div class="ukTabs" role="group" aria-label="我的厨房分类"><button class="'+(tab==='tools'?'on':'')+'" aria-pressed="'+(tab==='tools')+'" onclick="ukTab(\'tools\')">厨具盘点 <small>'+allTools().length+'</small></button><button class="'+(tab==='food'?'on':'')+'" aria-pressed="'+(tab==='food')+'" onclick="ukTab(\'food\')">常用食材采购</button></div>'+(tab==='tools'?toolsView():foodView())+'</div>'}
 freezeNav=()=>'<div class="fzNav workNav80">'+['智能周菜单','临时一餐 · 聚餐','一起做饭','提前备菜','我的冷冻库','进阶名菜'].map((t,i)=>fbtn(t,['openPlanner()','go(11)','together79()','go(10)','go(9)','go(15)'][i],view===[7,11,-1,10,9,15][i])).join('')+fbtn('我的口味','openTaste66()')+'</div>';
 go=i=>{if(i===14)i=4;const search=window.location.search||'';oldGo(i);if(i===4&&window.history)window.history.replaceState(window.history.state,'',window.location.origin+window.location.pathname+search+'#kitchen')};
 render=()=>{if(view===14)view=4;oldRender();if(view===4){const p=document.querySelector('main .intro p');if(p)p.textContent='盘点厨具、查找可做菜谱、准备常用食材。已拥有的厨具不会重复进入采购单。'}};
 moveRoomRender=()=>{view=4;render()};
 moveRefresh=()=>{if(view!==4)return oldMoveRefresh();applyRemote();const el=document.querySelector('#moveResults');if(el){const expanded=[...el.querySelectorAll('.moveItem[open]')].map(x=>x.getAttribute('ontoggle'));el.innerHTML=foodResults();for(const x of el.querySelectorAll('.moveItem'))if(expanded.includes(x.getAttribute('ontoggle')))x.open=true}else updateVisible()};
 window.ukSyncInventory=()=>{if(applyRemote()&&view!==4&&[1,3].includes(view)&&!pop.open)render()};
 window.ukTab=t=>{tab=t;render();document.querySelector('.ukTabs')?.scrollIntoView({block:'nearest'})};
 window.ukFilter=n=>{filter=n;updateVisible()};
 window.ukQuery=q=>{query=q;updateVisible()};
 window.ukFoodMode=m=>{foodMode=m;moveFilterMode=m;moveRefresh()};
 window.kitchenUnifiedOpen=()=>{tab='tools';if(view===4){render();document.querySelector('.ukTabs')?.scrollIntoView({block:'start'})}else go(4)};
 window.ukUses=i=>{const x=moveRows().find(x=>x.i===i), valid=new Set(moveDishIds()), base=[...new Set(catalog[i].uses)].filter(d=>valid.has(d));openBox(catalog[i].name+' · 能做哪些菜','<p>基础用途与可选定制分开。点击菜名查看做法。</p>'+moveRefList(i,base,x?.opt||[]))};
 window.ukDetails=i=>{const id=idFor(i), a=remote(i)||localDetails()[id]||{}, x=moveRows().find(x=>x.i===i)||{i,base:[],category:'厨具'};openBox(catalog[i].name+' · 数量与备注','<p>建议：'+caps(moveAdvice(x).qty)+' · '+caps(moveAdvice(x).when)+'</p><form onsubmit="event.preventDefault();ukSaveDetails('+i+',this)"><label>已有数量（件）<input name="qty" type="number" min="0" max="999" step="1" value="'+caps(a.qty||'')+'"></label><label>备注<input name="note" maxlength="180" value="'+caps(a.note||'')+'" placeholder="型号、谁购买、存放位置"></label><button class="primary wide">保存</button></form>')};
 window.ukSaveDetails=async(i,form)=>{const id=idFor(i),qty=form.elements.qty.value,note=form.elements.note.value;if(guest()?.joined()&&guest().supports(i)){guest().set(i,{status:remoteStatuses[stateFor(i)],qty,note});pop.close();return}if(!guest()&&familyCloud54?.member){try{await familyPutItem54(id,remoteStatuses[stateFor(i)],(qty?'数量 '+qty+' 件；':'')+note,remote(i)?.revision||0);familyRefresh54();pop.close()}catch(e){alert(e.message)}return}const all=localDetails();all[id]={qty,note};try{localStorage.setItem(detailsKey,JSON.stringify(all))}catch{alert('本机保存失败');return}pop.close();updateVisible()};
 window.ukCopyFood=async()=>{const txt=moveRows().filter(x=>!tool(x.i)&&!moveOwned(x)&&(foodMode!=='首购优先'||movePriority(x))).map(x=>'□ '+x.c.name+' / '+moveEnglish(x.i)+' · '+moveAdvice(x).qty).join('\n');if(!txt)return alert('没有待准备的食材');try{await navigator.clipboard.writeText(txt);alert('已复制食材清单')}catch{openBox('复制食材清单','<textarea readonly style="width:100%;height:50vh">'+caps(txt)+'</textarea>')}};
 if(typeof document.createElement==='function'){
  const css=document.createElement('style');css.textContent=`
  .ukPage{--ukGreen:#2b4b3a}.ukOverview{display:flex;justify-content:space-between;align-items:center;gap:14px;border-radius:16px;background:#eeeee5;padding:18px 22px;margin:12px 0}.ukOverview #ukSummary{display:flex;flex-direction:column}.ukOverview strong{font-size:22px;color:var(--ukGreen)}.ukOverview span{font-size:14px;color:#706d62}.ukAction{display:flex;gap:9px;flex-wrap:wrap}.ukPage .familyCloud54{padding:15px 20px}.ukPage .familyCloud54 h2{font-size:20px}.ukPage .familyCloud54 details{margin-bottom:0}.ukTabs{display:flex;gap:8px;background:#ecece3;padding:5px;border-radius:13px;margin:20px 0 14px;scroll-margin-top:85px}.ukTabs button{flex:1;padding:12px;border-radius:9px;font-weight:700;color:var(--ukGreen)}.ukTabs button.on{background:var(--ukGreen);color:white}.ukTabs button.on small{color:#e0eae1}.ukIntro{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:12px 0}.ukIntro h2{flex-shrink:0;white-space:nowrap}.ukPage .ukIntro input[type=search]{width:min(50%,320px);flex:none}.ukPage .familyCloud54>p{margin:4px 0}.ukPage .familyCloud54 .fzNav{margin:8px 0}.ukPage .familyCloud54 details{padding:7px 11px}.ukPage .familyCloud54 .quiet{font-size:13px}.ukGroup{margin:12px 0}.ukTool{display:grid!important;grid-template-columns:70px minmax(0,1fr) auto;align-items:center;gap:14px;padding:13px 0!important}.ukThumb{width:66px;height:66px;border-radius:10px;overflow:hidden;display:block;flex-shrink:0}.ukThumb img{width:100%;height:100%;object-fit:contain;aspect-ratio:1}.ukInfo{min-width:0}.ukInfo>b{display:block;font-size:17px;color:var(--ukGreen)}.ukInfo small{display:block;overflow-wrap:anywhere;font-size:13px;line-height:1.5}.ukExamples{color:#6b6b61}.ukLinks{display:flex;flex-wrap:wrap;gap:5px 14px;margin-top:4px}.ukLinks button{font-size:13px;color:var(--ukGreen);text-decoration:underline;text-underline-offset:3px}.ukMark{min-width:0;display:flex;align-items:flex-end;flex-direction:column}.ukStatus{white-space:nowrap;display:flex!important;flex-wrap:nowrap!important}.ukStatus button{padding:9px 10px!important;min-height:38px}.ukLocal{color:#8a6b3f;font-size:12px}.ukPage .moveItem summary{align-items:center}.ukPage .moveBuyQty{font-weight:600}.ukPage input[type=search]{min-width:0;padding:9px 12px;border:1px solid #d4d3c8;border-radius:9px;background:#fffefa;font:inherit}.ukPage .fc{min-width:0}.ukPage .shop h3{font-size:20px}
  @media(max-width:660px){.ukOverview{align-items:start;flex-direction:column;padding:14px}.ukOverview strong{font-size:20px}.ukAction{width:100%}.ukAction button{flex:1;font-size:13px;padding:9px 11px}.ukPage .familyCloud54{padding:12px}.ukTabs{margin-top:14px}.ukTabs button{padding:9px 5px;font-size:14px}.ukTool{grid-template-columns:55px minmax(0,1fr);gap:8px 12px;padding:12px 0!important;align-items:start}.ukThumb{width:55px;height:55px}.ukMark{grid-column:2;align-items:flex-start}.ukStatus button{padding:8px 13px!important}.ukInfo>b{font-size:16px}.ukInfo small{font-size:12px}.ukLinks button{font-size:12px}.ukGroup{padding:12px!important}.ukIntro h2{font-size:19px}.ukPage .ukIntro input[type=search]{width:48%;font-size:13px}.ukPage .moveItem summary{gap:8px}.ukPage .moveItem .moveBuyWhen{font-size:12px}.ukPage .moveItem .moveName{min-width:0;overflow-wrap:anywhere}}
  `;document.head.append(css)
 }
 if(data){migrate();if(view===4||view===14||window.location?.hash==='#kitchen')go(4);else if(document.querySelector('main .workNav80'))render()}
 window.addEventListener('hashchange',()=>{if(window.location.hash==='#kitchen'&&view!==4)go(4)})
})();

;
// Export clean, paginated list images independent of screen height or image CORS.
(()=>{
 let pages=[], current=null;
 const en=()=>document.documentElement.lang==='en';
 const L=s=>en()?(window.rwLocaliseText?.(String(s).trim())||String(s)):String(s);
 const amount=(i,v)=>{if(!en())return textQty(i,v);if(tool(i))return L(catalog[i].count);if(i===3)return v+' meals · adjust oil to pan size';if(i===35)return 'Check remaining stock';if(i===13)return 'Stock as needed';const u=food[i][1],units={'个':'piece','张':'sheet','片':'slice','根':'piece','条':'piece','包':'pack','瓶':'bottle','块':'piece','只':'piece','颗':'piece','瓣':'clove','杯':'cup','g 蛋液':'g beaten egg','枚':'egg','朵':'piece','份':'serving'};return v+' '+(units[u]?units[u]+(+v===1?'':'s'):L(u))};
 const purchase=(i,x)=>{if(!en())return buyText(i,x);const q=padded(i,x);return q===x?amount(i,x):amount(i,q)+' (still needed: '+amount(i,x)+')'};
 const portionUnit=(d,n)=>en()?(recipes[d]?.batch?'batch':pizzaDish(d)?'pizza':d===810?'roll':'serving')+(+n===1?'':'s'):unit(d);
 const itemLine=i=>en()?moveEnglish(i):itemName(i)+' / '+moveEnglish(i);
 const equipmentState=i=>L(['待确认','缺少','已有'][state(i)]);
 const monthNames=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 const dayLabels=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
 const dates=()=>en()?[shifted(0),shifted(6)].map(d=>d.getDate()+' '+monthNames[d.getMonth()]).join(' – '):range();
 const mealName=(m,j)=>en()?((m.day?dayLabels[m.day-1]+' ':'')+(['','Breakfast','Lunch','Dinner'][m.slot]||'')).trim()||'Meal '+(j+1):slug(m,j);
 const mealTitle=(m,j)=>en()?mealName(m,j)+' · '+m.people+' '+(m.people===1?'person':'people'):mealInfo(m,j);
 const dishWithExtras=(d,a)=>{if(!en())return withPlus(d,a);const raw=withPlus(d,a), base=window.rwEnglishNames?.[d]||L(names[d]);const rest=raw.startsWith(names[d]+' ＋ ')?raw.slice(names[d].length+3).split('、').map(L):[];return base+(rest.length?' + '+rest.join(', '):'')};
 const dishPortion=(d,n,a)=>dishWithExtras(d,a)+' × '+trim(n)+' '+portionUnit(d,n);
 const groupsFor=(ids,fn)=>groups.map(([title,list])=>({title:L(title),lines:list.filter(i=>ids.includes(i)).map(fn)})).filter(g=>g.lines.length);
 const unit=d=>recipes[d]?.batch?'批':pizzaDish(d)?'张':d===810?'条':'份';
 const nameFor=(m,d)=>dishWithExtras(d,topping(m,d));
 const prepIds=ms=>[...new Set(ms.flatMap(m=>[...m.dishes.flatMap(d=>needs(d).filter(i=>usesDish(i,d))),...extraIngredientKeys53().filter(i=>m.dishes.some(d=>extraQty(m,d,i)>0)),...m.dishes.flatMap(d=>extraTools55(m,d))]))];
 const listFor=(ms,scope,includeAll=false)=>{
  const ids=prepIds(ms), isParty=scope==='party', currentWeek=scope==='week';
  const items=ids.filter(i=>!tool(i)), tools=ids.filter(i=>tool(i));
  const qty=i=>currentWeek?deficit(i):Math.max(0,trim(total(i,ms)-(isParty?inBox(i,useDate(ms[0])):rawStockCredit58(i,ms)+(week().have[i]||0))));
  const foodGroups=groupsFor(items.filter(i=>includeAll||qty(i)>0),i=>'□ '+itemLine(i)+' · '+(qty(i)>0?purchase(i,qty(i)):L('库存已覆盖')));
  const toolGroups=groupsFor(tools.filter(i=>includeAll||state(i)!==2),i=>'□ '+itemLine(i)+' · '+equipmentState(i));
  return {foodGroups,toolGroups};
 };
 const selectGroups=(a,kind)=>kind==='tools'?a.toolGroups:kind==='food'?a.foodGroups:[...a.foodGroups,...a.toolGroups];
 function model(scope,kind,includeAll){
  if(scope==='weekMenu'){
   const isDraft=view===7&&draft?.cells, gs=[];
   if(isDraft){
    for(let j=0;j<7;j++){
     const lines=slotNames.map((s,k)=>{const m=draft.cells[j*3+k];return L(s)+(en()?': ':'：')+(m?.dishes?.length?m.people+(en()?' people':' 人')+' · '+m.dishes.map(d=>dishPortion(d,portions(m,d),topping(m,d))).join(en()?'; ':'；'):L(m?.away?'外食':'留空'))});
     gs.push({title:en()?dayLabels[j]+' · '+shifted(j).getDate()+' '+monthNames[shifted(j).getMonth()]:'周'+dayNames[j]+' · '+shifted(j).getDate()+' 日',lines});
    }
    if(draft.extra?.length)gs.push({title:L('另保留的餐次'),lines:draft.extra.map((m,j)=>mealTitle(m,j)+' · '+m.dishes.map(d=>nameFor(m,d)).join(en()?', ':'、'))});
   }else for(const [j,m] of orders().entries())gs.push({title:mealTitle(m,j),lines:m.dishes.map(d=>dishPortion(d,portions(m,d),topping(m,d)))});
   return {title:L('一周菜单'),sub:dates()+' · '+L(isDraft?'当前草稿（未采用）':'已采用菜单'),groups:gs};
  }
  if(scope==='partyMenu')return {title:L('临时一餐 · 聚餐菜单'),sub:banquet.date+' '+banquet.time+' · '+banquet.p+(en()?' people':' 人'),groups:partyStageSequence63(banquet.style).map(s=>({title:L(partyStageName63(s,banquet.style)),lines:banquet.rows.filter(r=>r[0]===s).map(([,d,n,a])=>dishPortion(d,n,a))})).filter(g=>g.lines.length)};
  if(scope==='weeklyShop'||scope==='draftShop'||scope==='partyShop'){
   const mode=scope==='partyShop'?'party':scope==='draftShop'?'draft':'week';
   const ms=mode==='party'?[partyMeal()]:mode==='draft'?[...draft.cells.filter(m=>m?.dishes?.length),...(draft.extra||[])]:orders();
   return {title:L(mode==='party'?'本次聚餐':mode==='draft'?'周菜单草稿':'本周')+' · '+L(kind==='tools'?'厨具清单':kind==='food'?'食材采购':'采购清单'),sub:mode==='party'?banquet.date+' · '+banquet.p+(en()?' people':' 人')+' · '+L('抵扣有效库存'):dates()+' · '+L(mode==='draft'?'按当前草稿试算':'按已采用菜单')+' · '+L(includeAll?'包含已备齐':'仅列待购买／确认'),groups:selectGroups(listFor(ms,mode,includeAll),kind)};
  }
  const rr=moveRows(), toolIds=[...new Set([...groups.at(-1)[1],...familyTools51().map(t=>t.id==='pressure'?byName['高压锅']:+t.id)])].filter(i=>catalog[i]&&tool(i));
  const tools=toolIds.filter(i=>includeAll||state(i)!==2).map(i=>({i,c:catalog[i],base:catalog[i].uses,category:'厨具'}));
  const food=rr.filter(x=>!tool(x.i)&&(includeAll||!moveOwned(x))&&(!includeAll?movePriority(x):true));
  const lines=moveClasses.slice(1).map(cat=>({title:L(cat),lines:(cat==='厨具'?kind==='food'?[]:tools:kind==='tools'?[]:food.filter(x=>x.category===cat)).map(x=>'□ '+itemLine(x.i)+' · '+L(moveAdvice(x).qty)+(tool(x.i)?' · '+equipmentState(x.i):''))})).filter(g=>g.lines.length);
  return {title:L(kind==='tools'?'我的厨房 · 厨具盘点':kind==='food'?'常用食材采购':'我的厨房 · 采购清单'),sub:L(includeAll?'全部物品（含已拥有）':kind==='tools'?'待确认与缺少':'缺少的厨具及首购优先食材'),groups:lines};
 }
 function wrap(ctx,text,width){
  const out=[];let line='';
  if(en()){for(const word of String(text).split(/\s+/)){const next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>width){out.push(line);line=word}else line=next}if(line)out.push(line);return out.length?out:['']}
  for(const ch of String(text)){if(ch==='\n'||ctx.measureText(line+ch).width>width){out.push(line);line=ch==='\n'?'':ch}else line+=ch}if(line)out.push(line);return out.length?out:[''];
 }
 function makePages(m){
  const W=1080, max=1780, pad=66, font='system-ui, "PingFang SC", "Noto Sans CJK SC", sans-serif';
  const tmp=document.createElement('canvas').getContext('2d');tmp.font='28px '+font;
  const blocks=[];
  for(const g of m.groups){blocks.push({head:g.title});for(const str of g.lines){const lines=wrap(tmp,str,W-pad*2-26);for(let j=0;j<lines.length;j++)blocks.push({text:lines[j],first:j===0})}}
  if(!blocks.length)blocks.push({text:L('没有需要列出的项目。'),first:true});
  const chunks=[];let chunk=[],y=186,lastHead='';
  for(let i=0;i<blocks.length;i++){const b=blocks[i],h=b.head?64:45;if(y+h+(b.head?45:0)>max-94&&chunk.length){chunks.push(chunk);chunk=[];y=186;if(!b.head&&lastHead){chunk.push({head:lastHead+(en()?' (continued)':'（续）')});y+=64}}chunk.push(b);y+=h;if(b.head)lastHead=b.head}
  if(chunk.length)chunks.push(chunk);
  return chunks.map((ch,j)=>{
   const c=document.createElement('canvas');c.width=W;c.height=Math.min(max,186+ch.reduce((s,b)=>s+(b.head?64:45),0)+94);const ctx=c.getContext('2d');ctx.fillStyle='#f8f6ef';ctx.fillRect(0,0,W,c.height);ctx.fillStyle='#b83d25';ctx.fillRect(0,0,W,13);ctx.fillStyle='#244634';ctx.font='bold 46px '+font;ctx.fillText(m.title,pad,79);ctx.fillStyle='#656b62';ctx.font='25px '+font;ctx.fillText(m.sub,pad,126);let y=169;
   for(const b of ch){if(b.head){ctx.fillStyle='#e8eee6';ctx.fillRect(pad,y,W-pad*2,52);ctx.fillStyle='#244634';ctx.font='bold 30px '+font;ctx.fillText(b.head,pad+16,y+36);y+=64}else{ctx.fillStyle='#292d28';ctx.font='28px '+font;ctx.fillText(b.text,pad+14,y+30);y+=45}}
   ctx.strokeStyle='#d4d6cb';ctx.beginPath();ctx.moveTo(pad,y+9);ctx.lineTo(W-pad,y+9);ctx.stroke();ctx.fillStyle='#626a60';ctx.font='22px '+font;ctx.fillText(en()?'Shijian · Kitchen atlas':'食间 · 厨艺地图',pad,y+48);ctx.textAlign='right';ctx.fillText((j+1)+' / '+chunks.length,W-pad,y+48);return c;
  })
 }
 const choices={
  weekMenu:[['weekMenu','周菜单'],['draftShop','草稿采购清单'],['weeklyShop','已采用菜单采购']],
  partyMenu:[['partyMenu','聚餐菜单'],['partyShop','本次聚餐采购']],
  weeklyShop:[['weeklyShop','本周采购清单'],['weekMenu','已采用的周菜单']],
  kitchen:[['kitchen','厨具／常用食材采购']]
 };
 function open(scope){
  const opts=choices[scope]||choices.kitchen;
  openBox('导出图片／PDF','<div class="keOptions"><label>导出内容<select id="keScope" onchange="kePreview()">'+opts.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label><label id="keKindLabel">采购范围<select id="keKind" onchange="kePreview()"><option value="both">食材 + 厨具</option><option value="food" '+(scope==='kitchen'&&/常用食材|Pantry and grocery essentials/.test(document.querySelector('.ukTabs button.on')?.textContent||'')?'selected':'')+'>仅食材</option><option value="tools" '+(scope==='kitchen'&&!/常用食材|Pantry and grocery essentials/.test(document.querySelector('.ukTabs button.on')?.textContent||'')?'selected':'')+'>仅厨具</option></select></label><label id="keAllLabel"><input id="keAll" type="checkbox" onchange="kePreview()"> 包含已有／已备齐（常用食材：显示全部）</label></div><div class="keActions"><button class="primary" onclick="keDownload()">保存 PNG 图片</button><button class="secondary" onclick="kePDF()">打印／存为 PDF</button></div><p id="keMessage" role="status" class="quiet"></p><div id="kePreview"></div>');
  kePreview();
 }
 window.kePreview=()=>{
  const scope=document.querySelector('#keScope').value, kind=document.querySelector('#keKind').value, all=document.querySelector('#keAll').checked,isMenu=/Menu$/.test(scope);
  document.querySelector('#keKindLabel').hidden=isMenu;document.querySelector('#keAllLabel').hidden=isMenu;
  try{current=model(scope,kind,all);pages=makePages(current);const el=document.querySelector('#kePreview');el.innerHTML=pages.map((c,j)=>'<div class="kePage"><img alt="'+caps(current.title)+(en()?' — page '+(j+1):' 第 '+(j+1)+' 页')+'" src="'+c.toDataURL('image/png')+'"><button class="secondary" onclick="keDownload('+j+')">保存第 '+(j+1)+' 页</button></div>').join('');document.querySelector('#keMessage').textContent='共 '+pages.length+' 张图片 · 可逐页保存、分享或打印。';}
  catch(e){pages=[];document.querySelector('#keMessage').textContent='生成失败：'+e.message}
 };
 window.keDownload=async(j)=>{
  if(!pages.length)return;
  const selected=Number.isInteger(j)?[[j,pages[j]]]:pages.map((c,k)=>[k,c]);const files=await Promise.all(selected.map(async([k,c])=>new File([await new Promise(resolve=>c.toBlob(resolve,'image/png'))],current.title.replace(/[· /]/g,'-')+'-'+(k+1)+'.png',{type:'image/png'})));
  try{if(navigator.canShare?.({files})&&navigator.share){await navigator.share({files,title:current.title});return}}catch(e){if(e.name==='AbortError')return}
  for(const file of files){const a=document.createElement('a');a.download=file.name;a.href=URL.createObjectURL(file);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
  document.querySelector('#keMessage').textContent='已请求保存 '+files.length+' 张图片；如浏览器拦截多文件下载，请逐页保存。'
 };
 window.kePDF=()=>{
  if(!pages.length)return;const w=window.open('','_blank');if(!w){document.querySelector('#keMessage').textContent='浏览器阻止了打印窗口，请允许弹出窗口后重试。';return}
  w.document.write('<!doctype html><html lang="'+(en()?'en':'zh-CN')+'"><meta charset="utf-8"><title>'+caps(current.title)+'</title><style>@page{size:A4 portrait;margin:8mm}body{margin:0;background:#ddd}img{display:block;width:auto;max-width:100%;height:auto;max-height:280mm;margin:0 auto 8px;break-after:page;page-break-after:always}img:last-of-type{break-after:auto;page-break-after:auto}@media print{button{display:none}body{background:white}img{margin:0 auto}}</style><button onclick="print()" style="display:block;margin:10px auto;padding:10px">'+(en()?'Print / save as PDF':'打印／存为 PDF')+'</button>'+pages.map(c=>'<img src="'+c.toDataURL('image/png')+'">').join('')+'</html>');w.document.close();
 };
 window.keOpen=open;
 function addButtons(){
  const targets={7:['.draftBar','weekMenu'],11:['.partyHeading60','partyMenu'],3:['main .intro','weeklyShop'],4:['.ukAction','kitchen'],0:['main .intro','weeklyShop']};
  const target=targets[view];if(!target)return;const el=document.querySelector(target[0]);if(!el||el.querySelector('.keExport'))return;
  const b=document.createElement('button');b.textContent='导出图片／PDF';b.className='secondary keExport';b.setAttribute('onclick',"keOpen('"+target[1]+"')");el.append(b)
 }
 const previous=render;render=()=>{previous();addButtons()};
 if(typeof document.createElement==='function'){
  const s=document.createElement('style');s.textContent='.keExport{white-space:nowrap;font-size:14px!important}.keOptions{display:grid;gap:9px}.keOptions label:not([hidden]){display:flex;flex-wrap:wrap;align-items:center;gap:8px;justify-content:space-between}.keOptions select{max-width:100%;font:inherit;padding:8px;border:1px solid #cdd0c5;border-radius:8px;background:#fff}.keActions{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}.kePage{margin:12px 0;border:1px solid #deded3;border-radius:10px;overflow:hidden;padding:8px;background:#f8f6ef}.kePage img{width:100%;height:auto;aspect-ratio:auto;object-fit:contain}.kePage button{display:block;margin:8px auto 0}.keOptions [hidden]{display:none!important}@media(max-width:600px){.keExport{font-size:12px!important;padding:8px 10px!important}.draftBar,.partyHeading60{flex-wrap:wrap}.keOptions select{max-width:100%}}';document.head.append(s);if(data)addButtons()
 }
})();
