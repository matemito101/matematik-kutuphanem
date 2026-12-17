(()=>{
'use strict';
const id=x=>document.getElementById(x),root=id('gunluk'),plan=window.M101Plan;
const h=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function today(){const d=new Date();d.setHours(d.getHours()-8);return dateKey(d)}
const week=s=>Math.floor((Date.parse(s)-Date.parse('2026-09-14'))/604800000)+1;
const day=s=>new Date(s+'T12:00').getDay();
const pretty=s=>new Date(s+'T12:00').toLocaleDateString('tr-TR',{day:'numeric',month:'long',weekday:'long'});
const db='m101-gunluk-26',schedule=()=>VERI?.ajanda?.program||window.ozelProgram;
const classes=()=>schedule()?.siniflar||Object.fromEntries([5,6,7,8].map(g=>[g,{ad:g+'. sınıf',okul:''}]));
const name=k=>[classes()[k]?.okul,classes()[k]?.ad].filter(Boolean).join(' ')||k;
const grade=k=>parseInt(classes()[k]?.ad,10);
const lessons=s=>(schedule()?.dersler||[]).filter(x=>x.gun===day(s)&&classes()[x.sinif]).sort((a,b)=>a.bas.localeCompare(b.bas));
let date=today(),group,slot='',row,entries={},raw,tab='day',code='',stream,record,key;
function load(){
 try{raw=localStorage.getItem(db);entries=JSON.parse(raw||'{}');return true}
 catch{bildir('Ders kayıtları okunamadı.',true);return false}
}
function save(next){
 try{
  if(raw!==localStorage.getItem(db))throw Error();
  const s=JSON.stringify(next);localStorage.setItem(db,s);raw=s;entries=next;return true
 }catch{bildir('Kaydedilemedi. Diğer sekmeyi veya depolama alanını kontrol et.',true);return false}
}
const outcomes=g=>Object.values(plan[g]||{}).flatMap(w=>w.items).filter(([c],i,a)=>a.findIndex(v=>v[0]===c)===i);
const dayPlan=()=>plan[grade(group)]?.[week(date)];
function choose(s,k,time){
 date=s;const a=plan[5][week(date)]?.items.length?lessons(date):[],now=new Date().toTimeString().slice(0,5);
 const x=k?a.find(v=>v.sinif===k):a.find(v=>date===today()&&v.bit>now)||a[0];
 group=k||x?.sinif||Object.keys(classes())[0];slot=time??x?.bas??'';
 key=[date,group,slot].join('/');
 row=entries[key];code=row?.code||dayPlan()?.items[0]?.[0]||'';
}
function summary(){
 const s=today(),a=lessons(s),w=week(s),holiday=plan[5][w]?.items.length===0;
 id('gunOzet').textContent=(plan[5][w]?w+'. HAFTA':'2026–2027')+'　 /　 '+pretty(s).toLocaleUpperCase('tr-TR');
 id('dersOzet').textContent=holiday?plan[5][w].topic:a.length?[...new Set(a.map(x=>name(x.sinif)))].join(' · '):'Sınıf defteri ve ders notları';
}
window.gunOzetYenile=summary;summary();
const btn=(action,text,attr='')=>`<button data-action="${action}" ${attr}>${text}</button>`;
const option=(value,text,selected)=>`<option value="${h(value)}" ${selected?'selected':''}>${h(text)}</option>`;
const list=()=>Object.entries(entries).filter(([,e])=>e.group===group).sort(([a],[b])=>b.localeCompare(a));
function textFor(c){return [...(dayPlan()?.items||[]),...outcomes(grade(group))].find(x=>x[0]===c)?.join('. ')||''}
function review(){
 let tests;
 try{tests=JSON.parse(localStorage.getItem('m101-olcme-v1')||'[]')}catch{return ''}
 const test=tests.find(x=>x.group===name(group)&&x.rows.length);
 if(!test)return '';
 const missed=[...test.key].map((k,i)=>({i,correct:test.rows.filter(r=>r[i]===k).length,blank:test.rows.filter(r=>r[i]==='-').length}))
  .filter(x=>x.correct/test.rows.length<.65).sort((a,b)=>a.correct-b.correct).slice(0,3);
 if(!missed.length)return '';
 const picks=missed.map(x=>(x.i+1)+'. soru ('+x.correct+'/'+test.rows.length+')').join(', ');
 return '<aside class="gReview"><b>Tekrar önerisi · '+h(test.name)+'</b><p>'+picks+'</p><p>'+
  (missed.some(x=>x.blank/test.rows.length>=.2)?'Önce sürenin yeterli olup olmadığını sor.':'İki farklı çözüm yolunu karşılaştırın.')+
  ' Ardından aynı fikri yeni bir örnekte yeniden yokla.</p>'+btn('note','Ders notuna ekle')+'</aside>';
}
function draw(){
 const w=week(date),p=dayPlan(),a=p?.items.length?lessons(date):[],g=grade(group);
 const records=list(),last=records.find(([k,e])=>k<key&&e.status!=='Planlandı')?.[1];
 const heading=`<div class="gLine">${btn('exit','← Masam')}<small>Sınıf defteri · ${g===8?'2018':'Maarif'}</small>${btn('today','Bugün')}</div>
 <div class="gLine navDay">${btn('prev','‹','aria-label="Önceki gün"')}<input id="gDate" type="date" value="${date}" aria-label="Ders tarihi">${btn('next','›','aria-label="Sonraki gün"')}</div>
 <div class="gLine"><b>${pretty(date)}</b><small>${p?w+'. hafta':'Plan dışında'}</small></div>
 <div class="gLine"><select id="gGroup" aria-label="Şube">${Object.keys(classes()).map(k=>option(k,name(k),k===group)).join('')}</select><select id="gSlot" aria-label="Ders saati">${option('','Günlük',!slot)}${a.filter(x=>x.sinif===group).map(x=>option(x.bas,x.bas+'–'+x.bit,x.bas===slot)).join('')}</select></div>
 <div class="gTabs">${['Günlük','Yıllık plan','Geçmiş'].map((x,i)=>btn(['day','year','history'][i],x,`aria-pressed="${['day','year','history'][i]===tab}"`)).join('')}</div>`;
 const scheduleBar=a.length&&p?.items.length?`<div class="gSlots">${a.map(x=>btn('slot',`${h(classes()[x.sinif].ad)} · ${h(x.bas)}${entries[[date,x.sinif,x.bas].join('/')]?' ✓':''}`,`data-group="${h(x.sinif)}" data-slot="${h(x.bas)}" aria-pressed="${x.sinif===group&&slot===x.bas}"`)).join('')}</div>`:'';
 const alternatives=outcomes(g),current=p?.items||[];
 let body='';
 if(tab==='day'){
  body=`${scheduleBar}<article><small>YILLIK PLAN　 /　 ${p?w+'. HAFTA':'—'}</small>
  <h2>${h(p?.topic||'Bu tarih için yıllık plan yok')}</h2>
  <p>${!p?.items.length?'Otomatik kazanım seçilmedi.':!slot?'Ders saatini ve işlenen kazanımı kontrol et.':'Haftalık öneri. Bu saatte işlediğin kazanımı seç.'}</p>
  ${last?`<details><summary>Son ders · ${h(last.date)} · ${h(last.status)}</summary><p>${h(last.text)}</p><p>${h(last.note)}</p></details>`:''}
  <div class="gSlots">${current.map(([c])=>btn('pick',h(c),`data-code="${h(c)}" aria-pressed="${code===c}"`)).join('')}</div>
  <label><select aria-label="Kazanım" id="gCode">${option('','Serbest metin',!code)}${alternatives.map(([c,v])=>option(c,c+' · '+v,c===code)).join('')}</select></label>
  <label>Deftere yazılacak metin<textarea id="gText" rows="4" maxlength="1200">${h(row?.text??textFor(code))}</textarea></label>
  <div class="gLine">${btn('copy','Metni kopyala')}${btn('measure','Test oluştur ↗')}</div>
  <label>Ders notu<textarea id="gNote" rows="2" maxlength="1000" placeholder="Nerede kaldık? Bir sonraki derste neye dönelim?">${h(row?.note)}</textarea></label>
  ${review()}<div id="sesAlani">${btn('voice','Sesli not kaydet')}<small id="sesDurum">Bu cihazda · en çok 60 sn</small><audio controls hidden></audio></div>
  <div class="gLine"><select id="gStatus" aria-label="Ders durumu">${['Planlandı','İşlendi','Devam ediyor','Tekrar gerekli','Ders yapılmadı'].map(x=>option(x,x,x===row?.status)).join('')}</select>${btn('save',row?'Güncelle':'Kaydet','class="primary"')}</div></article>`;
 }else if(tab==='year'){
  body=`<article><h2>${g}. sınıf · 41 hafta</h2><input id="gSearch" type="search" placeholder="Kod, konu veya kazanım ara" aria-label="Yıllık planda ara">
   ${Object.entries(plan[g]).map(([n,x])=>`<div class="gWeek"><small>${n}. HAFTA</small><h3>${h(x.topic)}</h3>${x.items.map(([c,v])=>btn('pick',`<b>${h(c)}</b> ${h(v)}`,`data-code="${h(c)}"`)).join('')}</div>`).join('')}</article>`;
 }else{
  const done=records.filter(([,e])=>e.status==='İşlendi').length;
  body=`<article><h2>${h(name(group))} · ${done} ders işlendi</h2>
   ${records.map(([k,e])=>btn('past',`<small>${h(e.date)}　${h(e.slot)} · ${h(e.status)}</small><b>${h(e.text)}</b>${h(e.note)}`,`class="gPast" data-k="${h(k)}"`)).join('')||'<p>Bu şube için ders kaydı yok.</p>'}
   ${btn('export','Ders kayıtlarını indir')}</article>`;
 }
 root.innerHTML=heading+body+'<p>Kaynak · 2026–2027 matematik zümre planları. Kayıtlar bu cihazda kalır. Kopyalanan metni resmî deftere sen aktarırsın.</p>';
 if(tab==='day')audioShow(key);
}
function commit(){
 const e={date,group,slot,code,text:id('gText').value.trim(),note:id('gNote').value.trim(),status:id('gStatus').value};
 if(!e.text&&e.status!=='Ders yapılmadı'){bildir('Defter metnini yaz veya kazanım seç.',true);return}
 if(save({...entries,[key]:e})){row=e;id('gunluk').querySelector('[data-action=save]').textContent='Güncelle';bildir('Ders kaydedildi.')}
}
function dirty(){return id('gText')&&(id('gText').value!==(row?.text??textFor(code))||id('gNote').value!==(row?.note||'')||id('gStatus').value!==(row?.status||'Planlandı')||code!==(row?.code||dayPlan()?.items[0]?.[0]||''))}
window.addEventListener('beforeunload',e=>{
 if(!root.hidden&&!id('masa').hidden&&(dirty()||record?.state==='recording')){e.preventDefault();e.returnValue=true}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&record?.state==='recording')record.stop()});
function safe(){
 if(record?.state==='recording'){bildir('Önce ses kaydını durdur.',true);return false}
 return !dirty()||confirm('Kaydetmediğin değişiklikler var. Kaydetmeden devam edilsin mi?');
}
function pick(c){
 code=c;tab='day';
 if(!id('gText')){draw();scrollTo(0,0)}
 id('gCode').value=c;id('gText').value=textFor(c);
 for(const b of root.querySelectorAll('[data-code]'))b.setAttribute('aria-pressed',b.dataset.code===c);
}
root.onchange=e=>{
 const a=e.target;
 if(a.id==='gCode'){
  if(id('gText').value&&id('gText').value!==textFor(code)&&!confirm('Defter metni değişsin mi?')){a.value=code;return}
  pick(a.value);return;
 }
 if(!['gDate','gGroup','gSlot'].includes(a.id))return;
 if(!safe()){a.value=({gDate:date,gGroup:group,gSlot:slot})[a.id];return}
 if(a.id==='gDate')choose(a.value||date,group);
 if(a.id==='gGroup')choose(date,a.value);
 if(a.id==='gSlot')choose(date,group,a.value);
 draw();
};
root.oninput=e=>{
 if(e.target.id==='gSearch')for(const el of root.querySelectorAll('.gWeek'))el.hidden=!el.textContent.toLocaleLowerCase('tr').includes(e.target.value.toLocaleLowerCase('tr'));
};
root.onclick=async e=>{
 const b=e.target.closest('[data-action]');if(!b)return;
 const a=b.dataset.action;
 if(a==='save')return commit();
 if(a==='note'){
  const note=id('gNote');
  note.value=[note.value,b.closest('aside').querySelector('b').textContent,b.closest('aside').querySelector('p').textContent].filter(Boolean).join(' · ');
  note.focus();return;
 }
 if(a==='voice')return voice(b);
 if(a==='copy'){
  const field=id('gText');
  if(!field.value.trim())return bildir('Önce metni seç.',true);
  try{await navigator.clipboard.writeText(field.value);bildir('Defter metni kopyalandı.')}
  catch{field.focus();field.select();bildir('Metni seçtim. Kopyala komutunu kullan.')}
  return;
 }
 if(a==='export'){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(list().map(x=>x[1]),null,2)],{type:'application/json'}));
  link.download='dersler-'+group+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000);return;
 }
 if(a==='pick'){
  if(id('gText')&&id('gText').value!==textFor(code)&&!confirm('Defter metni değişsin mi?'))return;
  pick(b.dataset.code);return;
 }
 if(!safe())return;
 if(a==='exit'){root.hidden=true;scrollTo(0,0);return}
 if(a==='measure'){window.yeniDersTesti(name(group),code);return}
 if(a==='today')choose(today());
 if(a==='prev'||a==='next'){const d=new Date(date+'T12:00');d.setDate(d.getDate()+(a==='prev'?-1:1));choose(dateKey(d),group)}
 if(a==='slot')choose(date,b.dataset.group,b.dataset.slot);
 if(['year','day','history'].includes(a))tab=a;
 if(a==='past'){const x=entries[b.dataset.k];choose(x.date,x.group,x.slot);tab='day'}
 draw();
};
id('gunlukAc').onclick=()=>{if(load()){tab='day';choose(today());root.hidden=false;draw();scrollTo(0,0)}};
for(const x of ['masaBtn','evBtn','kitapBtn','olcBtn'])id(x).addEventListener('click',e=>{
 if(!root.hidden&&!id('masa').hidden&&!safe())e.stopImmediatePropagation();
},true);
function audioStore(k,blob){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('m101-ders-sesi',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('notlar');
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('notlar',blob?'readwrite':'readonly'),store=tx.objectStore('notlar');
   const q=blob?store.put(blob,k):store.get(k);
   tx.oncomplete=()=>{db.close();resolve(q.result)};tx.onabort=()=>{db.close();reject(tx.error)};
  };
 });
}
let url;
async function audioShow(k){
 const a=root.querySelector('audio');if(url)URL.revokeObjectURL(url);
 try{const data=await audioStore(k);if(data&&a.isConnected){url=URL.createObjectURL(data);a.src=url;a.hidden=false}}
 catch{if(a.isConnected)id('sesDurum').textContent='Ses deposu açılamadı.'}
}
async function voice(b){
 if(record?.state==='recording'){record.stop();return}
 if(!root.querySelector('audio').hidden&&!confirm('Bu dersin sesli notu yenilensin mi?'))return;
 b.disabled=true;const k=key;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  if(!b.isConnected||id('masa').hidden||root.hidden){stream.getTracks().forEach(x=>x.stop());return}
  const rec=record=new MediaRecorder(stream),parts=[];
  rec.ondataavailable=e=>parts.push(e.data);
  rec.onstop=async()=>{
   rec.stream.getTracks().forEach(x=>x.stop());b.textContent='Sesli not kaydet';
   try{await audioStore(k,new Blob(parts,{type:rec.mimeType}));if(k===key&&b.isConnected)audioShow(k);bildir('Sesli not kaydedildi.')}
   catch{bildir('Sesli not kaydedilemedi.',true)}
  };
  rec.start();b.textContent='● Durdur';setTimeout(()=>{if(rec.state==='recording')rec.stop()},60000);
 }catch{stream?.getTracks().forEach(x=>x.stop());bildir('Mikrofon kullanılamıyor. Yazılı not ekleyebilirsin.',true)}
 finally{b.disabled=false}
}
})();
