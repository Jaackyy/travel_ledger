const APP_VERSION="1.0.7",KEY="travel-ledger-v1",LEGACY_KEY="trip-ledger-v1",BACKUP_FORMAT="travel-ledger-backup",LEGACY_BACKUP_FORMAT="trip-ledger-backup",PEOPLE=["黄思杰","夏念顺"],CATS=["餐饮","交通","娱乐","购物","机票","酒店","其他"],CATEGORY_ALIASES={"饮食":"餐饮","门票":"娱乐","住宿":"酒店"};
let entries=load(),statsCurrency="KRW",expenseCurrency="ALL",expenseDate="ALL";
const $=id=>document.getElementById(id),cny=$("cny"),krw=$("krw"),date=$("date"),category=$("category"),payer=$("payer");
function shanghaiBackupStamp(d=new Date()){const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(d).filter(part=>part.type!=="literal").map(part=>[part.type,part.value]));return `${parts.year}${parts.month}${parts.day}_${parts.hour}${parts.minute}`}
function normalizeEntry(item){const normalized=CATEGORY_ALIASES[item.category];return normalized?{...item,category:normalized}:item}
function prepareEntries(items){const normalized=items.map(normalizeEntry),hasOrder=normalized.every(item=>Number.isFinite(item.order)),ordered=[...normalized].sort(hasOrder?(a,b)=>a.order-b.order:(a,b)=>a.date.localeCompare(b.date)||a.createdAt-b.createdAt);return ordered.map((item,index)=>({...item,order:index}))}
function load(){try{const raw=localStorage.getItem(KEY)??localStorage.getItem(LEGACY_KEY)??"[]",x=JSON.parse(raw);if(!Array.isArray(x))return[];const prepared=prepareEntries(x),serialized=JSON.stringify(prepared);try{localStorage.setItem(KEY,serialized);localStorage.setItem(LEGACY_KEY,serialized)}catch{}return prepared}catch{return[]}}
function storeEntries(){const serialized=JSON.stringify(entries);localStorage.setItem(KEY,serialized);localStorage.setItem(LEGACY_KEY,serialized)}
function persist(){entries=entries.map((item,index)=>({...item,order:index}));storeEntries();render()}
function grouped(n,decimals=0){return Number(n||0).toLocaleString("zh-CN",{minimumFractionDigits:decimals,maximumFractionDigits:decimals})}
function money(cur,n){n=Number(n||0);return cur==="CNY"?`¥ ${grouped(n,2)}`:`₩ ${grouped(Math.round(n))}`}
function esc(s){return String(s).replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]))}
function splitAmount(currency,amount){const unit=currency==="CNY"?100:1,totalUnits=Math.round(Number(amount||0)*unit);return[Math.ceil(totalUnits/2)/unit,Math.floor(totalUnits/2)/unit]}
function totals(){const r={};PEOPLE.forEach(p=>r[p]={CNY:{personal:0,shared:0},KRW:{personal:0,shared:0}});entries.forEach(e=>{const n=Number(e.amount||0);if(e.payer==="平摊"){const split=splitAmount(e.currency,n);PEOPLE.forEach((p,i)=>r[p][e.currency].shared+=split[i])}else if(r[e.payer])r[e.payer][e.currency].personal+=n});return r}
function summary(){const t=totals();return PEOPLE.map(p=>`<tr><th class="person" rowspan="2">${p}</th><td class="krw-text">${money("KRW",t[p].KRW.personal)}</td><td class="krw-text">${money("KRW",t[p].KRW.shared)}</td><td class="krw-text">${money("KRW",t[p].KRW.personal+t[p].KRW.shared)}</td></tr><tr><td class="cny-text">${money("CNY",t[p].CNY.personal)}</td><td class="cny-text">${money("CNY",t[p].CNY.shared)}</td><td class="cny-text">${money("CNY",t[p].CNY.personal+t[p].CNY.shared)}</td></tr>`).join("")}
function shortMoney(cur,n){n=Number(n||0);if(cur==="CNY")return n>=10000?`¥${(n/10000).toFixed(1)}万`:`¥${n.toFixed(n%1?2:0)}`;return n>=10000000?`₩${(n/10000000).toFixed(1)}千万`:n>=10000?`₩${(n/10000).toFixed(1)}万`:`₩${Math.round(n).toLocaleString("zh-CN")}`}
function plainNumber(cur,n){n=Number(n||0);return cur==="CNY"?grouped(n,2):grouped(Math.round(n))}
function renderStats(){
  const colors=["#e45d54","#5578df","#e6a54a","#57a489","#8a6fd1","#d579a4","#7f8998","#c778a1"],barColors=["#e8776f","#ee9e58","#d8b84f","#70ae7a","#58a9a3","#6d91d8","#8d7bd1","#c778a1"],filtered=entries.filter(e=>e.currency===statsCurrency),total=filtered.reduce((s,e)=>s+Number(e.amount||0),0);
  $("stats-total-label").textContent="支出";
  $("stats-selected-total").textContent=money(statsCurrency,total);
  $("stats-selected-total").className=statsCurrency==="CNY"?"cny-text":"krw-text";
  $("stats-count").textContent=filtered.length;
  $("donut-total").textContent=plainNumber(statsCurrency,total);
  const categoryData=CATS.map((name,i)=>({name,color:colors[i],value:filtered.filter(e=>(e.category||"其他")===name).reduce((s,e)=>s+Number(e.amount||0),0)})).filter(x=>x.value>0).sort((a,b)=>b.value-a.value);
  if(categoryData.length){let cursor=0;const stops=categoryData.map(x=>{const start=cursor;cursor+=x.value/total*100;return `${x.color} ${start}% ${cursor}%`});$("category-donut").style.background=`conic-gradient(${stops.join(",")})`;$("category-legend").innerHTML=categoryData.map(x=>`<div class="legend-row"><i style="background:${x.color}"></i><span>${x.name}</span><b>${Math.round(x.value/total*100)}%</b></div>`).join("")}else{$("category-donut").style.background="#e8ebf0";$("category-legend").innerHTML='<div class="chart-empty">暂无数据</div>'}
  const categoryMax=Math.max(1,...categoryData.map(x=>x.value));$("record-chart").innerHTML=categoryData.length?categoryData.map(x=>`<div class="record-row"><span>${x.name}</span><i><b style="width:${x.value/categoryMax*100}%;background:${x.color}"></b></i><em>${plainNumber(statsCurrency,x.value)}</em></div>`).join(""):'<div class="chart-empty">暂无数据</div>';
  const travelDays=[{label:"12/29",month:12,day:29},{label:"12/30",month:12,day:30},{label:"12/31",month:12,day:31},{label:"1/1",month:1,day:1},{label:"1/2",month:1,day:2},{label:"1/3",month:1,day:3},{label:"1/4",month:1,day:4},{label:"1/5",month:1,day:5}],dailyValues=travelDays.map(item=>filtered.filter(e=>{const parts=e.date.split("-").map(Number);return parts[1]===item.month&&parts[2]===item.day}).reduce((s,e)=>s+Number(e.amount||0),0)),dayMax=Math.max(0,...dailyValues);
  $("daily-trend").innerHTML=travelDays.map((item,i)=>{const value=dailyValues[i],height=dayMax&&value?Math.max(5,value/dayMax*100):0;return `<div class="trend-column"><span>${plainNumber(statsCurrency,value)}</span><i><b style="height:${height}%;background:${barColors[i]}"></b></i><small>${item.label}</small></div>`}).join("");
  let running=0;const cumulative=dailyValues.map(value=>running+=value),chartMax=Math.max(1,...cumulative),pointData=cumulative.map((value,i)=>({value,x:25+i*50,y:100-value/chartMax*68})),points=pointData.map(point=>`${point.x},${point.y}`),linePoints=`0,${pointData[0].y} ${points.join(" ")} 400,${pointData[7].y}`,area=`0,104 0,${pointData[0].y} ${points.join(" ")} 400,${pointData[7].y} 400,104`;$("cumulative-chart").innerHTML=`<svg viewBox="0 0 400 106" preserveAspectRatio="none" aria-label="累计开销折线图"><polygon points="${area}" fill="#62a89a22"></polygon><polyline points="${linePoints}" fill="none" stroke="#4f9789" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"></polyline>${pointData.map(point=>{const labelY=point.y<19?point.y+15:point.y-10;return `<text x="${point.x}" y="${labelY}" text-anchor="middle">${plainNumber(statsCurrency,point.value)}</text><circle cx="${point.x}" cy="${point.y}" r="3" fill="#4f9789"></circle>`}).join("")}</svg><div class="cumulative-labels">${travelDays.map(item=>`<span>${item.label}</span>`).join("")}</div>`;
  const payerTotals=Object.fromEntries(PEOPLE.map(name=>[name,0]));filtered.forEach(item=>{const value=Number(item.amount||0);if(item.payer==="平摊"){const split=splitAmount(item.currency,value);PEOPLE.forEach((name,i)=>payerTotals[name]+=split[i])}else if(Object.hasOwn(payerTotals,item.payer))payerTotals[item.payer]+=value});const payerMax=Math.max(1,...Object.values(payerTotals));$("stats-insights").innerHTML=PEOPLE.map((name,i)=>`<div class="spend-row"><span>${name}</span><i><b style="width:${payerTotals[name]/payerMax*100}%;background:${colors[i]}"></b></i><em>${plainNumber(statsCurrency,payerTotals[name])}</em></div>`).join("");
}
function travelDay(value){const parts=String(value||"").split("-").map(Number);return parts.length===3?`${parts[1]}/${parts[2]}`:""}
function expenseIsVisible(item){return(expenseCurrency==="ALL"||item.currency===expenseCurrency)&&(expenseDate==="ALL"||travelDay(item.date)===travelDay(expenseDate))}
function render(){const s=summary();$("summary").innerHTML=s;const sorted=[...entries].sort((a,b)=>a.order-b.order),visible=sorted.filter(expenseIsVisible);$("count").textContent=`${visible.length} 笔`;$("empty").style.display=visible.length?"none":"block";$("list").innerHTML=visible.map(e=>{const[,m,d]=e.date.split("-");const payerClass=e.payer==="平摊"?"shared":"";return `<article class="item" data-entry-id="${esc(e.id)}"><div class="item-date">${+m}/${+d}</div><div class="item-main"><span class="item-copy"><b>${esc(e.category||"未分类")}</b><small class="${payerClass}">${esc(e.payer)}</small></span><span class="item-note">${esc(e.note??"")}</span></div><div class="amount ${e.currency==="CNY"?"cny-text":"krw-text"}">${money(e.currency,e.amount)}</div><div class="item-actions"><button class="edit" data-edit="${esc(e.id)}">修改</button><button class="delete" data-delete="${esc(e.id)}">删除</button></div></article>`}).join("");renderStats()}
function toast(s){const t=$("toast");t.textContent=s;t.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove("show"),3000)}
function dismissPrompts(){const t=$("toast");clearTimeout(toast.t);t.classList.remove("show");t.textContent="";$("error").textContent="";const clearExpenses=$("clear-expenses");clearExpenses.dataset.confirming="false";clearExpenses.textContent="清空";clearExpenses.classList.remove("confirming")}
function formatAmountInput(input,allowDecimal){let value=input.value.replace(/,/g,"").replace(allowDecimal?/[^\d.]/g:/\D/g,"");if(allowDecimal){const dot=value.indexOf(".");if(dot>=0)value=value.slice(0,dot+1)+value.slice(dot+1).replace(/\./g,"").slice(0,2)}let[whole="",fraction]=value.split(".");whole=whole.replace(/^0+(?=\d)/,"");if(whole)whole=whole.replace(/\B(?=(\d{3})+(?!\d))/g,",");input.value=whole+(fraction!==undefined?`.${fraction}`:"")}
function insertEntryAtDateEnd(entry){let insertAt=-1;for(let index=0;index<entries.length;index++)if(entries[index].date===entry.date)insertAt=index+1;if(insertAt<0){const nextDateIndex=entries.findIndex(item=>item.date>entry.date);insertAt=nextDateIndex<0?entries.length:nextDateIndex}entries.splice(insertAt,0,entry)}
function readExpense(fields,error){
  const yuan=fields.cny.value.replace(/,/g,"").trim();
  const won=fields.krw.value.replace(/,/g,"").trim();
  const amount=Number(yuan||won);
  if(Boolean(yuan)===Boolean(won)||!Number.isFinite(amount)||amount<=0||
    (yuan&&!/^\d+(?:\.\d{1,2})?$/.test(yuan))||(won&&!/^\d+$/.test(won))){
    error.textContent="请正确填写所花费的人民币或韩币";
    return;
  }
  if(!fields.date.value||!fields.category.value||!fields.payer.value){
    error.textContent="请选择日期、分类和承担";
    return;
  }
  error.textContent="";
  return {
    date:fields.date.value,category:fields.category.value,payer:fields.payer.value,
    note:fields.note.value.trim(),currency:yuan?"CNY":"KRW",amount
  };
}
function save(){
  const expense=readExpense({cny,krw,date,category,payer,note:$("note")},$("error"));
  if(!expense)return;
  insertEntryAtDateEnd({...expense,id:`${Date.now()}-${Math.random()}`,createdAt:Date.now(),order:entries.length});
  persist();
  cny.value=krw.value=date.value=category.value=payer.value=$("note").value="";
  $("note").resizeToContent?.();
  toast("已记录");
}

const editor=$("expense-editor"),editForm=$("edit-form"),editFields=editForm.elements;
const editError=editForm.querySelector(".error");
let editingId;
function openEditor(id){
  const entry=entries.find(item=>item.id===id);
  if(!entry||editor.open)return;
  editingId=id;
  editError.textContent="";
  for(const key of ["date","category","payer"]){
    const select=editFields[key];
    select.replaceChildren();
    for(const button of $(key).parentElement.querySelectorAll("[data-value]")){
      select.add(new Option(button.textContent,button.dataset.value));
    }
    select.value=entry[key];
    if(select.selectedIndex<0)select.add(new Option(entry[key],entry[key],false,true));
  }
  editFields.note.value=entry.note??"";
  editFields.cny.value=entry.currency==="CNY"?grouped(entry.amount,2):"";
  editFields.krw.value=entry.currency==="KRW"?grouped(entry.amount):"";
  editor.showModal();
}
$("edit-cancel").onclick=()=>editor.close();
editForm.addEventListener("input",event=>{
  const field=event.target;
  if(field!==editFields.cny&&field!==editFields.krw)return;
  formatAmountInput(field,field===editFields.cny);
  if(field.value)editFields[field===editFields.cny?"krw":"cny"].value="";
});
editForm.addEventListener("submit",event=>{
  event.preventDefault();
  const changes=readExpense(editFields,editError);
  if(!changes)return;
  const index=entries.findIndex(item=>item.id===editingId);
  if(index<0)return;
  const updated={...entries[index],...changes};
  if(updated.date===entries[index].date)entries[index]=updated;
  else{
    entries.splice(index,1);
    insertEntryAtDateEnd(updated);
  }
  persist();
  editor.close();
  toast("已修改");
});
function show(id){if(id!=="expenses")$("list").querySelector(".expense-note-input")?.blur();dismissPrompts();document.querySelectorAll(".screen").forEach(x=>x.classList.toggle("active",x.id===id));document.querySelectorAll("nav button").forEach(x=>x.classList.toggle("active",x.dataset.target===id))}
function reorderExpense(sourceId,targetId,placeAfter=false){if(sourceId===targetId)return;const ordered=entries.filter(expenseIsVisible),from=ordered.findIndex(item=>item.id===sourceId);if(from<0)return;const[moved]=ordered.splice(from,1),target=ordered.findIndex(item=>item.id===targetId);if(target<0)return;ordered.splice(target+(placeAfter?1:0),0,moved);let cursor=0;entries=entries.map(item=>expenseIsVisible(item)?ordered[cursor++]:item);persist()}
function editExpenseNote(item){
  const label=item.querySelector(".item-note");
  const entry=entries.find(entry=>entry.id===item.dataset.entryId);
  if(!label||!entry)return;

  const originalNote=entry.note??"";
  const editor=document.createElement("span");
  editor.className="expense-note-editor";
  const input=document.createElement("input");
  input.className="expense-note-input";
  input.type="text";
  input.maxLength=64;
  input.autocomplete="off";
  input.enterKeyHint="done";
  input.setAttribute("aria-label","修改备注");
  input.value=originalNote;
  const initialValue=input.value;
  input.addEventListener("blur",()=>{
    const note=input.value===initialValue?originalNote:input.value.trim();
    editor.replaceWith(label);
    if(note===originalNote)return;
    entry.note=note;
    label.textContent=note;
    storeEntries();
  },{once:true});
  input.addEventListener("keydown",event=>{
    if(event.isComposing||event.keyCode===229)return;
    if(event.key!=="Enter"&&event.key!=="Escape")return;
    event.preventDefault();
    if(event.key==="Escape")input.value=initialValue;
    input.blur();
  });
  editor.append(input);
  label.replaceWith(editor);
  input.focus({preventScroll:true});
  input.setSelectionRange(input.value.length,input.value.length);
}
function restoreExpenseOrder(){entries=[...entries].sort((a,b)=>a.date.localeCompare(b.date));persist();toast("已复原")}
window.reorderExpense=reorderExpense;
async function exportData(){const filename=`记账备份_${shanghaiBackupStamp()}.json`,json=JSON.stringify({format:BACKUP_FORMAT,version:1,appVersion:APP_VERSION,exportedAt:new Date().toISOString(),entries},null,2),file=new File([json],filename,{type:"application/json"});try{if(navigator.share&&navigator.canShare?.({files:[file]})){await navigator.share({title:"记账备份",text:"记账备份文件",files:[file]});return}}catch(error){if(error?.name==="AbortError")return}const url=URL.createObjectURL(file),a=document.createElement("a");a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function validBackupEntry(item){return item&&typeof item==="object"&&typeof item.id==="string"&&item.id.length>0&&/^\d{4}-\d{2}-\d{2}$/.test(item.date)&&typeof item.category==="string"&&item.category.length>0&&[...PEOPLE,"平摊"].includes(item.payer)&&typeof item.note==="string"&&["CNY","KRW"].includes(item.currency)&&Number.isFinite(item.amount)&&item.amount>0&&Number.isFinite(item.createdAt)}
async function importData(file){try{const backup=JSON.parse(await file.text());if(![BACKUP_FORMAT,LEGACY_BACKUP_FORMAT].includes(backup?.format)||backup?.version!==1||!Array.isArray(backup.entries)||!backup.entries.every(validBackupEntry))throw 0;if(!confirm(`导入会覆盖当前记录，恢复备份中的 ${backup.entries.length} 条记录。是否继续？`))return;entries=prepareEntries(backup.entries.map(item=>({...item})));persist();toast("已导入")}catch{toast("这不是有效的记账备份")}finally{$("import-file").value=""}}
const now=new Date(),week=["星期日","星期一","星期二","星期三","星期四","星期五","星期六"];
$("today").textContent=`${now.getFullYear()}年${now.getMonth()+1}月${now.getDate()}日 · ${week[now.getDay()]}`;date.value="";cny.addEventListener("input",()=>formatAmountInput(cny,true));krw.addEventListener("input",()=>formatAmountInput(krw,false));$("save").onclick=save;document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>show(b.dataset.target));$("list").onclick=e=>{if(e.target.dataset.edit)return openEditor(e.target.dataset.edit);const id=e.target.dataset.delete;if(!id)return;entries=entries.filter(x=>x.id!==id);persist();toast("已删除")};$("expense-currency-filter").addEventListener("change",event=>{expenseCurrency=event.target.value;render()});$("expense-date-filter").addEventListener("change",event=>{expenseDate=event.target.value;render()});$("restore-expenses").onclick=restoreExpenseOrder;const clearExpenses=$("clear-expenses");clearExpenses.onclick=()=>{if(clearExpenses.dataset.confirming!=="true"){clearExpenses.dataset.confirming="true";clearExpenses.textContent="确认";clearExpenses.classList.add("confirming");return}entries=[];persist();clearExpenses.dataset.confirming="false";clearExpenses.textContent="清空";clearExpenses.classList.remove("confirming");toast("已清空")};document.querySelectorAll("[data-stats-currency]").forEach(button=>button.onclick=()=>{statsCurrency=button.dataset.statsCurrency;document.querySelectorAll("[data-stats-currency]").forEach(item=>item.classList.toggle("active",item===button));renderStats()});$("export-data").onclick=exportData;$("import-data").onclick=()=>$("import-file").click();$("import-file").addEventListener("change",event=>{const file=event.target.files?.[0];if(file)importData(file)});render();
if("serviceWorker" in navigator)setupAppUpdates();

function setupAppUpdates(){
  const workers=navigator.serviceWorker;
  const restartNotice=$("restart-notice");
  let registration;

  function showWaitingUpdate(){
    if(registration?.waiting&&workers.controller)restartNotice.hidden=false;
  }

  function watchUpdate(){
    registration.installing?.addEventListener("statechange",showWaitingUpdate);
    showWaitingUpdate();
  }

  function checkForUpdate(){
    if(document.hidden)return;
    showWaitingUpdate();
    registration?.update().then(showWaitingUpdate).catch(()=>{});
    registration?.active?.postMessage("cache-optional-assets");
  }

  workers.register("sw.js",{updateViaCache:"none"}).then(async result=>{
    registration=result;
    registration.addEventListener("updatefound",watchUpdate);
    watchUpdate();
    showWaitingUpdate();
    registration.update().then(showWaitingUpdate).catch(()=>{});
    const {active}=await workers.ready;
    active?.postMessage("cache-optional-assets");
  }).catch(()=>{});
  document.addEventListener("visibilitychange",checkForUpdate);
  window.addEventListener("online",checkForUpdate);
}
