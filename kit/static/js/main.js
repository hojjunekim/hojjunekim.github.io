'use strict';
const el = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const carriers = ['Hand truck', 'Suitcase', 'Cart'];
function choices(root, labels, choose, active = 0) {
  const buttons = labels.map((label, index) => {
    const button = document.createElement('button');
    button.textContent = label;
    button.onclick = () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
      choose(index);
    };
    return button;
  });
  root.replaceChildren(...buttons);
  buttons[active].click();
}

// Navigation
const menu = el('.mobile');
function setMenu(open) {
  menu.setAttribute('aria-expanded', open);
  menu.innerHTML = icon(open ? 'close' : 'menu');
  el('#navigation').classList.toggle('open', open);
}
menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', e => { if (menu.getAttribute('aria-expanded') === 'true' && !menu.contains(e.target)) setMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
const links = all('#navigation a');
function updateNav() {
  const active = links.filter(a => el(a.hash).getBoundingClientRect().top < 145).pop();
  const current = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 5 ? links.at(-1) : active;
  links.forEach(a => a === current ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
}
addEventListener('scroll', updateNav, {passive:true});
updateNav();

// Videos run only while visible, and a user's pause survives scrolling.
const dialog = el('#viewer');
const cinema = el('video', dialog);
const playback = [];
function observePlayer(root, control, prefix, run) {
  let visible = false;
  let paused = reduced.matches;
  function refresh() {
    const show = visible && !dialog.open && !document.hidden;
    control.innerHTML = icon(paused ? 'play' : 'pause');
    control.setAttribute('aria-label', (paused ? 'Play ' : 'Pause ') + prefix);
    run(show && !paused, show);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }).observe(root);
  control.onclick = () => { paused = !paused; refresh(); };
  playback.push(refresh);
  refresh();
  return {refresh, stop() {paused = true; refresh();}};
}
function refreshPlayers() { playback.forEach(f => f()); }
document.addEventListener('visibilitychange', refreshPlayers);
function expand(src, poster, label, start) {
  el('#viewer-title').textContent = label;
  cinema.poster = poster;
  cinema.src = src;
  cinema.currentTime = start;
  dialog.showModal();
  refreshPlayers();
  cinema.play().catch(() => {});
}
el('button', dialog).onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
dialog.onclose = () => {
  cinema.pause();
  cinema.removeAttribute('src');
  cinema.load();
  refreshPlayers();
};
function videoSource(id) {
  const still = id.endsWith('_real') ? 'cover/' + id.split('_')[0] : 'posters/' + id;
  return {src: `static/videos/${id}.mp4`, poster: `static/images/${still}.jpg`};
}
function clip(id, label) {
  const video = document.createElement('video');
  const {src, poster} = videoSource(id);
  video.dataset.src = src;
  video.dataset.poster = poster;
  video.playsInline = true;
  video.muted = true;
  video.setAttribute('aria-label', label);
  const button = document.createElement('button');
  button.className = 'screen';
  button.setAttribute('aria-label', 'Enlarge video · ' + label);
  button.innerHTML = `<span class="enlarge">${icon('expand')}</span>`;
  button.prepend(video);
  button.onclick = () => expand(src, poster, label, video.ended ? 0 : video.currentTime);
  return button;
}
function loadVideo(video) {
  if (video.hasAttribute('src')) return;
  video.poster = video.dataset.poster;
  video.src = video.dataset.src;
}
function release(root) {
  all('video', root).forEach(v => {
    v.pause();
    v.removeAttribute('src');
    v.load();
  });
  root.replaceChildren();
}

const hardware = [
  ['A1', 'Step up and wave', 'The G1 balances on the box while waving.'],
  ['A3', 'Kneel and push', 'The G1 supports itself on one knee and pushes the box with both hands.'],
  ['C1', 'Load and pull', 'The G1 lifts with both hands, then pulls the loaded truck with one.'],
  ['B1', 'Pull a hand truck', 'The G1 tilts the unloaded truck onto its wheels and sets it upright again.'],
  ['B2', 'Tow a suitcase', 'The G1 pulls the unloaded suitcase by its telescoping handle and lets go.'],
  ['B3', 'Push a cart', 'Both hands steer the unloaded platform cart as the robot walks forward.']
];
const covers = [
  ['A1','Step up and wave',6.1],
  ['B2','Tow a suitcase',7.5],
  ['C1','Load and pull a hand truck',3.15]
];
const compactGallery = matchMedia('(max-width: 679px)');
const strip = el('#covers');
let start = 0;
const reel = observePlayer(strip, el('#reel-toggle'), 'robot videos', (run, visible) => {
  all('video', strip).forEach(video => {
    if (visible) loadVideo(video);
    if (run) video.play().catch(e => { if (e.name === 'NotAllowedError') reel.stop(); });
    else video.pause();
  });
});
function drawCovers() {
  release(strip);
  const count = compactGallery.matches ? 1 : covers.length;
  if (!compactGallery.matches) start = 0;
  for (let i = 0; i < count; i++) {
    const [id, label, t] = covers[(start + i) % covers.length];
    const screen = clip(id + '_real', 'Unitree G1 · ' + label);
    const video = el('video', screen);
    video.loop = true;
    video.addEventListener('loadedmetadata', () => video.currentTime = t, {once:true});
    const caption = document.createElement('span');
    caption.textContent = label;
    screen.append(caption);
    strip.append(screen);
  }
  reel.refresh();
}
function advance(direction) {
  if (!compactGallery.matches) return;
  start = (start + direction + covers.length) % covers.length;
  drawCovers();
}
el('#prev').onclick = () => advance(-1);
el('#next').onclick = () => advance(1);
compactGallery.addEventListener('change', drawCovers);
let touch;
strip.addEventListener('touchstart', e => {touch = e.touches[0];}, {passive:true});
strip.addEventListener('touchend', e => {
  const dx = touch.clientX - e.changedTouches[0].clientX;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(touch.clientY - e.changedTouches[0].clientY)) advance(Math.sign(dx));
});
drawCovers();

// A shared clock lets unequal clips finish at native speed. Short clips hold at the end.
function player(root, name, onTick = () => {}, timing = {}) {
  root.innerHTML = `<div class="media-grid"></div>
    <div class="transport">
      <button class="toggle"></button>
      <button class="restart" aria-label="Restart ${name}">${icon('restart')}</button>
      <input type="range" min="0" step="0.01" value="0" max="1" aria-label="Seek through ${name}">
      <output>0:00</output>
      <select aria-label="Playback speed for ${name}"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select>
    </div>`;
  const grid = el('.media-grid', root);
  const seek = el('input', root), rate = el('select', root);
  const clock = el('.transport output',root);
  if (timing.step) seek.step = timing.step;
  let videos = [], leader = null, playing = false, frame, pendingTime;
  function update(t) {
    if (timing.end != null) t = Math.min(timing.end,t);
    seek.value = t;
    seek.style.setProperty('--played', (100 * t / seek.max) + '%');
    clock.textContent = timing.format ? timing.format(t) : `0:${String(Math.floor(t)).padStart(2,'0')}`;
    onTick(t);
  }
  function jump(t) {
    if (!leader) pendingTime = t;
    videos.forEach(v => {
      loadVideo(v);
      v.currentTime = Math.min(t, v.duration || t);
    });
    update(t);
  }
  function tick() {
    const t = leader.currentTime;
    update(t);
    videos.forEach(v => {
      if (v !== leader && !v.ended && !v.seeking && Math.abs(v.currentTime - t) > .16) v.currentTime = t;
    });
    frame = requestAnimationFrame(tick);
  }
  function play() {
    if (!playing || !leader) return;
    if (leader.ended || leader.currentTime >= leader.duration) jump(0);
    videos.forEach(v => {
      v.playbackRate = Number(rate.value);
      if (v.currentTime < v.duration) v.play().catch(e => {
        if (e.name === 'NotAllowedError') state.stop();
      });
    });
    cancelAnimationFrame(frame);
    tick();
  }
  const state = observePlayer(root, el('.toggle',root), name, (run, visible) => {
    if (visible) videos.forEach(loadVideo);
    playing = run;
    if (run) play();
    else {cancelAnimationFrame(frame); videos.forEach(v => v.pause());}
  });
  seek.oninput = () => {jump(Number(seek.value)); play();};
  el('.restart',root).onclick = () => {jump(0); play();};
  rate.onchange = () => videos.forEach(v => v.playbackRate = Number(rate.value));
  function show(list) {
    cancelAnimationFrame(frame);
    if (leader) leader.onended = null;
    leader = null;
    pendingTime = null;
    release(grid);
    videos = list.map(([key, label, aria]) => {
      const figure = document.createElement('figure');
      const screen = clip(key, aria || label);
      const caption = document.createElement('figcaption');
      caption.textContent = label;
      figure.append(screen, caption);
      grid.append(figure);
      return el('video',screen);
    });
    seek.disabled = true;
    seek.max = 1;
    update(0);
    for (const v of videos) {
      v.onloadedmetadata = () => {
        if (!videos.includes(v) || videos.some(x => !x.duration)) return;
        leader = videos.reduce((a,b) => a.duration > b.duration ? a : b);
        seek.max = timing.end ?? leader.duration;
        seek.disabled = false;
        if (pendingTime != null) {jump(pendingTime); pendingTime = null;}
        leader.onended = () => { if (playing) {jump(0); play();} };
        play();
      };
    }
    state.refresh();
  }
  return {show, jump(t) {state.stop(); jump(t);}, seek(t) {jump(t); play();}};
}

// Three recorded whole-body reference trajectories. The human contact labels
// are frame intervals at 24 Hz, with the interval end excluded.
const instructions = [
  ['Step up and wave','The person steps onto the box and waves. The feet now support the body on a raised surface.'],
  ['Sit and stretch','The pelvis rests on the box as the arms extend overhead. Both hands then brace against the box as the person stands.'],
  ['Kneel and push','The left knee rests on the floor while both hands push the box. The person stands up and wipes their forehead.']
];
const view = el('#body-view'), bars = el('#contact-bars');
const partNames = {left_sole:'Left foot',right_sole:'Right foot',seat:'Pelvis',left_hand:'Left hand',right_hand:'Right hand',left_knee:'Left knee',right_knee:'Right knee'};
let currentSkill = 0, lastFrame = -1, replay, use3D = true;
el('#active-contacts').innerHTML = '<span>Floor <strong id="active-floor"></strong></span><span>Box <strong id="active-box"></strong></span>';
const bodyPlayer = player(el('#body-player'), 'contact demonstration', t => {
  const f = Math.max(0,Math.min(344, Math.floor(t*24)));
  if (lastFrame === f) return;
  const active = {box:[], floor:[]};
  for(const [part,intervals] of Object.entries(window.kitContacts[currentSkill])){
    const match = intervals.find(([start,end]) => start<=f && f<end);
    if(match)active[match[2]].push(partNames[part].toLowerCase());
  }
  for(const surface of ['floor','box']){
    const text = active[surface].join(', ') || '—';
    const status = el('#active-'+surface);
    if(status.textContent !== text)status.textContent=text;
  }
  lastFrame = f;
  bars.style.setProperty('--time', f/345*100+'%');
  if (replay && use3D) replay.setFrame(currentSkill,f);
});
function displayMode(){
  const fig = el('#body-player figure:last-child');
  const interactive = !!replay && use3D;
  const cap = el('figcaption',fig);
  view.hidden = !interactive;
  el('.screen',fig).hidden = interactive;
  cap.textContent = interactive ? 'G1 reference in 3D' : 'G1 reference motion';
  if (replay){
    const button = document.createElement('button');
    button.textContent = interactive ? 'Show video' : 'Show 3D';
    button.onclick = () => {use3D = !use3D; displayMode(); el('button',cap).focus({preventScroll:true});};
    cap.append(button);
    replay.enable(interactive);
    if(interactive)replay.setFrame(currentSkill,Math.max(0,lastFrame));
  }
  el('#contact-note').textContent = 'Select a colored interval to inspect a contact. ' + (interactive
    ? 'The highlights show contact labels from the human demonstration on the robot reference. They do not measure force.'
    : 'The labels come from the human demonstration. The robot motion is a kinematic reference.');
}
choices(el('#actions'),instructions.map(d=>d[0]), i=>{
  currentSkill = i;
  lastFrame = -1;
  const [name,detail]=instructions[i], key='A'+(i+1);
  el('#action-detail').textContent = detail;
  const pose = el('#key-pose');
  pose.textContent = ['Inspect the wave','Inspect the stretch','Inspect the push'][i]+' →';
  pose.onclick=()=>bodyPlayer.jump([6.35,5.05,6.9][i]);
  bodyPlayer.show([
    [key+'_gen','Generated human video',name+' · Generated human video'],
    [key+'_ref','G1 reference motion',name+' · G1 reference motion']
  ]);
  el('#body-player figure:last-child').prepend(view);
  displayMode();
  bars.replaceChildren();
  for (const [part,ranges] of Object.entries(window.kitContacts[i])){
    const row=document.createElement('div');
    row.innerHTML='<span>'+partNames[part]+'</span><div class="track"></div>';
    for(const [a,b,target] of ranges){
      const btn=document.createElement('button');
      btn.className=target;
      btn.style.left=a/345*100+'%';
      btn.style.width=(b-a)/345*100+'%';
      btn.title=partNames[part]+' on '+target+' · '+(a/24).toFixed(2)+'–'+(b/24).toFixed(2)+' s';
      btn.setAttribute('aria-label','Inspect '+btn.title);
      btn.onclick=()=>bodyPlayer.jump(Math.floor((a+b)/2)/24);
      el('.track',row).append(btn);
    }
    bars.append(row);
  }
});
// The recorded reference is immediately usable. Fetch the 3D assets only
// when the viewer approaches the viewport, including when opened from disk.
function loadReplayAsset(file) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'static/motion/' + file;
    script.onload = resolve;
    script.onerror = () => reject(new Error('Could not load ' + file));
    document.head.append(script);
  });
}
const replayLoader = new IntersectionObserver(async entries => {
  if (!entries.some(e => e.isIntersecting)) return;
  replayLoader.disconnect();
  const fallback = () => { replay = null; displayMode(); };
  try {
    if (!window.WebGL2RenderingContext) return;
    await Promise.all(['shapes.js', 'tracks.js', 'replay.js'].map(loadReplayAsset));
    replay = window.createKITReplay(view, fallback);
    displayMode();
  } catch (error) {
    fallback();
    console.warn('Using the recorded G1 reference.', error);
  }
}, {rootMargin:'260px'});
replayLoader.observe(el('#body-player'));

// One reference per carrier. Table VI gives contact intervals on the generated video.
// Intervals are in seconds, ordered by object (box, handle) and then hand (left, right).
const simulations = [
  {key:'C1', policy:'roll_truck_ours', holds:[[1.17,5.25],[1.38,5.13],null,[7.92,13.75]]},
  {key:'C2', policy:'roll_suitcase_ours', holds:[[1.58,5.71],[1.58,5.42],[8.54,14.08],null]},
  {key:'C3', policy:'roll_cart_ours', holds:[[1.08,6.50],[1.25,6.58],[8.63,13.96],[8.54,13.92]]}
];
// Reuse the six generated clips in the detailed views below. The rows
// share wall-clock time, keeping each demonstration at its original speed.
{
  const root = el('#input-player');
  const examples = player(root, 'generated demonstrations');
  const scene = el('#shared-scene');
  const instruction = el('#shared-instruction');
  examples.show([
    ...instructions.map(([label], i) => ['A' + (i + 1) + '_gen', label, 'Shared starting image · ' + label]),
    ...simulations.map(({key}, i) => [key + '_gen', carriers[i], 'Shared instruction · ' + carriers[i]])
  ]);
  const grid = el('.media-grid', root);
  const cuts = all('figure', grid);
  const makeRow = (input, clips) => {
    const row = document.createElement('div');
    row.className = 'input-row';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-labelledby',input.id + '-title');
    el('h3', input).id = input.id + '-title';
    row.append(input, ...clips);
    return row;
  };
  grid.replaceChildren(makeRow(scene, cuts.slice(0,3)), makeRow(instruction, cuts.slice(3)));
  el('#show-starts').onclick = () => examples.jump(0);
}

const bands = el('#bands');
const timelinePercent = t => Math.min(100, t / 15.08333 * 100) + '%';
const demo = player(el('#demos'), 'simulation walkthrough', t => {
  bands.style.setProperty('--time', timelinePercent(t));
});
choices(el('#tasks'), carriers, i => {
  const {key, policy, holds} = simulations[i];
  el('#carrier-detail').textContent = [
    'The right hand tilts and pulls the truck by its handle.',
    'The left hand takes the suitcase handle for the tow.',
    'Both hands push the cart while the platform stays level.'
  ][i];
  demo.show([
    [key + '_gen', 'Generated human video'],
    [key + '_ref', 'Robot reference'],
    [policy, 'KIT in simulation']
  ].map(([id, caption]) => [id, caption, carriers[i] + ' · ' + caption]));
  const check = i === 1 ? 'grasp geometry, including finger opposition on the handle' : 'hand proximity to the target patch';
  el('#color-note').innerHTML = `The hand color shows ${check}. <b class="red">Red</b> marks a match and <b class="blue">blue</b> a miss. We measure load separately.`;
  bands.replaceChildren();
  ['Left hand','Right hand'].forEach((hand,h) => {
    const row = document.createElement('div');
    row.innerHTML = `<span>${hand}</span><div class="track"></div>`;
    ['Box','Handle'].forEach((object,j) => {
      const range = holds[h + 2*j];
      if (!range) return;
      const [a,b] = range;
      const button = document.createElement('button');
      button.className = j ? 'handle' : '';
      button.style.left = timelinePercent(a);
      button.style.width = timelinePercent(b-a);
      button.textContent = `${a.toFixed(2)}–${b.toFixed(2)} s`;
      button.title = `${hand} · ${object} · ${button.textContent}`;
      button.setAttribute('aria-label','Jump to ' + button.title);
      button.onclick = () => demo.jump(a);
      el('.track', row).append(button);
    });
    bands.append(row);
  });
});

// Each hardware trace is compared to the corresponding generated video and reference.
const robot=player(el('#robot'),'robot demonstration');
const hardwareButtons=hardware.map(([key,label,description],i)=>{
  const button=document.createElement('button');
  button.setAttribute('aria-controls','robot');
  const poster=document.createElement('img');
  poster.alt='';
  poster.loading='lazy';
  poster.src=videoSource(key+'_real').poster;
  const caption=document.createElement('span');
  caption.textContent=label;
  button.append(poster,caption);
  button.onclick=()=>{
    hardwareButtons.forEach(b=>b.setAttribute('aria-pressed',b===button));
    el('#robot-detail').textContent=description;
    robot.show([['gen','Generated human video'],['ref','G1 reference motion'],['real','Real Unitree G1']].map(
      ([stage,title])=>[key+'_'+stage,title,label+' · '+title]
    ));
  };
  el('.hardware-menu').append(button);
  return button;
});
hardwareButtons[1].click();

// Table II. Each row holds delivery, contact coverage and success, in carrier order.
const methods = [
  ['KIT', 'Full method', [98.4,98.1,93.4], [95.6,96.8,90.3], [88.1,92.5,83.8]],
  ['OmniRetarget reference', 'KIT reward', [89.7,98.1,94.1], [79.3,81.1,89.4], [47.5,17.2,75.9]],
  ['GRAIL reference', 'KIT reward', [0,87.8,86.2], [0,65.4,82.0], [0,3.1,65.0]],
  ['No contact refinement', 'Ablation', [93.1,95.6,15.6], [76.6,94.7,7.1], [47.5,93.1,0]],
  ['No contact supervision', 'Ablation during training', [99.4,96.2,96.2], [63.7,82.9,59.6], [.3,32.2,0]],
  ['OmniRetarget', 'Own reward', [0,6.3,59.4], [0,2.0,22.5], [0,0,0]],
  ['GRAIL', 'Own reward', [0,0,0], [0,0,0], [0,0,0]]
];
const pct = x => (x ? x.toFixed(1) : '0') + '%';
el('#case-study').innerHTML = [2,4].map((column,i) =>
  `<div class="bar-block"><h3>${['Delivery','Success with demonstrated grasps'][i]}</h3>${
    methods.slice(0,2).map(([name,,...data]) => {
      const rate = data[column-2][1];
      return `<div><span>${name}</span><div class="bar"><i style="width:${rate}%"></i></div><strong>${pct(rate)}</strong></div>`;
    }).join('')
  }</div>`
).join('');
choices(el('#metrics'), ['Success','Delivery','Contact coverage'], i => {
  const col = [4,2,3][i];
  el('#definition').textContent = [
    'The robot delivers both objects and passes the load and grasp geometry checks for every hold.',
    'The robot stays upright, tracks both objects along their paths and finishes within 10 cm of each goal.',
    'We average the fraction of frames that pass the grasp geometry test over holds and cases. Failed deliveries count as zero.'
  ][i];
  const best = carriers.map((_,j) => Math.max(...methods.map(row => row[col][j])));
  el('#matrix').innerHTML = `<table><thead><tr><th>Method</th>${carriers.map(name => `<th>${name}</th>`).join('')}</tr></thead>
    <tbody>${methods.map(row => `<tr><th scope="row">${row[0]}<small>${row[1]}</small></th>${row[col].map((rate,j) =>
      `<td><div><div class="bar"><i style="width:${rate}%"></i></div><span class="${rate===best[j] ? 'best' : ''}">${pct(rate)}</span></div></td>`
    ).join('')}</tr>`).join('')}</tbody></table>`;
});
const csv = ['Method,Setting,Task,Trials,Delivery (%),Contact coverage (%),Success (%)'];
methods.forEach(([name,group,d,c,s], row) => carriers.forEach((task,j) => {
  csv.push([name,group,task,row < 5 ? 320 : 64,d[j],c[j],s[j]].join(','));
}));
el('#csv').href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv.join('\r\n') + '\r\n');

el('#watch-grasp').onclick = () => {
  const {src, poster} = videoSource(simulations[1].policy);
  expand(src, poster, 'KIT in simulation · Suitcase handle grasp', 12);
};

// Figure 4. Use a logarithmic x-axis and repeat endpoint samples for smoothing.
const plot = el('#plot'), metric = el('#curve-metric');
let task = 0;
function transitions(n) {
  return n >= 1e9 ? +(n / 1e9).toFixed(2)+'B' : +(n / 1e6).toFixed(1)+'M';
}
function drawPlot() {
  const width = Math.max(245, plot.clientWidth);
  const compact = width < 600;
  const x0 = compact ? 38 : 53, w = width - x0 - 16, h = compact ? 188 : 240;
  const xFor = n => x0 + Math.log(n / 2.2e6) * w / Math.log(3.1e9 / 2.2e6);
  const yFor = n => 20 + h*(1-n/48);
  const col = Number(metric.value), runs = validation[task];
  const axis = compact ? [3e6,38465536,300e6,3e9] : [3e6,10e6,38465536,100e6,300e6,1e9,3e9];
  const points = [];
  let svg = `<svg viewBox="0 0 ${width} ${h+60}" role="img" aria-label="${carriers[task]} validation rates over simulator transitions, log scale">`;
  for (const n of [0,12,24,36,48]) {
    const y = yFor(n);
    svg += `<path d="M${x0} ${y}h${w}"/><text text-anchor="end" x="${x0-8}" y="${y+4}">${n/48*100}%</text>`;
  }
  for (const n of axis) {
    const x = xFor(n);
    svg += `<g class="${n===38465536?'budget':''}"><path d="M${x} 16v${h+4}"/><text text-anchor="middle" x="${x}" y="${h+44}">${transitions(n)}</text></g>`;
  }
  runs.forEach((run,k) => {
    const curve = run.map(([n],i) => {
      let value = run[i][col];
      if (k) {
        value = 0;
        for (let offset = -3; offset <= 3; offset++) {
          value += run[Math.min(run.length-1, Math.max(0, i+offset))][col]/7;
        }
      }
      const x = xFor(n), y = yFor(value);
      points.push({x,y,n,k,value});
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    });
    const {x,y} = points.at(-1);
    svg += `<g class="${k ? 'ppo' : 'kit'}"><polyline points="${curve.join(' ')}"/><circle cx="${x}" cy="${y}" r="5.5"/></g>`;
  });
  plot.innerHTML = svg + '</svg><div class="hint" aria-live="polite" hidden></div><div class="axis">Simulator transitions · log scale</div>';
  const tip = el('.hint',plot);
  plot.onpointermove = e => {
    const bounds = plot.getBoundingClientRect();
    const distance = p => Math.hypot(p.x-e.clientX+bounds.left,p.y-e.clientY+bounds.top);
    const p = points.reduce((best,p) => distance(p) < distance(best) ? p : best);
    showPoint(p);
  };
  function showPoint(p) {
    tip.textContent = `${p.k ? 'PPO' : 'KIT'} · ${transitions(p.n)} · ${pct(p.value*100/48)}${p.k ? ' smoothed' : ''}`;
    tip.hidden = false;
    tip.style.left = Math.max(0,Math.min(width-tip.offsetWidth,p.x-tip.offsetWidth/2))+'px';
    tip.style.top = p.y-40+'px';
  };
  let focusPoint = runs[0].length-1;
  plot.onkeydown = e => {
    if (!['ArrowLeft','ArrowRight','Home','End','Escape'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'Escape') {tip.hidden = true; return;}
    if (e.key === 'Home') focusPoint = 0;
    if (e.key === 'End') focusPoint = points.length - 1;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      focusPoint = (focusPoint + (e.key === 'ArrowRight' ? 1 : -1) + points.length) % points.length;
    }
    showPoint(points[focusPoint]);
  };
  plot.onfocus = () => showPoint(points[focusPoint]);
  plot.onblur = () => tip.hidden = true;
  plot.onpointerleave = () => tip.hidden = true;

}
choices(el('#curve-tasks'), carriers, i => {task = i; drawPlot();});
metric.onchange = drawPlot;
new ResizeObserver(drawPlot).observe(plot);
// Open the requested experiment when following a direct link.
function revealExperiment() {
  if (['#training', '#omomo-comparison'].includes(location.hash)) el(location.hash).open = true;
}
addEventListener('hashchange', revealExperiment);
revealExperiment();

// Table I
const referenceMethods = ['GMR','HOI-Retarget','GRAIL','OmniRetarget','KIT'];
const references = [
  ['Three multi-object tasks', [72.8,16.3,0,4.3], [26.7,44.4,0,5.6], [85,71.7,.2,0], [4.6,9.1,31.8,78.4], [3.1,.6,99.3,100]],
  ['OMOMO · 112 single-box carries', [113.1,71.1,79.6,0], [16.2,20.3,18.8,1.8], [98.8,76.9,94.4,0], [12.8,18.3,7.2,0], [2.7,.5,96.7,71.4]]
];
el('#reference').innerHTML = `<thead><tr><th>Method</th><th>Peak<span class="long-title"> depth</span> (mm) ↓</th><th>Pen<span class="long-title">etrating</span><span class="short-title">.</span> (%) ↓</th><th>Contact (%) ↑</th><th><span class="long-title">Feasible</span><span class="short-title">Pass</span> (%) ↑</th></tr></thead>` +
  [...references].reverse().map(([title,...rows]) => `<tbody><tr><th colspan="5">${title}</th></tr>` + rows.map((values,i) =>
    `<tr><th scope="row">${referenceMethods[i]}</th>${values.map(v=>`<td>${v}</td>`).join('')}</tr>`
  ).join('') + '</tbody>').join('');

el('#copy-bib').onclick = async () => {
  const pre = el('#bib-text'), status = el('#copy-bib span');
  try {
    await navigator.clipboard.writeText(pre.textContent);
    status.textContent = 'Copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(pre);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = 'Text selected';
    try {
      if (document.execCommand?.('copy')) status.textContent = 'Copied';
    } catch { /* Keep the selection available for manual copy. */ }
  }
  setTimeout(() => status.textContent = 'Copy BibTeX',2300);
};
