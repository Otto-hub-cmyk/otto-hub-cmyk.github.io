/* Shared navigation and full-size artwork viewer. Runs under file:// without requests or a web server. */
(() => {
 'use strict';
 const panels=document.getElementById('panels');
 const full=document.querySelector('button.full');
 if(full&&document.fullscreenEnabled&&document.documentElement.requestFullscreen){
   full.hidden=false;
   full.addEventListener('click',async()=>{
     try{
       if(document.fullscreenElement)await document.exitFullscreen();
       else await document.documentElement.requestFullscreen();
     }catch(_){full.hidden=true}
   });
   document.addEventListener('fullscreenchange',()=>{
     const title=document.fullscreenElement?'退出全屏':'进入全屏';full.title=title;full.setAttribute('aria-label',title);
   });
 }
 if(!panels)return;
 const x=`<button type="button" class="icon panel-close" data-dismiss aria-label="关闭" title="关闭（Esc）"><svg aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg></button>`;
 panels.innerHTML=`
 <dialog class="info-panel" id="library" aria-labelledby="library-title"><div class="panel-body">
  ${x}<span class="panel-over">星期日展厅</span><h2 id="library-title">作品目录</h2>
  <div id="work-list"></div>
 </div></dialog>
 <dialog class="info-panel" id="about" aria-labelledby="about-title"><div class="panel-body">
  ${x}<img class="about-sun" src="sunday.svg" width="52" height="52" alt="">
  <h2 id="about-title">星期日展厅</h2>
  <p>你好，我是 <b>Sunday_810</b>。</p>
  <p>这里收藏了我和 GPT 一起完成的作品。我喜欢把一个想法做出来，再回头看看，最初卡住的地方到底是怎么解开的。</p>
  <p>每件作品都有一篇手记。你可以先在展厅里慢慢看，再翻到背后的制作过程。</p>
  <button type="button" class="go-library" data-open="library">浏览作品目录 <span aria-hidden="true">→</span></button>
 </div></dialog>
 <dialog class="art-panel" id="inspect" aria-labelledby="inspect-title">
  <div class="art-inner"><div class="art-head"><h2 id="inspect-title"></h2>${x}</div>
   <div class="art-canvas" tabindex="0"><img alt="" draggable="false"></div>
   <div class="art-footer"><div class="art-detail"><span id="inspect-counter"></span><p id="inspect-caption"></p></div>
    <div class="art-actions"><button type="button" class="icon ring" id="prev-art" aria-label="上一张"><svg aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
    <button type="button" class="magnify" id="zoom-art">放大</button>
    <button type="button" class="icon ring" id="next-art" aria-label="下一张"><svg aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button></div>
   </div>
  </div>
 </dialog>`;
 const list=panels.querySelector('#work-list');
 function append(parent,kind,txt,href){
   const el=document.createElement(kind);
   if(txt)el.textContent=txt;if(href)el.href=href;
   parent.append(el);return el
 }
 for(const work of window.galleryWorks||[]){
   const row=append(list,'article');
   const cover=append(row,'a','',work.page);cover.className='list-cover';
   const img=append(cover,'img');img.alt=work.title;img.loading='lazy';img.src=work.cover;
   const block=append(row,'div');
   append(block,'small',work.category+'　/　'+(work.platform||work.date.replaceAll('-','.')));
   const title=append(block,'h3');
   append(title,'a',work.title,work.page);
   append(block,'p',work.subject);
   const link=append(block,'a','手记 · '+work.noteTitle,work.note);link.className='entry-link'
 }
 let returnTo;
 const open=id=>{
   const active=panels.querySelector('dialog[open]');
   if(active)active.close();else returnTo=document.activeElement;
   const panel=document.getElementById(id);
   if(!panel)return;
   panel.showModal();document.documentElement.classList.add('locked');
 };
 document.querySelectorAll('[data-open]').forEach(el=>el.addEventListener('click',()=>open(el.dataset.open)));
 panels.querySelectorAll('dialog').forEach(panel=>{
   panel.addEventListener('click',event=>{if(event.target===panel||event.target.closest('[data-dismiss]'))panel.close()});
   panel.addEventListener('close',()=>{
     if(!panels.querySelector('dialog[open]')){
       document.documentElement.classList.remove('locked');
       if(returnTo&&returnTo.focus)returnTo.focus({preventScroll:true})
     }
   });
 });
 const targets=[...document.querySelectorAll('[data-art]')];
 const panel=document.getElementById('inspect'),canvas=panel.querySelector('.art-canvas'),im=canvas.querySelector('img');
 const zoomButton=panel.querySelector('#zoom-art');
 let pos=0,zoomed=false;
 function resize(v){
   zoomed=v;canvas.classList.toggle('zoomed',v);zoomButton.textContent=v?'还原':'放大';zoomButton.setAttribute('aria-pressed',String(v));
   canvas.scrollLeft=0;canvas.scrollTop=0;
   if(v)requestAnimationFrame(()=>{
     canvas.scrollLeft=(canvas.scrollWidth-canvas.clientWidth)*.5;
     canvas.scrollTop=(canvas.scrollHeight-canvas.clientHeight)*(targets[pos].dataset.crop==='portrait'?.13:.5)
   });
 }
 function show(i){
   pos=(i+targets.length)%targets.length;
   const current=targets[pos];
   const title=current.dataset.name||current.querySelector('img').alt;
   panel.querySelector('#inspect-title').textContent=title;
   panel.querySelector('#inspect-caption').textContent=current.dataset.caption||'';
   panel.querySelector('#inspect-counter').textContent=String(pos+1).padStart(2,'0')+' / '+String(targets.length).padStart(2,'0');
   canvas.classList.toggle('portrait',current.dataset.crop==='portrait');
   im.src=current.dataset.art;im.alt=title;
   resize(false);
 }
 targets.forEach((el,i)=>el.addEventListener('click',()=>{show(i);open('inspect')}));
 panel.querySelector('#prev-art').onclick=()=>show(pos-1);
 panel.querySelector('#next-art').onclick=()=>show(pos+1);
 panel.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
   if(zoomed&&document.activeElement===canvas)return;
   e.preventDefault();show(pos+(e.key==='ArrowLeft'?-1:1));
 };
 zoomButton.onclick=()=>resize(!zoomed);
 let drag=null;
 canvas.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   drag={x:e.clientX,y:e.clientY,id:e.pointerId,left:canvas.scrollLeft,top:canvas.scrollTop,moved:false};
   canvas.setPointerCapture(e.pointerId)
 });
 canvas.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;
   if(zoomed&&drag.moved){canvas.scrollLeft=drag.left+drag.x-e.clientX;canvas.scrollTop=drag.top+drag.y-e.clientY}
 });
 canvas.addEventListener('pointerup',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.moved)resize(!zoomed);
   else if(!zoomed&&Math.abs(dx)>=45&&Math.abs(dx)>Math.abs(dy)*1.3)show(pos+(dx<0?1:-1));
   drag=null;
 });
 canvas.addEventListener('pointercancel',()=>{drag=null});
})();
