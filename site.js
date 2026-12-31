'use strict';
const $ = id => document.getElementById(id);
const menu = $('menu-toggle');
const head = document.querySelector('header');
menu.hidden = false;
head.classList.add('js');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  head.classList.toggle('expanded', open);
}
if ($('gallery')) {
  const picks = [...document.querySelectorAll('.thumb')];
  const stage = document.querySelector('.stage-img');
  const box = $('lightbox'), pane = box.querySelector('.lb-scroll'), large = document.createElement('img');
  large.id='large';
  large.draggable=false;
  let current = 0, expanded = 0, trigger = null;
  const wrap = i => (i + picks.length) % picks.length;
  const number = i => String(i + 1).padStart(2, '0') + ' / ' + String(picks.length).padStart(2, '0');
  const byKey = k => picks.findIndex(p => p.dataset.key === k);
  const sets=[...document.querySelectorAll('[data-set]')];
  const pagesize=5;
  function setGroup(group){
    sets.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===group)));
    picks.forEach((el,i)=>el.hidden=Math.floor(i/pagesize)!==group);
  }
  if(sets.length){
    sets[0].parentElement.hidden=false;
    sets.forEach((b,i)=>b.addEventListener('click',()=>selectView(i*pagesize)));
    setGroup(0);
  }
  function selectView(n, moveFocus=false) {
    current=wrap(n);
    if(sets.length)setGroup(Math.floor(current/pagesize));
    const pick=picks[current], d=pick.dataset;
    stage.srcset=d.srcset;
    stage.src=d.normal;
    stage.alt=d.alt;
    $('view-title').textContent=d.title;
    $('view-copy').textContent=d.copy;
    $('view-index').textContent=number(current);
    $('enlarge').setAttribute('aria-label','Enlarge '+d.title);
    picks.forEach(t=>t.setAttribute('aria-pressed', String(t===pick)));
    const rail=pick.parentElement, r=rail.getBoundingClientRect(), rect=pick.getBoundingClientRect();
    if(rect.right>r.right-4||rect.left<r.left+4) rail.scrollLeft+=rect.left-r.left+(rect.width-r.width)/2;
    if(moveFocus)pick.focus({preventScroll:true});
  }
  function zoom(to,x=.5,y=.5){
    pane.classList.toggle('zoomed',to);
    $('zoom').textContent=to?'Fit view':'Zoom in';
    $('zoom').setAttribute('aria-pressed',String(to));
    if(to){
      pane.style.setProperty('--native-width',large.naturalWidth+'px');
      pane.scrollLeft=x*pane.scrollWidth-pane.clientWidth/2;
      pane.scrollTop=y*pane.scrollHeight-pane.clientHeight/2;
    } else {pane.scrollLeft=0;pane.scrollTop=0;}
  }
  function enlarge(n,from=null){
    expanded=wrap(n);
    const d=picks[expanded].dataset;
    if(from)trigger=from;
    zoom(false);
    if(!large.isConnected)pane.appendChild(large);
    large.src=d.large;
    large.alt=d.alt;
    $('lb-title').textContent=number(expanded)+'   ·   '+d.title;
    if (!box.open) box.showModal();
  }
  function move(k) {
    if(box.open)enlarge(expanded+k);
    else selectView(current+k,picks.includes(document.activeElement));
  }
  picks.forEach((t,i)=>t.onclick=()=>selectView(i));
  $('enlarge').onclick=()=>enlarge(current,$('enlarge'));
  document.querySelectorAll('[data-open]').forEach(t=>t.onclick=()=>enlarge(byKey(t.dataset.open),t));
  document.querySelectorAll('[data-move]').forEach(t=>t.onclick=()=>move(Number(t.dataset.move)));
  $('dismiss').onclick=()=>box.close();
  box.addEventListener('close',()=>{
    if(trigger===$('enlarge'))selectView(expanded);
    zoom(false);
    large.remove();
    large.removeAttribute('src');
    trigger?.focus({preventScroll:true});
  });
  $('zoom').onclick=()=>zoom(!pane.classList.contains('zoomed'));
  large.onclick=ev=>{
    const r=large.getBoundingClientRect();
    const k=Math.min(r.width/large.naturalWidth,r.height/large.naturalHeight);
    const w=large.naturalWidth*k, h=large.naturalHeight*k;
    zoom(!pane.classList.contains('zoomed'),(ev.clientX-r.left-(r.width-w)/2)/w,(ev.clientY-r.top-(r.height-h)/2)/h);
  };
  document.addEventListener('keydown',ev=>{
    if(ev.altKey||ev.metaKey||ev.ctrlKey||ev.shiftKey)return;
    if(!box.open && !$('gallery').contains(ev.target))return;
    if(box.open && pane.classList.contains('zoomed') && pane.contains(ev.target))return;
    if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){
      ev.preventDefault();move(ev.key==='ArrowLeft'?-1:1);
    }
  });
  for(const el of [$('enlarge'),pane]){
    let start=null;
    el.addEventListener('touchstart',e=>{
      start=(e.touches.length===1&&!pane.classList.contains('zoomed'))?e.touches[0]:null;
    },{passive:true});
    el.addEventListener('touchend',e=>{
      if(!start)return;
      const end=e.changedTouches[0], dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
      if(Math.abs(dx)>48&&Math.abs(dx)>1.6*Math.abs(dy)){
        if(e.cancelable)e.preventDefault();
        move(dx>0?-1:1);
      }
      start=null;
    },{passive:false});
    el.addEventListener('touchcancel',()=>{start=null;});
  }
  const versions=document.querySelector('.revision-switch');
  if(versions){
    // A revision switch keeps the same camera, thumbnail group and zoom target.
    const paired=document.querySelector('.companions figure');
    const snapshots=[...picks,paired].map((node,i)=>{
      const image=node.querySelector('img'), d=node.dataset;
      const photo=i===picks.length;
      return {node,image,photo,now:{
        normal:photo?image.getAttribute('src'):d.normal,
        srcset:photo?image.getAttribute('srcset'):d.srcset,
        large:d.large,thumb:image.getAttribute('src'),thumbset:image.getAttribute('srcset')
      }};
    });
    versions.hidden=false;
    versions.addEventListener('click',e=>{
      const btn=e.target.closest('button[data-version]');
      if(!btn||btn.getAttribute('aria-pressed')==='true')return;
      const value=btn.dataset.version, previous=value==='0.3.0';
      versions.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
      for(const {node,image,photo,now} of snapshots){
        const d=node.dataset;
        const src=previous?{normal:d.prevNormal,srcset:d.prevSrcset,large:d.prevLarge,thumb:d.prevThumb,thumbset:d.prevThumb+' 240w'}:now;
        if(!photo)Object.assign(d,{normal:src.normal,srcset:src.srcset,large:src.large});
        image.srcset=photo?src.srcset:src.thumbset;
        image.src=photo?src.normal:src.thumb;
      }
      for(const detail of document.querySelectorAll('[data-open] img')){
        const pick=picks[byKey(detail.closest('button').dataset.open)].dataset;
        detail.srcset=pick.srcset;
        detail.src=pick.normal;
      }
      $('image-edition').textContent='Gallery v'+value;
      $('paired-edition').textContent=' · America v'+value;
      selectView(current);
    });
  }
  function deepLink(){
    const n=byKey(location.hash.replace(/^#view-/,''));
    if(n>=0)selectView(n);
  }
  window.addEventListener('hashchange',deepLink);
  deepLink();
}
menu.addEventListener('click', () => setMenu(!head.classList.contains('expanded')));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && head.classList.contains('expanded')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', e => { if (!head.contains(e.target)) setMenu(false); });
document.addEventListener('click', e => { if (!head.contains(e.target)) setMenu(false); });
window.matchMedia('(max-width: 800px)').addEventListener('change', () => setMenu(false));
if ($('explain')) {
  const picture=document.querySelector('.postfig img');
  const group=document.querySelectorAll('[data-angle]');
  group.forEach(b=> b.onclick=()=>{
    const level=b.dataset.angle==='0';
    group.forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
    picture.src=picture.src.replace(/(upright|waterline)\.svg$/,level?'upright.svg':'waterline.svg');
    picture.alt=level?'An upright hull with its deck above water.':'A tilted hull with the right edge of its deck below the waterline.';
    $('explain').textContent=level?'The gold marker is above the waterline. Compare this with the tilted hull.':'The gold marker on the right edge of the deck is below the dashed waterline.';
  });
}
if ($('topic')) {
  let category='game';
  const notes={game:$('message').value,model:'Could you show the model from above and include a wireframe view?',sim:'Could you show the same landscape at two points in time?',shelf:'How much space would a display model need on my shelf?'};
  $('topic').value=category;
  $('topic').onchange=()=>{
    notes[category]=$('message').value;
    category=$('topic').value;
    $('message').value=notes[category];
    $('copied').textContent='';
  };
  $('message').oninput=()=>{$('copied').textContent=''};
  $('copy').onclick=async()=>{
    if(!$('message').value.trim()){$('copied').textContent='Write a question first.';$('message').focus();return;}
    try {
      await navigator.clipboard.writeText($('message').value);
      $('copied').textContent='Question copied. Nothing has been sent.';
    } catch {
      $('message').focus();$('message').select();
      $('copied').textContent='Question selected. Use your device’s Copy command.';
    }
  };
}
// These are deterrents for casual saving. The public files themselves carry the mark.
(() => {
  const preview = '.study-img,#large,.fleet-frame,.nl-photo img,.nl-full img,.studio-film,.nl-movie video,.photo-study img,.sheet-view img,.pick-ship';
  for (const type of ['dragstart','contextmenu']) {
    document.addEventListener(type, e => {
      if(e.target.closest?.(preview))e.preventDefault();
    });
  }
  const clips=[...document.querySelectorAll('.studio-film,.nl-movie video')];
  if(!clips.length||$('switch'))return;
  const picker=document.querySelector('.clip-switch');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const manual=()=>motion.matches || navigator.connection?.saveData;
  if(picker){
    picker.hidden=false;
    const atSea=location.hash==='#at-sea';
    $('film-sea').hidden=!atSea;
    $('film-air').hidden=atSea;
    if(atSea){
      picker.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.clip==='sea')));
      $('clip-caption').textContent='A view from the waterline';
    }
  }
  const known=new WeakSet(), onscreen=new WeakSet(), resume=new WeakSet();
  const start=(v)=>{
    known.add(v);
    v.muted=true;
    v.play().catch(()=>{});
  };
  const visible=v=>onscreen.has(v)&&!document.hidden&&!v.closest('[hidden]');
  const update=v=>{
    if(!visible(v)){
      if(!v.paused && !v.ended && !document.fullscreenElement && !v.webkitDisplayingFullscreen){
        resume.add(v);
        v.pause();
      }
    }else if(!manual() && (!known.has(v)||resume.has(v))){
      resume.delete(v);
      start(v);
    }
  };
  const observer='IntersectionObserver' in window?new IntersectionObserver(items=>{
    for(const e of items){
      if(e.intersectionRatio>=.45)onscreen.add(e.target);
      if(e.intersectionRatio<.06)onscreen.delete(e.target);
      update(e.target);
    }
  },{threshold:[0,.06,.45]}):null;
  for(const v of clips){
    v.muted=true;
    v.addEventListener('play',()=>{
      known.add(v);resume.delete(v);
      for(const other of clips)if(other!==v){other.pause();resume.delete(other);}
    });
    v.addEventListener('seeking',()=>{known.add(v);resume.delete(v)});
    v.addEventListener('error',()=>{
      const hint=document.createElement('p');
      hint.className='clip-error';hint.textContent='Video unavailable. The still images below are available to browse.';
      v.parentElement.append(hint);
    },{once:true});
    observer?.observe(v);
  }
  if(picker){
    const choices=[...picker.querySelectorAll('[data-clip]')];
    choices.forEach(b=>b.addEventListener('click',()=>{
      const chosen=b.dataset.clip;
      choices.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
      clips.forEach(v=>{
        v.hidden=v.dataset.reel!==chosen;
        if(v.hidden){v.pause();resume.delete(v);}
      });
      $('clip-caption').textContent=chosen==='air'?'Aircraft over the fleet':'A view from the waterline';
      start($('film-'+chosen));
    }));
  }
  // A user who picks a measurement wants the frame to remain paused.
  document.addEventListener('click',e=>{
    const v=e.target.closest('[data-battle-at]')?$('nl-battle'):
            e.target.closest('[data-tick],.nl-plot,#nl-seek')?$('nl-test'):null;
    if(v){known.add(v);resume.delete(v);}
  },true);
  document.addEventListener('visibilitychange',()=>clips.forEach(update));
  motion.addEventListener('change',()=>{if(manual())clips.forEach(v=>{resume.delete(v);v.pause()})});
})();
