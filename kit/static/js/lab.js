'use strict';
// Pairs are rendered in one video so every decoded frame compares the same instant.
function paired(root, left, right) {
  const labels = el('figure:last-child figcaption',root);
  labels.className = 'pair-label';
  labels.innerHTML = `<span>${left}</span><span>${right}</span>`;
}
{
  const root = el('#transfer-player');
  const motion = player(root,'human to G1 motion transfer');
  let scene = 0, mode = 0;
  function update() {
    const carrier = carriers[scene];
    const key = ['transfer','palm','handle'][mode] + scene;
    const media = [[key,'Fitted human and retargeted G1 · ' + carrier]];
    if (!mode) media.unshift([simulations[scene].key + '_gen','Generated video', 'Generated video · '+carrier]);
    root.classList.toggle('macro',mode!==0);
    motion.show(media);
    paired(root,'Fitted human','G1 reference');
    const start = [[0,0,0],[41,46,40],[206,224,220]][mode][scene];
    el('#transfer-info').textContent = !mode ? 'Full motion  ·  24 fps' :
      `Close-up  ·  ${(start/24).toFixed(2)}–${((start+70)/24).toFixed(2)} s`;
    el('#transfer-description').textContent = [
      'The G1 adapts the human grasp to its three-fingered hands while keeping the same contact targets.',
      'The left palm presses against the side of the box. KIT adjusts the waist, arm and wrist to keep the robot’s palm on the same patch.',
      ['The right hand closes around the bar as the hand truck tilts.',
       'The left hand wraps around the telescoping handle as the suitcase starts to roll.',
       'Both hands push the horizontal bar. The close-up follows the left hand.'][scene]
    ][mode];
  }
  choices(el('#transfer-mode'),['Whole body','Box grasp','Handle grasp'],i=>{mode=i;update();});
  choices(el('#transfer-tasks'),carriers,i=>{if(i!==scene){scene=i;update();}});
}

{
  // The starting positions, box offsets and trajectories refer to the same training IDs.
  const root=el('#layout-player'), colors=['#2859d3','#bd6321'];
  const starts=player(root,'six approach motions',tick);
  let taskIndex, selected=0, records, t=0, markers=[];
  const x=u=> 19+(u+1420)*.121, y=v=>88-v*.121;
  const coord=(p,k)=>[x(p[k*2]),y(p[k*2+1])].map(n=>n.toFixed(1));
  function tick(seconds) {
    t=seconds;
    for (const [i,k,dot] of markers) {
      const points=records[i][1], j=Math.min(points.length-1,seconds*12.5);
      const a=points[Math.floor(j)], b=points[Math.ceil(j)];
      const [u,v]=coord(a.map((p,n)=>p+(b[n]-p)*(j%1)),k);
      dot.setAttribute('cx',u);
      dot.setAttribute('cy',v);
    }
  }
  const focus=el('#path-focus');
  let zoom=false;
  function focusOnPath(){
    root.classList.toggle('solo',zoom);
    root.style.setProperty('--tile-x', (selected%3)*50+'%');
    root.style.setProperty('--tile-y', Math.floor(selected/3)*100+'%');
    focus.setAttribute('aria-pressed',zoom);
    focus.textContent=zoom?'Show all':'Enlarge '+'ABCDEF'[selected];
    el('video',root).setAttribute('aria-label',zoom?'Training reference '+'ABCDEF'[selected]:'Six training references · '+carriers[taskIndex]);
    el('.screen',root).disabled=zoom;
  }
  focus.onclick=()=>{zoom=!zoom;focusOnPath();};
  function highlight(index) {
    selected=index;
    focusOnPath();
    const [id]=records[index];
    const [side,out,yaw,bx,by]=kitData.offsets[taskIndex][index];
    const signed=v=> (v>0?'+':'') + v.toFixed(1);
    el('#path-readout').innerHTML=`<b>Layout ${String(id).padStart(3,'0')}</b> · ${signed(yaw)}° robot yaw<br>Sideways ${signed(side)} cm · Outward ${signed(out)} cm<br>Box (x, y) &nbsp; ${signed(bx)}, ${signed(by)} cm`;
    all('.tile-choice',root).forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
    all('#path-buttons button').forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
    const layers=all('#paths g');
    layers.forEach(g=>g.setAttribute('opacity',Number(g.dataset.n)===index?'1':'.16'));
    el('#paths svg').append(el(`#paths g[data-n="${index}"]`));
    tick(t);
  }
  choices(el('#start-tasks'),carriers,i=>{
    taskIndex=i;
    records=kitData.paths[i];
    markers=[];
    starts.show([['layouts'+i,'Six training references · '+carriers[i]]]);
    const grid=el('.media-grid',root);
    const tiles=document.createElement('div');
    tiles.className='tile-layer';
    grid.append(tiles);
    // Keep a separate enlargement control above the clickable cells.
    const screen=el('.screen',grid);
    const enlarge=document.createElement('button');
    enlarge.className='layout-enlarge';
    enlarge.setAttribute('aria-label','Enlarge all six approaches');
    enlarge.innerHTML=icon('expand');
    enlarge.onclick=()=>screen.click();
    grid.append(enlarge);
    screen.tabIndex=-1;
    const names=['A','B','C','D','E','F'];
    let svg='<svg viewBox="0 0 280 176" role="img" aria-label="Overhead pelvis and box trajectories in the reference frame">';
    for(let x0=-1250;x0<=750;x0+=250)svg+=`<path d="M${x(x0)} 5V171" stroke="#e5eaf0" stroke-width=".9"/>`;
    for(let y0=-500;y0<=500;y0+=250)svg+=`<path d="M4 ${y(y0)}H276" stroke="#e5eaf0" stroke-width=".9"/>`;
    records.forEach(([id,points],n)=>{
      const tile=document.createElement('button');
      tile.className='tile-choice';
      tile.innerHTML=`<span>${names[n]}</span>`;
      tile.setAttribute('aria-label','Highlight path '+names[n]+', layout '+id);
      tile.onclick=()=>highlight(n);
      tiles.append(tile);
      svg+=`<g data-n="${n}">`;
      colors.forEach((c,k)=>{
        const [u,v]=coord(points[0],k);
        svg+=`<polyline points="${points.map(p=>coord(p,k).join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="2.4"/>
        <circle cx="${u}" cy="${v}" fill="white" r="3.5" stroke="${c}"/>
        <circle data-part="${k}" r="5.6" fill="${c}" stroke="white" stroke-width="1.5"/>`;
      });
      svg+='</g>';
    });
    el('#paths').innerHTML=svg+'</svg>';
    markers=all('#paths circle[data-part]').map(dot=>[Number(dot.parentNode.dataset.n),Number(dot.dataset.part),dot]);
    choices(el('#path-buttons'),names,highlight,selected);
  });
}

// A single encoded timeline keeps both views in sync across all four windows.
{
  const root=el('#task-forecast');
  const phases=['Approach','Lift and place','Release and reach','Pull'];
  let phase=-1;
  const motion=player(root,'hand truck predictions',t=>{
    const i=Math.min(3,Math.floor(t/3.2));
    if(i===phase)return;
    const label=el('.forecast-phase',root);
    if(!label)return;
    phase=i;
    label.textContent=(i+1)+' / 4  ·  '+phases[i];
  },{step:.02});
  motion.show([['wm_task','Hand truck · simulated motion with future predictions and a close-up of predicted contact']]);
  paired(root,'Simulation and forecast','Predicted hand contact');
  const label=document.createElement('span');
  label.className='forecast-phase';
  label.textContent='1 / 4  ·  '+phases[0];
  el('.screen',root).append(label);
}

// One saved simulator state and 32 consecutive model steps. The policy
// acts again at every step. Playback speed affects display time only.
{
  const root=el('#rollout'), seek=el('#roll-step'), rate=el('#roll-speed');
  const current=el('#roll-current'), clock=el('#roll-clock'), counter=el('#roll-counter');
  const names=['Lift','Release','Tilt','Pull'];
  const last=32, dt=.02, marks=[0,8,16,24,32];
  const pose=n=>`${n%6*20}% ${Math.floor(n/6)*20}%`;
  const elapsed=n=>(n*dt).toFixed(2)+' s';
  const frames=marks.map(n=>{
    const button=document.createElement('button');
    button.setAttribute('aria-label',n?'Predicted state at '+elapsed(n):'Initial simulator state');
    button.innerHTML=`<span class="roll-frame" style="background-position:${pose(n)}"></span>${n?'+'+elapsed(n):'Start'}`;
    button.onclick=()=>inspect(n);
    el('#roll-future').append(button);
    return button;
  });
  let example=0, speed=false, rows=[], step=0, animation, start, ready=false, running=false;
  function display(n){
    step=n;
    current.style.backgroundPosition=pose(n);
    current.dataset.label=n?'Prediction  +'+elapsed(n):'Simulator start';
    current.classList.toggle('initial',n===0);
    counter.textContent=n?'Step '+n+' of 32':'Initial state';
    clock.textContent=elapsed(n);
    seek.value=n;
    seek.setAttribute('aria-valuetext',counter.textContent+', '+elapsed(n));
    root.style.setProperty('--played',100*n/last+'%');
    frames.forEach((button,i)=>button.classList.toggle('nearest',Math.round(n/8)===i));
    for(const {label,values,format} of rows){
      const v=values[n];
      label.textContent=v==null?'—':format(v);
    }
  }
  function tick(t){
    if(start==null)start=t-step*dt*1000/Number(rate.value);
    const duration=dt*1000/Number(rate.value);
    const n=Math.min(last,Math.floor((t-start)/duration));
    if(n!==step)display(n);
    if(n===last){controls.stop();return;}
    animation=requestAnimationFrame(tick);
  }
  function restart(){
    cancelAnimationFrame(animation);
    start=null;
    if(ready && running)animation=requestAnimationFrame(tick);
  }
  const controls=observePlayer(root,el('.toggle',root),'imagined rollout',run=>{
    running=run;
    if(run && step===last)display(0);
    restart();
  });
  controls.stop();
  function inspect(n){
    controls.stop();
    display(n);
  }
  seek.oninput=()=>inspect(Number(seek.value));
  rate.onchange=restart;

  function measurements(){
    const d=kitHorizon[example];
    const cm=v=>v.toFixed(1)+' cm', velocity=v=>v.toFixed(2)+' m/s';
    const poses=example===3?[
      ['Pelvis displacement',d.travel[0],cm],
      ['Box displacement',d.travel[1],cm],
      ['Truck displacement',d.travel[2],cm]
    ]:[
      ['Pelvis height',d.pelvis,cm],
      ['Box height',d.box,cm],
      ['Truck tilt',d.tilt,v=>v.toFixed(1)+'°']
    ];
    const speeds=['Pelvis speed','Box speed','Truck speed'].map((name,i)=>[name,d.speed[i],velocity]);
    const fields=speed?speeds:poses;
    fields.splice(1,0,speed?['Right knee speed',d.rotation,v=>Math.round(v)+'°/s']:
      ['Right knee angle',d.bend,v=>v.toFixed(1)+'°']);
    const load=v=>v.toFixed(2);
    fields.push([example<2?'Right hand · box':'Right hand · truck',d.contact,load]);
    if(d.leftContact)fields.push(['Left hand · box',d.leftContact,load]);
    const host=el('#roll-values');
    host.replaceChildren();
    rows=fields.map(([name,values,format])=>{
      const row=document.createElement('div');
      row.className='roll-stat';
      row.innerHTML=`<span>${name}</span><output aria-live="off"></output>`;
      host.append(row);
      return {label:el('output',row),values,format};
    });
    const note=example===3&&!speed?'Displacements are horizontal distances from the start. ':'';
    el('#roll-note').textContent=note+'Hand load is normalized by 1 N and capped at 1. Red marks predictions above 0.5.';
    display(step);
  }
  choices(el('#roll-mode'),['Pose','Speed'],i=>{speed=!!i;measurements();});
  choices(el('#rollout-cases'),names,i=>{
    example=i;
    step=0;
    ready=false;
    restart();
    measurements();
    el('#roll-result').textContent=[
      'Both hands stay loaded as the robot lifts the box 58 cm.',
      'As the box settles, the right hand releases it while the left still bears load.',
      'The right hand pulls the handle, tilting the truck from 11° to 25°.',
      'The robot, box and truck move about 21–22 cm together.'
    ][i];
    current.setAttribute('aria-label',[
      'The robot stands up while lifting the box with both hands.',
      'The robot sets the box on the truck and releases its right hand.',
      'The robot tilts the loaded truck toward itself using the handle.',
      'The robot steps backward, pulling the loaded truck.'
    ][i]);
    root.style.removeProperty("--poses");
    const sheet=new Image();
    sheet.onload=()=>{
      if(example!==i)return;
      root.style.setProperty('--poses',`url("${sheet.src}")`);
      ready=true;
      restart();
    };
    sheet.src='static/images/method/horizon'+i+'.webp';
  });
}

// The two views are encoded together. Frame 0 is the common initial state.
// Frame n shows the result of step n, including load sample n-1 at 50 Hz.
{
  const root=el('#prediction'), detail=el('#forecast-detail');
  const plot=el('#signal-plot'), signal=el('#signal-choice');
  const fps=50, steps=160, windowSize=10;
  const phases=['Approach','Lift','Release','Pull'];
  const observations=[
    'The right hand first presses against the box near the end of the reach.',
    'The right hand presses against the box throughout the lift.',
    'The right hand releases the box and reaches for the handle. The bars track contact with the box.',
    'The right hand grips the handle as the robot pulls the loaded truck.'
  ];
  const sources=['KIT prediction','Physics simulator'];
  const branches=['imag','phys'];
  const time=j=>(j/fps).toFixed(2)+' s';
  const frameAt=t=>Math.min(steps,Math.floor(t*fps+.0001));
  const playerControl=player(root,'world model comparison',t=>display(frameAt(t)),{
    step:1/fps, end:steps/fps, format:t=>time(frameAt(t))
  });
  let phase, data, meters, series, n=0, rawLabels, max;
  const load=(key,channel)=>kitData.handLoads[key][channel].slice(phase*steps,(phase+1)*steps);
  const height=()=>signal.value==='height';
  const format=v=>v==null?'—':v.toFixed(2)+(height()?' cm':'');

  // Only the two overview bars use a trailing window. Reset at every new
  // forecast, averaging the available samples during its first ten steps.
  function addMeters(){
    const caption=el('figcaption',root);
    caption.className='load-pair';
    caption.innerHTML=sources.map(name=>`<div>
      <div class="meter-title"><span>${name}</span><output aria-label="${name} mean normalized load" aria-live="off"></output></div>
      <span class="meter-track" aria-hidden="true"><i></i></span>
    </div>`).join('');
    meters=all('.load-pair>div',root).map((box,i)=>{
      const values=load(branches[i],phase===3?2:1);
      const means=values.map((_,j)=>{
        const sample=values.slice(Math.max(0,j+1-windowSize),j+1);
        return sample.reduce((a,b)=>a+b,0)/sample.length;
      });
      return {means,bar:el('i',box),value:el('output',box)};
    });
  }
  function display(frame){
    n=frame;
    if(!meters)return;
    for(const {means,bar,value} of meters){
      const mean=means[n-1];
      bar.style.transform='scaleX('+(mean??0)+')';
      value.textContent=mean==null?'—':mean.toFixed(2);
    }
    if(detail.open && series)updateRaw();
  }

  // Two vertically aligned plots make coincident traces and very brief
  // zero-load samples visible. Neither signal is averaged or resampled.
  function drawRaw(){
    const position=height();
    series=branches.map(key=>position?data[key][0]:[null,...load(key,Number(signal.value))]);
    max=position?Math.max(2,Math.ceil(Math.max(...series.flat())/2)*2):1;
    el('#signal-name').textContent=phases[phase]+' · '+(position?'Height (cm)':'Normalized load');
    el('#signal-note').textContent=(position?'Height tracks the bottom center of the box. ':
      'Each sample is the compressive force divided by 1 N and capped at 1. The initial state has no load prediction. ')+
      'Select a point to pause, then use the arrow keys to step by 0.02 s. Shading marks the 0.64 s training horizon.';
    const first=position?0:1;
    const rows=series.map((values,i)=>{
      const y=j=>(100-100*values[j]/max).toFixed(3);
      let path='M'+first+' '+y(first);
      for(let j=first+1;j<=steps;j++)path+=position?'L'+j+' '+y(j):'H'+j+'V'+y(j);
      return `<div class="raw-row">
        <div class="raw-label"><span>${sources[i]}</span><output aria-live="off" id="${i?'sim':'pred'}-value"></output></div>
        <div class="raw-axis" aria-hidden="true"><span>${max}</span><span>${max/2}</span><span>0</span></div>
        <div class="raw-curve">
          <svg viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true"><path d="${path}"/></svg>
          <i class="raw-point"></i>
        </div></div>`;
    });
    plot.innerHTML=rows.join('')+'<div class="time-ticks" aria-hidden="true">'+
      [0,40,80,120,160].map(j=>`<span>${j/fps} s</span>`).join('')+'</div>';
    rawLabels=all('.raw-label output',plot);
    updateRaw();
  }
  function updateRaw(){
    plot.style.setProperty('--cursor',100*n/steps+'%');
    rawLabels.forEach((out,i)=>{
      const v=series[i][n];
      out.textContent=format(v);
      const dot=el('.raw-point',out.closest('.raw-row'));
      dot.hidden=v==null;
      if(v!=null)dot.style.bottom=100*v/max+'%';
    });
    el('#trace-time').textContent=time(n);
    el('#position-error').textContent=data.error[n].toFixed(2)+' cm';
    plot.setAttribute('aria-valuenow',n);
    plot.setAttribute('aria-valuetext',time(n)+', '+rawLabels.map((out,i)=>sources[i]+' '+out.textContent).join(', '));
  }
  function inspect(step){
    playerControl.jump(Math.max(0,Math.min(steps,step))/fps);
  }
  plot.onclick=event=>{
    const rect=el('.raw-curve',plot).getBoundingClientRect();
    if(event.clientX<rect.left || event.clientX>rect.right)return;
    plot.focus({preventScroll:true});
    inspect(Math.round(steps*(event.clientX-rect.left)/rect.width));
  };
  plot.onkeydown=event=>{
    const step=event.shiftKey?fps:1;
    const next={ArrowLeft:n-step,ArrowRight:n+step,ArrowUp:n+step,ArrowDown:n-step,Home:0,End:steps}[event.key];
    if(next===undefined)return;
    event.preventDefault();
    inspect(next);
  };
  signal.onchange=drawRaw;
  detail.ontoggle=()=>{if(detail.open)drawRaw();};
  choices(el('#world-phases'),phases,i=>{
    phase=i;
    const anchor=[120,280,440,600][i];
    data=kitData.wm[anchor];
    series=meters=null;
    signal.value=i===3?'2':'1';
    el('#phase-observation').innerHTML=observations[i].replace('right hand','<strong>right hand</strong>');
    playerControl.show([['wm'+anchor,phases[i]+' · KIT prediction (left) and physics simulator (right)']]);
    addMeters();
    display(0);
    if(detail.open)drawRaw();
  },1);
}

// Unsmoothed validation counts. KIT is always at its fixed budget. PPO can
// be inspected at the maximum count over saved checkpoints or at the final one.
{
  const host=el('#load-scorecards');
  const best=validation.map(([,run])=>Math.max(...run.map(row=>row[2])));
  const fixed=validation.map(([run])=>run.at(-1));
  const final=validation.map(([,run])=>run.at(-1));
  function render(result){
    const peak=result===0;
    const score=(label,n,cls)=>`<div class="load-result ${cls}">
      <div><span>${label}</span><span class="fraction"><b>${n}</b> / 48</span></div>
      <span class="count-bar" aria-hidden="true"><i style="width:${100*n/48}%"></i></span>
    </div>`;
    host.innerHTML=carriers.map((label,k)=>`<div class="score-column">
      <h4>${label}</h4>
      ${score('KIT · 38.5M',fixed[k][2],'kit-load')}
      ${score(peak?'Extended PPO · best':'Extended PPO · 3B',peak?best[k]:final[k][2],'ppo-load')}
    </div>`).join('');
    const finding=el('#load-finding');
    finding.hidden=peak;
    finding.textContent=peak?'':`At its last cart checkpoint, PPO delivered both objects in ${final[2][1]} of 48 cases. None passed the load check for every hold.`;
    el('#load-method').textContent=peak?
      'KIT uses 38.5 million simulator transitions. For extended PPO, we show the highest raw count per task through 3 billion transitions.':
      'Final checkpoints used 38.5 million simulator transitions for KIT and approximately 3 billion for extended PPO.';
  }
  choices(el('#ppo-checkpoint'),['Best PPO checkpoint','Last PPO checkpoint'],render);
}

// Show the original comparison crops at inspection size, paired with the KIT result.
{
  const names=['Human','Unrefined','Refined','KIT','PPO','OmniRetarget'];
  const order=[0,1,2,4,5];
  let selected=0;
  choices(el('#grip-tasks'),['Suitcase','Cart'],task=>{
    const image=j=>{
      const id=String(2*j+1-task).padStart(3,'0');
      return `<img src="static/images/grip/grasp-${id}.png" width="900" height="720" loading="lazy" alt="${names[j]} · ${task?'cart':'suitcase'} grasp">`;
    };
    choices(el('#grips'),order.map(j=>names[j]),n=>{
      selected=n;
      el('#comparison').innerHTML=[order[n],3].map(j=>`<figure>${image(j)}<figcaption>${names[j]} · ${[0,2,3].includes(j)?'matching grasp':'miss'}</figcaption></figure>`).join('');
    },selected);
    all('#grips button').forEach((b,n)=>b.insertAdjacentHTML('afterbegin',image(order[n])));
  });
}

{
  const carries=player(el('#carries'),'OMOMO references');
  carries.show(kitData.carries.map(([id,name])=>[
    'carry'+id, name.replace('sub','Subject ').replace('_largebox_','\nCarry ')
  ]));
}

// One 30 Hz frame contains the human motion followed by all five methods.
// Crop two columns on narrow screens, keeping KIT fixed on the right.
{
  const root = el('#reference-player');
  const names = el('.comparison-head .method-names');
  const choice = el('.method-pair select');
  const columns = ['Human', ...referenceMethods];
  const kitIndex = columns.indexOf('KIT');
  columns.forEach((name, i) => {
    const label = document.createElement('span');
    label.textContent = name;
    names.append(label);
    if (i !== kitIndex) choice.add(new Option(name, i));
  });
  const viewerNames = names.cloneNode(true);
  cinema.before(viewerNames);
  const compact = matchMedia('(max-width: 759px)');
  const pair = document.createElement('canvas');
  pair.width = 768;
  pair.height = 700;
  pair.setAttribute('aria-hidden', 'true');
  const ctx = pair.getContext('2d');
  const poster = new Image();
  let video;
  const motion = player(root, 'OMOMO comparison', drawPair);
  const title = 'OMOMO · Subject 7, sequence 024';
  motion.show([['omomo_compare', '', title]]);
  const screen = el('.screen', root);
  video = el('video', root);
  const enlarge = screen.onclick;
  screen.append(pair);

  function drawPair() {
    if (!compact.matches || !video) return;
    if (!poster.src && video.poster) poster.src = video.poster;
    const source = video.readyState >= 2 ? video : poster;
    if (source === poster && !poster.naturalWidth) return;
    const w = pair.width / 2, h = pair.height;
    ctx.drawImage(source, Number(choice.value) * w, 0, w, h, 0, 0, w, h);
    ctx.drawImage(source, kitIndex * w, 0, w, h, w, 0, w, h);
  }
  function layout() {
    if (compact.matches) {
      screen.setAttribute('aria-label', 'Play or pause · ' + choice.selectedOptions[0].text + ' and KIT');
      screen.onclick = () => el('.toggle', root).click();
      drawPair();
    } else {
      screen.setAttribute('aria-label', 'Enlarge video · ' + title);
      screen.onclick = enlarge;
    }
  }
  poster.onload = drawPair;
  for (const event of ['loadstart', 'loadeddata', 'seeked', 'pause']) video.addEventListener(event, drawPair);
  choice.onchange = layout;
  compact.addEventListener('change', layout);
  layout();
  all('.carry-stops button').forEach(button => {
    button.onclick = () => motion.jump((Number(button.dataset.frame) + .5) / 30);
  });
}
