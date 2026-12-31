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
