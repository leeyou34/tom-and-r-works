'use strict';
(()=>{
  const id=s=>document.getElementById(s);
  const many=s=>Array.from(document.querySelectorAll(s));
  const rail=many('[data-show]');
  if(rail.length){
    const sections=many('[data-category]');
    function filter(to){
      const chosen=rail.some(el=>el.dataset.show===to)?to:'all';
      sections.forEach(el=>el.hidden=chosen!=='all' && el.dataset.category!==chosen);
      rail.forEach(el=>{
        if(el.dataset.show===chosen)el.setAttribute('aria-current','true');
        else el.removeAttribute('aria-current');
      });
    }
    rail.forEach(el=>el.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey)return;
      e.preventDefault();filter(el.dataset.show);
      if(location.hash!==el.hash)history.pushState(null,'',el.hash);
    }));
    filter(location.hash.slice(1));
    addEventListener('popstate',()=>filter(location.hash.slice(1)));
    addEventListener('hashchange',()=>filter(location.hash.slice(1)));
    if(rail.some(el=>el.hash===location.hash))addEventListener('load',()=>document.querySelector('.filters').scrollIntoView());
  }
  const shots=many('[data-fleet-slide]');
  if(shots.length){
    let n=0;
    const set=i=>{n=(i+shots.length)%shots.length;shots.forEach((s,k)=>s.hidden=k!==n)};
    set(0);
    document.querySelector('.photo-deck .turn').hidden=false;
    many('[data-shot]').forEach(el=>el.onclick=()=>set(n+Number(el.dataset.shot)));
    document.querySelector('.photo-deck').onkeydown=e=>{
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();set(n+(e.key==='ArrowRight'?1:-1))}
    };
  }
  const pair=many('[data-pair]');
  if(pair.length){
    const frames=many('.pair .read-photo');
    const change=i=>{frames.forEach((f,k)=>f.hidden=k!==i);pair.forEach((f,k)=>f.setAttribute('aria-pressed',String(k===i)))};
    document.querySelector('.compare-tools').hidden=false;
    pair.forEach((el,i)=>el.onclick=()=>change(i));change(0);
  }
  if(id('draft-toggle')){
    const toggle=id('draft-toggle'),dock=id('draft-detail'),out=id('request-result');
    function show(open){
      toggle.setAttribute('aria-expanded',String(open));
      dock.hidden=!open;out.textContent='';
      if(!open)toggle.focus();
    }
    toggle.onclick=()=>show(dock.hidden);
    id('cancel-draft').onclick=()=>show(false);
    id('copy-request').onclick=async()=>{
      const source=id('draft-copy');
      try {
        await navigator.clipboard.writeText(source.textContent);
        out.textContent='Copied to your clipboard. Nothing was sent.';
      } catch {
        const range=document.createRange();range.selectNodeContents(source);
        const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
        out.textContent='Text selected. Copy it using your device. Nothing was sent.';
      }
    };
  }
  if(!id('basket'))return;
  // Only the two inert fixtures exist on this page. No product IDs or money enter this state.
  const lines=new Map();
  const tabs=many('[data-tab]');
  const add=many('[data-add]');
  const fixtures=new Map(add.map(a=>[a.dataset.add,{max:Number(a.dataset.limit),title:a.dataset.add==='physical'?'Physical test item':'Digital test item'}]));
  const status=id('cart-msg');
  const node=(tag,text,cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
  function showTab(){
    const target=location.hash.slice(1);
    const key=tabs.some(el=>el.dataset.tab===target)?target:'basket';
    tabs.forEach(el=>{if(el.dataset.tab===key)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')});
    many('.pane').forEach(el=>el.hidden=el.id!==key);
    if(key!=='basket')status.textContent='';
    if(key===target)document.querySelector('.shop-intro').scrollIntoView();
  }
  function change(key,by){
    const meta=fixtures.get(key);if(!meta)return;
    const amount=Math.min(meta.max,(lines.get(key)||0)+by);
    if(amount<1)lines.delete(key);else lines.set(key,amount);
    render();
    status.textContent=meta.title+(amount<1?' removed.':' · Quantity '+amount+'.');
  }
  function control(text,action,blocked=false){
    const b=node('button',text); b.type='button';b.disabled=blocked;b.onclick=action;return b;
  }
  function render(){
    const basket=id('cart-lines'),summary=id('summary-lines');
    basket.replaceChildren();summary.replaceChildren();
    if(!lines.size){
      basket.append(node('p','Your test cart is empty. Try a sample item below.'));
      summary.append(node('p','No test items to review.'));
    }
    for(const [k,q] of lines){
      const meta=fixtures.get(k);
      const row=node('div','','test-line'),quant=node('div','','qty');
      const recalc=(delta,which)=>{change(k,delta);const btn=document.querySelector('[data-row="'+k+'"] .qty button:nth-of-type('+which+')');if(btn&&!btn.disabled)btn.focus({preventScroll:true});else if(btn)document.querySelector('[data-row="'+k+'"] .qty button:not([disabled])')?.focus({preventScroll:true});else document.querySelector('[data-add="'+k+'"]').focus({preventScroll:true})};
      row.dataset.row=k;row.append(node('strong',meta.title));
      if(meta.max>1){
        const minus=control('−',()=>recalc(-1,1),q<=1),plus=control('+',()=>recalc(1,2),q>=meta.max);
        minus.setAttribute('aria-label','Decrease test quantity');plus.setAttribute('aria-label','Increase test quantity');
        quant.append(minus,node('span',String(q)),plus);
      }else quant.append(node('span','Qty 1'));
      const remove=control('Remove',()=>recalc(-q,3));remove.setAttribute('aria-label','Remove '+meta.title);
      quant.append(remove);row.append(quant);basket.append(row);
      const s=node('div','','test-line');s.append(node('strong',meta.title+' × '+q),node('span',k==='digital'?'Access locked':'Shipping unavailable'));summary.append(s);
    }
    add.forEach(btn=>btn.disabled=(lines.get(btn.dataset.add)||0)>=fixtures.get(btn.dataset.add).max);
    for(const button of ['review-order','empty-basket','finish'])id(button).disabled=!lines.size;
  }
  function clear(){
    lines.clear();render();location.hash='basket';showTab();
    status.textContent='Test cart cleared. No order or payment was created.';
  }
  add.forEach(el=>el.onclick=()=>change(el.dataset.add,1));
  id('review-order').onclick=()=>{if(lines.size)location.hash='review'};
  id('empty-basket').onclick=id('finish').onclick=clear;
  tabs.forEach(el=>el.onclick=()=>requestAnimationFrame(showTab));
  addEventListener('hashchange',showTab);render();showTab();
})();
