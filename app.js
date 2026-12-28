'use strict';
const KEY='vardiya-cnc-local-v1';
const ROLES={work:'Üretken',support:'Gerekli destek',loss:'Kayıp / duruş',break:'Planlı mola',other:'Diğer'};
const ROLE_COLORS={work:'#11765e',support:'#24588a',loss:'#ad3d35',break:'#727784',other:'#946317'};
const DEFAULT_TYPES=Object.entries(ROLES).map(([id,name])=>({id,name,role:id,color:ROLE_COLORS[id]}));
const LEAN_TYPES=[{name:'Değer katan',role:'work',color:'#11765e'},{name:'Değer katmayan',role:'other',color:'#946317'},{name:'İsraf',role:'loss',color:'#ad3d35'}];
const defaultType=role=>DEFAULT_TYPES.find(t=>t.role===role)||DEFAULT_TYPES.at(-1);
const typeSnapshot=t=>({id:t.id,name:t.name,role:t.role,color:t.color});
const categoryType=c=>c.analysisType||defaultType(c.role);
const assignType=(c,t)=>Object.assign(c,{role:t.role,analysisType:typeSnapshot(t)});
const typeKey=t=>JSON.stringify([t.id,t.name,t.role]);
const DEFAULT_CATEGORIES=[
 {id:'work',name:'Üretken',role:'work',color:'#11765e',icon:'⚙️'},
 {id:'support',name:'Destek',role:'support',color:'#24588a',icon:'🛠️'},
 {id:'loss',name:'Kayıp / duruş',role:'loss',color:'#ad3d35',icon:'⏳'},
 {id:'break',name:'Planlı mola',role:'break',color:'#727784',icon:'☕'},
 {id:'other',name:'Diğer / incele',role:'other',color:'#946317',icon:'📋'}
];
const INITIAL=[
 ['load','Üretim / yükleme','work','⚙️'],['setup','Tezgâh ayarı','support','🔧'],
 ['measure','Ölçüm / kontrol','support','📏'],['program','Programlama','support','💻'],
 ['wheel','Taş değişimi','support','🔄'],['clean','Temizlik','support','🧹'],
 ['wait','Malzeme bekleme','loss','📦'],['alarm','Arıza / alarm','loss','⚠️'],
 ['approval','Onay bekleme','loss','⏳'],['search','Ekipman arama','loss','🔍'],
 ['talk','İş iletişimi','support','💬'],['break','Mola','break','☕'],['other','Diğer faaliyet','other','📋']
].map(([id,name,cat,icon])=>({id,name,cat,icon,color:''}));
const fresh=()=>({version:3,analysisTypes:DEFAULT_TYPES.map(typeSnapshot),categories:DEFAULT_CATEGORIES.map(x=>assignType({...x},defaultType(x.role))),activities:INITIAL.map(x=>({...x})),machines:['Genel'],selectedMachine:'Genel',profile:{operator:'',observer:'',shift:''},sessions:[],currentId:null});
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
const colorOK=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
const iconOK=i=>typeof i==='string'&&i.length<=16;
const fallbackCat={id:'other',name:'Diğer / incele',role:'other',color:'#946317',icon:'📋'};
const category=id=>state.categories.find(c=>c.id===id)||fallbackCat;
const recordCat=r=>r.categorySnapshot||category(r.cat);
const activityVisual=a=>({color:a.color||category(a.cat).color,icon:a.icon||category(a.cat).icon});
const recordVisual=r=>({color:r.color||recordCat(r).color,icon:r.icon||recordCat(r).icon});
const paint=c=>'style="--cat:'+(colorOK(c)?c:'#946317')+';--tint:'+(colorOK(c)?c:'#946317')+'19"';
const symbol=(icon)=>'<span class="symbol" aria-hidden="true">'+esc(icon||'●')+'</span>';
const categoryKey=c=>JSON.stringify([c.id,c.name,typeKey(categoryType(c))]);
const snapshot=c=>({id:c.id,name:c.name,role:c.role,color:c.color,icon:c.icon,analysisType:typeSnapshot(categoryType(c))});
const roleOptions=selected=>Object.entries(ROLES).map(([k,v])=>'<option value="'+k+'" '+(k===selected?'selected':'')+'>'+esc(v)+(k==='other'?' (üretken süreye eklenmez)':'')+'</option>').join('');
const typeOptions=selected=>state.analysisTypes.map(t=>'<option value="'+esc(t.id)+'" '+(t.id===selected?'selected':'')+'>'+esc(t.name)+'</option>').join('');
const allStoredRecords=()=>state.sessions.flatMap(s=>[...s.records,...(s.active?[s.active]:[])]);
function reclassifyRecords(predicate,t){let count=0;for(const r of allStoredRecords())if(predicate(r)){assignType(r.categorySnapshot,t);count++}return count}


const ts=()=>Date.now();
const time=t=>Number.isFinite(t)?new Date(t).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'—';
const date=t=>Number.isFinite(t)?new Date(t).toLocaleDateString('tr-TR',{day:'2-digit',month:'2-digit',year:'numeric'}):'—';
const duration=ms=>{let x=Math.max(0,Math.floor(ms/1000)||0);return [Math.floor(x/3600),Math.floor(x%3600/60),x%60].map(n=>String(n).padStart(2,'0')).join(':')};
const mins=ms=>{let s=Math.max(0,Math.round(ms/1000)||0);return s>=3600?Math.floor(s/3600)+' sa '+Math.floor(s%3600/60)+' dk':s>=60?Math.floor(s/60)+' dk '+s%60+' sn':s+' sn'};
function validateState(d){
 if(!d||![1,2,3].includes(d.version)||!Array.isArray(d.activities)||!Array.isArray(d.machines)||!Array.isArray(d.sessions)||!d.profile||typeof d.profile!=='object')throw Error('Dosya biçimi geçersiz.');
 if(d.version===1){
  const legacyCat=id=>DEFAULT_CATEGORIES.find(c=>c.id===id);
  if(d.activities.some(a=>!a||typeof a.id!=='string'||typeof a.name!=='string'||!legacyCat(a.cat)))throw Error('Faaliyetler geçersiz.');
  d.categories=DEFAULT_CATEGORIES.map(x=>({...x}));
  d.activities=d.activities.filter(a=>a.id!=='unexpected').map(({id,name,cat})=>({id,name,cat,color:'',icon:INITIAL.find(a=>a.id===id)?.icon||''}));
  for(const s of d.sessions){
   if(!s||!Array.isArray(s.records))throw Error('Vardiya kayıtları geçersiz.');
   for(const r of [...s.records,...(s.active?[s.active]:[])]){
    if(!r||!legacyCat(r.cat))throw Error('Vardiya kayıtları geçersiz.');
    const c=legacyCat(r.cat);r.categorySnapshot=snapshot(c);r.color=c.color;r.icon=INITIAL.find(a=>a.id===r.activityId)?.icon||c.icon;delete r.code;
   }
  }
  d.version=2;
 }
 if(d.version===2){
  if(!Array.isArray(d.categories))throw Error('Kategoriler geçersiz.');
  d.analysisTypes=DEFAULT_TYPES.map(typeSnapshot);
  for(const c of d.categories){if(!c||!Object.hasOwn(ROLES,c.role))throw Error('Kategori geçersiz.');assignType(c,defaultType(c.role))}
  for(const sess of d.sessions){
   if(!sess||!Array.isArray(sess.records))throw Error('Vardiya kayıtları geçersiz.');
   for(const r of [...sess.records,...(sess.active?[sess.active]:[])]){
    const c=r?.categorySnapshot;if(!c||!Object.hasOwn(ROLES,c.role))throw Error('Vardiya kayıtları geçersiz.');
    assignType(c,defaultType(c.role));
   }
  }
  d.version=3;
 }
 const validType=t=>t&&typeof t.id==='string'&&t.id.length>0&&typeof t.name==='string'&&t.name.trim()&&Object.hasOwn(ROLES,t.role)&&colorOK(t.color);
 if(!Array.isArray(d.analysisTypes)||d.analysisTypes.some(t=>!validType(t))||new Set(d.analysisTypes.map(t=>t.id)).size!==d.analysisTypes.length)throw Error('Analiz türleri geçersiz.');
 const validCat=c=>c&&typeof c.id==='string'&&c.id.length>0&&typeof c.name==='string'&&c.name.trim()&&Object.hasOwn(ROLES,c.role)&&colorOK(c.color)&&iconOK(c.icon)&&c.icon.trim()&&validType(c.analysisType)&&c.role===c.analysisType.role;
 if(!Array.isArray(d.categories)||d.categories.some(c=>!validCat(c)||!d.analysisTypes.some(t=>t.id===c.analysisType.id))||new Set(d.categories.map(c=>c.id)).size!==d.categories.length)throw Error('Kategoriler geçersiz.');
 // Current category definitions always follow their selected type (historical snapshots stay independent).
 for(const c of d.categories)assignType(c,d.analysisTypes.find(t=>t.id===c.analysisType.id));

 if(d.activities.some(a=>!a||typeof a.id!=='string'||typeof a.name!=='string'||!a.name.trim()||!d.categories.some(c=>c.id===a.cat)||!(a.color===''||colorOK(a.color))||!iconOK(a.icon)))throw Error('Faaliyetler geçersiz.');
 if(new Set(d.activities.map(a=>a.id)).size!==d.activities.length||!d.machines.length||d.machines.some(m=>typeof m!=='string'||!m.trim()))throw Error('Ayarlar geçersiz.');
 const validRecord=r=>r&&typeof r.id==='string'&&typeof r.name==='string'&&typeof r.machine==='string'&&validCat(r.categorySnapshot)&&r.categorySnapshot.id===r.cat&&colorOK(r.color)&&iconOK(r.icon)&&Number.isFinite(r.start)&&(r.end===null||Number.isFinite(r.end)&&r.end>=r.start)&&typeof r.note==='string';
 if(d.sessions.some(s=>!s||typeof s.id!=='string'||!Number.isFinite(s.start)||(s.end!==null&&(!Number.isFinite(s.end)||s.end<s.start))||!Array.isArray(s.records)||!Array.isArray(s.notes)||s.records.some(r=>!validRecord(r)||r.end===null)||s.notes.some(n=>!n||typeof n.text!=='string'||!Number.isFinite(n.time))||(s.active!==null&&(!validRecord(s.active)||s.active.end!==null))||(s.end!==null&&s.active!==null)))throw Error('Vardiya kayıtları geçersiz.');
 if(new Set(d.sessions.map(s=>s.id)).size!==d.sessions.length||d.sessions.filter(s=>s.end===null).length>1||d.sessions.some(s=>s.end===null&&s.id!==d.currentId)||(d.currentId!==null&&!d.sessions.some(s=>s.id===d.currentId&&s.end===null)))throw Error('Aktif vardiya bilgisi geçersiz.');
 return d;
}
let state=fresh(), storageOK=true;
try{const raw=localStorage.getItem(KEY);if(raw)state=validateState(JSON.parse(raw))}catch(e){storageOK=false;console.error(e)}
let tab='live',viewId=null,filter='all',searchText='',toastTimer,modalSave=null;
const current=()=>state.sessions.find(s=>s.id===state.currentId&&s.end===null)||null;
const viewed=()=>state.sessions.find(s=>s.id===viewId)||current()||state.sessions.at(-1)||null;
function storageStatus(){const el=$('storageState');if(!el)return;el.classList.toggle('warn',!storageOK);el.innerHTML=storageOK?'<i></i> Cihazda kayıtlı':'<i></i> Kayıt sorunu';}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true}catch(e){storageOK=false;console.error(e);toast('Cihaza kaydedilemedi. Hemen JSON yedeği al.')}storageStatus()}
function toast(message){const el=$('toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),3200)}
function startSession(t=ts()){if(current())return current();const s={id:uid(),start:t,end:null,operator:state.profile.operator||'',observer:state.profile.observer||'',shift:state.profile.shift||'',records:[],notes:[],active:null};state.sessions.push(s);state.currentId=s.id;viewId=s.id;return s}
function closeActivity(s,t=ts()){if(!s.active)return;const r=s.active;s.records.push({...r,end:Math.max(r.start,t)});s.active=null}
function switchActivity(activityId,t=ts()){
 const a=state.activities.find(a=>a.id===activityId);if(!a)return null;
 const s=startSession(t);
 if(s.active&&s.active.activityId===a.id)return s.active;
 t=Math.max(t,s.start,s.active?.start??0,s.records.at(-1)?.end??0);
 closeActivity(s,t);
 s.active={id:uid(),activityId:a.id,name:a.name,cat:a.cat,categorySnapshot:snapshot(category(a.cat)),...activityVisual(a),start:t,end:null,machine:'',note:''};
 save();render();return s.active;
}
function stopSession(){const s=current();if(!s)return;const t=Math.max(ts(),s.start,s.active?.start??0,s.records.at(-1)?.end??0);closeActivity(s,t);s.end=t;state.currentId=null;viewId=s.id;save();tab='report';render();toast('Vardiya tamamlandı ve kaydedildi.')}
function getRecords(s,now=ts()){return s?[...s.records,...(s.active?[{...s.active,end:Math.max(now,s.active.start),active:true}]:[])]:[]}
function stat(s,now=ts()){
 const records=getRecords(s,now),totals=Object.fromEntries(Object.keys(ROLES).map(k=>[k,0])),groups=new Map(),types=new Map(),by=new Map();
 for(const r of records){
  const ms=Math.max(0,r.end-r.start),c=recordCat(r),t=categoryType(c),ck=categoryKey(c),tk=typeKey(t);totals[t.role]+=ms;
  const group=groups.get(ck)||{...c,ms:0};group.ms+=ms;groups.set(ck,group);
  const typeGroup=types.get(tk)||{...t,ms:0,count:0};typeGroup.ms+=ms;typeGroup.count++;types.set(tk,typeGroup);
  const key=JSON.stringify([r.name,ck]),b=by.get(key)||{name:r.name,category:c.name,role:t.role,analysisName:t.name,...recordVisual(r),ms:0,count:0};b.ms+=ms;b.count++;by.set(key,b);
 }
 for(const c of state.categories){const k=categoryKey(c);if(!groups.has(k))groups.set(k,{...c,ms:0})}
 for(const t of state.analysisTypes){const k=typeKey(t);if(!types.has(k))types.set(k,{...t,ms:0,count:0})}
 const logged=Object.values(totals).reduce((a,b)=>a+b,0),total=s?Math.max(0,(s.end??now)-s.start):0,unlogged=Math.max(0,total-logged),available=Math.max(0,total-totals.break);
 const ratio=available?Math.min(100,100*(totals.work+totals.support)/available):0;
 return {records,totals,groups:[...groups.values()],types:[...types.values()].sort((a,b)=>b.ms-a.ms),logged,total,unlogged,available,ratio,by:[...by.values()].sort((a,b)=>b.ms-a.ms)};
}
const catOptions=(selected='')=>state.categories.map(c=>'<option value="'+esc(c.id)+'" '+(selected===c.id?'selected':'')+'>'+esc(c.name)+'</option>').join('');
const logCategories=s=>[...new Map([...getRecords(s).map(recordCat),...state.categories].map(c=>[categoryKey(c),c])).entries()];
const logCategoryLabels=s=>{const entries=logCategories(s),counts=new Map();for(const [,c] of entries)counts.set(c.name,(counts.get(c.name)||0)+1);return entries.map(([k,c])=>[k,c.name+(counts.get(c.name)>1?' · '+categoryType(c).name:'')])};
const matchesFilter=r=>filter==='all'||categoryKey(recordCat(r))===filter;
const field=(label,content)=>'<div class="field"><label>'+label+'</label>'+content+'</div>';
const button=(label,action,classes='')=>'<button type="button" class="button '+classes+'" data-action="'+action+'">'+label+'</button>';
const notesCount=s=>s?s.notes.length+s.records.filter(r=>r.note).length+(s.active?.note?1:0):0;
function render(){
 storageStatus();document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('selected',b.dataset.tab===tab));
 const m=$('main');m.innerHTML=tab==='live'?liveHTML():tab==='logs'?logsHTML():tab==='report'?reportHTML():settingsHTML();tick();
}
function liveHTML(){
 const s=current(),a=s?.active,cat=a?recordCat(a):fallbackCat,sessionName=s?[s.operator,s.shift].filter(Boolean).join(' • '):'';
 const recent=s?s.records.slice(-3).reverse():[];
 return '<div class="row spread wrap" style="margin-bottom:12px"><div><div class="label">ZAMAN ETÜDÜ</div><h1>Canlı gözlem</h1></div><button class="button compact" data-action="profile">Vardiya bilgisi</button></div>'+
 (!storageOK?'<div class="notice">Yerel depolama sorunu var. Verilerini kaybetmemek için JSON yedeği al.</div>':'')+
 '<section class="hero panel"><div class="row spread"><div class="state '+(a?'':'idle')+'"><i></i>'+(a?'KAYIT DEVAM EDİYOR':s?'VARDİYA AÇIK':'GÖZLEM HAZIR')+'</div><span class="small muted">'+(s?'Başlangıç '+time(s.start).slice(0,5):date(ts()))+'</span></div>'+
 '<div class="row spread active-heading"><div class="active-title grow">'+(a?esc(recordVisual(a).icon)+' '+esc(a.name):'Faaliyet seç')+'</div>'+(a?'<button type="button" class="button compact correction-button" data-edit="'+esc(a.id)+'" aria-label="Aktif faaliyeti süreyi koruyarak düzelt">✎ Düzelt</button>':'')+'</div><div class="timer" id="runningTime">'+duration(a?ts()-a.start:0)+'</div>'+
 (a?'<div class="row wrap"><span class="pill" style="background:#e9eef4;color:#172438">'+esc(cat.name)+'</span></div>':'')+
 (a?.note?'<div class="activity-note">'+esc(a.note)+'</div>':'')+
 '<div class="hero-meta"><div><span class="label">Vardiya süresi</span><b id="shiftTime">'+duration(s?ts()-s.start:0)+'</b></div><div><span class="label">Kayıt</span><b>'+(s?s.records.length+(a?1:0):0)+'</b></div></div>'+
 (sessionName?'<p class="small muted">'+esc(sessionName)+'</p>':'')+
 '<div class="row" style="margin-top:14px"><button class="button grow" data-action="note" '+(!s?'disabled':'')+'>＋ Not ekle</button><button class="button danger grow" data-action="finish" '+(!s?'disabled':'')+'>■ Vardiyayı bitir</button></div></section>'+
 '<div class="quick"><button class="button full" data-action="addActivity">＋ Yeni faaliyet</button></div>'+
 '<div class="section-title"><h2 class="heading">Faaliyetler</h2><span class="small muted">Tek dokunuşla geçiş</span></div>'+
 '<div class="activity-grid">'+(state.activities.length?state.activities.map(x=>{const v=activityVisual(x);return '<button class="activity'+(a?.activityId===x.id?' active':'')+'" '+paint(v.color)+' data-activity="'+esc(x.id)+'">'+symbol(v.icon)+'<span class="grow"><span class="name">'+esc(x.name)+'</span><span class="sub">'+esc(category(x.cat).name)+'</span></span></button>'}).join(''):'<div class="empty">Henüz faaliyet yok. Yeni faaliyet ekle.</div>')+'</div>'+
 (recent.length?'<div class="section-title"><h2 class="heading">Son kayıtlar</h2>'+button('Tümü','openLogs','compact')+'</div><section class="panel">'+recent.map(recordHTML).join('')+'</section>':'')+
 '<p class="small muted" style="margin-top:15px">Telefonu kilitleyebilir veya başka uygulamaya geçebilirsin. Aktif süre, başlangıç saatinden hesaplanır.</p>';
}
function recordHTML(r){
 const actions='<div class="row record-actions"><button type="button" class="button compact" data-edit="'+esc(r.id)+'">'+(r.active?'✎ Faaliyeti düzelt':'✎ Düzenle')+'</button><button type="button" class="button danger compact" aria-label="Kaydı sil" data-record-delete="'+esc(r.id)+'">Sil</button></div>';
 return '<div class="entry" '+paint(recordVisual(r).color)+'><div class="row spread"><div class="grow"><div class="entry-title"><span class="dot"></span>'+esc(recordVisual(r).icon)+' '+esc(r.name)+(r.active?' <span class="pill">Aktif</span>':'')+'</div><div class="entry-meta">'+date(r.start)+' · '+time(r.start)+' – '+(r.active?'Devam ediyor':time(r.end))+' · '+esc(recordCat(r).name)+' · '+esc(categoryType(recordCat(r)).name)+'</div></div><span class="duration"'+(r.active?' data-live-duration="'+r.start+'"':'')+'>'+duration(r.end-r.start)+'</span></div>'+(r.note?'<div class="note">'+esc(r.note)+'</div>':'')+actions+'</div>';
}
function sessionSelector(s){return '<div class="field" style="margin-top:7px"><div class="row spread session-select-head"><label for="sessionSelect">Gözlem / vardiya</label>'+(s&&s.end!==null?'<button type="button" class="button danger compact" data-session-delete="'+esc(s.id)+'">Vardiyayı sil</button>':'')+'</div><select id="sessionSelect">'+state.sessions.slice().reverse().map(x=>'<option value="'+esc(x.id)+'" '+(s?.id===x.id?'selected':'')+'>'+date(x.start)+' '+time(x.start).slice(0,5)+' · '+esc(x.operator||'Operatör belirtilmedi')+(x.end===null?' (aktif)':'')+'</option>').join('')+'</select></div>'}
function logsHTML(){
 const s=viewed();if(!s)return '<h1>Kayıtlar</h1><section class="panel" style="margin-top:14px"><div class="empty"><b>Henüz kayıt yok</b>Gözlem ekranında bir faaliyet seçerek başla.</div>'+button('Gözleme dön','openLive','primary full')+'</section>';
 const rec=getRecords(s).reverse().filter(r=>matchesFilter(r)&&(!searchText||[r.name,r.note].join(' ').toLocaleLowerCase('tr-TR').includes(searchText.toLocaleLowerCase('tr-TR'))));
 const notes=s.notes.slice().reverse().filter(n=>!searchText||n.text.toLocaleLowerCase('tr-TR').includes(searchText.toLocaleLowerCase('tr-TR')));
 return '<div class="row spread"><h1>Kayıtlar</h1>'+button('CSV + analiz','exportCSV','compact')+'</div>'+sessionSelector(s)+
 '<div class="field"><input id="logSearch" placeholder="Faaliyet veya not ara" value="'+esc(searchText)+'" /></div>'+
 '<div class="chips">'+[['all','Tümü'],...logCategoryLabels(s)].map(([k,v])=>'<button class="chip '+(filter===k?'on':'')+'" data-filter="'+esc(k)+'">'+esc(v)+'</button>').join('')+'</div>'+
 '<section class="panel"><div class="row spread"><h2 class="heading">Faaliyet geçmişi</h2><span class="pill">'+rec.length+' kayıt</span></div><div id="recordList">'+(rec.length?rec.map(recordHTML).join(''):'<div class="empty">Eşleşen kayıt yok.</div>')+'</div></section>'+
 '<section class="panel"><div class="row spread"><h2 class="heading">Vardiya notları</h2><button class="button compact" data-action="generalNote">＋ Not</button></div>'+(notes.length?notes.map(n=>'<div class="entry"><div class="row spread"><span class="small muted">'+time(n.time)+' · '+date(n.time)+'</span><div class="row note-actions"><button class="icon-btn" data-note-edit="'+esc(n.id)+'" aria-label="Notu düzenle">✎</button><button type="button" class="button danger compact" data-note-delete="'+esc(n.id)+'" aria-label="Notu sil">Sil</button></div></div><div class="note">'+esc(n.text)+'</div></div>').join(''):'<div class="empty">Henüz vardiya notu yok.</div>')+'</section>';
}
function reportHTML(){
 const s=viewed();if(!s)return '<h1>Vardiya analizi</h1><section class="panel" style="margin-top:14px"><div class="empty"><b>Henüz veri yok</b>Gözlem başladıktan sonra süre analizi burada oluşacak.</div>'+button('Gözleme dön','openLive','primary full')+'</section>';
 const d=stat(s),denom=d.total||1,pct=x=>(x/denom*100).toLocaleString('tr-TR',{maximumFractionDigits:1})+'%';
 const ratio=d.ratio;
 return '<div class="row spread"><h1>Vardiya analizi</h1>'+button('CSV + analiz','exportCSV','compact')+'</div>'+sessionSelector(s)+
 '<section class="panel"><div class="row spread"><h2 class="heading">Özet</h2><span class="pill">'+(s.end?'Tamamlandı':'Devam ediyor')+'</span></div><div class="report-grid" style="margin-top:12px"><div class="stat"><span class="small muted">Toplam süre</span><b>'+mins(d.total)+'</b></div><div class="stat"><span class="small muted">Gözlenen süre</span><b>'+mins(d.logged)+'</b></div><div class="stat"><span class="small muted">Kayıp / duruş</span><b style="color:#ad3d35">'+mins(d.totals.loss)+'</b></div><div class="stat"><span class="small muted">Faaliyet / not</span><b>'+d.records.length+' / '+notesCount(s)+'</b></div></div><div class="divider"></div><span class="label">Üretken + gerekli destek oranı</span><div style="font-size:30px;font-weight:800;margin-top:4px">'+ratio.toLocaleString('tr-TR',{maximumFractionDigits:1})+'%</div><p class="small muted">Üretken ve destek faaliyetleri / (vardiya süresi − planlı mola). Kayıtsız ve diğer süreler paya dahil değildir; bu oran makine OEE değeri değildir.</p></section>'+
 '<section class="panel"><h2 class="heading">Analiz türlerine göre dağılım</h2><p class="section-sub">Ayarlarda tanımladığın analiz türleri, vardiya süresine oranlanır.</p><div class="stackbar">'+d.types.filter(t=>t.ms>0).map(t=>'<span style="background:'+t.color+';width:'+t.ms/denom*100+'%" title="'+esc(t.name)+'"></span>').join('')+'</div>'+
 d.types.map(t=>'<div class="reportline" '+paint(t.color)+'><div class="row"><span class="dot"></span><span class="grow">'+esc(t.name)+' <span class="small muted">×'+t.count+'</span></span><b>'+mins(t.ms)+'</b><span class="small muted" style="min-width:54px;text-align:right">'+pct(t.ms)+'</span></div></div>').join('')+'<div class="reportline row"><span class="grow muted">Kayıtsız süre</span><b>'+mins(d.unlogged)+'</b><span class="small muted">'+pct(d.unlogged)+'</span></div></section>'+
 '<section class="panel"><h2 class="heading">Kategorilere göre dağılım</h2><div class="stackbar">'+d.groups.filter(c=>c.ms>0).map(c=>'<span style="background:'+c.color+';width:'+c.ms/denom*100+'%" title="'+esc(c.name)+'"></span>').join('')+'</div>'+
 d.groups.map(c=>'<div class="reportline" '+paint(c.color)+'><div class="row"><span class="dot"></span><span class="grow">'+esc(c.icon)+' '+esc(c.name)+' <span class="small muted">· '+esc(categoryType(c).name)+'</span></span><b>'+mins(c.ms)+'</b><span class="small muted" style="min-width:54px;text-align:right">'+pct(c.ms)+'</span></div></div>').join('')+'<div class="reportline row"><span class="grow muted">Kayıtsız süre</span><b>'+mins(d.unlogged)+'</b><span class="small muted">'+pct(d.unlogged)+'</span></div></section>'+
 '<section class="panel"><h2 class="heading">Faaliyete göre süre</h2>'+(d.by.length?d.by.map(b=>'<div class="reportline" '+paint(b.color)+'><div class="row"><span class="grow">'+esc(b.icon)+' '+esc(b.name)+' <span class="small muted">· '+esc(b.analysisName)+' ×'+b.count+'</span></span><b>'+mins(b.ms)+'</b></div><div class="bar"><span style="width:'+Math.min(100,b.ms/denom*100)+'%"></span></div></div>').join(''):'<div class="empty">Henüz faaliyet yok.</div>')+'</section>'+
 '<section class="panel"><h2 class="heading">Duruş ve kayıp kayıtları</h2>'+(d.records.some(r=>recordCat(r).role==='loss')?d.records.filter(r=>recordCat(r).role==='loss').reverse().map(recordHTML).join(''):'<div class="empty">Kayıp / duruş kaydı yok.</div>')+'</section>'+
 '<div class="notice">Planlı molaları kayıp olarak değerlendirme. Sonuçlar gözlem sürecini gösterir; çalışan performansı veya makine verimliliği tek başına bu veriden çıkarılmamalıdır.</div>';
}
function settingsHTML(){
 const s=current();
 return '<h1>Ayarlar</h1><section class="panel" style="margin-top:14px"><div class="row spread"><h2 class="heading">Vardiya bilgisi</h2>'+button('Düzenle','profile','compact')+'</div><p>'+esc(s?.operator||state.profile.operator||'Operatör belirtilmedi')+'<br><span class="muted small">'+esc(s?.shift||state.profile.shift||'Vardiya belirtilmedi')+' · Gözlemci: '+esc(s?.observer||state.profile.observer||'—')+'</span></p></section>'+
 '<section class="panel analysis-manager"><div class="row spread"><h2 class="heading">Analiz türleri</h2>'+button('＋ Ekle','addAnalysisType','compact')+'</div><p class="section-sub">Kategorilerin bağlı olduğu analiz gruplarını kendin oluştur.</p>'+(state.analysisTypes.length?state.analysisTypes.map(t=>'<div class="entry manager-entry" '+paint(t.color)+'><div class="row"><span class="type-swatch" aria-hidden="true"></span><div class="grow"><b>'+esc(t.name)+'</b><div class="small muted">'+state.categories.filter(c=>categoryType(c).id===t.id).length+' kategori · '+esc(ROLES[t.role])+'</div></div><div class="row manager-actions"><button type="button" class="button compact" data-type-edit="'+esc(t.id)+'">Düzenle</button><button type="button" class="button compact danger" data-type-delete="'+esc(t.id)+'">Sil</button></div></div></div>').join(''):'<p class="muted">Henüz analiz türü yok.</p>')+(LEAN_TYPES.some(p=>!state.analysisTypes.some(t=>t.name.toLocaleLowerCase('tr-TR')===p.name.toLocaleLowerCase('tr-TR')))?'<div class="lean-preset">'+button('＋ Yalın üretim türlerini ekle','leanTypes','full')+'</div>':'')+'</section>'+
 '<section class="panel"><div class="row spread"><h2 class="heading">Kategoriler</h2>'+button('＋ Ekle','addCategory','compact')+'</div><p class="section-sub">İsim, renk, simge ve analiz türünü yönet.</p>'+(state.categories.length?state.categories.map(c=>'<div class="entry manager-entry" '+paint(c.color)+'><div class="row">'+symbol(c.icon)+'<div class="grow"><b>'+esc(c.name)+'</b><div class="small muted">'+esc(categoryType(c).name)+' · '+state.activities.filter(a=>a.cat===c.id).length+' faaliyet</div></div><div class="row manager-actions"><button class="button compact" data-category-edit="'+esc(c.id)+'">Düzenle</button><button class="button compact danger" data-category-delete="'+esc(c.id)+'">Sil</button></div></div></div>').join(''):'<p class="muted">Henüz kategori yok.</p>')+'</section>'+
 '<section class="panel"><div class="row spread"><h2 class="heading">Faaliyetler</h2>'+button('＋ Ekle','addActivity','compact')+'</div><p class="section-sub">Seçenekleri düzenle veya gözlem ekranından kaldır.</p>'+(state.activities.length?state.activities.map(a=>{const v=activityVisual(a);return '<div class="entry manager-entry" '+paint(v.color)+'><div class="row">'+symbol(v.icon)+'<div class="grow"><b>'+esc(a.name)+'</b><div class="small muted">'+esc(category(a.cat).name)+'</div></div><div class="row manager-actions"><button class="button compact" data-activity-edit="'+esc(a.id)+'">Düzenle</button><button class="button compact danger" data-activity-delete="'+esc(a.id)+'">Sil</button></div></div></div>'}).join(''):'<p class="muted">Henüz faaliyet yok.</p>')+'</section>'+
 '<section class="panel"><h2 class="heading">Yedek ve aktarım</h2><p class="section-sub">Veriler yalnızca bu tarayıcıda saklanır. Düzenli olarak yedek al.</p><div class="list">'+button('Tüm verileri JSON olarak yedekle','backup','full primary')+button('JSON yedeğini geri yükle','import','full')+button('Ana ekrana ekleme talimatı','install','full')+'</div></section>'+
 '<section class="panel"><h2 class="heading">Geçmiş vardiyalar</h2><p class="section-sub">'+state.sessions.length+' gözlem</p>'+(state.sessions.length?state.sessions.slice().reverse().map(x=>'<div class="session-item"><div class="row"><div class="grow"><b>'+date(x.start)+' · '+time(x.start).slice(0,5)+'</b><span class="small muted">'+esc(x.operator||'Operatör belirtilmedi')+' · '+(x.end?mins(x.end-x.start):'Aktif')+'</span></div><div class="row session-actions"><button class="button compact" data-session="'+esc(x.id)+'">Aç</button>'+(x.end!==null?'<button type="button" class="button danger compact" aria-label="Vardiyayı sil" data-session-delete="'+esc(x.id)+'">Sil</button>':'')+'</div></div></div>').join(''):'<p class="muted">Gözlem yapılmadı.</p>')+'</section>';
}
function tick(){
 const s=current(),a=s?.active,t=ts();if($('runningTime'))$('runningTime').textContent=duration(a?t-a.start:0);if($('shiftTime'))$('shiftTime').textContent=duration(s?t-s.start:0);
 document.querySelectorAll('[data-live-duration]').forEach(el=>{el.textContent=duration(t-Number(el.dataset.liveDuration))});
}
function modal(title,body,saveLabel,onSave,extra=''){
 $('modalTitle').textContent=title;$('modalBody').innerHTML=body+'<div id="modalError" class="modal-error" role="alert" hidden></div>';$('modalActions').innerHTML=extra+'<button type="button" class="button" id="modalCancel">Vazgeç</button><button type="submit" class="button primary">'+esc(saveLabel)+'</button>';modalSave=onSave;if(!$('modal').open)$('modal').showModal();
 $('modalCancel').onclick=()=>closeModal();
}
function closeModal(){if($('modal').open)$('modal').close();modalSave=null}
$('modalClose').onclick=closeModal;
$('modal').addEventListener('close',()=>{modalSave=null});
$('modalForm').addEventListener('submit',e=>{e.preventDefault();try{if(modalSave&&modalSave()!==false)closeModal()}catch(err){const error=$('modalError');if(error){error.textContent=err.message||'İşlem yapılamadı';error.hidden=false;error.scrollIntoView?.({block:'nearest'})}else toast(err.message||'İşlem yapılamadı')}})
const val=id=>$(id).value.trim();
function configureProfile(){
 const s=current(),p=s||state.profile;
 modal('Vardiya bilgisi',field('Operatör','<input id="op" maxlength="120" value="'+esc(p.operator||'')+'" placeholder="Ad, soyad veya sicil no">')+field('Gözlemci','<input id="observer" maxlength="120" value="'+esc(p.observer||'')+'" placeholder="Gözlemci adı">')+field('Vardiya','<input id="shift" maxlength="80" value="'+esc(p.shift||'')+'" placeholder="08:00 – 16:00">'),'Kaydet',()=>{state.profile={operator:val('op'),observer:val('observer'),shift:val('shift')};if(s)Object.assign(s,state.profile);save();render();toast('Vardiya bilgisi kaydedildi')});
}
const ICONS=['⚙️','🛠️','🔧','📏','💻','🔄','🧹','📦','⚠️','⏳','🔍','💬','☕','📋','🔩','🏭','🤖','🧪','📝','✅','❌','🚚','👤','🚶','📞','🕒','⏸️','🔌','💡','🎯','📊','🔴','🟢','🔵','🟡','⬛','●','★','◆',''];
function iconField(value,optional=false){
 return field('Simge','<div class="icon-picker">'+ICONS.filter(Boolean).map(i=>'<button type="button" class="icon-choice" data-pick-icon="'+esc(i)+'" aria-label="Simge '+esc(i)+'">'+esc(i)+'</button>').join('')+'</div><input id="customIcon" maxlength="16" value="'+esc(value)+'" placeholder="'+(optional?'Boş bırak: kategori simgesi':'Kendi simgeni yaz / emoji seç')+'">');
}
function colorField(color,optional=false){
 return field('Renk',(optional?'<label class="row inherit-label"><input type="checkbox" id="inheritColor" '+(!color?'checked':'')+'> Kategori rengini kullan</label>':'')+'<div class="row color-row"><input type="color" id="customColor" value="'+esc(color||'#24588a')+'"><span id="colorValue" class="small muted"></span></div>');
}
function wireAppearance(fallback,optional=false){
 const icon=$('customIcon'),color=$('customColor'),inherit=$('inheritColor');
 function update(){
  const c=fallback(),effectiveColor=inherit?.checked?c.color:color.value, effectiveIcon=icon.value.trim()||c.icon;
  if(inherit){color.disabled=inherit.checked;if(inherit.checked)color.value=c.color}
  $('colorValue').textContent=effectiveColor.toUpperCase();
  $('appearancePreview').style.setProperty('--cat',effectiveColor);$('appearancePreview').style.setProperty('--tint',effectiveColor+'19');
  $('appearancePreview').querySelector('.symbol').textContent=effectiveIcon||'●';
  $('appearancePreview').querySelector('.preview-name').textContent=($('activityName')||$('categoryName')).value.trim()||'Önizleme';
  document.querySelectorAll('[data-pick-icon]').forEach(b=>{const on=b.dataset.pickIcon===icon.value.trim();b.classList.toggle('picked',on);b.setAttribute('aria-pressed',String(on))});
 }
 document.querySelectorAll('[data-pick-icon]').forEach(b=>b.onclick=()=>{icon.value=b.dataset.pickIcon;update()});
 for(const el of [icon,color,inherit,$('activityCat'),$('activityName'),$('categoryName')].filter(Boolean)){el.addEventListener('input',update);el.addEventListener('change',update)}
 update();
}
const appearancePreview='<div class="appearance-preview" id="appearancePreview">'+symbol('●')+'<b class="preview-name">Önizleme</b></div>';
const readIcon=()=>val('customIcon');
function addActivity(existing=null){
 const e=existing;
 if(!state.categories.length){toast('Önce bir kategori ekle.');addCategory();return}
 modal(e?'Faaliyeti düzenle':'Yeni faaliyet ekle',field('Faaliyet adı','<input id="activityName" maxlength="80" required value="'+esc(e?.name||'')+'" placeholder="Örn. Robot ayarı">')+field('Kategori','<select id="activityCat">'+catOptions(e?.cat||state.categories.find(c=>c.role==='other')?.id||state.categories[0].id)+'</select>')+colorField(e?.color||'',true)+iconField(e?.icon||'',true)+appearancePreview+(!e&&tab==='live'?'<label class="row" style="margin-top:14px"><input id="startNew" type="checkbox" checked> Ekler eklemez faaliyeti başlat</label>':e?'<p class="small muted">Önceki kayıtlar değişmez.</p>':''),e?'Kaydet':'Ekle',()=>{
  const name=val('activityName'),cat=val('activityCat'),icon=readIcon(),color=$('inheritColor').checked?'':val('customColor');
  if(!name)throw Error('Faaliyet adı gir.');if(!state.categories.some(c=>c.id===cat))throw Error('Kategori bulunamadı.');if(!iconOK(icon)||(color&&!colorOK(color)))throw Error('Renk veya simge geçersiz.');
  const start=!e&&$('startNew')?.checked;
  if(e){const target=state.activities.find(a=>a.id===e.id);if(!target)throw Error('Faaliyet bulunamadı.');Object.assign(target,{name,cat,icon,color})}else state.activities.push({id:uid(),name,cat,icon,color});
  if(start)switchActivity(state.activities.at(-1).id);else {save();render()}if(storageOK)toast('Faaliyet kaydedildi');
 });
 wireAppearance(()=>category(val('activityCat')),true);
}
const sameName=(a,b)=>a.trim().toLocaleLowerCase('tr-TR')===b.trim().toLocaleLowerCase('tr-TR');
function addAnalysisType(e=null){
 const past=e?allStoredRecords().filter(r=>categoryType(recordCat(r)).id===e.id).length:0;
 modal(e?'Analiz türünü düzenle':'Yeni analiz türü',field('Analiz türü adı','<input id="typeName" maxlength="80" required value="'+esc(e?.name||'')+'" placeholder="Örn. İsraf">')+field('Verimlilik hesabındaki karşılığı','<select id="typeRole">'+roleOptions(e?.role||'other')+'</select>')+'<p class="small muted">Analiz türünün adı ve dağılımı sana özel. Bu ikinci seçim sadece mevcut verimlilik oranını, planlı mola ve kayıp hesaplarını belirler.</p>'+field('Renk','<div class="row color-row"><input type="color" id="typeColor" value="'+esc(e?.color||'#24588a')+'"></div>')+(e&&past?'<label class="row past-update"><input type="checkbox" id="typeApplyPast"> Bu analiz türüne ait '+past+' eski/aktif kaydı da güncelle</label><p class="small muted">Süre ve notlar değişmez; yalnızca analiz sınıflandırması güncellenir.</p>':''),e?'Kaydet':'Ekle',()=>{
  const name=val('typeName'),role=val('typeRole'),color=val('typeColor');
  if(!name)throw Error('Analiz türü adı gir.');if(!Object.hasOwn(ROLES,role)||!colorOK(color))throw Error('Analiz türü geçersiz.');
  if(state.analysisTypes.some(t=>t.id!==e?.id&&sameName(t.name,name)))throw Error('Bu isimde bir analiz türü zaten var.');
  let t;if(e){t=state.analysisTypes.find(x=>x.id===e.id);if(!t)throw Error('Analiz türü bulunamadı.');Object.assign(t,{name,role,color});state.categories.filter(c=>categoryType(c).id===t.id).forEach(c=>assignType(c,t));if($('typeApplyPast')?.checked)reclassifyRecords(r=>categoryType(recordCat(r)).id===t.id,t)}else {t={id:uid(),name,role,color};state.analysisTypes.push(t)}
  filter='all';save();render();if(storageOK)toast('Analiz türü kaydedildi.');
 });
}
function addLeanTypes(){
 const missing=LEAN_TYPES.filter(p=>!state.analysisTypes.some(t=>sameName(t.name,p.name)));
 if(!missing.length)return toast('Yalın üretim türleri zaten var.');
 modal('Yalın üretim türlerini ekle','<p>'+missing.map(t=>'<b>'+esc(t.name)+'</b>').join('<br>')+'</p><p>Önerilen türler eklenir; mevcut kategoriler ve kayıtlar değiştirilmez. Sonrasında istediğin kategoriyi bu türlere bağlayabilirsin. “Değer katmayan” varsayılan olarak üretken süreye eklenmez; ister değiştirirsin.</p>','Ekle',()=>{
  for(const p of LEAN_TYPES)if(!state.analysisTypes.some(t=>sameName(t.name,p.name)))state.analysisTypes.push({id:uid(),...p});
  save();render();if(storageOK)toast('Yalın üretim analiz türleri eklendi.');
 });
}
function confirmAnalysisTypeDelete(id){
 const t=state.analysisTypes.find(x=>x.id===id);if(!t)return;
 const linked=state.categories.filter(c=>categoryType(c).id===id),others=state.analysisTypes.filter(x=>x.id!==id);
 if(linked.length&&!others.length)return toast('Önce başka bir analiz türü ekle. Bağlı kategoriler boşta kalamaz.');
 modal('Analiz türünü sil','<p><b>'+esc(t.name)+'</b> analiz türü seçeneklerden kaldırılacak. Önceki kayıtların sınıflandırması, süreleri ve notları korunacak.</p>'+(linked.length?field(linked.length+' bağlı kategori için yeni analiz türü','<select id="typeReplacement" required><option value="" disabled selected>Yeni analiz türünü seç</option>'+others.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('')+'</select>'):''),'Sil',()=>{
  const affected=state.categories.filter(c=>categoryType(c).id===id);
  if(affected.length){const replacement=state.analysisTypes.find(x=>x.id!==id&&x.id===$('typeReplacement')?.value);if(!replacement)throw Error('Bağlı kategoriler için yeni analiz türünü seç.');affected.forEach(c=>assignType(c,replacement))}
  state.analysisTypes=state.analysisTypes.filter(x=>x.id!==id);save();render();if(storageOK)toast('Analiz türü kaldırıldı.');
 });dangerSubmit();
}
function addCategory(e=null){
 if(!state.analysisTypes.length){toast('Önce bir analiz türü ekle.');addAnalysisType();return}
 const past=e?allStoredRecords().filter(r=>r.cat===e.id).length:0;
 const selected=e?categoryType(e).id:(state.analysisTypes.find(t=>t.role==='other')||state.analysisTypes[0]).id;
 modal(e?'Kategoriyi düzenle':'Yeni kategori',field('Kategori adı','<input id="categoryName" maxlength="80" required value="'+esc(e?.name||'')+'" placeholder="Örn. Eğitim">')+field('Analiz türü','<select id="categoryType">'+typeOptions(selected)+'</select>')+'<p class="small muted">Türleri Ayarlar → Analiz türleri bölümünde özelleştirebilirsin.</p>'+colorField(e?.color||'#24588a')+iconField(e?.icon||'📋')+appearancePreview+(e&&past?'<label class="row past-update"><input type="checkbox" id="categoryApplyPast"> Bu kategoriye ait '+past+' eski/aktif kayda da seçilen analiz türünü uygula</label><p class="small muted">Kayıtların süreleri, faaliyet adları ve notları korunur.</p>':e?'<p class="small muted">Değişiklikler yeni kayıtlara uygulanır.</p>':''),e?'Kaydet':'Ekle',()=>{
  const name=val('categoryName'),t=state.analysisTypes.find(t=>t.id===val('categoryType')),color=val('customColor'),icon=readIcon()||'●';
  if(!name)throw Error('Kategori adı gir.');if(!t||!colorOK(color)||!iconOK(icon))throw Error('Kategori geçersiz.');
  if(state.categories.some(c=>c.id!==e?.id&&sameName(c.name,name)))throw Error('Bu isimde bir kategori zaten var.');
  if(e){const target=state.categories.find(c=>c.id===e.id);if(!target)throw Error('Kategori bulunamadı.');Object.assign(target,{name,color,icon});assignType(target,t);if($('categoryApplyPast')?.checked)reclassifyRecords(r=>r.cat===target.id,t)}else state.categories.push(assignType({id:uid(),name,color,icon},t));
  filter='all';save();render();if(storageOK)toast('Kategori kaydedildi');
 });wireAppearance(()=>fallbackCat);
}
function dangerSubmit(){const submit=$('modalActions').querySelector('button[type="submit"]');if(submit){submit.classList.remove('primary');submit.classList.add('danger')}}
function confirmActivityDelete(id){
 const a=state.activities.find(a=>a.id===id);if(!a)return;
 modal('Faaliyeti kaldır','<p><b>'+esc(a.name)+'</b> gözlem seçeneklerinden kaldırılacak. Önceki ve devam eden faaliyet kayıtları, süreleri ve notları korunacak.</p>','Kaldır',()=>{
  state.activities=state.activities.filter(a=>a.id!==id);save();render();if(storageOK)toast('Faaliyet kaldırıldı');
 });dangerSubmit();
}
function confirmCategoryDelete(id){
 const c=state.categories.find(c=>c.id===id);if(!c)return;
 const used=state.activities.filter(a=>a.cat===id),others=state.categories.filter(x=>x.id!==id);
 modal('Kategoriyi kaldır','<p><b>'+esc(c.name)+'</b> kategorisi kaldırılacak. Önceki ve aktif kayıtlar korunacak.</p>'+ (used.length?'<p>Bu kategoriye bağlı '+used.length+' faaliyet var.</p>'+field('Bağlı faaliyetler','<select id="categoryReplacement" required><option value="" disabled selected>Ne yapılacağını seç</option>'+others.map(x=>'<option value="move:'+esc(x.id)+'">'+esc(x.name)+' kategorisine taşı</option>').join('')+'<option value="remove">Faaliyet seçeneklerini de kaldır</option></select>'):''),
 'Kaldır',()=>{
  const linked=state.activities.filter(a=>a.cat===id);
  if(linked.length){const action=$('categoryReplacement')?.value;if(action==='remove')state.activities=state.activities.filter(a=>a.cat!==id);else{const target=state.categories.find(x=>'move:'+x.id===action&&x.id!==id);if(!target)throw Error('Bağlı faaliyetlerin ne olacağını seç.');linked.forEach(a=>a.cat=target.id)}}
  state.categories=state.categories.filter(c=>c.id!==id);save();render();if(storageOK)toast('Kategori kaldırıldı');
 });dangerSubmit();
}
function noteDialog({record=null,session=null,general=false,existingNote=null}={}){
 const s=session||current();if(!s)return;const recordTarget=record||(!general&&!existingNote?s.active:null);
 const title=recordTarget?'Faaliyet notu':existingNote?'Notu düzenle':'Vardiya notu';
 modal(title,(recordTarget?'<p class="muted small">'+esc(recordTarget.name)+' · '+time(recordTarget.start)+'</p>':'')+field('Not / açıklama','<textarea id="noteText" maxlength="3000" rows="5" placeholder="Duruş nedeni, gözlem, iyileştirme fikri…">'+esc(recordTarget?.note||existingNote?.text||'')+'</textarea>'),'Kaydet',()=>{const text=val('noteText');if(recordTarget)recordTarget.note=text;else if(existingNote){if(!text)throw Error('Not boş bırakılamaz.');existingNote.text=text}else {if(!text)throw Error('Not yaz.');s.notes.push({id:uid(),time:ts(),text})}save();render();toast('Not kaydedildi')});
}
// A correction edits the existing record; it never creates a new time interval.
const recordSession=()=>tab==='live'?current():viewed();
const localDateTime=t=>{const d=new Date(t),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds())};
function editTimeValue(value,original){
 if(value===localDateTime(original)||value+':00'===localDateTime(original))return original;
 const t=new Date(value).getTime();if(!value||!Number.isFinite(t))throw Error('Geçerli bir tarih ve saat gir.');return t;
}
function applyRecordEdit(sessionId,id,input){
 const s=state.sessions.find(x=>x.id===sessionId),r=s?.active?.id===id?s.active:s?.records.find(x=>x.id===id);
 if(!r)throw Error('Kayıt artık bulunamadı.');
 if(input.wasActive!==(r.end===null))throw Error('Kayıt durumu değişti. Pencereyi kapatıp tekrar aç.');
 const a=input.activityId?state.activities.find(a=>a.id===input.activityId):null;
 if(input.activityId&&!a)throw Error('Seçilen faaliyet artık bulunamadı.');
 const selected=input.categoryChoice,c=selected==='original'?(a?category(a.cat):null):state.categories.find(c=>'cat:'+c.id===selected);
 if(selected!=='original'&&!c)throw Error('Kategori bulunamadı.');
 let start=r.start,end=r.end;
 if(!input.wasActive){
  start=editTimeValue(input.start,r.start);end=editTimeValue(input.end,r.end);
  if(start!==r.start||end!==r.end){
   if(end<=start)throw Error('Bitiş, başlangıçtan sonra olmalı.');
   if(start<s.start||end>(s.end??ts()))throw Error('Kayıt saatleri vardiya süresi içinde olmalı.');
   if(s.records.some(x=>x.id!==id&&start<x.end&&end>x.start)||s.active&&end>s.active.start)throw Error('Bu zaman aralığı başka bir faaliyetle çakışıyor.');
  }
 }
 if(a)Object.assign(r,{activityId:a.id,name:a.name,...activityVisual(a)});
 if(c){r.cat=c.id;r.categorySnapshot=snapshot(c);if(!a||a.cat!==c.id){r.color=c.color;r.icon=c.icon}}
 r.note=input.note;r.start=start;r.end=end;
 if(!input.wasActive)s.records.sort((x,y)=>x.start-y.start||x.end-y.end);
 filter='all';searchText='';save();render();if(storageOK)toast(input.wasActive?'Faaliyet düzeltildi; sayaç devam ediyor.':'Kayıt güncellendi. Analiz yeniden hesaplandı.');
 return r;
}
function editRecord(id){
 const s=recordSession();if(!s)return;const r=s.active?.id===id?s.active:s.records.find(r=>r.id===id);if(!r)return;
 const wasActive=r.end===null,sessionId=s.id;
 const opts=state.activities.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+' · '+esc(category(a.cat).name)+'</option>').join('');
 const timeBody=wasActive?'<div class="correction-info"><span>Başlangıç: '+date(r.start)+' · '+time(r.start)+'</span><b data-live-duration="'+r.start+'">'+duration(ts()-r.start)+'</b><p>Yanlış seçilen faaliyet düzeltilir. Başlangıç saati ve geçen süre korunur; sayaç durmaz.</p></div>':'<div class="grid2 record-times">'+field('Başlangıç','<input id="editStart" type="datetime-local" step="1" required value="'+esc(localDateTime(r.start))+'">')+field('Bitiş','<input id="editEnd" type="datetime-local" step="1" required value="'+esc(localDateTime(r.end))+'">')+'</div><p class="small muted">Saatleri değiştirmezsen mevcut süre korunur. Değiştirirsen analiz güncellenir.</p>';
 modal(wasActive?'Aktif faaliyeti düzelt':'Kaydı düzenle',timeBody+field('Faaliyet','<select id="editActivity"><option value="">Mevcut: '+esc(r.name)+'</option>'+opts+'</select>')+field('Kategori','<select id="editCat"><option value="original">Mevcut: '+esc(recordCat(r).name)+'</option>'+state.categories.map(c=>'<option value="cat:'+esc(c.id)+'">'+esc(c.name)+'</option>').join('')+'</select>')+field('Not / açıklama','<textarea id="editNote" maxlength="3000">'+esc(r.note)+'</textarea>'),wasActive?'Düzelt ve devam et':'Kaydet',()=>{
  applyRecordEdit(sessionId,id,{wasActive,activityId:val('editActivity'),categoryChoice:val('editCat'),note:val('editNote'),start:wasActive?'':val('editStart'),end:wasActive?'':val('editEnd')});
 });
 $('editActivity').onchange=()=>{const a=state.activities.find(a=>a.id===val('editActivity'));$('editCat').value=a?'cat:'+a.cat:'original'};
}
function confirmSessionDelete(id){
 const s=state.sessions.find(x=>x.id===id);if(!s)return;
 if(s.end===null){toast('Aktif vardiyayı silmek için önce vardiyayı bitir.');return}
 const body='<p><b>'+esc(s.operator||'Operatör belirtilmedi')+'</b><br><span class="muted">'+date(s.start)+' · '+time(s.start)+' – '+time(s.end)+'</span></p>'+
 '<div class="grid2"><div class="stat"><span class="small muted">Faaliyet kaydı</span><b>'+s.records.length+'</b></div><div class="stat"><span class="small muted">Not</span><b>'+notesCount(s)+'</b></div></div>'+
 '<p>Bu gözlem, tüm faaliyet kayıtları ve notlarıyla birlikte kalıcı olarak silinecek. Diğer vardiyalara dokunulmayacak.</p>'+
 '<p class="small muted">İstersen silmeden önce tüm kayıtların JSON yedeğini al.</p>';
 modal('Vardiyayı tamamen sil',body,'Vardiyayı sil',()=>{
  const i=state.sessions.findIndex(x=>x.id===id);
  if(i<0)throw Error('Vardiya artık bulunamadı.');
  if(state.sessions[i].end===null)throw Error('Aktif vardiya silinemez.');
  state.sessions.splice(i,1);
  if(viewId===id)viewId=current()?.id||state.sessions.at(-1)?.id||null;
  filter='all';searchText='';
  save();render();if(storageOK)toast('Vardiya ve tüm kayıtları silindi.');
 },'<button type="button" class="button" data-backup-now>JSON yedeği al</button>');
 const submit=$('modalActions').querySelector('button[type="submit"]');if(submit){submit.classList.remove('primary');submit.classList.add('danger')}
 const backupButton=$('modalActions').querySelector('[data-backup-now]');if(backupButton)backupButton.onclick=backup;
}
function confirmRecordDelete(id){
 const s=recordSession();if(!s)return;const active=s.active?.id===id,r=active?s.active:s.records.find(r=>r.id===id);if(!r)return;
 const sessionId=s.id,snapshotDuration=duration((r.end??ts())-r.start);
 const body='<p><b>'+esc(r.name)+'</b><br><span class="muted">'+date(r.start)+' · '+time(r.start)+' · '+snapshotDuration+'</span></p><p>Bu faaliyet kaydı ve varsa notu kalıcı olarak silinecek. Silinen süre analizde kayıtsız süre olarak kalır; vardiya süresi değişmez.</p>'+(active?'<div class="notice">Bu aktif kayıt. Silince mevcut faaliyet sayacı durur; vardiya açık kalır. Yeni bir faaliyet seçerek kayda devam edebilirsin.</div>':'');
 modal('Faaliyet kaydını sil',body,'Sil',()=>{
  const target=state.sessions.find(x=>x.id===sessionId);if(!target)throw Error('Vardiya artık bulunamadı.');
  if(target.active?.id===id)target.active=null;
  else {const i=target.records.findIndex(x=>x.id===id);if(i<0)throw Error('Kayıt artık bulunamadı.');target.records.splice(i,1)}
  filter='all';searchText='';save();render();if(storageOK)toast('Faaliyet kaydı silindi. Analiz güncellendi.');
 });
 const submit=$('modalActions').querySelector('button[type="submit"]');if(submit){submit.classList.remove('primary');submit.classList.add('danger')}
}
function confirmNoteDelete(id){
 const s=viewed(),n=s?.notes.find(x=>x.id===id);if(!n)return;const sessionId=s.id;
 modal('Vardiya notunu sil','<p class="small muted">'+date(n.time)+' · '+time(n.time)+'</p><div class="note-preview">'+esc(n.text)+'</div><p>Bu not kalıcı olarak silinecek. Faaliyet kayıtları ve süreleri değişmez.</p>','Sil',()=>{
  const target=state.sessions.find(x=>x.id===sessionId);if(!target)throw Error('Vardiya artık bulunamadı.');
  const i=target.notes.findIndex(x=>x.id===id);if(i<0)throw Error('Not artık bulunamadı.');target.notes.splice(i,1);save();render();if(storageOK)toast('Vardiya notu silindi.');
 });
 const submit=$('modalActions').querySelector('button[type="submit"]');if(submit){submit.classList.remove('primary');submit.classList.add('danger')}
}
function csvCell(x){let s=String(x??'');if(/^[\s]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
function download(filename,text,type){const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
const decimal=(n,digits=2)=>Number(n).toFixed(digits).replace('.',',');
function csvRows(s,now=ts()){
 const d=stat(s,now),base=[s.operator,s.observer,s.shift],shiftStatus=s.end===null?'Aktif':'Tamamlandı';
 const header=['Operatör','Gözlemci','Vardiya','Tarih','Başlangıç','Bitiş','Faaliyet / gösterge','Kategori','Süre (sn)','Süre (dk)','Not','Durum','Bölüm','Analiz türü','Vardiya payı (%)','Adet','Oran (%)','Bitiş tarihi','Hesaplama grubu'];
 const pct=ms=>d.total?decimal(100*ms/d.total,1):'';
 const seconds=ms=>decimal(ms/1000,3),minutes=ms=>decimal(ms/60000);
 const rows=[header];
 for(const r of d.records){const c=recordCat(r),t=categoryType(c),ms=r.end-r.start;rows.push([...base,date(r.start),time(r.start),time(r.end),r.name,c.name,seconds(ms),minutes(ms),r.note,r.active?'Aktif (aktarım anı)':'Tamamlandı','Kayıt',t.name,pct(ms),'','',date(r.end),ROLES[t.role]])}
 for(const n of s.notes)rows.push([...base,date(n.time),time(n.time),'','Vardiya notu','','','',n.text,'Not','Vardiya notu','','','','','','']);
 const summary=(label,ms=null,{section='Analiz özeti',cat='',type='',role='',count='',ratio='',note=''}={})=>rows.push([...base,date(s.start),time(s.start),time(s.end??now),label,cat,ms===null?'':seconds(ms),ms===null?'':minutes(ms),note,shiftStatus,section,type,ms===null?'':pct(ms),count,ratio,date(s.end??now),role]);
 summary('Toplam vardiya süresi',d.total);
 summary('Gözlenen süre',d.logged);
 summary('Üretken süre',d.totals.work);
 summary('Gerekli destek süresi',d.totals.support);
 summary('Kayıp / duruş',d.totals.loss);
 summary('Planlı mola',d.totals.break);
 summary('Diğer süre',d.totals.other);
 summary('Kayıtsız süre',d.unlogged);
 summary('Planlı molalar hariç süre',d.available);
 summary('Üretken + gerekli destek oranı',null,{ratio:decimal(d.ratio,1),note:'(Üretken + gerekli destek) / (vardiya süresi − planlı mola). OEE değildir.'});
 summary('Faaliyet kaydı adedi',null,{count:d.records.length});
 summary('Not adedi',null,{count:notesCount(s)});
 for(const t of d.types)summary(t.name,t.ms,{section:'Analiz türü dağılımı',type:t.name,role:ROLES[t.role],count:t.count});
 for(const c of d.groups)summary(c.name,c.ms,{section:'Kategori analizi',cat:c.name,type:categoryType(c).name,role:ROLES[c.role]});
 for(const b of d.by)summary(b.name,b.ms,{section:'Faaliyet analizi',cat:b.category,type:b.analysisName,role:ROLES[b.role],count:b.count});
 return rows;
}
function exportCSV(){
 const s=viewed();if(!s)return toast('Aktarılacak vardiya yok');
 const now=ts(),rows=csvRows(s,now),filename='Vardiya_'+date(s.start).split('.').reverse().join('-')+'_Analiz.csv';
 download(filename,'\uFEFF'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n'),'text/csv;charset=utf-8');
 toast('Kayıtlar ve analiz CSV dosyasında hazır.');
}
function backup(){download('Vardiya_Yedek_'+date(ts()).replace(/\./g,'-')+'.json',JSON.stringify(state,null,2),'application/json');toast('Yedek dosyası hazır')}
$('importFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const data=validateState(JSON.parse(await f.text()));modal('Yedeği geri yükle','<p>Bu işlem cihazdaki mevcut kayıtları <strong>yedek dosyasındaki verilerle değiştirir.</strong> Önce mevcut verilerini yedeklemeni öneririz.</p><p>'+data.sessions.length+' vardiya ve '+data.activities.length+' faaliyet seçeneği yüklenecek.</p>','Geri yükle',()=>{state=data;viewId=null;save();tab='live';render();toast('Yedek geri yüklendi')},'<button type="button" class="button" data-backup-now>Mevcut veriyi yedekle</button>');document.querySelector('[data-backup-now]').onclick=backup}catch(err){toast('Yükleme hatası: '+err.message)}});
function installHelp(){modal('Ana ekrana ekle','<p><b>iPhone / Safari:</b> Uygulamayı Safari’de aç. Paylaş menüsünden “Ana Ekrana Ekle” seç.</p><p><b>Android / Chrome:</b> Üç nokta menüsünden “Uygulamayı yükle” veya “Ana ekrana ekle” seç.</p><div class="notice">Ana ekrandan açılan uygulamada ilk kullanımdan önce kısa bir test kaydı yap. Tarayıcı/telefon verileri temizlenirse kayıtlar silinebilir; JSON yedeği al.</div>','Tamam',()=>{});}
function changeTab(newTab){tab=newTab;searchText='';filter='all';if(newTab==='live')viewId=current()?.id||null;render();const scroll=$('scrollArea');if(scroll)scroll.scrollTop=0;else window.scrollTo({top:0})}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tab){changeTab(b.dataset.tab);return}
 if(b.dataset.activity){switchActivity(b.dataset.activity);return}
 if(b.dataset.edit){editRecord(b.dataset.edit);return}
 if(b.dataset.recordDelete){confirmRecordDelete(b.dataset.recordDelete);return}
 if(b.dataset.noteDelete){confirmNoteDelete(b.dataset.noteDelete);return}
 if(b.dataset.filter){filter=b.dataset.filter;render();return}
 if(b.dataset.activityEdit){const a=state.activities.find(x=>x.id===b.dataset.activityEdit);if(a)addActivity(a);return}
 if(b.dataset.activityDelete){confirmActivityDelete(b.dataset.activityDelete);return}
 if(b.dataset.typeEdit){const t=state.analysisTypes.find(x=>x.id===b.dataset.typeEdit);if(t)addAnalysisType(t);return}
 if(b.dataset.typeDelete){confirmAnalysisTypeDelete(b.dataset.typeDelete);return}
 if(b.dataset.categoryEdit){const c=state.categories.find(x=>x.id===b.dataset.categoryEdit);if(c)addCategory(c);return}
 if(b.dataset.categoryDelete){confirmCategoryDelete(b.dataset.categoryDelete);return}
 if(b.dataset.noteEdit){const s=viewed();noteDialog({session:s,existingNote:s.notes.find(n=>n.id===b.dataset.noteEdit),general:true});return}
 if(b.dataset.sessionDelete){confirmSessionDelete(b.dataset.sessionDelete);return}
 if(b.dataset.session){viewId=b.dataset.session;changeTab('report');return}
 switch(b.dataset.action){
 case 'profile':configureProfile();break;
 case 'addActivity':addActivity();break;
 case 'addCategory':addCategory();break;
 case 'addAnalysisType':addAnalysisType();break;
 case 'leanTypes':addLeanTypes();break;
 case 'note':noteDialog();break;
 case 'generalNote':noteDialog({session:viewed(),general:true});break;
 case 'finish':modal('Vardiyayı bitir','<p>Aktif faaliyet sonlandırılacak ve tüm vardiya kayıtları saklanacak. Sonrasında yeni bir faaliyet seçerek yeni vardiya başlatabilirsin.</p>','Vardiyayı bitir',stopSession);break;
 case 'openLogs':viewId=current()?.id||null;changeTab('logs');break;
 case 'openLive':changeTab('live');break;
 case 'exportCSV':exportCSV();break;
 case 'backup':backup();break;
 case 'import':$('importFile').click();break;
 case 'install':installHelp();break;
 }
});
document.addEventListener('change',e=>{
 if(e.target.id==='sessionSelect'){viewId=e.target.value;filter='all';searchText='';render()}
});
document.addEventListener('input',e=>{
 if(e.target.id==='logSearch'){searchText=e.target.value;const s=viewed(),rec=getRecords(s).reverse().filter(r=>matchesFilter(r)&&[r.name,r.note].join(' ').toLocaleLowerCase('tr-TR').includes(searchText.toLocaleLowerCase('tr-TR')));$('recordList').innerHTML=rec.length?rec.map(recordHTML).join(''):'<div class="empty">Eşleşen kayıt yok.</div>'}
});
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){try{state=validateState(JSON.parse(e.newValue));storageOK=true;if(!$('modal').open)render()}catch(err){console.error(err)}}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();if(tab==='report'&&!$('modal').open)render()}});
window.addEventListener('pageshow',()=>{tick();if(tab==='report'&&!$('modal').open)render()});
setInterval(tick,250);
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline cache:',e));
render();
