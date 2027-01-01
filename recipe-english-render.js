// International English presentation only. Original recipe content and quantities remain authoritative.
(()=>{
 const pack=window.rwReviewedEnglish;
 if(!pack)return;
 const ingredientKeys=Object.keys(pack.ingredients).sort((a,b)=>b.length-a.length);
 const han=/[\u3400-\u9fff]/;
 const unitWords={'g 蛋液':'g beaten egg','张':'sheets','个':'pieces','包':'packets','段':'lengths','根':'pieces','杯':'cups','片':'slices','按需':'as needed','按锅核量':'check the required amount for your pan','核对余量':'check remaining quantity','按需备足':'as needed','顿 · 按锅核量':'meals — check the amount per pan'};
 const units=s=>Object.entries(unitWords).sort((a,b)=>b[0].length-a[0].length).reduce((v,[z,e])=>v.split(z).join(e),s);
 function list(text){
   const items=text.split('、');let out=[];
   for(const item of items){
     const str=item.trim();
     const key=ingredientKeys.find(k=>str===k||str.startsWith(k+' '));
     if(!key)return null;
     const tail=units(str.slice(key.length).trim()).replace(/^1 (pieces|sheets|packets|lengths|cups|slices)$/,(m,v)=>'1 '+v.slice(0,-1));
     if(han.test(tail)||!/^[-−\d.,\s×/a-zA-Z—]*$/.test(tail))return null;
     // Ingredient lists use the local shopping terms, followed by the original quantity.
     out.push(pack.ingredients[key]+(tail?' '+tail:''));
   }
   return out.join(', ');
 }
 function prep(s){
   if(pack.exact[s])return pack.exact[s];
   if(/^\d+ 个操作$/.test(s))return s.replace(' 个操作',' actions');
   for(const [z,e] of Object.entries(pack.prepSuffix).sort((a,b)=>b[0].length-a[0].length)){
     if(!s.endsWith(z))continue;
     const head=s.slice(0,-z.length).trim();
     if(!head)return e;
     const clean=head.replace(/。$/,'');
     const ing=list(clean);
     if(ing)return ing+'. '+e;
   }
   return null;
 }
 function temperatures(s){
   // Preserve the Celsius value. Fahrenheit is simply a display conversion, not a changed cooking instruction.
   return s.replace(/([−-]?\d+(?:\.\d+)?)\s*[–—~]\s*([−-]?\d+(?:\.\d+)?)\s*°C(?!\s*\([^)]*°F)/g,(m,a,b)=>m+' (approx. '+Math.round(Number(a.replace('−','-'))*9/5+32)+'–'+Math.round(Number(b.replace('−','-'))*9/5+32)+'°F)')
     .replace(/([−-]?\d+(?:\.\d+)?)\s*°C(?!\s*\([^)]*°F)/g,(m,n,off,full)=>m+' (approx. '+Math.round(Number(n.replace('−','-'))*9/5+32)+'°F)');
 }
 function interfaceText(s){
   const patterns=[
     [/^(\d+)\s*道配方\s*·\s*同类料理已合并$/,m=>m[1]+' recipes · Similar dishes grouped together'],
     [/^点知识点看手法，点菜谱直达练习。已练\s*(\d+)\s*\/\s*(\d+)\s*·\s*本机记录$/,m=>'Choose a topic to see the technique, or a recipe to practise. Practised '+m[1]+' / '+m[2]+' · Saved on this device'],
     [/^第\s*(\d+)\s*讲$/,m=>'Lesson '+m[1]],
     [/^第\s*(\d+)\s*步$/,m=>'Step '+m[1]],

     [/^看第\s*(\d+)\s*步$/,m=>'View step '+m[1]],
     [/^另外\s*(\d+)\s*道$/,m=>m[1]+' more dishes'],
     [/^练过\s*(\d+)\s*\/\s*(\d+)(.*)$/,m=>/[\u3400-\u9fff]/.test(m[3])?null:'Practised '+m[1]+' / '+m[2]+m[3]],
     [/^专题课\s*·\s*(\d+)\s*个知识点$/,m=>'Specialist lesson · '+m[1]+' topics'],
     [/^做法预览\s*·\s*待核对\s*(\d+)\s*项$/,m=>'Method preview · '+m[1]+' items to check'],
     [/^提前备好后约\s*(\d+)\s*分钟$/,m=>'About '+m[1]+' min after advance prep'],
     [/^(\d+)\s*张$/,m=>m[1]+' '+(m[1]==='1'?'sheet':'sheets')],

     [/^(\d+(?:\.\d+)?)\s*(个|张|片|包|根|段)$/,m=>{const unit={'个':'piece','张':'sheet','片':'slice','包':'packet','根':'piece','段':'piece'}[m[2]];return m[1]+' '+unit+(Number(m[1])===1?'':'s')}],
     [/^(\d+) 人$/,m=>m[1]+' people'],
     [/^(\d+) 人均分$/,m=>'Shared equally by '+m[1]+' people'],
     [/^(\d+) 人共享$/,m=>'Shared by '+m[1]+' people'],
     [/^(\d+(?:\.\d+)?) 份$/,m=>m[1]+' servings'],
     [/^共 (\d+(?:\.\d+)?) 份$/,m=>m[1]+' servings in total'],
     [/^(\d+) 道$/,m=>m[1]+' dishes'],
     [/^(\d+) 种做法$/,m=>m[1]+' methods'],
     [/^(\d+) 项$/,m=>m[1]+' items'],
     [/^(\d+) 件厨具待确认$/,m=>m[1]+' kitchen tools to check'],
     [/^(\d+) 个操作$/,m=>m[1]+' actions'],
     [/^(?:从头做约|约)\s*(\d+)\s*分钟$/,m=>'About '+m[1]+' min'],
     [/^备后\s*(\d+)\s*分钟$/,m=>m[1]+' min after prep'],
     [/^(\d+)\s*分钟$/,m=>m[1]+' min'],
     [/^每人\s*(\d+(?:\.\d+)?)\s*(g|mL|千卡)$/,m=>m[1]+' '+(m[2]==='千卡'?'kcal':m[2])+' per person'],
     [/^已选\s*(\d+)\s*道$/,m=>m[1]+' dishes selected'],
     [/^每份约\s*(\d+(?:\.\d+)?)\s*(g|mL)$/,m=>'About '+m[1]+' '+m[2]+' per serving'],
     [/^想学\s*(\d+)\s*道$/,m=>m[1]+' dishes to learn']
   ];
   for(const [re,fn] of patterns){const m=s.match(re);if(m)return fn(m)}
   return null;
 }
 window.rwReviewedRender={prep,list,temperatures,interfaceText};
})();
