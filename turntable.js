/* A user-controlled 36-view turntable. Requests are coalesced and the default image stays in place until a new view has decoded. */
(() => {
 'use strict';
 const viewer=document.querySelector('.showcase');
 if(!viewer)return;
 const holder=viewer.querySelector('.model-frame');
 let image=holder.querySelector('.model');
 const source=image.getAttribute('src');
 const step=10, count=36, label=document.querySelector('.drag-label'),angle=document.querySelector('.angle'),status=document.querySelector('.view-status');
 const wrap=n=>(n%count+count)%count;
 const describe=n=>n===0?'初始视角':(n*step)+'°';
 const cache=new Map([[0,image]]);
 let shown=0,goal=0,queued=false,running=false,pointer=null,noteTimer;
 const announce=text=>{
   clearTimeout(noteTimer);status.textContent=text;
   if(text)noteTimer=setTimeout(()=>{status.textContent=''},3200);
 };
 const firstError=()=>{
   if(image.getAttribute('src')!==source)return;
   image.classList.add('fallback');image.src='gown.webp';
   announce('首图未载入，暂用静态预览');
 };
 image.addEventListener('error',firstError,{once:true});
 if(image.complete&&!image.naturalWidth)firstError();
 // Rounded dimensions of the current stage are used only to translate drag distance into angular increments.
 function request(n){
   goal=wrap(n);
   if(!queued&&!running&&goal!==shown){
     queued=true;requestAnimationFrame(draw);
   }
 }
 function paint(item,n){
   if(item!==image){holder.replaceChildren(item);image=item}
   shown=n;
   viewer.setAttribute('aria-valuenow',String(n));
   viewer.setAttribute('aria-valuetext',describe(n));
   label.hidden=n!==0;angle.hidden=n===0;
   angle.textContent=n*step+'° / 360°';
   announce('');
 }
 function remember(n,item){
   cache.delete(n);cache.set(n,item);
   while(cache.size>10){
     const stale=[...cache.keys()].find(k=>k!==0&&k!==shown&&k!==goal);
     if(stale===undefined)break;
     cache.delete(stale);
   }
 }
 async function draw(){
   queued=false;if(goal===shown||running)return;
   running=true;
   const n=goal;
   try{
     let frame=cache.get(n);
     if(!frame){
       frame=new Image();frame.className='model';frame.draggable=false;frame.alt='白裙模型 · 相对起始角度 '+n*step+'°';
       frame.decoding='async';frame.src=source.replace('00.webp',String(n).padStart(2,'0')+'.webp');
       if(typeof frame.decode==='function')await frame.decode();
       else if(!frame.complete)await new Promise((resolve,reject)=>{frame.onload=resolve;frame.onerror=reject});
       if(!frame.naturalWidth)throw Error('view unavailable');
     }
     remember(n,frame);
     // Keep intermediate views during a drag, but never replace a view if the user has already returned home.
     if(goal===n||(pointer&&goal!==shown&&goal!==0))paint(frame,n);
   }catch(_){
     if(goal===n){
       goal=shown;announce('这个角度未能载入，请再试一次');
     }
   }finally{
     running=false;
     if(goal!==shown)request(goal);
   }
 }
 document.querySelectorAll('[data-turn]').forEach(b=>b.addEventListener('click',()=>request(goal+Number(b.dataset.turn))));
 document.querySelector('.reset').addEventListener('click',()=>{announce('');request(0)});
 viewer.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||pointer)return;
   pointer={id:e.pointerId,x:e.clientX,y:e.clientY,start:goal,locked:false,amount:Math.max(6,Math.min(20,viewer.clientWidth/37))};
   viewer.setPointerCapture(e.pointerId);
 });
 viewer.addEventListener('pointermove',e=>{
   if(!pointer||pointer.id!==e.pointerId)return;
   const x=e.clientX-pointer.x,y=e.clientY-pointer.y;
   if(!pointer.locked){
     if(Math.abs(x)<5&&Math.abs(y)<5)return;
     if(Math.abs(y)>Math.abs(x)){stop(e);return}
     pointer.locked=true;viewer.classList.add('dragging');
   }
   request(pointer.start-Math.round(x/pointer.amount));
 });
 function stop(e){
   if(!pointer||pointer.id!==e.pointerId)return;
   if(viewer.hasPointerCapture(e.pointerId))viewer.releasePointerCapture(e.pointerId);
   pointer=null;viewer.classList.remove('dragging');
 }
 ['pointerup','pointercancel','lostpointercapture'].forEach(t=>viewer.addEventListener(t,stop));
 document.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]')||e.target.matches('input, textarea, select,[contenteditable]'))return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
     e.preventDefault();request(goal+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?9:1));
   }else if(e.target===viewer&&['Home','End','PageUp','PageDown'].includes(e.key)){
     e.preventDefault();request(e.key==='Home'?0:e.key==='End'?35:goal+(e.key==='PageUp'?9:-9));
   }
 });
})();
