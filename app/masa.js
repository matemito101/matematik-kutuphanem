(() => {
'use strict';
const oku=(k,d)=>{try{return JSON.parse(localStorage.getItem('m101-'+k))??d}catch{return d}};
function sakla(k,v){
  try{localStorage.setItem('m101-'+k,JSON.stringify(v))}
  catch{bildir('Cihaza kaydedilemedi. Depolama iznini kontrol et.',true)}
}
const takvim=()=>new Date().toLocaleDateString('tr-TR',{day:'numeric',month:'long',weekday:'long'});
const masaAc=(ana=true)=>{
  gomuluKapat();sekmeGecmis(ana);
  $('gunluk').hidden=true;
  $('olcme').hidden=true;
  $('olcBtn').removeAttribute('aria-current');
  $('masa').hidden=!ana;
  $('kitapUst').hidden=$('anaIcerik').hidden=ana;
  for(const id of ['masaBtn','kitapBtn'])$(id).removeAttribute('aria-current');
  $(ana?'masaBtn':'kitapBtn').setAttribute('aria-current','page');
  document.title='Matemito 101 · '+(ana?'Ders masam':'Kütüphane');
  window.scrollTo(0,0);
};
$('evBtn').onclick=$('masaBtn').onclick=()=>masaAc();
$('kitapBtn').onclick=$('tumBtn').onclick=()=>masaAc(false);
// Geri tuşu: açık belgeyi kapatır; yoksa hangi sekmede olursan ol Masam'a döner.
window.addEventListener('popstate',()=>{
  const acikti=$('goruntuleyici').classList.contains('acik');
  if(!history.state?.gorunum)kapat(false);
  if(acikti||history.state?.sekme||!$('masa').hidden)return;
  $('masaBtn').click();
  if($('masa').hidden)history.pushState({sekme:true},'');  // kaydedilmemiş değişiklik: sekmede kal
});
masaAc();

$('planBtn').onclick=()=>$('ajandaBtn').click();
for(const [id,bolum] of Object.entries({albumBtn:'fotograf',acBtn:'fotograf',ekleBtn:'ekle',incelemeBtn:'bekleyen',kararlarBtn:'kararlar',bagBtn:'baglanti'})){
 $(id).onclick=()=>defterAc(bolum);
}
window.DefterDepo?.dinle(d=>{
 $('adetFoto').textContent=d.fotolar.length;
 $('adetIncele').textContent=d.fotolar.filter(x=>!DefterDepo.incelendi(x.id,d.kararlar)).length;
 $('adetKarar').textContent=d.kararlar.length;
 $('bagBtn').textContent=d.ozet+' ↗';
});
const svg=(w,h,content)=>'<svg viewBox="0 0 '+w+' '+h+'" aria-hidden="true">'+content+'</svg>';
// Süre, arka planda geçen zamanı da kapsar.
let saat=oku('sayac',{dk:5,kalan:300000,son:0});
function kaydetSaat(){sakla('sayac',saat);gosterSaat()}
function sifirla(dk){saat={dk,kalan:dk*60000,son:0};kaydetSaat()}
function gosterSaat(){
 const ms=saat.son?Math.max(0,saat.son-Date.now()):saat.kalan;
 if(saat.son&&!ms){saat.son=0;saat.kalan=0;sakla('sayac',saat)}
 const sn=Math.ceil(Math.round(ms)/1000);
 const yazi=[Math.floor(sn/60),sn%60].map(x=>String(x).padStart(2,'0')).join(':');
 if($('sure').textContent!==yazi)$('sure').textContent=yazi;
 $('kalanYay').style.strokeDasharray=(100*ms/(saat.dk*60000))+' 100';
 $('kalanYay').style.stroke=sn<=10?'#e06946':'';
 const hazir=ms===saat.dk*60000;
 const durum=!ms?'SÜRE DOLDU':saat.son?'ÇALIŞIYOR':hazir?'HAZIR':'DURAKLATILDI';
 if($('sureBilgi').textContent!==durum||!$('basla').textContent){
  $('sureBilgi').textContent=durum;
  $('basla').textContent=!ms?'Yeniden başlat':saat.son?'Ⅱ  Duraklat':hazir?'▶  Başlat':'▶  Devam et';
 }
 for(const b of $('dakikalar').children)if(b.getAttribute("aria-pressed")!==String(+b.value===saat.dk))b.setAttribute('aria-pressed',String(+b.value===saat.dk));
}
$('dakikalar').append(...[1,3,5,10].map(x=>dugme(x+' dk',()=>sifirla(x),{value:x})));
$('basla').onclick=()=>{
 if(saat.son){saat.kalan=Math.max(0,saat.son-Date.now());saat.son=0}
 else saat.son=Date.now()+(saat.kalan||saat.dk*60000);
 kaydetSaat();
};
$('sifirla').onclick=()=>sifirla(saat.dk);
$('sure').onclick=()=>{
 const dk=el('input',{type:'number',min:0,max:99,required:true,value:Math.floor(saat.dk),inputmode:'numeric'});
 const sn=el('input',{type:'number',min:0,max:59,required:true,value:Math.round(saat.dk*60)%60,inputmode:'numeric'});
 const form=el('form',{},el('div',{sinif:'bot'},el('label',{},'Dakika',dk),el('label',{},'Saniye',sn)),el('div',{sinif:'bot'},el('button',{sinif:'onay'},'Süreyi ayarla')));
 form.onsubmit=e=>{
  e.preventDefault();
  const toplam=Number(dk.value)*60+Number(sn.value);
  if(!toplam){sn.focus();return}
  sifirla(toplam/60);$('arac').close();
 };
 panel('Özel süre',form);
};
function buyut(){
 const tam=$('sayacKart').classList.toggle('tam');
 $('buyut').setAttribute('aria-label',tam?'Küçült':'Sayacı büyüt');
 $('buyut').title=tam?'Küçült':'Tahta görünümü';
 document.body.style.overflow=tam?'hidden':'';
}
$('buyut').onclick=buyut;
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('arac').open&&$('sayacKart').classList.contains('tam'))buyut()});
setInterval(()=>{if(saat.son)gosterSaat()},250);
gosterSaat();

const resimler={
 plan:'<rect x="13" y="20" width="74" height="66" rx="9" fill="#fff9e4"/><path d="M13 39V26Q13 20 22 20H78Q87 20 87 26V39Z" fill="#74c7aa"/><path d="M30 11V28M69 11V28M31 58 45 72 70 49"/>',
 kura:'<rect x="9" y="17" width="55" height="55" rx="12" fill="#ef885a" transform="rotate(-10 36 44)"/><rect x="37" y="36" width="52" height="52" rx="11" fill="#fff7de" transform="rotate(17 63 62)"/><g fill="#23433b"><circle cx="21" cy="33" r="4"/><circle cx="35" cy="45" r="4"/><circle cx="53" cy="45" r="4"/><circle cx="80" cy="53" r="4"/><circle cx="63" cy="62" r="4"/><circle cx="46" cy="71" r="4"/><circle cx="72" cy="79" r="4"/></g>',
 not:'<rect x="17" y="16" width="58" height="72" rx="7" fill="#76a5df"/><rect x="23" y="12" width="56" height="72" rx="7" fill="#fffaf0"/><path d="M34 8V21M49 8V21M64 8V21M33 36H65M33 48H59M33 60H50"/><path d="M53 75 56 61 83 28 93 36 66 69Z" fill="#ffbe56"/><path d="M56 61 66 69M79 33 88 41"/>',
 atlas:'<path d="M10 19Q33 12 50 28 65 13 90 18V80Q65 73 50 87 32 73 10 80Z" fill="#b49adf"/><path d="M15 13Q33 9 50 23 67 8 85 13V72Q63 68 50 82 33 68 15 72Z" fill="#fff9ee"/><path d="M50 23V82M23 30 41 35M23 41 41 46M23 52 36 56"/><path d="M61 14V46L68 38 75 41V10Z" fill="#e88a6d"/>'
};
for(const [id,img] of Object.entries(resimler))$(id+'Btn').insertAdjacentHTML('beforeend',svg(100,100,'<g stroke="#23433b" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" fill="none">'+img+'</g>'));
function panel(ad,...icerik){
 $('aracAd').textContent=ad;
 $('icerik').replaceChildren(...icerik);
 $('arac').showModal();
}
$('bitir').onclick=()=>$('arac').close();
$('arac').setAttribute('aria-labelledby','aracAd');
$('kuraBtn').onclick=()=>{
 let kura=oku('kura',{n:30,liste:[]});
 const sayi=el('input',{type:'number',min:1,max:200,value:kura.n,inputmode:'numeric'});
 const sonuc=el('output',{sinif:'sonuc'}),bilgi=el('p');
 function yenile(){
  sonuc.textContent=kura.liste.length?'№ '+kura.liste.at(-1):'—';
  bilgi.textContent=(kura.n-kura.liste.length)+' numara kaldı'+(kura.liste.length?' · Çıkanlar '+kura.liste.join(', '):'');
  sakla('kura',kura);
 }
 const cek=dugme('Numara çek',()=>{
  const n=+sayi.value;
  if(n<1||!sayi.reportValidity()){sayi.focus();return}
  if(n!==kura.n)kura={n,liste:[]};
  const aday=Array.from({length:n},(_,i)=>i+1).filter(i=>!kura.liste.includes(i));
  if(!aday.length){bilgi.textContent='Herkes seçildi. Yeni tur için sıfırla.';return}
  kura.liste.push(aday[Math.floor(Math.random()*aday.length)]);yenile();
 },{sinif:'onay'});
 yenile();
 panel('Sınıf kurası',el('label',{},'Sınıf mevcudu (1–200)',sayi),sonuc,el('div',{sinif:'bot'},cek,dugme('Sıfırla',()=>{kura.liste=[];yenile()},{sinif:'mini'})),bilgi);
};
let notlar=oku('notlar',[]);
function notOzet(){
 $('notOzet').textContent=notlar.length?notlar.filter(x=>!x.ok).length+' açık not':'Ders için not al';
}
notOzet();
$('notBtn').onclick=()=>{
 const liste=el('div'),girdi=el('input',{placeholder:'Örn. 6A için kesir kartları',maxlength:240,required:true,'aria-label':'Yeni not'});
 const form=el('form',{sinif:'bot'},girdi,el('button',{sinif:'onay'},'Ekle'));
 function yenile(){
  liste.replaceChildren(...notlar.map((x,i)=>{
   const kutu=el('input',{type:'checkbox',checked:x.ok,'aria-label':'Tamamlandı',degis:()=>{x.ok=kutu.checked;yenile()}});
   return el('div',{sinif:'notSatir'},kutu,el(x.ok?'s':'span',{},x.metin),dugme('×',()=>{notlar.splice(i,1);yenile()},{sinif:'mini','aria-label':'Notu sil'}));
  }));
  notOzet();sakla('notlar',notlar);
 }
 form.onsubmit=e=>{e.preventDefault();if(girdi.value.trim()){notlar.unshift({metin:girdi.value.trim(),ok:false});girdi.value='';yenile()}};
 yenile();panel('Hızlı notlar',form,liste,el('p',{},'Notlar yalnız bu cihazda saklanır.'));girdi.focus();
};
let sabit=oku('sabit',[]);
function paketiAc(g){
 acikPaketler.add(g.id);
 temizleFiltreler();
 masaAc(false);
 const kart=Array.from($('izgara').children).find(x=>x.querySelector('.sabitle')?.dataset.id===String(g.id));
 kart?.scrollIntoView({block:'center'});
 kart?.querySelector('.paket-bas')?.focus({preventScroll:true});
}
window.rafDugmesi=g=>{
 const secili=sabit.includes(g.id);
 const ad=secili?'Masamdan kaldır':'Masama sabitle';
 return dugme(secili?'★':'☆',()=>{
  sabit=secili?sabit.filter(id=>id!==g.id):[g.id,...sabit];
  sakla('sabit',sabit);ciz();bildir(secili?'Masadan kaldırıldı':'Masama sabitlendi');
 },{sinif:'sabitle','aria-label':ad,title:ad,'aria-pressed':String(secili),'data-id':g.id});
};
function ders(){
 const a=VERI?.ajanda;
 $('siradaki').hidden=true;
 if(!a?.program?.dersler||!a.haftalar)return;
 const simdi=new Date(),gun=simdi.getDay();
 const hafta=Object.entries(a.haftalar).find(([,h])=>{
  const tarih=new Date(h.pazartesi+'T00:00');
  tarih.setDate(tarih.getDate()+gun-1);
  return gun>=1&&gun<=5&&tarih.toDateString()===simdi.toDateString();
 });
 if(!hafta)return;
 const dakika=s=>{const [h,m]=s.split(':').map(Number);return h*60+m};
 const suan=simdi.getHours()*60+simdi.getMinutes();
 const d=a.program.dersler.filter(d=>d.gun===gun&&dakika(d.bit)>suan).sort((x,y)=>dakika(x.bas)-dakika(y.bas))[0];
 if(!d)return;
 const sinif=a.program.siniflar[d.sinif];
 const paket=VERI.gruplar.find(g=>g.havuz===sinif.havuz&&g.no===+hafta[0]);
 const yazi=(dakika(d.bas)<=suan?'Şimdi':'Sıradaki ders')+' · '+d.bas+'–'+d.bit+' · '+sinif.ad+' · '+(paket?.baslik||sinif.okul)+' →';
 $('siradaki').replaceChildren(dugme(yazi,()=>paket?paketiAc(paket):$('ajandaBtn').click()));
 $('siradaki').hidden=false;
}
window.masaYenile=()=>{
 $('tarih').textContent=takvim();
 const gruplar=VERI?.gruplar||[];
 const secili=sabit.map(id=>gruplar.find(g=>g.id===id)).filter(Boolean);
 const goster=secili.length?secili:gruplar.filter(g=>!g.havuz.startsWith('ozel-')&&g.havuz!=='arsiv').sort((a,b)=>(b.no||0)-(a.no||0)).slice(0,3);
 $('rafBaslik').textContent=secili.length?'Sabitlediklerim':'Kütüphanem';
 $('raf').replaceChildren(...goster.map(g=>dugme([el('span',{},el('small',{},g.havuzAd),g.baslik),'↗'],()=>paketiAc(g))));
 if(!goster.length)$('raf').append(dugme([el('span',{},el('small',{},'Paketleri yıldızla, burada hızlıca aç.'),VERI?'Kütüphaneyi aç':'Bilgisayarımla eşitle'),'→'],VERI?()=>masaAc(false):esitleModalAc,{sinif:'bosRaf'}));
 ders();window.gunOzetYenile?.();
};
masaYenile();
setInterval(()=>{$('tarih').textContent=takvim();ders()},60000);
if(VERI)ciz();
})();
