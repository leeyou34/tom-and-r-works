'use strict';
(()=>{
  const id=s=>document.getElementById(s);
  if(!id('ask-panel'))return;
  const fields=['ask-set','ask-kit','ask-qty','ask-country'].map(id);
  const box=id('ask-text'),note=id('ask-result');
  let edited=false;
  function draft(){
    const [set,kit,qty,country]=fields.map(f=>f.value.trim());
    return ['Hello Tom and R Works,','',
      'I would like to ask about the 1:350 16-inch turret set.','',
      'Set: '+set,'Quantity: '+(qty||'1'),'Ship kit: '+kit,'Deliver to: '+(country||'to be confirmed'),'',
      'Could you tell me the material, price and delivery time?'].join('\n');
  }
  const mail=id('ask-mail'),address=mail.getAttribute('href');
  const link=()=>{mail.href=address+'?subject='+encodeURIComponent('16-inch turret set')+'&body='+encodeURIComponent(box.value.replace(/\n/g,'\r\n'))};
  const refresh=()=>{if(!edited)box.value=draft();note.textContent='';link()};
  fields.forEach(f=>f.addEventListener('input',()=>{edited=false;refresh()}));
  box.addEventListener('input',()=>{edited=true;note.textContent='';link()});
  id('ask-copy').addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(box.value);note.textContent='Copied. Nothing has been sent.'}
    catch{box.focus();box.select();note.textContent='Text selected. Copy it on your device. Nothing has been sent.'}
  });
  refresh();
})();
(()=>{
  const bar=document.getElementById('cmp-bar'),mode=document.getElementById('cmp-mode');
  if(!bar)return;
  const picks=[...bar.querySelectorAll('[data-cmp]')],pairs=picks.map(b=>document.getElementById(b.dataset.cmp));
  const slider=document.createElement('input');
  slider.type='range';slider.min=0;slider.max=100;slider.value=50;
  slider.setAttribute('aria-label','Move the line between the 14-inch and 16-inch turrets');
  let at=0,sliding=false;
  const move=()=>{pairs[at].style.setProperty('--where',slider.value+'%');slider.setAttribute('aria-valuetext',slider.value+' percent 14-inch')};
  function show(){
    pairs.forEach((p,i)=>{p.hidden=i!==at;p.classList.toggle('sliding',sliding&&i===at)});
    picks.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===at)));
    mode.setAttribute('aria-pressed',String(sliding));mode.textContent=sliding?'Show side by side':'Slide to compare';
    if(sliding){pairs[at].append(slider);move()}else slider.remove();
  }
  picks.forEach((b,i)=>b.addEventListener('click',()=>{at=i;show()}));
  mode.addEventListener('click',()=>{sliding=!sliding;slider.value=50;show()});
  slider.addEventListener('input',move);
  bar.hidden=false;show();
})();
