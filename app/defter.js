// Fotoğraflar ve kararlar var olan telefon depolarında kalır.
(() => {
'use strict';
const arka=typeof window==='undefined';
if(!arka&&window.parent!==window && location.protocol!=='file:' && window.parent.DefterDepo){
 window.DefterDepo=window.parent.DefterDepo;
 return;
}
const key='matematik-editör-1';
const kararlar=()=>{
 const kayit=JSON.parse(localStorage.getItem(key)||'[]');
 if(!Array.isArray(kayit))throw Error('Karar arşivi okunamadı');
 return kayit;
};
const incelendi=(id,karar)=>karar.some(x=>x.fotoId===id||(!x.fotoId&&x.kod===id.slice(0,12)));
const baglanti=(async()=>{
 const db=await new Promise((ok,hata)=>{
   const r=indexedDB.open('matematik-fotograf-1',1)
   r.onupgradeneeded=()=>{r.result.createObjectStore('foto');r.result.createObjectStore('ayar')}
   r.onsuccess=()=>ok(r.result);r.onerror=()=>hata(r.error)
 })
 function islem(t,fn){
   return new Promise((ok,hata)=>{
    const tx=db.transaction(t,'readwrite'),r=fn(tx.objectStore(t))
    tx.oncomplete=()=>ok(r.result);tx.onabort=()=>hata(tx.error)
   })
 }

 return islem;
})();
async function islem(t,fn){return (await baglanti)(t,fn)}
const oku=k=>islem('ayar',s=>s.get(k));
const yaz=(k,v)=>islem('ayar',s=>s.put(v,k));
 const utf=s=>new TextEncoder().encode(s)
 const hex=arr=>Array.from(new Uint8Array(arr),x=>x.toString(16).padStart(2,'0')).join('')
 const birlestir=(...d)=>{let a=new Uint8Array(d.reduce((n,k)=>n+k.length,0)),i=0;for(const k of d){a.set(k,i);i+=k.length}return a}
 // Ayrı sekme yalnız kullanıcı eşitlemeyi başlatırsa açılır.
 function kopruAc(hedef){
  const pencere=window.open(hedef+'/v2/kopru','_blank')
  if(!pencere)throw Error()
  let al
  function dinle(e){
   if(e.origin===hedef&&e.source===pencere)al?.(e.data)
  }
  window.addEventListener('message',dinle)
  const bekle=()=>new Promise((ok,hata)=>{
   const sure=setTimeout(()=>hata(Error()),25000)
   al=veri=>{clearTimeout(sure);al=null;ok(veri)}
  })
  return {
   hazir:bekle(),
   async gonder(paket){
    pencere.postMessage(paket.buffer,hedef)
    const yanit=await bekle()
    if(!(yanit instanceof ArrayBuffer))throw Error()
    return new Uint8Array(yanit)
   },
   kapat(){window.removeEventListener('message',dinle);pencere.close()}
  }
 }

const hash=async bytes=>hex(await crypto.subtle.digest('SHA-256',bytes));
const gecerli=(ip,kod)=>/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)&&/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)&&ip.split('.').every(x=>Number(x)<=255&&String(+x)===x)&&/^[-_A-Za-z0-9]{22}$/.test(kod);
let mesgul=false, hata='', yenileme=0, tekrar=false;
const dinleyiciler=new Set();
async function kuyruk(){
 const [a,fotolar,anahtarlar]=await Promise.all([oku('ev'),islem('foto',s=>s.getAll()),islem('ayar',s=>s.getAllKeys())]);
 const karar=arka?[]:kararlar(), bitti=new Set(anahtarlar);
 const isler=[];
 for(const x of karar){
  const ham=utf(JSON.stringify({tur:'karar',karar:x}));
  const id=await hash(ham);
  if(!bitti.has('ok:'+id)){
   if(!bitti.has('bekle:'+id))await yaz('bekle:'+id,ham);
   isler.push({tur:'karar',id,ham});
  }
 }
 if(arka)for(const anahtar of anahtarlar){
  if(typeof anahtar==='string'&&anahtar.startsWith('bekle:')){
   const ham=await oku(anahtar);
   if(ham)isler.push({tur:'karar',id:anahtar.slice(6),ham});
  }
 }
 for(const x of fotolar)if(x.bekliyor)isler.push({tur:'foto',id:x.id});
 return {a,fotolar,kararlar:karar,isler};
}
async function yenile(){
 const sira=++yenileme;
 const {a,fotolar,kararlar,isler}=await kuyruk();
 if(sira!==yenileme)return;
 if(!isler.length)hata='';
 const n=isler.length;
 const ozet=mesgul&&n?'Eşitleniyor…':!a?.ip?'Matematik v2’yi bağla':n?n+' kayıt bekliyor':fotolar.length+kararlar.length?'Matematik v2 ile eşitlendi':'Eşitleme açık';
 const detail={fotolar,kararlar,ip:a?.ip||'',isler,ozet,hata,mesgul};
 window.dispatchEvent(new CustomEvent('defter-durum',{detail}));
 for(const fn of dinleyiciler)fn(detail);
}
async function gonder(is,k,hedef,kopru){
 let ham=is.ham;
 const komut=is.tur!=='foto';
 let x;
 if(!komut){
  x=await islem('foto',s=>s.get(is.id));
  if(!x?.bekliyor)return;
  const not=utf(JSON.stringify(x.meta)),n=new Uint8Array(4);
  new DataView(n.buffer).setUint32(0,not.length);
  ham=birlestir(n,not,new Uint8Array(await x.blob.arrayBuffer()));
 }
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const paket=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf(komut?'defter-2':'zevk-1')},k,ham);
 const govde=birlestir(utf(komut?'MD2:':''),iv,new Uint8Array(paket));
 let ack;
 if(kopru)ack=await kopru.gonder(govde);
 else{
  const r=await fetch(hedef+'/v1/foto',{method:'POST',body:govde,redirect:'error',credentials:'omit',signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error('HTTP '+r.status);
  ack=new Uint8Array(await r.arrayBuffer());
 }
 if(ack.length!==92)throw Error();
 const ok=await crypto.subtle.decrypt({name:'AES-GCM',iv:ack.slice(0,12),additionalData:birlestir(utf('alindi-1'),iv)},k,ack.slice(12));
 if(new TextDecoder().decode(ok)!==is.id)throw Error();
 if(komut)await islem('ayar',s=>{
  s.delete('bekle:'+is.id);
  return s.put(true,'ok:'+is.id);
 });
 else await islem('foto',s=>{
  const r=s.get(is.id);
  r.onsuccess=()=>{
   if(r.result?.meta.tarih===x.meta.tarih)s.put({...r.result,bekliyor:false},is.id);
  };
  return r;
 });
}
async function aktar(elle=false){
 if(mesgul){tekrar=true;return}
 mesgul=true;
 let kopru;
 try{
  const {a,isler}=await kuyruk();
  if(!isler.length||!a||!gecerli(a.ip,a.kod)){hata='';return}
  if(navigator.connection?.type==='cellular'||navigator.onLine===false){hata='Ev ağına bağlanınca yeniden denenecek.';return}
  hata='';
  if(!arka)await yenile();
  const hedef='http://'+a.ip+':8794';
  if(elle&&location.origin==='https://matemito101.github.io'){
   kopru=kopruAc(hedef);
   if(await kopru.hazir!=='defter-hazir')throw Error();
  }
  const anahtar=Uint8Array.from(atob(a.kod.replace(/-/g,'+').replace(/_/g,'/')+'=='),x=>x.charCodeAt(0));
  const k=await crypto.subtle.importKey('raw',anahtar,'AES-GCM',false,['encrypt','decrypt']);
  for(const is of isler){
   try{await gonder(is,k,hedef,kopru)}
   catch(e){
    if(!kopru&&e.message==='HTTP 422'){hata='Bir kayıt çakıştı. Bilgisayardaki önceki kopya korundu.';continue}
    throw e;
   }
  }
 }catch{
  hata='Alıcıya ulaşılamadı. Yerel ağ iznini ve bağlantıyı kontrol et. Gerekirse Şimdi eşitle’yi kullan.';
 }finally{
  kopru?.kapat();
  mesgul=false;
  if(arka){
   const pencereler=await self.clients.matchAll({type:'window'});
   for(const p of pencereler)p.postMessage({tip:'defter-aktarim'});
  }else{
   await yenile().catch(()=>{});
   if(hata&&navigator.serviceWorker){
    navigator.serviceWorker.getRegistration().then(r=>r?.sync?.register('defter-v2')).catch(()=>{});
   }
  }
  if(tekrar){tekrar=false;setTimeout(()=>aktar(),50)}
 }
}
function degisti(){
 yenile().catch(()=>{});
 aktar();
}
async function bagla(ip,kod){
 if(mesgul||!gecerli(ip,kod))return false;
 await yaz('ev',{ip,kod});
 degisti();return true;
}
if(arka){
 self.addEventListener('sync',e=>{
  if(e.tag==='defter-v2')e.waitUntil((async()=>{
   await aktar();
   if(hata)throw Error('Aktarım bekliyor');
  })());
 });
 return;
}
navigator.serviceWorker?.addEventListener('message',e=>{
 if(e.data?.tip==='defter-aktarim')yenile().catch(()=>{});
});
window.DefterDepo={islem,oku,yaz,hash,aktar,bagla,degisti,incelendi,kararlar,
 dinle(fn){dinleyiciler.add(fn);yenile().catch(()=>{});return ()=>dinleyiciler.delete(fn)}};
addEventListener('online',degisti);
addEventListener('storage',e=>{if(e.key===key)degisti()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)degisti()});
setInterval(()=>{if(!document.hidden)aktar()},45000);
setTimeout(degisti,0);
})();
