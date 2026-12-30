'use strict';
(() => {
  const region = document.getElementById('photo-study');
  if (!region) return;
  const find = q => region.querySelector(q);
  const many = q => [...region.querySelectorAll(q)];
  const records = many('.pair-record');
  const tabs = many('[data-study-index]');
  const modes = many('[data-mode]');
  const sheet = find('.sheet-view');
  const canvas = find('.sheet-canvas');
  const zoom = find('.sheet-zoom');
  const full = new Image();
  full.draggable = false;
  full.alt = '';

  let active = 0, split = false;
  const record = () => records[active];
  const share = range => {
    const v = Number(range.value);
    range.closest('.pair-images').style.setProperty('--share',v+'%');
    range.setAttribute('aria-valuetext',v+'% archive photo, '+(100-v)+'% model');
  };
  function setMode(useSlider) {
    split = useSlider;
    modes.forEach(b => b.setAttribute('aria-pressed', String((b.dataset.mode === 'split') === split)));
    region.classList.toggle('with-slider', split);
    records.forEach(p => p.querySelector('.pair-split').hidden = !split);
  }
  function magnify(on) {
    canvas.classList.toggle('magnified',on);
    zoom.setAttribute('aria-pressed',String(on));
    zoom.textContent = on ? 'Zoom out' : 'Zoom in';
    canvas.scrollTo(0,0);
  }
  function showPlate() {
    const row=record();
    const title=String(active+1).padStart(2,'0')+' / 08 · '+row.querySelector('h3').textContent;
    full.alt=title+'. '+row.querySelector('.pair-detail p').textContent+' '+row.querySelector('.pair-source').innerText.trim();
    full.src=row.dataset.sheet;
    if (!full.isConnected) canvas.append(full);
    find('.sheet-title').textContent=title;
    if (!sheet.open) sheet.showModal();
    magnify(false);
  }
  function select(index) {
    const next = (index + records.length) % records.length;
    const currentFocus = document.activeElement;
    const step = currentFocus.dataset.shift;
    record().hidden = true;
    active = next;
    record().hidden = false;
    tabs.forEach((b,i) => b.setAttribute('aria-pressed',String(active === i)));
    if (sheet.open) showPlate();
    else if (step) record().querySelector('[data-shift="'+step+'"]').focus({preventScroll:true});
    else if (tabs.includes(currentFocus)) tabs[active].focus({preventScroll:true});
  }
  tabs.forEach((b,i) => b.addEventListener('click',() => select(i)));
  modes.forEach(b => b.addEventListener('click',() => setMode(b.dataset.mode==='split')));
  many('[data-shift]').forEach(b => b.addEventListener('click',() => select(active+Number(b.dataset.shift))));
  many('.pair-split input').forEach(control=>{
    control.addEventListener('input',()=>share(control));
    share(control);
  });
  many('.sheet-open').forEach(b => {
    b.hidden = false;
    b.addEventListener('click',showPlate);
  });
  find('.sheet-close').addEventListener('click',()=>sheet.close());
  sheet.addEventListener('close',()=>record().querySelector('.sheet-open').focus({preventScroll:true}));
  zoom.addEventListener('click',()=>magnify(!canvas.classList.contains('magnified')));
  full.addEventListener('click',()=>zoom.click());
  region.addEventListener('keydown',e => {
    if (e.target.matches('input') || e.target.closest('.sheet-canvas.magnified') ||
        e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    if (['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      select(active + (e.key==='ArrowLeft' ? -1 : 1));
    }
  });
  find('.view-mode').hidden=false;
  find('.pair-index').hidden=false;
  setMode(false);
})();
