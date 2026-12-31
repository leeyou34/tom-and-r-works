'use strict';
for (const action of document.querySelectorAll('.switch-pair')) {
  const pair = document.getElementById(action.getAttribute('aria-controls'));
  const pics = [...pair.querySelectorAll('figure > img')];
  if (pics.length !== 2) continue;
  const wipe = document.createElement('div');
  wipe.className = 'wipe';
  for (const i of [1, 0]) {
    const pic = pics[i].cloneNode(false);
    pic.alt = '';
    pic.loading = 'lazy';
    pic.sizes = '(max-width:1000px) 94vw, 920px';
    wipe.append(pic);
  }
  for (const label of ['v0.3.0','v0.4.0']) {
    const tag = document.createElement('span');
    tag.textContent = label;
    wipe.append(tag);
  }
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.value = '50';
  slider.setAttribute('aria-label', pair.parentElement.querySelector('h2').textContent+' · reveal the earlier version');
  function reveal() {
    wipe.style.setProperty('--where', slider.value+'%');
    slider.setAttribute('aria-valuetext', slider.value+' percent before, '+(100-Number(slider.value))+' percent after');
  }
  slider.addEventListener('input',reveal);
  reveal();
  wipe.append(slider);
  action.hidden = false;
  action.addEventListener('click', () => {
    const overlay = pair.classList.toggle('wiping');
    if (overlay) pair.prepend(wipe);
    else wipe.remove();
    action.textContent = overlay ? 'Side by side' : 'Overlay views';
    action.setAttribute('aria-pressed', String(overlay));
  });
}
