// Tek formun köşe karelerinden perspektif dönüşümü. Fotoğraf kaydedilmez.
window.M101Optik=(()=>{
 const xs=[95,155,215,275], ys=Array.from({length:10},(_,i)=>88+i*30);
 function form(){
   const c=document.createElement('canvas');c.width=1280;c.height=1680;
   const g=c.getContext('2d');g.scale(4,4);g.fillStyle='white';g.fillRect(0,0,320,420);
   g.fillStyle='#111';g.textAlign='center';g.font='bold 13px Arial';
   g.fillText('MATEMİTO 101   /   10 SORU',160,32);
   for(const x of [20,300])for(const y of [20,400])g.fillRect(x-10,y-10,20,20);
   xs.forEach((x,j)=>g.fillText('ABCD'[j],x,62));
   ys.forEach((y,i)=>{
     g.fillText(i+1,43,y+5);
     xs.forEach(x=>{g.beginPath();g.arc(x,y,10,0,2*Math.PI);g.stroke()});
   });
   g.font='12px Arial';g.fillText('Tek dairenin içini tamamen boya.',160,402);
   return c;
 }
 // Birim karenin dört köşesini fotoğraftaki kare merkezlerine eşler.
 function izdüsüm([a,b,c,d]){
   const [u,v]=[0,1].map(i=>a[i]-b[i]+c[i]-d[i]);
   const m=b[0]-c[0],n=d[0]-c[0],p=b[1]-c[1],q=d[1]-c[1],det=m*q-n*p;
   if(!det)throw Error('Köşeler seçilemedi.');
   const h=(u*q-n*v)/det,k=(m*v-u*p)/det;
   return (x,y)=>{
     x=(x-20)/280;y=(y-20)/380;
     return [0,1].map(i=>(a[i]*(1-x-y)+b[i]*x*(1+h)+d[i]*y*(1+k))/(1+h*x+k*y));
   };
 }
 function oku(canvas){
   const {width:w,height:h}=canvas,rgba=canvas.getContext('2d').getImageData(0,0,w,h).data;
   const gray=new Uint8Array(w*h),seen=new Uint8Array(w*h),stack=new Int32Array(w*h);
   for(let i=0;i<gray.length;i++)gray[i]=(rgba[4*i]+2*rgba[4*i+1]+rgba[4*i+2])/4;
   const corners=[],scores=[0,0,0,0];
   for(let i=0;i<gray.length;i++){
     if(seen[i]||gray[i]>110)continue;
     let l=w,r=0,t=h,b=0,len=1,count=0;stack[0]=i;seen[i]=1;
     while(len){
       const j=stack[--len],x=j%w,y=Math.floor(j/w);
       count++;l=Math.min(x,l);r=Math.max(x,r);t=Math.min(t,y);b=Math.max(b,y);
       for(const z of [j-1,j+1,j-w,j+w])if(!seen[z]&&gray[z]<=110){seen[z]=1;stack[len++]=z}
     }
     const x=(l+r)/2,y=(t+b)/2,dx=r-l+1,dy=b-t+1;
     if(l<1||t<1||r>=w-1||b>=h-1||dx<w*.023||dx>w*.13||dx/dy<.6||dx/dy>1.6||count<dx*dy*.64)continue;
     if(Math.abs(x/w-.5)<.19||Math.abs(y/h-.5)<.19)continue;
     const index=y<h/2?(x<w/2?0:1):(x<w/2?3:2);
     if(count>scores[index]){scores[index]=count;corners[index]=[x,y]}
   }
   if(scores.includes(0)||Math.max(...scores)>3*Math.min(...scores))throw Error('Dört köşe okunamadı. Tek formu dik tutup dört siyah kareyi kadraja al.');
   const point=izdüsüm(corners);
   const mean=(x,y,r)=>{
     let sum=0;
     for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
       const [u,v]=point(x+a*r/2,y+b*r/2);
       sum+=gray[Math.round(v)*w+Math.round(u)];
     }
     return sum/25;
   };
   return ys.map(y=>{
     const fill=xs.map(x=>1-mean(x,y,5)/Math.max(1,mean(x-18,y,3)));
     const j=fill.indexOf(Math.max(...fill));
     if(fill.every(v=>v<.13))return '-';
     return fill[j]>.46&&fill.filter(v=>v>.16).length===1?'ABCD'[j]:'?';
   }).join('');
 }
 async function foto(file){
   const img=await createImageBitmap(file);
   const scale=Math.min(1,1200/Math.max(img.width,img.height));
   const c=document.createElement('canvas');c.width=img.width*scale;c.height=img.height*scale;
   c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();
   return {canvas:c,cevap:oku(c)};
 }
 return {form,oku,foto};
})();
