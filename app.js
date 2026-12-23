'use strict';
const KEY='vardiya-cnc-local-v1';
const CATS={work:'Üretken',support:'Destek',loss:'Kayıp / duruş',break:'Planlı mola',other:'Diğer / incele'};
const INITIAL=[
 ['load','ÜR','Üretim / yükleme','work'],['setup','AY','Tezgâh ayarı','support'],
 ['measure','ÖL','Ölçüm / kontrol','support'],['program','PR','Programlama','support'],
 ['wheel','TD','Taş değişimi','support'],['clean','TM','Temizlik','support'],
 ['wait','MB','Malzeme bekleme','loss'],['alarm','AR','Arıza / alarm','loss'],
 ['approval','ON','Onay bekleme','loss'],['search','TA','Ekipman arama','loss'],
 ['talk','İL','İş iletişimi','support'],['break','ML','Mola','break'],['unexpected','BD','Beklenmedik duruş','loss'],['other','Dİ','Diğer faaliyet','other']
].map(([id,code,name,cat])=>({id,code,name,cat}));
const fresh=()=>({version:1,activities:INITIAL.map(x=>({...x})),machines:['Genel'],selectedMachine:'Genel',profile:{operator:'',observer:'',shift:''},sessions:[],currentId:null});
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
const safeCat=c=>Object.hasOwn(CATS,c)?c:'other';
const ts=()=>Date.now();
const time=t=>Number.isFinite(t)?new Date(t).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'—';
const date=t=>Number.isFinite(t)?new Date(t).toLocaleDateString('tr-TR',{day:'2-digit',month:'2-digit',year:'numeric'}):'—';
const duration=ms=>{let x=Math.max(0,Math.floor(ms/1000)||0);return [Math.floor(x/3600),Math.floor(x%3600/60),x%60].map(n=>String(n).padStart(2,'0')).join(':')};
const mins=ms=>{let s=Math.max(0,Math.round(ms/1000)||0);return s>=3600?Math.floor(s/3600)+' sa '+Math.floor(s%3600/60)+' dk':s>=60?Math.floor(s/60)+' dk '+s%60+' sn':s+' sn'};
function validateState(d){
 if(!d||d.version!==1||!Array.isArray(d.activities)||!Array.isArray(d.machines)||!Array.isArray(d.sessions)||!d.profile||typeof d.profile!=='object')throw Error('Dosya biçimi geçersiz.');
 if(d.activities.some(a=>!a||typeof a.id!=='string'||typeof a.name!=='string'||typeof a.code!=='string'||!Object.hasOwn(CATS,a.cat)))throw Error('Faaliyetler geçersiz.');
 if(new Set(d.activities.map(a=>a.id)).size!==d.activities.length||!d.machines.length||d.machines.some(m=>typeof m!=='string'||!m.trim()))throw Error('Ayarlar geçersiz.');
 const validRecord=r=>r&&typeof r.id==='string'&&typeof r.name==='string'&&typeof r.machine==='string'&&Object.hasOwn(CATS,r.cat)&&Number.isFinite(r.start)&&(r.end===null||Number.isFinite(r.end)&&r.end>=r.start)&&typeof r.note==='string';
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
 s.active={id:uid(),activityId:a.id,code:a.code,name:a.name,cat:a.cat,start:t,end:null,machine:'',note:''};
 save();render();return s.active;
}
function stopSession(){const s=current();if(!s)return;const t=Math.max(ts(),s.start,s.active?.start??0,s.records.at(-1)?.end??0);closeActivity(s,t);s.end=t;state.currentId=null;viewId=s.id;save();tab='report';render();toast('Vardiya tamamlandı ve kaydedildi.')}
function getRecords(s,now=ts()){return s?[...s.records,...(s.active?[{...s.active,end:Math.max(now,s.active.start),active:true}]:[])]:[]}
function stat(s,now=ts()){
 const records=getRecords(s,now),totals=Object.fromEntries(Object.keys(CATS).map(k=>[k,0]));const by=new Map();
 for(const r of records){const ms=Math.max(0,r.end-r.start);totals[safeCat(r.cat)]+=ms;const key=r.name+'|'+safeCat(r.cat);const b=by.get(key)||{name:r.name,cat:safeCat(r.cat),ms:0,count:0};b.ms+=ms;b.count++;by.set(key,b)}
 const logged=Object.values(totals).reduce((a,b)=>a+b,0),total=s?Math.max(0,(s.end??now)-s.start):0,unlogged=Math.max(0,total-logged),available=Math.max(0,total-totals.break);return {records,totals,logged,total,unlogged,available,by:[...by.values()].sort((a,b)=>b.ms-a.ms)};
}
const catOptions=(selected='support')=>Object.entries(CATS).map(([k,v])=>'<option value="'+k+'" '+(selected===k?'selected':'')+'>'+v+'</option>').join('');
const field=(label,content)=>'<div class="field"><label>'+label+'</label>'+content+'</div>';
const button=(label,action,classes='')=>'<button type="button" class="button '+classes+'" data-action="'+action+'">'+label+'</button>';
const notesCount=s=>s?s.notes.length+s.records.filter(r=>r.note).length+(s.active?.note?1:0):0;
function render(){
 storageStatus();document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('selected',b.dataset.tab===tab));
 const m=$('main');m.innerHTML=tab==='live'?liveHTML():tab==='logs'?logsHTML():tab==='report'?reportHTML():settingsHTML();tick();
}
function liveHTML(){
 const s=current(),a=s?.active,cat=a?safeCat(a.cat):'other',sessionName=s?[s.operator,s.shift].filter(Boolean).join(' • '):'';
 const recent=s?s.records.slice(-3).reverse():[];
 return '<div class="row spread wrap" style="margin-bottom:12px"><div><div class="label">ZAMAN ETÜDÜ</div><h1>Canlı gözlem</h1></div><button class="button compact" data-action="profile">Vardiya bilgisi</button></div>'+
 (!storageOK?'<div class="notice">Yerel depolama sorunu var. Verilerini kaybetmemek için JSON yedeği al.</div>':'')+
 '<section class="hero panel"><div class="row spread"><div class="state '+(a?'':'idle')+'"><i></i>'+(a?'KAYIT DEVAM EDİYOR':s?'VARDİYA AÇIK':'GÖZLEM HAZIR')+'</div><span class="small muted">'+(s?'Başlangıç '+time(s.start).slice(0,5):date(ts()))+'</span></div>'+
 '<div class="active-title">'+(a?esc(a.name):'Faaliyet seç')+'</div><div class="timer" id="runningTime">'+duration(a?ts()-a.start:0)+'</div>'+
 (a?'<div class="row wrap"><span class="pill cat-'+cat+'" style="background:var(--tint);color:var(--cat)">'+CATS[cat]+'</span></div>':'')+
 (a?.note?'<div class="activity-note">'+esc(a.note)+'</div>':'')+
 '<div class="hero-meta"><div><span class="label">Vardiya süresi</span><b id="shiftTime">'+duration(s?ts()-s.start:0)+'</b></div><div><span class="label">Kayıt</span><b>'+(s?s.records.length+(a?1:0):0)+'</b></div></div>'+
 (sessionName?'<p class="small muted">'+esc(sessionName)+'</p>':'')+
 '<div class="row" style="margin-top:14px"><button class="button grow" data-action="note" '+(!s?'disabled':'')+'>＋ Not ekle</button><button class="button danger grow" data-action="finish" '+(!s?'disabled':'')+'>■ Vardiyayı bitir</button></div></section>'+
 '<div class="quick"><button class="button full" data-action="addActivity">＋ Yeni faaliyet</button></div>'+
 '<div class="section-title"><h2 class="heading">Faaliyetler</h2><span class="small muted">Tek dokunuşla geçiş</span></div>'+
 '<div class="activity-grid">'+state.activities.filter(x=>x.id!=='unexpected').map(x=>'<button class="activity cat-'+safeCat(x.cat)+(a?.activityId===x.id?' active':'')+'" data-activity="'+esc(x.id)+'"><span class="code">'+esc(x.code)+'</span><span class="grow"><span class="name">'+esc(x.name)+'</span><span class="sub">'+esc(CATS[x.cat])+'</span></span></button>').join('')+'</div>'+
 (recent.length?'<div class="section-title"><h2 class="heading">Son kayıtlar</h2>'+button('Tümü','openLogs','compact')+'</div><section class="panel">'+recent.map(recordHTML).join('')+'</section>':'')+
 '<p class="small muted" style="margin-top:15px">Telefonu kilitleyebilir veya başka uygulamaya geçebilirsin. Aktif süre, başlangıç saatinden hesaplanır.</p>';
}
function recordHTML(r){
 const edit='<button class="icon-btn" aria-label="Kaydı düzenle" data-edit="'+esc(r.id)+'">✎</button>';
 const actions=tab==='logs'?'<div class="row record-actions"><button type="button" class="button compact" data-edit="'+esc(r.id)+'">✎ Düzenle</button><button type="button" class="button danger compact" aria-label="Kaydı sil" data-record-delete="'+esc(r.id)+'">Sil</button></div>':'';
 return '<div class="entry cat-'+safeCat(r.cat)+'"><div class="row spread"><div class="grow"><div class="entry-title"><span class="dot"></span>'+esc(r.name)+(r.active?' <span class="pill">Aktif</span>':'')+'</div><div class="entry-meta">'+time(r.start)+' – '+(r.active?'Devam ediyor':time(r.end))+'</div></div><span class="duration">'+duration(r.end-r.start)+'</span>'+(tab==='logs'?'':edit)+'</div>'+(r.note?'<div class="note">'+esc(r.note)+'</div>':'')+actions+'</div>';
}
function sessionSelector(s){return '<div class="field" style="margin-top:7px"><div class="row spread session-select-head"><label for="sessionSelect">Gözlem / vardiya</label>'+(s&&s.end!==null?'<button type="button" class="button danger compact" data-session-delete="'+esc(s.id)+'">Vardiyayı sil</button>':'')+'</div><select id="sessionSelect">'+state.sessions.slice().reverse().map(x=>'<option value="'+esc(x.id)+'" '+(s?.id===x.id?'selected':'')+'>'+date(x.start)+' '+time(x.start).slice(0,5)+' · '+esc(x.operator||'Operatör belirtilmedi')+(x.end===null?' (aktif)':'')+'</option>').join('')+'</select></div>'}
function logsHTML(){
 const s=viewed();if(!s)return '<h1>Kayıtlar</h1><section class="panel" style="margin-top:14px"><div class="empty"><b>Henüz kayıt yok</b>Gözlem ekranında bir faaliyet seçerek başla.</div>'+button('Gözleme dön','openLive','primary full')+'</section>';
 const rec=getRecords(s).reverse().filter(r=>(filter==='all'||r.cat===filter)&&(!searchText||[r.name,r.note].join(' ').toLocaleLowerCase('tr-TR').includes(searchText.toLocaleLowerCase('tr-TR'))));
 const notes=s.notes.slice().reverse().filter(n=>!searchText||n.text.toLocaleLowerCase('tr-TR').includes(searchText.toLocaleLowerCase('tr-TR')));
 return '<div class="row spread"><h1>Kayıtlar</h1>'+button('CSV aktar','exportCSV','compact')+'</div>'+sessionSelector(s)+
 '<div class="field"><input id="logSearch" placeholder="Faaliyet veya not ara" value="'+esc(searchText)+'" /></div>'+
 '<div class="chips">'+[['all','Tümü'],...Object.entries(CATS)].map(([k,v])=>'<button class="chip '+(filter===k?'on':'')+'" data-filter="'+k+'">'+v+'</button>').join('')+'</div>'+
 '<section class="panel"><div class="row spread"><h2 class="heading">Faaliyet geçmişi</h2><span class="pill">'+rec.length+' kayıt</span></div><div id="recordList">'+(rec.length?rec.map(recordHTML).join(''):'<div class="empty">Eşleşen kayıt yok.</div>')+'</div></section>'+
 '<section class="panel"><div class="row spread"><h2 class="heading">Vardiya notları</h2><button class="button compact" data-action="generalNote">＋ Not</button></div>'+(notes.length?notes.map(n=>'<div class="entry"><div class="row spread"><span class="small muted">'+time(n.time)+' · '+date(n.time)+'</span><div class="row note-actions"><button class="icon-btn" data-note-edit="'+esc(n.id)+'" aria-label="Notu düzenle">✎</button><button type="button" class="button danger compact" data-note-delete="'+esc(n.id)+'" aria-label="Notu sil">Sil</button></div></div><div class="note">'+esc(n.text)+'</div></div>').join(''):'<div class="empty">Henüz vardiya notu yok.</div>')+'</section>';
}
function reportHTML(){
 const s=viewed();if(!s)return '<h1>Vardiya analizi</h1><section class="panel" style="margin-top:14px"><div class="empty"><b>Henüz veri yok</b>Gözlem başladıktan sonra süre analizi burada oluşacak.</div>'+button('Gözleme dön','openLive','primary full')+'</section>';
 const d=stat(s),denom=d.total||1,pct=x=>(x/denom*100).toLocaleString('tr-TR',{maximumFractionDigits:1})+'%';
 const ratio=d.available?Math.min(100,100*(d.totals.work+d.totals.support)/d.available):0;
 return '<div class="row spread"><h1>Vardiya analizi</h1>'+button('CSV aktar','exportCSV','compact')+'</div>'+sessionSelector(s)+
 '<section class="panel"><div class="row spread"><h2 class="heading">Özet</h2><span class="pill">'+(s.end?'Tamamlandı':'Devam ediyor')+'</span></div><div class="report-grid" style="margin-top:12px"><div class="stat"><span class="small muted">Toplam süre</span><b>'+mins(d.total)+'</b></div><div class="stat"><span class="small muted">Gözlenen süre</span><b>'+mins(d.logged)+'</b></div><div class="stat"><span class="small muted">Kayıp / duruş</span><b style="color:#ad3d35">'+mins(d.totals.loss)+'</b></div><div class="stat"><span class="small muted">Faaliyet / not</span><b>'+d.records.length+' / '+notesCount(s)+'</b></div></div><div class="divider"></div><span class="label">Üretken + gerekli destek oranı</span><div style="font-size:30px;font-weight:800;margin-top:4px">'+ratio.toLocaleString('tr-TR',{maximumFractionDigits:1})+'%</div><p class="small muted">Üretken ve destek faaliyetleri / (vardiya süresi − planlı mola). Kayıtsız ve diğer süreler paya dahil değildir; bu oran makine OEE değeri değildir.</p></section>'+
 '<section class="panel"><h2 class="heading">Zaman dağılımı</h2><div class="stackbar">'+Object.entries(d.totals).filter(([k,v])=>v>0).map(([k,v])=>'<span class="cat-'+k+'" style="width:'+v/denom*100+'%"></span>').join('')+'</div>'+
 Object.entries(d.totals).map(([k,v])=>'<div class="reportline cat-'+k+'"><div class="row"><span class="dot"></span><span class="grow">'+CATS[k]+'</span><b>'+mins(v)+'</b><span class="small muted" style="min-width:54px;text-align:right">'+pct(v)+'</span></div></div>').join('')+'<div class="reportline row"><span class="grow muted">Kayıtsız süre</span><b>'+mins(d.unlogged)+'</b><span class="small muted">'+pct(d.unlogged)+'</span></div></section>'+
 '<section class="panel"><h2 class="heading">Faaliyete göre süre</h2>'+(d.by.length?d.by.map(b=>'<div class="reportline cat-'+b.cat+'"><div class="row"><span class="grow">'+esc(b.name)+' <span class="small muted">×'+b.count+'</span></span><b>'+mins(b.ms)+'</b></div><div class="bar"><span style="width:'+Math.min(100,b.ms/denom*100)+'%"></span></div></div>').join(''):'<div class="empty">Henüz faaliyet yok.</div>')+'</section>'+
 '<section class="panel"><h2 class="heading">Duruş ve kayıp kayıtları</h2>'+(d.records.some(r=>r.cat==='loss')?d.records.filter(r=>r.cat==='loss').reverse().map(recordHTML).join(''):'<div class="empty">Kayıp / duruş kaydı yok.</div>')+'</section>'+
 '<div class="notice">Planlı molaları kayıp olarak değerlendirme. Sonuçlar gözlem sürecini gösterir; çalışan performansı veya makine verimliliği tek başına bu veriden çıkarılmamalıdır.</div>';
}
function settingsHTML(){
 const s=current();
 return '<h1>Ayarlar</h1><section class="panel" style="margin-top:14px"><div class="row spread"><h2 class="heading">Vardiya bilgisi</h2>'+button('Düzenle','profile','compact')+'</div><p>'+esc(s?.operator||state.profile.operator||'Operatör belirtilmedi')+'<br><span class="muted small">'+esc(s?.shift||state.profile.shift||'Vardiya belirtilmedi')+' · Gözlemci: '+esc(s?.observer||state.profile.observer||'—')+'</span></p></section>'+
 '<section class="panel"><div class="row spread"><h2 class="heading">Faaliyet seçenekleri</h2>'+button('＋ Ekle','addActivity','compact')+'</div><p class="section-sub">Özel seçenekler sonraki vardiyalarda da kullanılabilir.</p>'+state.activities.filter(a=>a.id!=='unexpected').map(a=>'<div class="entry cat-'+safeCat(a.cat)+'"><div class="row"><span class="dot"></span><span class="grow"><b>'+esc(a.code)+' · '+esc(a.name)+'</b><br><span class="small muted">'+CATS[a.cat]+'</span></span><button class="icon-btn" aria-label="Faaliyeti düzenle" data-activity-edit="'+esc(a.id)+'">✎</button></div></div>').join('')+'</section>'+
 '<section class="panel"><h2 class="heading">Yedek ve aktarım</h2><p class="section-sub">Veriler yalnızca bu tarayıcıda saklanır. Düzenli olarak yedek al.</p><div class="list">'+button('Tüm verileri JSON olarak yedekle','backup','full primary')+button('JSON yedeğini geri yükle','import','full')+button('Ana ekrana ekleme talimatı','install','full')+'</div></section>'+
 '<section class="panel"><h2 class="heading">Geçmiş vardiyalar</h2><p class="section-sub">'+state.sessions.length+' gözlem</p>'+(state.sessions.length?state.sessions.slice().reverse().map(x=>'<div class="session-item"><div class="row"><div class="grow"><b>'+date(x.start)+' · '+time(x.start).slice(0,5)+'</b><span class="small muted">'+esc(x.operator||'Operatör belirtilmedi')+' · '+(x.end?mins(x.end-x.start):'Aktif')+'</span></div><div class="row session-actions"><button class="button compact" data-session="'+esc(x.id)+'">Aç</button>'+(x.end!==null?'<button type="button" class="button danger compact" aria-label="Vardiyayı sil" data-session-delete="'+esc(x.id)+'">Sil</button>':'')+'</div></div></div>').join(''):'<p class="muted">Gözlem yapılmadı.</p>')+'</section>';
}
function tick(){
 const s=current(),a=s?.active,t=ts();if($('runningTime'))$('runningTime').textContent=duration(a?t-a.start:0);if($('shiftTime'))$('shiftTime').textContent=duration(s?t-s.start:0);
}
function modal(title,body,saveLabel,onSave,extra=''){
 $('modalTitle').textContent=title;$('modalBody').innerHTML=body;$('modalActions').innerHTML=extra+'<button type="button" class="button" id="modalCancel">Vazgeç</button><button type="submit" class="button primary">'+esc(saveLabel)+'</button>';modalSave=onSave;if(!$('modal').open)$('modal').showModal();
 $('modalCancel').onclick=()=>closeModal();
}
function closeModal(){if($('modal').open)$('modal').close();modalSave=null}
$('modalClose').onclick=closeModal;
$('modal').addEventListener('close',()=>{modalSave=null});
$('modalForm').addEventListener('submit',e=>{e.preventDefault();try{if(modalSave&&modalSave()!==false)closeModal()}catch(err){toast(err.message||'İşlem yapılamadı')}})
const val=id=>$(id).value.trim();
function configureProfile(){
 const s=current(),p=s||state.profile;
 modal('Vardiya bilgisi',field('Operatör','<input id="op" maxlength="120" value="'+esc(p.operator||'')+'" placeholder="Ad, soyad veya sicil no">')+field('Gözlemci','<input id="observer" maxlength="120" value="'+esc(p.observer||'')+'" placeholder="Gözlemci adı">')+field('Vardiya','<input id="shift" maxlength="80" value="'+esc(p.shift||'')+'" placeholder="08:00 – 16:00">'),'Kaydet',()=>{state.profile={operator:val('op'),observer:val('observer'),shift:val('shift')};if(s)Object.assign(s,state.profile);save();render();toast('Vardiya bilgisi kaydedildi')});
}
function addActivity(existing=null){
 const e=existing;
 modal(e?'Faaliyeti düzenle':'Yeni faaliyet ekle',field('Faaliyet adı','<input id="activityName" maxlength="80" required value="'+esc(e?.name||'')+'" placeholder="Örn. Robot ayarı">')+field('Kısa kod (isteğe bağlı)','<input id="activityCode" maxlength="5" value="'+esc(e?.code||'')+'" placeholder="RA">')+field('Kategori','<select id="activityCat">'+catOptions(e?.cat||'other')+'</select>')+(!e?'<label class="row" style="margin-top:14px"><input id="startNew" type="checkbox" '+(tab==='live'?'checked':'')+'> Ekler eklemez faaliyeti başlat</label>':'<p class="small muted">Eski kayıtların isim ve kategorileri değişmez.</p>'),e?'Kaydet':'Ekle',()=>{const name=val('activityName');if(!name)throw Error('Faaliyet adı gir.');const code=val('activityCode')||name.split(/\s+/).map(s=>s[0]).join('').slice(0,3).toLocaleUpperCase('tr-TR')||'Y';const cat=val('activityCat');const start=!e&&$('startNew').checked;if(e)Object.assign(e,{name,code,cat});else state.activities.push({id:uid(),name,code,cat});if(start)switchActivity(state.activities.at(-1).id);else {save();render()}toast('Faaliyet kaydedildi')});
}
function noteDialog({record=null,session=null,general=false,existingNote=null}={}){
 const s=session||current();if(!s)return;const recordTarget=record||(!general&&!existingNote?s.active:null);
 const title=recordTarget?'Faaliyet notu':existingNote?'Notu düzenle':'Vardiya notu';
 modal(title,(recordTarget?'<p class="muted small">'+esc(recordTarget.name)+' · '+time(recordTarget.start)+'</p>':'')+field('Not / açıklama','<textarea id="noteText" maxlength="3000" rows="5" placeholder="Duruş nedeni, gözlem, iyileştirme fikri…">'+esc(recordTarget?.note||existingNote?.text||'')+'</textarea>'),'Kaydet',()=>{const text=val('noteText');if(recordTarget)recordTarget.note=text;else if(existingNote){if(!text)throw Error('Not boş bırakılamaz.');existingNote.text=text}else {if(!text)throw Error('Not yaz.');s.notes.push({id:uid(),time:ts(),text})}save();render();toast('Not kaydedildi')});
}
function editRecord(id){
 let s=tab==='live'?current():viewed();if(!s)return;let r=s.active?.id===id?s.active:s.records.find(r=>r.id===id);if(!r)return;
 const opts=state.activities.map(a=>'<option value="'+esc(a.id)+'" '+(a.id===r.activityId?'selected':'')+'>'+esc(a.name)+'</option>').join('');
 modal('Kaydı düzenle','<p class="small muted">'+date(r.start)+' · '+time(r.start)+' – '+(r.end===null?'Aktif':time(r.end))+'</p>'+field('Faaliyet','<select id="editActivity"><option value="">Mevcut: '+esc(r.name)+'</option>'+opts+'</select>')+field('Kategori','<select id="editCat">'+catOptions(r.cat)+'</select>')+field('Not / açıklama','<textarea id="editNote" maxlength="3000">'+esc(r.note)+'</textarea>'),'Kaydet',()=>{const a=state.activities.find(a=>a.id===val('editActivity'));if(a)Object.assign(r,{activityId:a.id,name:a.name,code:a.code});r.cat=val('editCat');r.note=val('editNote');save();render();toast('Kayıt güncellendi')});
 $('editActivity').value='';$('editActivity').onchange=()=>{const a=state.activities.find(a=>a.id===val('editActivity'));if(a)$('editCat').value=a.cat};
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
 const s=viewed();if(!s)return;const active=s.active?.id===id,r=active?s.active:s.records.find(r=>r.id===id);if(!r)return;
 const sessionId=s.id,snapshotDuration=duration((r.end??ts())-r.start);
 const body='<p><b>'+esc(r.name)+'</b><br><span class="muted">'+date(r.start)+' · '+time(r.start)+' · '+snapshotDuration+'</span></p><p>Bu faaliyet kaydı ve varsa notu kalıcı olarak silinecek. Silinen süre analizde kayıtsız süre olarak kalır; vardiya süresi değişmez.</p>'+(active?'<div class="notice">Bu aktif kayıt. Silince mevcut faaliyet sayacı durur; vardiya açık kalır. Yeni bir faaliyet seçerek kayda devam edebilirsin.</div>':'');
 modal('Faaliyet kaydını sil',body,'Sil',()=>{
  const target=state.sessions.find(x=>x.id===sessionId);if(!target)throw Error('Vardiya artık bulunamadı.');
  if(target.active?.id===id)target.active=null;
  else {const i=target.records.findIndex(x=>x.id===id);if(i<0)throw Error('Kayıt artık bulunamadı.');target.records.splice(i,1)}
  save();render();if(storageOK)toast('Faaliyet kaydı silindi.');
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
function exportCSV(){const s=viewed();if(!s)return toast('Aktarılacak vardiya yok');let rows=[['Operatör','Gözlemci','Vardiya','Tarih','Başlangıç','Bitiş','Faaliyet','Kategori','Süre (sn)','Süre (dk)','Not','Durum']];getRecords(s).forEach(r=>rows.push([s.operator,s.observer,s.shift,date(r.start),time(r.start),time(r.end),r.name,CATS[r.cat],Math.floor((r.end-r.start)/1000),((r.end-r.start)/60000).toFixed(2).replace('.',','),r.note,r.active?'Aktif':'Tamamlandı']));s.notes.forEach(n=>rows.push([s.operator,s.observer,s.shift,date(n.time),time(n.time),'','Vardiya notu','','','',n.text,'Not']));download('Vardiya_'+new Date(s.start).toISOString().slice(0,10)+'.csv','\uFEFF'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n'),'text/csv;charset=utf-8');toast('CSV dosyası hazır')}
function backup(){download('Vardiya_Yedek_'+date(ts()).replace(/\./g,'-')+'.json',JSON.stringify(state,null,2),'application/json');toast('Yedek dosyası hazır')}
$('importFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const data=validateState(JSON.parse(await f.text()));modal('Yedeği geri yükle','<p>Bu işlem cihazdaki mevcut kayıtları <strong>yedek dosyasındaki verilerle değiştirir.</strong> Önce mevcut verilerini yedeklemeni öneririz.</p><p>'+data.sessions.length+' vardiya ve '+data.activities.length+' faaliyet seçeneği yüklenecek.</p>','Geri yükle',()=>{state=data;viewId=null;save();tab='live';render();toast('Yedek geri yüklendi')},'<button type="button" class="button" data-backup-now>Mevcut veriyi yedekle</button>');document.querySelector('[data-backup-now]').onclick=backup}catch(err){toast('Yükleme hatası: '+err.message)}});
function installHelp(){modal('Ana ekrana ekle','<p><b>iPhone / Safari:</b> Uygulamayı Safari’de aç. Paylaş menüsünden “Ana Ekrana Ekle” seç.</p><p><b>Android / Chrome:</b> Üç nokta menüsünden “Uygulamayı yükle” veya “Ana ekrana ekle” seç.</p><div class="notice">Ana ekrandan açılan uygulamada ilk kullanımdan önce kısa bir test kaydı yap. Tarayıcı/telefon verileri temizlenirse kayıtlar silinebilir; JSON yedeği al.</div>','Tamam',()=>{});}
function changeTab(newTab){tab=newTab;searchText='';filter='all';if(newTab==='live')viewId=current()?.id||null;render();window.scrollTo({top:0,behavior:'instant'})}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tab){viewId=current()?.id||viewId;changeTab(b.dataset.tab);return}
 if(b.dataset.activity){switchActivity(b.dataset.activity);return}
 if(b.dataset.edit){editRecord(b.dataset.edit);return}
 if(b.dataset.recordDelete){confirmRecordDelete(b.dataset.recordDelete);return}
 if(b.dataset.noteDelete){confirmNoteDelete(b.dataset.noteDelete);return}
 if(b.dataset.filter){filter=b.dataset.filter;render();return}
 if(b.dataset.activityEdit){addActivity(state.activities.find(x=>x.id===b.dataset.activityEdit));return}
 if(b.dataset.noteEdit){const s=viewed();noteDialog({session:s,existingNote:s.notes.find(n=>n.id===b.dataset.noteEdit),general:true});return}
 if(b.dataset.sessionDelete){confirmSessionDelete(b.dataset.sessionDelete);return}
 if(b.dataset.session){viewId=b.dataset.session;changeTab('report');return}
 switch(b.dataset.action){
 case 'profile':configureProfile();break;
 case 'addActivity':addActivity();break;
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
 if(e.target.id==='logSearch'){searchText=e.target.value;const s=viewed(),rec=getRecords(s).reverse().filter(r=>(filter==='all'||r.cat===filter)&&[r.name,r.note].join(' ').toLocaleLowerCase('tr-TR').includes(searchText.toLocaleLowerCase('tr-TR')));$('recordList').innerHTML=rec.length?rec.map(recordHTML).join(''):'<div class="empty">Eşleşen kayıt yok.</div>'}
});
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){try{state=validateState(JSON.parse(e.newValue));storageOK=true;if(!$('modal').open)render()}catch(err){console.error(err)}}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();if(tab==='report'&&!$('modal').open)render()}});
window.addEventListener('pageshow',()=>{tick();if(tab==='report'&&!$('modal').open)render()});
setInterval(tick,250);
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline cache:',e));
render();
