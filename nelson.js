(() => {
  'use strict';
  const page = document.getElementById('nelson');
  if (!page) return;
  const get = selector => page.querySelector(selector);
  const all = selector => [...page.querySelectorAll(selector)];
  const first = get('.nl-first');
  const views = all('[data-viewpoint]');
  const frames = all('.nl-frame');
  const zoom = get('#nl-zoom');
  const full = new Image();
  let current = 0;
  const bowGuide = get('#nl-guide').textContent;

  function setView(view) {
    first.dataset.view = view;
    views.forEach(b => b.setAttribute('aria-pressed', b.dataset.viewpoint === view));
    frames.forEach(frame => {
      const img = frame.querySelector('img');
      img.src = img.dataset[view];
    });
    get('#nl-guide').textContent = view === 'bow' ? bowGuide :
        'Watch the deck edge along the hull as Nelson settles deeper. Select a frame to enlarge it.';
  }
  views.forEach(b => b.addEventListener('click', () => setView(b.dataset.viewpoint)));
  get('.nl-controls').hidden = false;

  function enlarge(index) {
    current = (index + frames.length) % frames.length;
    const frame = frames[current];
    const img = frame.querySelector('img');
    full.src = img.src;
    full.alt = img.alt;
    if (!full.parentNode) get('.nl-full').append(full);
    const camera = first.dataset.view === 'bow' ? 'Bow view' : 'Low angle';
    get('.nl-zoom-head span').textContent = 'HMS Nelson / ' + camera;
    get('.nl-zoom-nav p').textContent = [frame.querySelector('.nl-stamp span'),
      ...frame.querySelectorAll('dd')].map(el => el.textContent.trim()).join('  ·  ');
    if (!zoom.open) zoom.showModal();
  }
  if (typeof zoom.showModal === 'function') {
    frames.forEach((frame, i) => {
      const button = frame.querySelector('button');
      button.disabled = false;
      button.addEventListener('click', () => enlarge(i));
    });
    get('[data-close]').addEventListener('click', () => zoom.close());
    all('[data-skip]').forEach(b => b.addEventListener('click', () => enlarge(current + Number(b.dataset.skip))));
    zoom.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        enlarge(current + (event.key === 'ArrowRight' ? 1 : -1));
      }
    });
    zoom.addEventListener('click', event => {
      if (event.target === zoom) zoom.close();
    });
  }

  const test = get('#nl-test');
  const battle = get('#nl-battle');
  const range = get('#nl-seek');
  const readings = JSON.parse(get('.nl-data').dataset.readings);
  const ticks = all('[data-tick]');
  const last = readings.length - 1;
  const time = get('#nl-clock');
  const clamp = i => Math.min(last, Math.max(0, Math.round(i)));
  const pad = value => String(value).padStart(2, '0');
  const plots = all('.nl-plot').map(graph => {
    const line = graph.querySelector('line');
    const dot = graph.querySelector('circle');
    const points = graph.querySelector('polyline').points;
    return i => {
      line.setAttribute('x1', i);
      line.setAttribute('x2', i);
      dot.setAttribute('cx', i);
      dot.setAttribute('cy', points.getItem(i).y);
    };
  });

  function update(i) {
    const half = i % 2 ? '.5' : '';
    const [water, tilt, depth] = readings[i];
    range.value = i;
    range.setAttribute('aria-valuetext', (i/2) + ' seconds, ' + water + ' tonnes, ' + tilt + ' degrees to starboard');
    time.textContent = pad(Math.floor(i/120)) + ':' + pad(Math.floor(i/2)%60) + half;
    get('[data-value="water"]').textContent = water + ' t';
    get('[data-value="tilt"]').textContent = tilt + '°';
    get('[data-value="depth"]').textContent = depth + ' m';
    ticks.forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.tick) === i));
    plots.forEach(draw => draw(i));
  }

  // Both recordings carry a game clock. Only the stationary clip uses a
  // constant 10x rate after the opening second. One video frame = one row.
  let pending = null;
  const targetFor = i => 1 + i/20 + .01;
  function seekPaused(video, at) {
    video.pause();
    video.currentTime = at;
    if (video.readyState === 0 && video.networkState !== 2) video.load();
  }
  function inspect(i) {
    pending = i;
    update(i);
    seekPaused(test, targetFor(i));
  }
  function reflect() {
    if (test.readyState < 2 || test.seeking || pending !== null) return;
    update(clamp(Math.floor((test.currentTime - 1)*20 + .0001)));
  }
  test.addEventListener('loadedmetadata', () => {
    if (pending !== null) test.currentTime = targetFor(pending);
  });
  test.addEventListener('seeked', () => {
    if (pending !== null && Math.abs(test.currentTime - targetFor(pending)) < .03) pending = null;
    reflect();
  });
  test.addEventListener('play', () => { pending = null; battle.pause(); });
  test.addEventListener('pause', reflect);
  test.addEventListener('ended', reflect);
  if (test.requestVideoFrameCallback) {
    const onFrame = (_, info) => {
      if (!test.paused && pending === null) update(clamp((info.mediaTime-1)*20));
      test.requestVideoFrameCallback(onFrame);
    };
    test.requestVideoFrameCallback(onFrame);
  } else {
    test.addEventListener('timeupdate', reflect);
  }
  range.addEventListener('input', () => inspect(Number(range.value)));
  ticks.forEach(b => b.addEventListener('click', () => inspect(Number(b.dataset.tick))));
  all('.nl-plot svg').forEach(svg => svg.addEventListener('click', event => {
    const bounds = svg.getBoundingClientRect();
    inspect(clamp((event.clientX - bounds.left)*last/bounds.width));
  }));
  update(100);
  get('.nl-interact').hidden = get('.nl-hint').hidden = false;

  // Both films have English text in the picture. Mirror the battle captions
  // at reading size, keyed to video frames even when the game speeds up.
  const captions = get('.nl-subtitles');
  const cueList = all('[data-cue-frame]').reverse();
  let currentCue;
  function captionAt(frame) {
    const next = cueList.find(item => Number(item.dataset.cueFrame) <= frame);
    if (!next || next === currentCue) return;
    if (currentCue) currentCue.classList.remove('nl-now');
    next.classList.add('nl-now');
    currentCue = next;
  }
  function refreshCaption() {
    if (battle.readyState >= 2 && !battle.seeking) {
      captionAt(Math.floor(battle.currentTime * 20 + .0001));
    }
  }
  captionAt(Number(captions.dataset.posterFrame));
  captions.hidden = false;
  ['loadeddata', 'seeked', 'pause', 'ended'].forEach(event => battle.addEventListener(event, refreshCaption));
  if (battle.requestVideoFrameCallback) {
    const followCaption = (_, info) => {
      if (!battle.paused && !battle.seeking) captionAt(Math.round(info.mediaTime * 20));
      battle.requestVideoFrameCallback(followCaption);
    };
    battle.requestVideoFrameCallback(followCaption);
  } else {
    battle.addEventListener('timeupdate', refreshCaption);
  }

  // The second clip changes speed. Seek only to verified clock pairs.
  const marks = all('[data-battle-at]');
  let battleTarget = null;
  battle.addEventListener('loadedmetadata', () => {
    if (battleTarget !== null) battle.currentTime = battleTarget;
  });
  battle.addEventListener('play', () => { battleTarget = null; test.pause(); });
  battle.addEventListener('timeupdate', () => {
    marks.forEach(b => b.closest('tr').classList.toggle('nl-active',
      Math.abs(battle.currentTime - Number(b.dataset.battleAt)) < .035));
  });
  marks.forEach(b => {
    b.disabled = false;
    b.addEventListener('click', () => {
      battleTarget = Number(b.dataset.battleAt);
      seekPaused(battle, battleTarget);
    });
  });
  get('.nl-battle-hint').hidden = false;
})();
