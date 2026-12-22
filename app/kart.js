(()=>{
'use strict';
// Siyah dış çerçeve, beyaz iç çerçeve ve tekrarlı altı bitlik kimlik.
const cells=[1,2,4,5,6,7,8,9,10,11,13,14];
function card(no){
 const c=document.createElement('canvas');c.width=c.height=600;
 const g=c.getContext('2d');
 g.fillStyle='white';g.fillRect(0,0,600,600);
 g.fillStyle='black';g.fillRect(68,68,464,464);
 g.fillStyle='white';g.fillRect(126,126,348,348);
 g.fillStyle='black';g.fillRect(184,184,58,58);
 cells.forEach((k,j)=>{if(Boolean(no&(1<<(j%6)))!==(j>=6))g.fillRect(184+58*(k%4),184+58*Math.floor(k/4),58,58)});
 g.textAlign='center';g.font='bold 38px Arial';
 g.translate(300,300);
 for(const l of 'ABCD'){g.fillText(l+' · '+no,0,-248);g.rotate(Math.PI/2)}
 return c;
}
function scan(c){
 const {width:w,height:h}=c,data=c.getContext('2d').getImageData(0,0,w,h).data;
 const seen=new Uint8Array(w*h),stack=new Int32Array(w*h),answers={};
 const dark=i=>data[i*4+1]<115;
 for(let i=0;i<w*h;i++){
  if(seen[i]||!dark(i))continue;
  let l=w,r=0,t=h,b=0,n=1;stack[0]=i;seen[i]=1;
  while(n){
   const j=stack[--n],x=j%w,y=Math.floor(j/w);
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
   for(const k of [j+1,j-1,j+w,j-w])if(!seen[k]&&dark(k)){seen[k]=1;stack[n++]=k}
  }
  const dx=r-l+1,dy=b-t+1;
  if(dx<34||dy<34||dx/dy<.72||dx/dy>1.4)continue;
  const sample=(x,y)=>dark(Math.floor(t+(y+.5)*dy/8)*w+Math.floor(l+(x+.5)*dx/8));
  if([1,2,3,4,5,6].some(k=>sample(k,1)||sample(k,6)||sample(1,k)||sample(6,k)||!sample(k,0)||!sample(k,7)))continue;
  let bits=Array.from({length:16},(_,k)=>sample(k%4+2,Math.floor(k/4)+2));
  for(let j=0;j<4;j++){
   if(bits[0]&&!bits[3]&&!bits[12]&&!bits[15]&&cells.slice(0,6).every((k,m)=>bits[k]!==bits[cells[m+6]])){
    const no=cells.slice(0,6).reduce((a,k,m)=>a+(bits[k]<<m),0);
    if(no)answers[no]='ABCD'[j];break;
   }
   bits=bits.map((_,k)=>bits[(3-k%4)*4+Math.floor(k/4)]);
  }
 }
 return answers;
}
window.M101Kart={card,scan};
const pane=document.getElementById('olcme');
let stream;
function stop(){stream?.getTracks().forEach(t=>t.stop());stream=null}
new MutationObserver(()=>{if(pane.hidden||!pane.querySelector('#poll'))stop()}).observe(pane,{attributes:true,childList:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
// test verilirse ({n, done}) her soru için ayrı okuma yapılır; verilmezse tek soruluk yoklama.
window.canliKart=test=>{
 const all=Array.from({length:test?test.n:1},()=>({}));let j=0,answers=all[0];
 pane.innerHTML=`<div id="poll"><div class="oTitle"><button data-do="${test?'report':'home'}">← ${test?'Sonuçlar':'Ölçme'}</button><h2 id="pollTitle">Canlı yoklama</h2></div>
 <div class="panel"><b>Cevap kartları · Deneme</b><p>Her öğrenci kendi kartını seçtiği harf üstte kalacak biçimde dik tutsun. Kamerayı karşıdan tut. Okunan numaraları kontrol et.</p>
 <div class="oActions"><button id="startPoll" class="main">Kamerayı aç</button><button id="snapPoll">Kartları oku</button><button id="stopPoll">Kapat</button></div>
 <video muted playsinline autoplay></video><p role="status" id="pollInfo"></p>
 <div class="counts" id="pollCounts"></div><div id="pollRows"></div>
 <p>Eksik veya hatalı cevapları numarayla gir.</p><input type="number" min="1" max="63" aria-label="Kart numarası" placeholder="Kart no" id="pollNo">
 <div class="keypad">${[...'ABCD'].map(l=>`<button data-answer="${l}">${l}</button>`).join('')}</div>
 <button id="pollSave" class="main">Tek soruluk teste aktar</button> <button id="pollPrev" hidden>← Önceki soru</button> <button id="pollReset">Temizle</button></div>
 <div class="panel">Kart sayısı <input id="cardN" aria-label="Kart sayısı" type="number" value="30" min="1" max="63"><button id="printCards">Kartları yazdır</button><small>Her A4 sayfada iki kart · 1–63</small></div><div id="cards"></div></div>`;
 const get=x=>document.getElementById(x),video=pane.querySelector('video');
 function draw(){
  get('pollCounts').innerHTML=[...'ABCD'].map(l=>`<b>${l} · ${Object.values(answers).filter(x=>x===l).length}</b>`).join('');
  get('pollRows').innerHTML=Object.entries(answers).map(([n,l])=>`<button data-clear="${n}" aria-label="${n} yanıtını kaldır">${n} · ${l} ×</button>`).join('');
  get('pollInfo').textContent=Object.keys(answers).length+' kart · Aynı numaranın son cevabı kullanılır.';
  if(test){
   get('pollTitle').textContent='Kartlar · Soru '+(j+1)+' / '+test.n;
   get('pollSave').textContent=j<test.n-1?'Sonraki soru →':'Sonuçları kaydet';
   get('pollPrev').hidden=!j;
  }
 }
 draw();
 get('startPoll').onclick=async()=>{
  stop();
  try{
   const feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920}},audio:false});
   if(!video.isConnected||pane.hidden){feed.getTracks().forEach(t=>t.stop());return}
   stop();stream=feed;video.srcObject=stream;
  }catch{get('pollInfo').textContent='Kamera açılamadı. Kart numarasıyla cevap girebilirsin.'}
 };
 get('stopPoll').onclick=stop;
 get('snapPoll').onclick=()=>{
  if(!stream||!video.videoWidth){get('pollInfo').textContent='Önce kamerayı aç.';return}
  const c=document.createElement('canvas');c.width=video.videoWidth;c.height=video.videoHeight;
  c.getContext('2d').drawImage(video,0,0);Object.assign(answers,scan(c));draw();
 };
 get('poll').onclick=e=>{
  const {clear,answer}=e.target.dataset;
  if(clear){delete answers[clear];draw()}
  if(answer){const no=+get('pollNo').value;if(!Number.isInteger(no)||no<1||no>63)return get('pollNo').focus();answers[no]=answer;draw();get('pollNo').value='';get('pollNo').focus()}
 };
 get('pollPrev').onclick=()=>{answers=all[--j];draw()};
 get('pollReset').onclick=()=>{if(confirm('Yanıtlar temizlensin mi?')){for(const k in answers)delete answers[k];draw()}};
 get('pollSave').onclick=()=>{
  if(test){
   if(j<test.n-1){answers=all[++j];draw();scrollTo(0,0);return}
   if(!all.some(a=>Object.keys(a).length))return bildir('Önce cevap ekle.',true);
   stop();test.done(all);return;
  }
  if(!Object.keys(answers).length)return bildir('Önce cevap ekle.',true);
  stop();window.kartTesti(answers);
 };
 get('printCards').onclick=()=>{
  const n=+get('cardN').value;if(!Number.isInteger(n)||n<1||n>63)return;
  get('cards').replaceChildren(...Array.from({length:n},(_,i)=>card(i+1)));window.print();
 };
 scrollTo(0,0);
};
})();
