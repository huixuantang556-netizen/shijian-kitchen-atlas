// GitHub Pages collaboration layer. Only the kitchen inventory is shared.
// The original app, images, local personal menus and recipe data are unchanged.
(() => {
  'use strict';
  const api='https://shijian-kitchen-atlas-26.grassy-lamb-0152.chatgpt.site/api/shared-kitchen';
  const key='shijian.shared-kitchen.v1';
  const base='https://huixuantang556-netizen.github.io/shijian-kitchen-atlas/?v=kitchen1';
  const statuses=['待确认','已有','没有'];
  const allowed=new Set('14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 36 37 72 73 74 75 76 140 141 142 148 154 155 179 180 181 183 184 186 201 pressure'.split(' '));
  const local=()=>read('home.family.tools.v1')||{};
  const valid=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const blank={status:'待确认',qty:'',note:'',revision:0};
  const stored=read(key);
  let room=valid(stored?.token)?{token:stored.token,answers:stored.answers||{},pending:stored.pending||{},conflicts:stored.conflicts||{}}:null;
  let busy=false, online=false, message='', persistFailed=false;
  const oldOwned=moveOwned, oldPanel=familyPanelCloud54;
  const current=id=>({...blank,...(room?.answers[id]||{}),...(room?.pending[id]||{})});
  const fields=x=>JSON.stringify([x.status,x.qty||'',x.note||'']);
  const activeRows=()=>familyTools51().filter(x=>allowed.has(x.id));
  function persistRoom(){
    try { if(room)localStorage.setItem(key,JSON.stringify(room)); else localStorage.removeItem(key);persistFailed=false; }
    catch{persistFailed=true;}
  }
  function mirror(){
    if(room){
      familyAnswers51=Object.fromEntries(activeRows().filter(x=>room.answers[x.id]||room.pending[x.id]).map(x=>[x.id,current(x.id)]));
      familyCloud54={member:true,answers:familyAnswers51};
    }else{
      familyAnswers51=local();familyCloud54=null;
    }
  }
  function statusText(){
    if(!room)return message||'尚未加入共享清单';
    const p=Object.keys(room.pending).length,c=Object.keys(room.conflicts).length;
    if(persistFailed)return '浏览器不允许保存本机记录，请勿关闭页面';
    if(c)return c+' 项有同时修改冲突 · 请打开清单处理';
    if(busy)return p?'正在同步 '+p+' 项…':'正在连接…';
    if(p)return (online?'待同步 ':'离线 · 本机暂存 ')+p+' 项，联网后会重试';
    if(!online)return (message?message+' · ':'')+'显示上次同步记录';
    return message||'已同步 · 自动刷新';
  }
  const summary=()=>{
    const rows=activeRows(),yes=rows.filter(x=>current(x.id).status==='已有').length,no=rows.filter(x=>current(x.id).status==='没有').length;
    return '<div class="familyStats54"><div><b>'+yes+'</b><span>已有</span></div><div><b>'+no+'</b><span>确认缺少</span></div><div><b>'+(rows.length-yes-no)+'</b><span>待确认</span></div></div>';
  };
  function panel(){
    const intro='<section class="fc familyCloud54" id="familyCloud54"><h2>共享厨房</h2><p class="quiet">同步厨具状态、数量与备注；个人菜单不共享。</p>';
    if(!room)return intro+'<p class="familySync54" role="status">'+esc(statusText())+'</p><div class="fzNav"><button class="primary" onclick="shareKitchenCreate()">创建共享清单</button><button class="secondary" onclick="shareKitchenJoin()">输入邀请链接</button></div><small>专属邀请链接加入，无需邮箱或账号。</small><details><summary>离线备份</summary><div class="fzNav"><button class="secondary" onclick="downloadFamily51()">下载盘点文件</button><button class="secondary" onclick="openFamilyImport51()">导入旧文件</button></div></details></section>';
    return intro+'<p id="sharedKitchenStatus" class="familySync54" role="status">'+esc(statusText())+'</p><div class="fzNav"><button class="secondary" onclick="shareKitchenInvite()">邀请家人／室友</button><button class="secondary" onclick="shareKitchenRefresh()">刷新</button></div><details><summary>其他操作</summary><button class="secondary" onclick="shareKitchenOpen()">处理同步冲突／批量编辑</button><div class="fzNav"><button class="secondary" onclick="shareKitchenCopyMissing()">复制缺购清单</button><button class="secondary" onclick="shareKitchenImportLocal()">导入本机旧盘点（仅空白项）</button><button class="secondary" onclick="downloadFamily51()">导出盘点文件</button><button class="secondary" onclick="shareKitchenLeave()">在此设备退出</button></div><p class="quiet">仅邀请链接持有人可读取和编辑。请勿公开转发邀请。退出不会删除共享清单或撤销已发出的链接。</p></details></section>';
  }
  familyPanelCloud54=panel;
  moveOwned=x=>{
    if(room&&tool(x.i)){const id=catalog[x.i].name==='高压锅'?'pressure':String(x.i),status=current(id).status;if(status==='已有')return true;if(status==='没有')return false;}
    return oldOwned(x);
  };
  function refreshUI(full=true){
    mirror();window.ukSyncInventory?.();
    const el=document.querySelector('#familyCloud54');
    if(el){
      const opened=el.querySelector('details')?.open;
      el.outerHTML=panel();
      if(opened)document.querySelector('#familyCloud54 details')?.setAttribute('open','');
      if(full)moveRefresh();
    }
    updateRows();
  }
  async function request(action,token,items){
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
    try{
      const res=await fetch(api,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token,items}),signal:controller.signal});
      const j=await res.json().catch(()=>({}));
      if(!res.ok)throw Error(j.error||'共享服务连接失败（'+res.status+'）');
      if(!j.answers||typeof j.answers!=='object')throw Error('共享服务返回异常');
      return j;
    }finally{clearTimeout(timeout)}
  }
  async function sync(manual=false){
    if(!room||busy)return;
    if(!navigator.onLine){online=false;refreshUI(false);return}
    const my=room, prior=JSON.stringify(my.answers), priorOnline=online;busy=true;if(manual)message='';if(manual||Object.keys(my.pending).length)refreshUI(false);
    try{
      const send=Object.values(my.pending).filter(x=>!my.conflicts[x.id]);
      const result=await request(send.length?'write':'read',my.token,send.length?send:undefined);
      if(my!==room)return;
      const conflict=new Set(result.conflicts||[]);
      for(const x of send){
        if(conflict.has(x.id)){my.conflicts[x.id]=true;continue}
        if(my.pending[x.id]===x){delete my.pending[x.id];delete my.conflicts[x.id]}
        else if(my.pending[x.id])my.pending[x.id].revision=result.answers[x.id]?.revision||0;
      }
      for(const id of Object.keys(my.conflicts))if(fields(my.pending[id]||blank)===fields(result.answers[id]||blank)){delete my.conflicts[id];delete my.pending[id]}
      my.answers=result.answers;
      online=true;message=manual?'刚刚同步成功':'';
      persistRoom();
    }catch(e){online=false;message='共享连接暂未成功：'+e.message;}
    finally{busy=false;refreshUI(my!==room||prior!==JSON.stringify(my.answers)||priorOnline!==online)}
  }
  const tokenFrom=value=>(value.trim().match(/(?:^|#kitchen=)([a-f0-9]{64})$/)||[])[1];
  function canSwitch(){return !room||!Object.keys(room.pending).length||confirm('当前还有未同步修改，切换会丢弃这些本机草稿。确定切换？')}
  async function enter(token,create){
    if(busy||!canSwitch())return false;
    if(!valid(token)){message='邀请链接不完整';refreshUI(false);return false}
    busy=true;message='正在连接共享清单…';refreshUI(false);
    try{
      const j=await request(create?'create':'read',token);
      room={token,answers:j.answers,pending:{},conflicts:{}};online=true;message=create?'共享清单已创建':'已加入，共享清单已同步';
      persistRoom();return true;
    }catch(e){message='连接失败：'+e.message;const el=document.querySelector('#shareJoinMsg');if(el)el.textContent=message;return false}
    finally{busy=false;refreshUI(true)}
  }
  function invite(){
    if(!room)return;const link=base+'#kitchen='+room.token;
    openBox('邀请家人／室友','<p>把这个专属链接发给家人。点开后确认加入，修改厨具后你这里会更新。</p><p class="quiet">持有此链接的人都能修改这份厨具清单，请勿公开转发。</p><input id="shareInviteLink" readonly style="width:100%;padding:10px;border:1px solid #aeb9aa;border-radius:8px" value="'+esc(link)+'" onclick="this.select()"><button class="primary wide" onclick="shareKitchenCopyInvite()">复制邀请链接</button><p id="shareInviteMsg" role="status"></p>');
  }
  function rowsHtml(){
    return activeRows().map(x=>{
      const a=current(x.id);
      return '<div class="familyTool51 sharedToolRow" data-id="'+esc(x.id)+'" data-base="'+esc(fields(a))+'" data-revision="'+a.revision+'"><div class="moveThumb">'+x.pic+'</div><div><b>'+esc(x.name)+'</b><small>'+esc(x.en)+'</small><small>建议 '+esc(x.qty)+'</small></div><div><select aria-label="'+esc(x.name+'状态')+'">'+statuses.map(s=>'<option '+(a.status===s?'selected':'')+'>'+s+'</option>').join('')+'</select><label style="display:flex;align-items:center;gap:6px;font-size:14px">实际数量 <input class="shareQty" inputmode="numeric" type="number" min="0" max="999" step="1" placeholder="未填" value="'+esc(a.qty)+'" aria-label="'+esc(x.name+'数量')+'"></label><input class="shareNote" aria-label="'+esc(x.name+'备注')+'" maxlength="180" placeholder="型号／备注" value="'+esc(a.note)+'"><div class="shareConflict"></div></div></div>';
    }).join('');
  }
  const readRow=el=>({id:el.dataset.id,status:el.querySelector('select').value,qty:el.querySelector('.shareQty').value,note:el.querySelector('.shareNote').value,revision:Number(el.dataset.revision)||0});
  function updateRows(){
    const root=document.querySelector('#sharedKitchenRows');if(!root||!pop.open||!room)return;
    const stat=document.querySelector('#shareRowsStatus');if(stat)stat.textContent=statusText();
    for(const el of root.querySelectorAll('.sharedToolRow')){
      const id=el.dataset.id,a=current(id),value=readRow(el);
      if(fields(value)===el.dataset.base){el.querySelector('select').value=a.status;el.querySelector('.shareQty').value=a.qty;el.querySelector('.shareNote').value=a.note;el.dataset.base=fields(a);el.dataset.revision=a.revision;}
      const slot=el.querySelector('.shareConflict');
      if(room.conflicts[id]){
        const remote=room.answers[id]||blank;
        const msg='<small style="color:#a04a2a">家人已修改：'+esc(remote.status)+' · 数量 '+esc(remote.qty||'未填')+' · '+esc(remote.note)+'</small><button class="secondary" onclick="shareKitchenResolve(\''+id+'\',false)">采用家人记录</button> <button class="secondary" onclick="shareKitchenResolve(\''+id+'\',true)">保留我的修改</button>';
        if(slot.innerHTML!==msg)slot.innerHTML=msg;
      }else if(slot.textContent)slot.innerHTML='';
    }
  }
  function open(){
    if(!room)return;
    openBox('共享厨具清单','<div style="position:sticky;top:var(--mealBarHeight80,60px);background:#fffefa;z-index:1;padding:4px 0 10px"><p id="shareRowsStatus" role="status">'+esc(statusText())+'</p><button class="primary wide" onclick="shareKitchenSave()">保存并同步修改</button></div><div id="sharedKitchenRows">'+rowsHtml()+'</div>');
    updateRows();
  }
  function addPending(x){
    if(!room)return;room.pending[x.id]=x;persistRoom();mirror();
  }
  window.shareKitchenCreate=async()=>{
    if(room)return;
    const t=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
    if(await enter(t,true))invite();else alert(message);
  };
  window.shareKitchenJoin=(initial='')=>{
    openBox('加入共享厨房','<p>粘贴家人发来的专属邀请链接。这只共享厨具清单，不会共享个人菜单。</p><input id="shareJoinInput" style="width:100%;padding:12px" value="'+esc(initial)+'" placeholder="粘贴邀请链接"><p id="shareJoinMsg" role="status"></p><button class="primary wide" onclick="shareKitchenJoinSubmit()">确认加入</button>');
  };
  window.shareKitchenJoinSubmit=async()=>{
    const t=tokenFrom(document.querySelector('#shareJoinInput')?.value||'');
    if(!t){document.querySelector('#shareJoinMsg').textContent='请粘贴完整邀请链接';return}
    if(await enter(t,false)){pop.close();moveRoomRender();if(window.kitchenUnifiedOpen)kitchenUnifiedOpen();else open()}
  };
  window.shareKitchenOpen=open;
  window.shareKitchenInvite=invite;
  window.shareKitchenCopyInvite=async()=>{
    const el=document.querySelector('#shareInviteLink');if(!el)return;
    try{await navigator.clipboard.writeText(el.value);document.querySelector('#shareInviteMsg').textContent='已复制，可以发给家人';}
    catch{el.select();document.querySelector('#shareInviteMsg').textContent='请手动复制选中的链接';}
  };
  window.shareKitchenRefresh=()=>sync(true);
  window.shareKitchenSave=()=>{
    const rows=document.querySelector('#sharedKitchenRows');if(!room||!rows)return;
    const updates=[...rows.querySelectorAll('.sharedToolRow')].map(el=>({el,x:readRow(el)})).filter(({el,x})=>fields(x)!==el.dataset.base);
    if(updates.some(({x})=>x.qty!==''&&!/^(0|[1-9][0-9]{0,2})$/.test(x.qty))){alert('数量请输入 0–999 的整数，或留空');return}
    for(const {el,x} of updates){addPending(x);el.dataset.base=fields(x)}
    persistRoom();refreshUI(true);sync(true);
    if(!updates.length&&Object.keys(room.pending).length===0)message='没有未保存的修改';
  };
  window.shareKitchenResolve=(id,keep)=>{
    if(!room?.conflicts[id])return;
    if(keep&&room.pending[id])room.pending[id].revision=room.answers[id]?.revision||0;
    else delete room.pending[id];
    delete room.conflicts[id];persistRoom();refreshUI(true);sync(true);
  };
  window.shareKitchenImportLocal=()=>{
    if(!room)return;
    const old={...local()};const detail=read('shijian.kitchen-details.v1')||{};for(const x of activeRows()){const i=x.id==='pressure'?byName['高压锅']:+x.id;const n=data.tools[i];if(n===1||n===2)old[x.id]={...(old[x.id]||{}),...detail[x.id],status:n===1?'没有':'已有'};}const candidates=activeRows().filter(x=>!room.answers[x.id]&&!room.pending[x.id]&&old[x.id]&&(old[x.id].status!=='待确认'||old[x.id].note));
    if(!candidates.length)return alert('没有需要导入的本机旧盘点（只填共享清单空白项）');
    if(!confirm('把 '+candidates.length+' 项本机厨具盘点导入共享清单？不会覆盖家人记录。'))return;
    for(const x of candidates){const a=old[x.id];addPending({id:x.id,status:a.status||'待确认',qty:String(a.qty||'').slice(0,3),note:String(a.note||'').slice(0,180),revision:0})}
    refreshUI(true);sync(true);
  };
  window.shareKitchenCopyMissing=async()=>{
    const list=activeRows().filter(x=>current(x.id).status==='没有').map(x=>'□ '+x.name+' / '+x.en+' · '+(current(x.id).qty?'实际 '+current(x.id).qty+' 件':'推荐 '+x.qty)+(current(x.id).note?' · '+current(x.id).note:'')).join('\n');
    if(!list)return alert('没有确认缺少的厨具');
    try{await navigator.clipboard.writeText(list);alert('已复制缺购清单')}catch{openBox('缺购清单','<textarea readonly style="width:100%;height:45vh">'+esc(list)+'</textarea>')}
  };
  window.shareKitchenLeave=()=>{
    if(!room||!canSwitch()||!confirm('仅在此设备退出共享清单？其他成员的记录不会删除。'))return;
    room=null;online=false;message='已退出';persistRoom();refreshUI(true);
  };
  familyMarkPurchase54=(i,on)=>{
    if(!room)return;
    const id=catalog[i].name==='高压锅'?'pressure':String(i),a=current(id);
    if(!allowed.has(id))return;
    addPending({id,status:on?'已有':'待确认',qty:a.qty,note:a.note,revision:a.revision});
    refreshUI(true);sync(true);
  };
  window.kitchenGuestAdapter={
    joined:()=>!!room,
    supports:i=>allowed.has(catalog[i].name==='高压锅'?'pressure':String(i)),
    get:i=>{const id=catalog[i].name==='高压锅'?'pressure':String(i);return room&&(room.answers[id]||room.pending[id])?current(id):null},
    set:(i,patch)=>{if(!room)return;const id=catalog[i].name==='高压锅'?'pressure':String(i);if(!allowed.has(id))return;const a=current(id);addPending({id,...a,...patch,revision:a.revision});persistRoom();refreshUI(true);sync(true)}
  };
  mirror();refreshUI(true);
  const invited=tokenFrom(location.hash);
  if(invited){go(14);window.shareKitchenJoin(invited)}
  else if(room)sync();
  setInterval(()=>{if(room&&!document.hidden)sync()},8000);
  addEventListener('online',()=>sync(true));
  document.addEventListener('visibilitychange',()=>{if(room&&!document.hidden)sync()});
})();
