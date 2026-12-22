(()=>{
'use strict';
const id=x=>document.getElementById(x),root=id('olcme'),db='m101-olcme-v1',letters='ABCD-';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pct=(a,b)=>b?'%'+Math.round(a*100/b):'—';
let raw,tests=[],t,edit,dirty=false;
function leave(){
 if(dirty&&!confirm('Kaydedilmemiş seçimler var. Bu sayfadan çıkılsın mı?'))return false;
 dirty=false;return true;
}
for(const name of ['evBtn','masaBtn','kitapBtn','olcBtn','ajandaBtn','defterBtn']){
 id(name).addEventListener('click',e=>{
  if(!root.hidden&&!leave())e.stopImmediatePropagation();
 },true);
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}});
root.addEventListener('input',e=>{if(e.target.closest('#oForm,#oNumber'))dirty=true});
function read(){
 try{raw=localStorage.getItem(db);tests=JSON.parse(raw||'[]');if(!Array.isArray(tests))throw Error();summary();return true}
 catch{root.textContent='Kayıtlar okunamadı. Cihazın depolama izinlerini kontrol et.';return false}
}
function summary(){
 const x=tests[0];
 id('sonOlc').textContent=x?`${x.group} · ${x.name} · ${x.rows.length} form`:'Cevap formu aç, cevapları oku ve sınıfı değerlendir.';
}
function save(next){
 try{
  if(localStorage.getItem(db)!==raw){alert('Başka sekmede kayıt değişti. Ölçme bölümünü yeniden aç.');return false}
  const data=JSON.stringify(next);localStorage.setItem(db,data);tests=next;raw=data;summary();return true
 }catch{alert('Kaydedilemedi. Cihazda boş alanı kontrol et.');return false}
}
function update(rows,numbers){
 const x={...t,rows,numbers};
 if(!save(tests.map(y=>y===t?x:y)))return false;
 t=x;return true;
}
read();
id('olcBtn').onclick=id('ozetOlc').onclick=()=>{
 for(const a of ['masa','kitapUst','anaIcerik'])id(a).hidden=true;
 gomuluKapat();sekmeGecmis(false);
 for(const a of ['masaBtn','kitapBtn'])id(a).removeAttribute('aria-current');
 id('olcBtn').setAttribute('aria-current','page');root.hidden=false;
 document.title='Matemito 101 · Ölçme';
 if(read())home();
};
function render(title,content,back='home'){
 dirty=false;
 root.innerHTML=`<div class="oTitle"><div>${back?`<button data-do="${back}" class="link">← ${back==='home'?'Testlerim':'Sonuçlar'}</button>`:'<small>MATEMİTO 101　 /　 SINIF</small>'}<h1 tabindex="-1">${esc(title)}</h1></div>${back?'':'<button class="main" data-do="create">＋ Yeni test</button>'}</div>${content}<p class="local">Yalnız bu tarayıcıda saklanır. Eşitlemeye dahil değildir. Tarayıcı verilerini silmeden önce yedek al.</p>`;
 root.querySelector('h1').focus({preventScroll:true});scrollTo(0,0);
}
function stats(x){
 const n=x.rows.length;
 const items=Array.from(x.key,(answer,i)=>{
  const counts=Array.from(letters,l=>x.rows.filter(s=>s[i]===l).length);
  return {answer,i,counts,correct:counts[letters.indexOf(answer)],blank:counts[4]};
 });
 return {n,items,rate:pct(items.reduce((s,a)=>s+a.correct,0),n*x.key.length)};
}
function home(){
 const total=tests.reduce((s,x)=>s+x.rows.length,0);
 render('Ölçme',`<div class="oHero"><div><small>SINIF DEĞERLENDİRMESİ</small><h2>${tests.length?'Sınıf sonuçları':'İlk testini oluştur'}</h2><p>${total?`${tests.length} test · ${total} cevap formu`:'Anahtarı gir, cevapları ekle ve sınıfın hangi sorularda takıldığını gör.'}</p><button data-do="cards">Canlı kartlar</button> <button data-do="paper">Optik formu yazdır ↗</button></div>
 <svg viewBox="0 0 150 140" aria-hidden="true"><g transform="rotate(9 75 70)" stroke="#122e28" stroke-width="2"><rect x="36" y="12" width="92" height="119" rx="9" fill="#8cd2af"/><rect x="29" y="6" width="92" height="119" rx="9" fill="#fff8dc"/><path d="M43 27h64M43 39h33" stroke-width="5"/><path d="M43 106V81h14v25z" fill="#eda07a"/><path d="M67 106V65h14v41z" fill="#ffca61"/><path d="M91 106V48h14v58z" fill="#56b797"/></g><circle cx="29" cy="98" r="25" fill="#ffce66" stroke="#12352e" stroke-width="2"/><path d="m17 97 9 9 16-18" fill="none" stroke="#12352e" stroke-width="5"/></svg></div>
 <div class="oTitle"><h2>Testlerim · ${tests.length}</h2><button data-do="backup">Yedekle</button></div>
 ${tests.length?tests.map((x,i)=>`<button class="testRow" data-do="select" data-i="${i}"><span><small>${esc(x.group)}　·　${esc(x.date)}</small><b>${esc(x.name)}</b><small>${x.key.length} soru　·　${x.rows.length} form</small></span><strong>${stats(x).rate} ›</strong></button>`).join(''):'<p class="panel">Henüz test yok. Tek bir çıkış sorusuyla da başlayabilirsin.</p>'}
 <label class="load">Yedekten test ekle<input id="restoreTests" type="file" accept=".json"></label>`,'');
 id('restoreTests').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{
   const data=JSON.parse(await f.text());
   if(!Array.isArray(data)||new Set(data.map(x=>x.id)).size!==data.length||!data.every(x=>x&&[x.id,x.group,x.date,x.name,x.key].every(s=>typeof s==='string')&&/^[ABCD]{1,50}$/.test(x.key)&&Array.isArray(x.rows)&&(!x.numbers||(Array.isArray(x.numbers)&&x.numbers.length===x.rows.length&&x.numbers.every(a=>typeof a==='string'&&/^\d{0,8}$/.test(a))))&&x.rows.every(s=>typeof s==='string'&&s.length===x.key.length&&/^[ABCD-]+$/.test(s))))throw Error();
   const add=data.filter(x=>!tests.some(y=>x.id===y.id));
   if(!add.length)return alert('Yeni test yok. Aynı kimlikli kayıtlar korundu.');
   if(confirm(add.length+' yeni test eklensin mi?')&&save([...tests,...add]))home();
  }catch{alert('Geçerli bir Matemito ölçme yedeği seç.')}
 };
}
window.yeniDersTesti=(group,code)=>{
 id('gunluk').hidden=true;
 id('olcBtn').click();create();
 id('oForm').elements.group.value=group;
 id('oForm').elements.title.value=code;
};
// Hızlı test: anahtarı hazır testi açar. Aynı sorularla açılmış boş test varsa onu kullanır.
window.hizliTestAc=(group,name,key,ids)=>{
 id('gunluk').hidden=true;
 id('olcBtn').click();
 if(root.hidden)return false;
 let x=tests.find(y=>y.group===group&&!y.rows.length&&y.quick?.join()===ids.join());
 if(!x){
  x={id:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'),group,name,date:new Date().toLocaleDateString('tr-TR'),key,rows:[],quick:ids};
  if(!save([x,...tests]))return false;
 }
 t=x;report();return true;
};
// Kartlarla toplanan cevaplar: kart numarası öğrenci numarasıdır; aynı numaranın formu yenilenir, okunmayan soru boş sayılır.
function kartSonuc(all){
 const rows=t.rows.slice(),numbers=t.rows.map((_,k)=>t.numbers?.[k]||'');
 for(const no of new Set(all.flatMap(a=>Object.keys(a)))){
  const s=all.map(a=>a[no]||'-').join(''),k=numbers.indexOf(no);
  if(k<0){rows.push(s);numbers.push(no)}else rows[k]=s;
 }
 if(update(rows,numbers))report();
}
window.kartTesti=answers=>create('cards',answers);
function create(mode,answers){
 render(mode==='modify'?'Testi düzenle':mode==='clone'?'Başka şubeye kopyala':'Yeni test',`<form id="oForm" class="panel"><label>Şube<input name="group" required maxlength="36" placeholder="Örn. 7-A" list="classes"></label><datalist id="classes">${[...new Set(tests.map(x=>x.group))].map(g=>`<option value="${esc(g)}">`).join('')}</datalist>
 <label>Test adı<input name="title" required maxlength="80" placeholder="Örn. Tam sayılar · Test 1"></label>
 <label>Cevap anahtarı<input id="oKey" required autocomplete="off" autocapitalize="characters" placeholder="ABDC…" maxlength="100"></label>
 <p id="keyCount" aria-live="polite">1–50 soru için A, B, C veya D yaz. Optik form 10 soruluktur.</p>
 <div class="keypad">${[...'ABCD'].map(l=>`<button type="button" data-do="key" data-l="${l}">${l}</button>`).join('')}<button type="button" data-do="key" aria-label="Son harfi sil">⌫</button></div>
 <button class="main">Testi oluştur →</button></form>`);
 const key=()=>id('oKey').value.toUpperCase().replace(/\s/g,'');
 id('oKey').oninput=()=>id('keyCount').textContent=key().length+' soru · '+(key().length===10?'Optik ve elle giriş':'Elle giriş');
 if(mode==='cards'){
  id('oForm').elements.title.value='Canlı soru';
  id('keyCount').textContent='Tek doğru harfi gir. '+Object.keys(answers).length+' kart aktarılacak.';
 }else if(mode){
  const form=id('oForm');
  form.elements.title.value=t.name;
  id('oKey').value=t.key;id('oKey').oninput();
  if(mode==='modify'){
   form.elements.group.value=t.group;
   form.querySelector('.main').textContent='Değişiklikleri kaydet';
  }
 }
 id('oForm').onsubmit=e=>{
  e.preventDefault();const f=new FormData(e.target);
  const next={id:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'),group:f.get('group').trim(),name:f.get('title').trim(),date:new Date().toLocaleDateString('tr-TR'),key:key(),rows:[]};
  if(!next.group||!next.name||!/^[ABCD]{1,50}$/.test(next.key))return alert('Şubeyi, adı ve 1–50 harflik anahtarı kontrol et.');
  if(mode==='cards'){
   if(next.key.length!==1)return alert('Tek doğru cevap gir.');
   next.rows=Object.values(answers);next.numbers=Object.keys(answers);
  }
  if(mode==='modify'){
   if(t.rows.length&&t.key.length!==next.key.length)return alert('Kayıtlı form varken soru sayısı değiştirilemez.');
   if(t.rows.length&&t.key!==next.key&&!confirm('Mevcut sonuçlar yeni anahtarla tekrar hesaplansın mı?'))return;
   const changed={...t,group:next.group,name:next.name,key:next.key};
   if(t.group!==next.group||t.key!==next.key)delete changed.source;
   if(save(tests.map(x=>x===t?changed:x))){t=changed;report()}
  }else if(save([next,...tests])){t=next;report()}
 };
}
function hint(x,n){
 if(x.blank>=n*.2)return 'Boş oranı en az %20. Süreyi ve sorunun anlaşılıp anlaşılmadığını kontrol et.';
 const wrong=[...'ABCD'].filter((l,i)=>l!==x.answer&&x.counts[i]>=n*.25);
 return wrong.length?wrong.join(', ')+' seçimi en az %25. Öğrencilerden gerekçelerini dinle.':'';
}
function growth(){
 const persons=new Map();
 for(const x of tests.filter(a=>a.group===t.group).reverse()){
  x.rows.forEach((s,i)=>{
   const no=x.numbers?.[i];if(!no)return;
   if(!persons.has(no))persons.set(no,[]);
   const wrong=Array.from(s,(v,j)=>v===x.key[j]?0:j+1).filter(Boolean);
   persons.get(no).push('<p>'+esc(x.name)+' · '+(s.length-wrong.length)+'/'+s.length+(wrong.length?' · Tekrar '+wrong.join(', '):' · Tamam')+'</p>');
  });
 }
 if(!persons.size)return '';
 return '<details class="panel"><summary>Şubede öğrenci takibi · '+persons.size+'</summary>'+[...persons].map(([no,rows])=>'<details><summary>№ '+esc(no)+' · '+rows.length+' test</summary>'+rows.join('')+'</details>').join('')+'</details>';
}
function report(){
 const {n,items,rate}=stats(t),blanks=items.reduce((s,x)=>s+x.blank,0);
 const low=items.filter(x=>x.correct<n*.65).sort((a,b)=>a.correct-b.correct).slice(0,3);
 render(t.name,`<div class="panel"><small>${esc(t.group)}　·　${esc(t.date)}</small>
 <div class="metrics"><div>${rate}<small>Doğru oranı</small></div><div>${n}<small>Form</small></div><div>${pct(blanks,n*t.key.length)}<small>Boş oranı</small></div></div>
 <div class="oActions"><button data-do="entry" class="main">＋ Form ekle</button>${t.key.length===10?'<button data-do="scan">Fotoğraftan oku</button>':''}<button data-do="cardtest">Kartlarla topla</button><button data-do="csv">CSV indir</button>${t.quick?'<button data-do="questions">Soruları göster</button>':''}</div>
 <details><summary>Anahtar · ${t.key.length} soru</summary><p>${[...t.key].map((l,i)=>`${i+1} ${l}`).join('　')}</p></details></div>
 ${low.length?`<aside><b>Derste yeniden ele al</b><p>${low.map(x=>x.i+1).join(', ')} numaralı sorularda doğru oranı %65’in altında. ${low.some(x=>x.blank>=n*.2)?'Boş bırakılan sorularda önce süreyi ve yönergeyi kontrol et.':'Öğrencilerden çözüm yollarını açıklamalarını iste.'}</p></aside>`:''}
 <div class="oTitle"><h2>Soru analizi</h2><small>Boşlar dahil</small></div>
 ${n?`<div class="panel">${items.map(x=>`<details><summary><span class="barRow"><b>${x.i+1}</b><span class="track"><i style="width:${100*x.correct/n}%"></i><em style="width:${100*(n-x.correct-x.blank)/n}%"></em></span>${pct(x.correct,n)}</span></summary><div class="counts">${x.counts.map((c,j)=>`<span class="${letters[j]===x.answer?'right':''}">${j===4?'Boş':letters[j]} ${c}</span>`).join('')}</div><p>Doğru cevap ${x.answer} · ${x.correct} doğru, ${n-x.correct-x.blank} yanlış, ${x.blank} boş</p><p>${hint(x,n)}</p></details>`).join('')}<small>Yeşil doğru · Turuncu yanlış · Gri boş</small></div>`:'<p class="panel">İlk formu kaydettiğinde seçenek dağılımı burada görünecek.</p>'}
 ${growth()}<details class="panel"><summary>Formları incele · ${n}</summary>${t.rows.map((s,i)=>`<button class="testRow" data-do="edit" data-i="${i}">Form ${i+1} ${t.numbers?.[i]?'· № '+esc(t.numbers[i]):''} · ${[...s].filter((c,j)=>c===t.key[j]).length} doğru　 Düzenle ›</button>`).join('')}</details>
 <div class="oActions">${n&&t.source?'<button data-do="bank">Banka için dışa aktar</button>':''}<button data-do="modify">Düzenle</button><button data-do="clone">Şubeye kopyala</button><button class="danger" data-do="remove">Testi sil</button></div>`);
}
function entry(i=-1,values='',image=null){
 edit=i;
 const answers=values||t.rows[i]||'?'.repeat(t.key.length);
 render('Form '+(i<0?t.rows.length+1:i+1),`<div class="panel"><b>${esc(t.group)} · ${esc(t.name)}</b>
 ${t.key.length===10?'<p>Tek Matemito formunu başlık üstte kalacak şekilde çek. Sonucu fotoğrafla karşılaştır. Optik okuma deneme aşamasında.</p><label class="load">Fotoğraf seç veya çek<input id="oPhoto" type="file" accept="image/*"></label>':''}
 <label>Öğrenci numarası (isteğe bağlı)<input id="oNumber" type="text" inputmode="numeric" maxlength="8" value="${esc(t.numbers?.[i]||'')}" placeholder="Ad yazmadan takip et"></label><div id="preview"></div><p id="readStatus" role="status"></p>
 <div id="answers">${[...answers].map((a,j)=>`<div class="answer" data-val="${a}"><b>${j+1}</b>${[...letters].map(l=>`<button data-do="answer" data-l="${l}" aria-label="${j+1}. soru ${l==='-'?'boş':l}" aria-pressed="${l===a}">${l==='-'?'Boş':l}</button>`).join('')}</div>`).join('')}</div>
 <div class="oActions sticky"><button data-do="commit" class="main">Kaydet</button>${i<0?'<button data-do="next">Kaydet ve devam et</button>':'<button data-do="drop" class="danger">Formu sil</button>'}</div></div>`,'report');
 if(image){id('preview').append(image);dirty=true}
 progress();
 if(id('oPhoto'))id('oPhoto').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  const target=id('answers');
  if(current().replace(/\?/g,'')&&!confirm('Bu formdaki seçimler yeni okumayla değişsin mi?'))return;
  const before=current();
  try{const x=await M101Optik.foto(f);if(target.isConnected&&!root.hidden&&before===current()){const no=id('oNumber').value;entry(i,x.cevap,x.canvas);id('oNumber').value=no}}
  catch(err){if(target.isConnected)id('readStatus').textContent=err.message+' Elle de girebilirsin.'}
 };
}
const current=()=>[...root.querySelectorAll('.answer')].map(x=>x.dataset.val).join('');
function progress(){
 const count=current().split('?').length-1;
 id('readStatus').textContent=count?count+' cevap bekliyor. İşaretlenmemiş sorular için Boş seç.':'Cevapları kontrol edip kaydet.';
}
function download(name,data,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function paper(){
 render('Optik form',`<div class="panel"><p>A4 kâğıda dört form basılır. Formları ayır ve her fotoğrafta tek form kullan. Yalnız 10 soruluk testlerde kullanılır.</p><button class="main" data-do="print">Yazdır / PDF kaydet</button><div id="printForms"></div></div>`);
 for(let j=0;j<4;j++)id('printForms').append(M101Optik.form());
}
root.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b)return;
 const {do:action,i,l}=b.dataset;
 if(['home','report'].includes(action)&&!leave())return;
 if(action==='key'||action==='answer')dirty=true;
 switch(action){
 case 'home':home();break;
 case 'create':create();break;
 case 'clone':case 'modify':create(action);break;
 case 'cards':window.canliKart();break;
 case 'paper':paper();break;
 case 'print':window.print();break;
 case 'key':{const k=id('oKey');k.value=l?k.value+l:k.value.slice(0,-1);k.oninput();break}
 case 'select':t=tests[+i];report();break;
 case 'cardtest':window.canliKart({n:t.key.length,done:kartSonuc});break;
 case 'questions':window.hizliSorular(t.quick,t.name);break;
 case 'report':report();break;
 case 'edit':entry(+i);break;
 case 'entry':entry();break;
 case 'scan':entry();id('oPhoto').click();break;
 case 'answer':b.parentNode.dataset.val=l;for(const x of b.parentNode.querySelectorAll('button'))x.setAttribute('aria-pressed',x===b);progress();break;
 case 'commit':case 'next':{
  const s=current();
  if(s.includes('?')){root.querySelector('[data-val="?"] button').focus();return}
  const rows=t.rows.slice();rows[edit<0?rows.length:edit]=s;
  const numbers=t.rows.map((_,j)=>t.numbers?.[j]||'');
  const number=id('oNumber').value.trim();
  if(number&&(!/^\d{1,8}$/.test(number)||numbers.some((v,j)=>v===number&&j!==edit)))return alert('Öğrenci numarası geçersiz veya bu testte daha önce kullanılmış.');
  numbers[edit<0?numbers.length:edit]=number;
  if(update(rows,numbers))action==='next'?entry():report();break;
 }
 case 'drop':if(confirm('Bu form silinsin mi?')&&update(t.rows.filter((_,j)=>j!==edit),t.numbers?.filter((_,j)=>j!==edit)))report();break;
 case 'remove':if(confirm('Bu test ve tüm cevapları silinsin mi?')&&save(tests.filter(x=>x!==t)))home();break;
 case 'backup':download('Matemito-olcme.json',JSON.stringify(tests),'application/json');break;
 case 'bank':{
  const now=new Date();
  const date=prompt('Uygulama tarihi (YYYY-AA-GG)',new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10));
  if(!date)break;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return alert('Tarihi kontrol et.');
  download('Matemito-banka-sonuc.json',JSON.stringify({date,group:t.group,key:t.key,source:t.source,counts:stats(t).items.map(x=>x.counts)}),'application/json');break;
 }
 case 'csv':download('Matemito-sonuc.csv','\uFEFFSoru;Anahtar;A;B;C;D;Boş;Doğru\n'+stats(t).items.map(x=>[x.i+1,x.answer,...x.counts,x.correct].join(';')).join('\n'),'text/csv');break;
 }
});
})();
