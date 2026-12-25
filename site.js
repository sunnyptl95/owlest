'use strict';
const $ = s => document.querySelector(s);
const list = s => [...document.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const isHomeHero = Boolean($('.owl-scroll'));

if (!isHomeHero) {
  function theme(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    $('#themeToggle')?.setAttribute('aria-pressed', String(dark));
  }
  theme(root.dataset.theme === 'dark');
  if ($('#themeToggle')) {
    $('#themeToggle').onclick = () => {
      theme(root.dataset.theme !== 'dark');
      try { localStorage.setItem('owlest-theme',root.dataset.theme); } catch {}
      window.dispatchEvent(new CustomEvent('owlest:theme-change'));
    };
  }
  window.addEventListener('storage', e => {
    if(e.key === 'owlest-theme') {
      theme(e.newValue === 'dark');
      window.dispatchEvent(new CustomEvent('owlest:theme-change'));
    }
  });
  const menu = $('#mobileMenu'), toggle = $('#menuBtn');
  if (menu && toggle) {
    function openMenu(open) {
      toggle.setAttribute('aria-expanded',String(open));
      toggle.setAttribute('aria-label',open ? 'Close menu' : 'Open menu');
      menu.inert = !open;
      menu.setAttribute('aria-hidden', String(!open));
      menu.classList.toggle('open', open);
      root.classList.toggle('menu-open', open);
      for (const part of list('main, footer, .skip')) part.inert = open;
      if(open) menu.querySelector('a').focus();
    }
    toggle.onclick = () => openMenu(menu.inert);
    document.addEventListener('keydown', e => {
      if(e.key==='Escape' && !menu.inert) {openMenu(false);toggle.focus();}
    });
    menu.onclick = e => { if(e.target.closest('a')) openMenu(false); };
    matchMedia('(max-width:680px)').addEventListener('change', () => openMenu(false));
    window.addEventListener('pageshow', () => {
      openMenu(false);
      try { theme(localStorage.getItem('owlest-theme') === 'dark'); } catch {}
    });
  }
}
function bind(group,action) {
  const buttons=list('[data-'+group+']');
  for(const btn of buttons) btn.onclick=()=>{
    for(const other of buttons) other.setAttribute('aria-pressed',String(btn===other));
    action(btn.dataset[group],btn);
  };
}
bind('project',(id,btn)=>{
  for(const panel of list('.preview')) panel.hidden=panel.id!=='preview-'+id;
  try { history.replaceState(null,'','#'+id); } catch {}
});
bind('filter',key=>{
  const projects=list('[data-project]');
  for(const btn of projects) btn.hidden=key!=='all' && key!==btn.dataset.category;
  projects.find(btn=>!btn.hidden).click();
});
list('[data-project]').find(el=>el.dataset.project===location.hash.slice(1))?.click();
if ($('.gallery')) {
  // Smaller screens show all four projects instead of an extra filter row.
  const syncGallery = () => {
    for (const btn of list('[data-project]')) btn.hidden = false;
    for (const filter of list('[data-filter]')) {
      filter.setAttribute('aria-pressed', String(filter.dataset.filter === 'all'));
    }
  };
  matchMedia('(max-width: 860px)').addEventListener('change', syncGallery);
}

const examples={
  gu:['કાલે ક્યાં મળીએ?', 'સવારે આઠ વાગ્યે અડાલજની વાવ પાસે મળીએ? ત્યાંથી સાથે નીકળીશું.'],
  voice:['Voice note · 0:06', '“Meet us by the main gate at eight. I’ll bring the tickets.”'],
  game:['/jumble', 'Unscramble P I R T. Hint: you’re packing your bags for one.']
};
if($('#messages')) $('#messages').lang='gu';
bind('chat',key=>{
  $('#messages').lang=key==='gu'?'gu':'en';
  $('#messages').replaceChildren(...examples[key].map(line=>{
    const p=document.createElement('p');p.textContent=line;return p;
  }));
});
const search = $('#find-command');
if (search) {
  let category = 'chat';
  const panels = list('[data-panel]');
  const rows = list('.cmd').map(row => ({
    row, text: row.textContent.toLowerCase()
  }));
  function showCommands() {
    const term = search.value.toLowerCase().trim();
    let count = 0;
    for (const {row,text} of rows) {
      row.hidden = !text.includes(term);
      if (!row.hidden) count++;
    }
    for (const panel of panels) {
      panel.hidden = term ? !panel.querySelector('.cmd:not([hidden])') : panel.dataset.panel !== category;
    }
    for (const btn of list('[data-command]')) {
      btn.setAttribute('aria-pressed',String(!term && btn.dataset.command === category));
    }
    const matches = $('#matches');
    matches.hidden = !term;
    matches.textContent = count ? count + (count === 1 ? ' result' : ' results') + ' across all categories' : 'No results. Try “profile”, “game” or “group”.';
  }
  bind('command',key=>{
    category = key;
    search.value = '';
    showCommands();
  });
  search.addEventListener('input',showCommands);
  showCommands();
}
if($('[data-copy]')) {
  const notice=document.createElement('div');
  notice.className='notice';
  notice.setAttribute('role','status');
  document.body.append(notice);
  let timer;
  for(const btn of list('[data-copy]')) btn.onclick=async()=>{
    const value=btn.dataset.copy;
    try {
      await navigator.clipboard.writeText(value);
      notice.textContent='Copied '+value;
    } catch { window.prompt('Copy this text',value); }
    clearTimeout(timer);
    timer=setTimeout(()=>notice.textContent='',2200);
  };
}
if($('#drive')) {
  const slider=$('#progress'),road=$('#road'),marker=$('#marker'),drive=$('#drive');
  const length=road.getTotalLength();
  let frame=0,started=0;
  function draw(value) {
    slider.value=String(Math.round(value));
    const at=road.getPointAtLength(length*value/1000);
    marker.setAttribute('transform','translate('+at.x+' '+at.y+')');
    const label=value===0?'Ahmedabad':value===1000?'Gandhinagar':value<450?'To Adalaj':value<=540?'Adalaj':'To Gandhinagar';
    if($('#stop').textContent!==label) $('#stop').textContent=label;
    slider.setAttribute('aria-valuetext',label+' · '+Math.round(value/10)+'%');
  }
  function stop() {
    cancelAnimationFrame(frame); frame=0;
    $('#drive span').textContent=+slider.value>=1000?'Replay':reduced.matches?'Next stop':+slider.value>0?'Resume':'Play route';
  }
  function tick(now) {
    const v=Math.max(0,Math.min(1000,(now-started)/8));
    draw(v);
    if(v===1000) stop();else frame=requestAnimationFrame(tick);
  }
  drive.onclick=()=>{
    if(frame) return stop();
    if(reduced.matches) {draw(+slider.value>=1000?0:+slider.value<487?487:1000);stop();return;}
    if(+slider.value===1000) draw(0);
    started=performance.now()-8*Number(slider.value);
    $('#drive span').textContent='Pause';
    frame=requestAnimationFrame(tick);
  };
  slider.oninput=()=>{draw(Number(slider.value));stop();};
  reduced.addEventListener('change',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  draw(0);stop();
}

// Calculate in integer paise and assign any remainder in entry order.
function paise(value) {
  const match=/^(\d{1,8})(?:\.(\d{0,2}))?$/.exec(value.trim());
  return match ? Number(match[1])*100 + Number((match[2]||'').padEnd(2,'0')) : null;
}
function split(paid) {
  const total=paid.reduce((sum,v)=>sum+v,0);
  const base=Math.floor(total/paid.length),extra=total%paid.length;
  const balances=paid.map((p,i)=>({i,net:p-base-(i<extra?1:0)}));
  const debt=balances.filter(x=>x.net<0).sort((a,b)=>a.net-b.net);
  const credit=balances.filter(x=>x.net>0).sort((a,b)=>b.net-a.net);
  const transfers=[];
  let d=0,c=0;
  while(d<debt.length && c<credit.length) {
    const from=debt[d],to=credit[c],amount=Math.min(-from.net,to.net);
    transfers.push([from.i,to.i,amount]);
    from.net+=amount;to.net-=amount;
    if(!from.net)d++;
    if(!to.net)c++;
  }
  return {total,base,extra,transfers};
}
if($('.calc')) {
  const people=$('#people'),add=$('#add'),result=$('#transfers');
  const money=p=>'₹'+(p/100).toLocaleString('en-IN',{minimumFractionDigits:p%100?2:0,maximumFractionDigits:2});
  function update() {
    const rows=list('.person');
    add.disabled=rows.length>=12;
    const names=[],paid=[];
    rows.forEach((row,i)=>{
      const [name,amount]=row.querySelectorAll('input');
      const fallback='Person '+(i+1);
      name.placeholder=fallback;
      name.setAttribute('aria-label','Name of person '+(i+1));
      amount.setAttribute('aria-label','Rupees paid by person '+(i+1));
      const value=paise(amount.value);
      amount.setAttribute('aria-invalid',String(value===null));
      paid.push(value);
      names.push(name.value.trim()||fallback);
      const remove=row.querySelector('button');
      remove.setAttribute('aria-label','Remove person '+(i+1));
      remove.disabled=rows.length===2;
    });
    result.replaceChildren();
    if(paid.includes(null)) {
      $('#total').textContent=$('#share').textContent='—';
      result.textContent='Enter 0 or a positive amount up to ₹9,99,99,999.99 with at most two decimal places. Use digits without commas.';
      return;
    }
    const {total,base,extra,transfers}=split(paid);
    $('#total').textContent=money(total);
    $('#share').textContent=money(base)+(extra?' – '+money(base+1):'');
    const label=i=>names.indexOf(names[i])===names.lastIndexOf(names[i])?names[i]:names[i]+' ('+(i+1)+')';
    for(const [from,to,amount] of transfers) {
      const row=document.createElement('div'),cost=document.createElement('b');
      cost.textContent=money(amount);
      row.append(label(from)+' pays '+label(to),cost);
      result.append(row);
    }
    if(!transfers.length)result.textContent='All settled. No transfers needed.';
  }
  function append(name,paid) {
    const row=document.createElement('div');
    row.className='person';
    row.innerHTML='<input maxlength="24" autocomplete="off"><input inputmode="decimal" autocomplete="off"><button type="button"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6" stroke="currentColor" stroke-width="2"/></svg></button>';
    const inputs=row.querySelectorAll('input');
    inputs[0].value=name;inputs[1].value=paid;
    row.querySelector('button').onclick=()=>{
      if(people.children.length<=2)return;
      row.remove();update();add.focus();
    };
    people.append(row);
    return inputs[0];
  }
  function reset() {
    people.replaceChildren();
    append('Sunny','1800');append('Jay','900');append('Riya','2700');update();
  }
  people.oninput=update;
  add.onclick=()=>{if(people.children.length<12){const field=append('','0');update();field.focus();}};
  $('#reset').onclick=reset;
  reset();
}

(function initOwlBuddy() {
  if (!document.body || $('.owl-buddy')) return;
  const fineHover = matchMedia('(hover: hover) and (pointer: fine)');
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const pageLines = (() => {
    const p = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (p.includes('projects')) return ['Pick a category or tap any card.', 'Drag me around if you want a flight!', 'Zoya, Yatra, Trip Splitter, AuraMusic.'];
    if (p.includes('zoya')) return ['Try Gujarati or /bal in the chat demo.', 'Zoya transcribes voice notes up to 90s.', 'Drag me for a quick spin!'];
    if (p.includes('yatra')) return ['Slide the route — Ahmedabad to Gandhinagar.', 'Yatra keeps 40 km cached offline.', 'Built for zero-signal highways.'];
    if (p.includes('trip-splitter')) return ['Paise-exact math. Edit any amount!', 'Works offline on Android too.', 'No float rounding drift here.'];
    if (p.includes('about')) return ['Built between classes in Gujarat.', 'Always shipping real-life fixes.', 'Try grabbing and dragging me!'];
    if (p.includes('contact')) return ['Fastest reply is Telegram @OgAuraMan.', 'Email works great for project specs.', 'Grab me to fly around!'];
    return ['Night mode suits owls better.', 'Scroll up anytime to wake the big owl.', 'Grab and drag me — I can fly!'];
  })();

  const wrap = document.createElement('div');
  wrap.className = 'owl-buddy';
  wrap.innerHTML =
    '<div class="owl-bubble" role="status" aria-live="polite"></div>' +
    '<div class="owl-menu" role="menu" aria-label="Quick navigation">' +
      '<a href="projects.html" role="menuitem">Projects</a>' +
      '<a href="contact.html" role="menuitem">Contact</a>' +
      '<button type="button" data-owl-theme role="menuitem">Theme</button>' +
    '</div>' +
    '<button type="button" class="owl-buddy-btn" aria-label="Owlest mascot — click or drag to fly" aria-expanded="false">' +
      '<span class="owl-buddy-shadow" aria-hidden="true"></span>' +
      '<span class="owl-buddy-rig" aria-hidden="true">' +
        '<svg class="owl-buddy-wings" viewBox="0 0 380 256">' +
          '<defs>' +
            '<linearGradient id="owlWingGrad" x1="0" y1="0" x2="1" y2="1">' +
              '<stop offset="0%" stop-color="#8b2cf5"/>' +
              '<stop offset="55%" stop-color="#3a1078"/>' +
              '<stop offset="100%" stop-color="#190538"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<path class="owl-wing-l" fill="url(#owlWingGrad)" stroke="#14042c" stroke-width="4" d="M116,136 C78,108 32,102 6,126 C24,138 42,140 58,144 C30,148 16,162 24,174 C44,172 60,166 76,162 C52,174 44,188 54,196 C78,190 98,176 116,164 Z"/>' +
          '<path class="owl-wing-r" fill="url(#owlWingGrad)" stroke="#14042c" stroke-width="4" d="M264,136 C302,108 348,102 374,126 C356,138 338,140 322,144 C350,148 364,162 356,174 C336,172 320,166 304,162 C328,174 336,188 326,196 C302,190 282,176 264,164 Z"/>' +
        '</svg>' +
        '<img class="owl-buddy-img" src="owl-buddy.png" alt="" width="74" height="74" draggable="false">' +
        '<svg class="owl-buddy-eyes" viewBox="0 0 256 256">' +
          '<defs>' +
            '<clipPath id="owlSocketL"><circle cx="93" cy="96" r="17.5"/></clipPath>' +
            '<clipPath id="owlSocketR"><circle cx="163" cy="96" r="17.5"/></clipPath>' +
            '<radialGradient id="owlIrisG" cx="50%" cy="50%" r="55%">' +
              '<stop offset="40%" stop-color="#0b0316"/>' +
              '<stop offset="72%" class="owl-iris-stop-a" stop-color="#b35cff"/>' +
              '<stop offset="100%" class="owl-iris-stop-b" stop-color="#3a0c78"/>' +
            '</radialGradient>' +
          '</defs>' +
          '<g clip-path="url(#owlSocketL)">' +
            '<circle cx="93" cy="96" r="19" fill="#090213"/>' +
            '<g class="owl-eye-g">' +
              '<g class="owl-eye-core">' +
                '<circle cx="93" cy="96" r="15.5" fill="url(#owlIrisG)" class="owl-eye-ring"/>' +
                '<circle cx="93" cy="96" r="9.5" fill="#07020f"/>' +
                '<circle cx="97.5" cy="91.5" r="3.2" fill="#ffffff"/>' +
                '<circle cx="89" cy="100.5" r="1.4" fill="#f3d9ff" opacity=".85"/>' +
              '</g>' +
            '</g>' +
            '<rect class="owl-lid owl-lid-l" x="73" y="76" width="40" height="40" rx="18" fill="#23074a"/>' +
          '</g>' +
          '<g clip-path="url(#owlSocketR)">' +
            '<circle cx="163" cy="96" r="19" fill="#090213"/>' +
            '<g class="owl-eye-g">' +
              '<g class="owl-eye-core">' +
                '<circle cx="163" cy="96" r="15.5" fill="url(#owlIrisG)" class="owl-eye-ring"/>' +
                '<circle cx="163" cy="96" r="9.5" fill="#07020f"/>' +
                '<circle cx="167.5" cy="91.5" r="3.2" fill="#ffffff"/>' +
                '<circle cx="159" cy="100.5" r="1.4" fill="#f3d9ff" opacity=".85"/>' +
              '</g>' +
            '</g>' +
            '<rect class="owl-lid owl-lid-r" x="143" y="76" width="40" height="40" rx="18" fill="#23074a"/>' +
          '</g>' +
        '</svg>' +
      '</span>' +
    '</button>';
  document.body.append(wrap);

  const btn = wrap.querySelector('.owl-buddy-btn');
  const bubble = wrap.querySelector('.owl-bubble');
  const menuEl = wrap.querySelector('.owl-menu');
  const themeQuickBtn = wrap.querySelector('[data-owl-theme]');

  let lineIdx = 0;
  let bubbleTimer = 0;
  let hoverWaitTimer = 0;
  let settleWatchTimer = 0;
  let returnRaf = 0;
  let heroFlightRaf = 0;
  let trackRaf = 0;
  let tx = 0, ty = 0, tilt = 0;
  let pointerDown = false, moved = false, returning = false;
  let activePointerId = null;
  let heroState = $('.owl-scroll') ? 'hidden' : 'perched';
  let startX = 0, startY = 0, origX = 0, origY = 0, lastX = 0, lastSpark = 0;
  let homeRect = null;
  let cursorX = window.innerWidth * 0.5, cursorY = window.innerHeight * 0.5;

  function syncThemeLabel() {
    const dark = root.getAttribute('data-theme') === 'dark';
    if (themeQuickBtn) themeQuickBtn.textContent = dark ? 'Light' : 'Dark';
  }
  syncThemeLabel();

  function say(text, ms = 2500) {
    clearTimeout(bubbleTimer);
    if (!text) { bubble.classList.remove('show'); return; }
    bubble.textContent = text;
    bubble.classList.add('show');
    bubbleTimer = setTimeout(() => bubble.classList.remove('show'), ms);
  }

  function setMenu(open) {
    menuEl.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    if (open) say('');
  }

  function pulseClass(cls, ms) {
    wrap.classList.add(cls);
    setTimeout(() => wrap.classList.remove(cls), ms);
  }

  function applyPos(x, y, rot) {
    tx = x; ty = y; tilt = rot;
    wrap.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    wrap.style.setProperty('--tilt', `${rot.toFixed(1)}deg`);
  }

  function spawnSpark(x, y) {
    if (reduced.matches) return;
    const now = performance.now();
    if (now - lastSpark < 70) return;
    lastSpark = now;
    const s = document.createElement('span');
    s.className = 'owl-spark';
    s.style.left = (x + (Math.random() - 0.5) * 26) + 'px';
    s.style.top = (y + (Math.random() - 0.5) * 14) + 'px';
    s.style.setProperty('--sx', ((Math.random() - 0.5) * 22).toFixed(0) + 'px');
    s.style.setProperty('--sy', (10 + Math.random() * 18).toFixed(0) + 'px');
    document.body.append(s);
    setTimeout(() => s.remove(), 460);
  }

  function armSettleWatch() {
    clearTimeout(settleWatchTimer);
    settleWatchTimer = setTimeout(() => {
      if (!pointerDown && !returning && heroState === 'perched' && Math.hypot(tx, ty) > 2) {
        flyHome();
      }
    }, 220);
  }

  function flyHome() {
    clearTimeout(hoverWaitTimer);
    clearTimeout(settleWatchTimer);
    cancelAnimationFrame(returnRaf);
    const sx = tx, sy = ty;
    const dist = Math.hypot(sx, sy);
    if (dist < 2) {
      returning = false;
      applyPos(0, 0, 0);
      wrap.classList.remove('is-flying', 'is-returning');
      return;
    }
    returning = true;
    wrap.classList.add('is-flying', 'is-returning');
    say('Wheee!', 1100);
    hoverWaitTimer = setTimeout(() => {
      say('Flying back...', 1100);
      const dur = reduced.matches ? 160 : clamp(dist * 1.15, 640, 1050);
      const t0 = performance.now();
      function step(now) {
        if (pointerDown || heroState === 'flying-out' || heroState === 'hidden') {
          returning = false;
          return;
        }
        const p = Math.min(1, (now - t0) / dur);
        const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        const arc = reduced.matches ? 0 : -Math.sin(p * Math.PI) * Math.min(44, dist * 0.14);
        const cx = lerp(sx, 0, ease);
        const cy = lerp(sy, 0, ease) + arc;
        const bank = reduced.matches ? 0 : clamp(-sx * 0.04, -18, 18) * Math.sin(p * Math.PI);
        applyPos(cx, cy, bank);
        if (p < 0.92 && !reduced.matches) {
          const r = wrap.getBoundingClientRect();
          spawnSpark(r.left + r.width * 0.5, r.top + r.height * 0.65);
        }
        if (p < 1) {
          returnRaf = requestAnimationFrame(step);
        } else {
          returning = false;
          applyPos(0, 0, 0);
          wrap.classList.remove('is-flying', 'is-returning');
          pulseClass('is-landing', 350);
          pulseClass('is-blinking', 150);
        }
      }
      returnRaf = requestAnimationFrame(step);
    }, reduced.matches ? 90 : 520);
  }

  btn.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (activePointerId !== null && activePointerId !== e.pointerId) return;
    if (heroState === 'hidden' || heroState === 'flying-out') return;
    clearTimeout(hoverWaitTimer);
    clearTimeout(settleWatchTimer);
    cancelAnimationFrame(returnRaf);
    cancelAnimationFrame(heroFlightRaf);
    if (heroState === 'flying-in') {
      heroState = 'perched';
      wrap.style.opacity = '';
      wrap.classList.remove('is-hero-flight');
    }
    returning = false;
    wrap.classList.remove('is-returning', 'is-landing');
    activePointerId = e.pointerId;
    pointerDown = true;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    lastX = e.clientX;
    origX = tx;
    origY = ty;
    const r = wrap.getBoundingClientRect();
    homeRect = { left: r.left - origX, top: r.top - origY, width: r.width, height: r.height };
    try { btn.setPointerCapture(e.pointerId); } catch {}
  });

  window.addEventListener('pointermove', e => {
    if (!pointerDown || e.pointerId !== activePointerId || !homeRect) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      finishPointer(e, true);
      return;
    }
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!moved && Math.hypot(dx, dy) >= 6) {
      moved = true;
      setMenu(false);
      wrap.classList.add('is-dragging', 'is-flying');
      wrap.style.setProperty('--ex', '0px');
      wrap.style.setProperty('--ey', '-2px');
    }
    if (!moved) return;
    const minX = 10 - homeRect.left;
    const maxX = window.innerWidth - homeRect.left - homeRect.width - 10;
    const minY = 10 - homeRect.top;
    const maxY = window.innerHeight - homeRect.top - homeRect.height - 10;
    const nx = clamp(origX + dx, minX, maxX);
    const ny = clamp(origY + dy, minY, maxY);
    const vx = e.clientX - lastX;
    lastX = e.clientX;
    const bank = reduced.matches ? 0 : lerp(tilt, clamp(vx * 1.35, -22, 22), 0.35);
    applyPos(nx, ny, bank);
    const r = wrap.getBoundingClientRect();
    spawnSpark(r.left + r.width * 0.5, r.top + r.height * 0.65);
  }, { passive: true });

  const isCompact = () => !fineHover.matches || window.innerWidth <= 680;
  function finishPointer(e, aborted) {
    if (!pointerDown) {
      armSettleWatch();
      return;
    }
    if (e && typeof e.pointerId === 'number' && activePointerId !== null && e.pointerId !== activePointerId) return;
    const pid = activePointerId;
    pointerDown = false;
    activePointerId = null;
    wrap.classList.remove('is-dragging');
    if (pid !== null) {
      try { if (btn.hasPointerCapture(pid)) btn.releasePointerCapture(pid); } catch {}
    }
    if (moved || Math.hypot(tx, ty) > 2) {
      flyHome();
      return;
    }
    if (aborted) return;
    if ((e && e.pointerType === 'touch') || isCompact()) {
      setMenu(!menuEl.classList.contains('open'));
    } else {
      pulseClass('is-winking', 280);
      say(pageLines[lineIdx % pageLines.length]);
      lineIdx++;
    }
  }
  window.addEventListener('pointerup', e => finishPointer(e, false));
  window.addEventListener('pointercancel', e => finishPointer(e, true));
  btn.addEventListener('lostpointercapture', e => {
    if (pointerDown && e.pointerId === activePointerId) finishPointer(e, true);
  });
  window.addEventListener('blur', () => {
    if (pointerDown) finishPointer(null, true);
    else armSettleWatch();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && pointerDown) finishPointer(null, true);
  });

  btn.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (isCompact()) setMenu(!menuEl.classList.contains('open'));
      else {
        pulseClass('is-winking', 280);
        say(pageLines[lineIdx % pageLines.length]);
        lineIdx++;
      }
    }
  });

  if (themeQuickBtn) {
    themeQuickBtn.addEventListener('click', () => {
      setMenu(false);
      $('#themeToggle')?.click();
    });
  }

  document.addEventListener('pointerdown', e => {
    if (menuEl.classList.contains('open') && !wrap.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menuEl.classList.contains('open')) {
      setMenu(false);
      btn.focus();
    }
  });
  menuEl.addEventListener('click', e => {
    if (e.target.closest('a')) setMenu(false);
  });

  window.addEventListener('owlest:theme-change', () => {
    syncThemeLabel();
    const dark = root.getAttribute('data-theme') === 'dark';
    wrap.classList.remove('is-waking', 'is-sleepy');
    if (dark) {
      pulseClass('is-waking', 1200);
      say('Night shift active.', 2200);
    } else {
      pulseClass('is-sleepy', 900);
      say('Daylight mode.', 2000);
    }
  });

  function updateEyes() {
    trackRaf = 0;
    if (pointerDown || wrap.classList.contains('is-flying') || reduced.matches || !fineHover.matches) return;
    const r = wrap.getBoundingClientRect();
    const cx = r.left + r.width * 0.5;
    const cy = r.top + r.height * 0.38;
    const dx = cursorX - cx;
    const dy = cursorY - cy;
    const dist = Math.hypot(dx, dy) || 1;
    const reach = Math.min(1, dist / 240);
    const ex = (dx / dist) * 4.8 * reach;
    const ey = (dy / dist) * 4.4 * reach;
    wrap.style.setProperty('--ex', ex.toFixed(2) + 'px');
    wrap.style.setProperty('--ey', ey.toFixed(2) + 'px');
    wrap.style.setProperty('--tilt', clamp(dx / 320, -3.5, 3.5).toFixed(2) + 'deg');
  }

  if (fineHover.matches) {
    window.addEventListener('pointermove', e => {
      cursorX = e.clientX;
      cursorY = e.clientY;
      if (!trackRaf && !reduced.matches) trackRaf = requestAnimationFrame(updateEyes);
    }, { passive: true });
  }

  // Natural idle blink
  setInterval(() => {
    if (document.hidden || reduced.matches || pointerDown || wrap.classList.contains('is-flying')) return;
    pulseClass('is-blinking', 140);
  }, 4600);

  // Homepage smart handoff: fly in from sky when 3D Owl scrolls away, fly away when 3D Owl returns
  const owlHero = $('.owl-scroll');
  if (owlHero) {
    document.body.classList.add('has-owl-hero');
    let heroTick = 0;

    function flyInFromSky() {
      if (heroState === 'flying-in' || heroState === 'perched') return;
      clearTimeout(hoverWaitTimer);
      clearTimeout(settleWatchTimer);
      cancelAnimationFrame(returnRaf);
      cancelAnimationFrame(heroFlightRaf);
      returning = false;
      if (reduced.matches) {
        heroState = 'perched';
        applyPos(0, 0, 0);
        wrap.style.opacity = '';
        wrap.classList.add('is-revealed');
        wrap.classList.remove('is-hero-flight', 'is-flying', 'is-dragging', 'is-returning');
        return;
      }
      const fromOut = heroState === 'flying-out';
      const sx = fromOut ? tx : clamp(window.innerWidth * 0.28, 120, 320);
      const sy = fromOut ? ty : -clamp(window.innerHeight * 0.56, 260, 480);
      heroState = 'flying-in';
      wrap.classList.add('is-revealed', 'is-hero-flight', 'is-flying');
      wrap.classList.remove('is-dragging', 'is-returning', 'is-landing');
      const t0 = performance.now();
      const dur = 860;
      function step(now) {
        if (heroState !== 'flying-in') return;
        const p = Math.min(1, (now - t0) / dur);
        const ease = 1 - Math.pow(1 - p, 3);
        const sway = fromOut ? 0 : Math.sin(p * Math.PI) * 34;
        const cx = lerp(sx, 0, ease) + sway;
        const cy = lerp(sy, 0, ease);
        applyPos(cx, cy, lerp(-14, 0, ease));
        wrap.style.opacity = fromOut ? '' : String(Math.min(1, p * 4.5));
        if (p > 0.12 && p < 0.92) {
          const r = wrap.getBoundingClientRect();
          spawnSpark(r.left + r.width * 0.5, r.top + r.height * 0.65);
        }
        if (p < 1) {
          heroFlightRaf = requestAnimationFrame(step);
        } else {
          heroState = 'perched';
          applyPos(0, 0, 0);
          wrap.style.opacity = '';
          wrap.classList.remove('is-hero-flight', 'is-flying');
          pulseClass('is-landing', 350);
          pulseClass('is-blinking', 150);
        }
      }
      heroFlightRaf = requestAnimationFrame(step);
    }

    function flyAwayToSky() {
      if (heroState === 'hidden' || heroState === 'flying-out') return;
      clearTimeout(hoverWaitTimer);
      clearTimeout(settleWatchTimer);
      cancelAnimationFrame(returnRaf);
      cancelAnimationFrame(heroFlightRaf);
      pointerDown = false;
      activePointerId = null;
      returning = false;
      setMenu(false);
      say('');
      if (reduced.matches) {
        heroState = 'hidden';
        applyPos(0, 0, 0);
        wrap.style.opacity = '';
        wrap.classList.remove('is-revealed', 'is-hero-flight', 'is-flying', 'is-dragging', 'is-returning');
        return;
      }
      const sx = tx, sy = ty, st = tilt;
      const ex = clamp(window.innerWidth * 0.28, 120, 320);
      const ey = -clamp(window.innerHeight * 0.58, 260, 480);
      heroState = 'flying-out';
      wrap.classList.remove('is-revealed', 'is-dragging', 'is-returning', 'is-landing');
      wrap.classList.add('is-hero-flight', 'is-flying');
      const t0 = performance.now();
      const dur = 660;
      function step(now) {
        if (heroState !== 'flying-out') return;
        const p = Math.min(1, (now - t0) / dur);
        const ease = p * p * p;
        applyPos(lerp(sx, ex, ease), lerp(sy, ey, ease), lerp(st, 16, Math.min(1, p * 2)));
        wrap.style.opacity = String(p > 0.68 ? Math.max(0, 1 - (p - 0.68) / 0.32) : 1);
        if (p < 0.72) {
          const r = wrap.getBoundingClientRect();
          spawnSpark(r.left + r.width * 0.5, r.top + r.height * 0.65);
        }
        if (p < 1) {
          heroFlightRaf = requestAnimationFrame(step);
        } else {
          heroState = 'hidden';
          applyPos(0, 0, 0);
          wrap.style.opacity = '';
          wrap.classList.remove('is-hero-flight', 'is-flying');
        }
      }
      heroFlightRaf = requestAnimationFrame(step);
    }

    const checkHero = () => {
      heroTick = 0;
      const rect = owlHero.getBoundingClientRect();
      const show = rect.bottom < window.innerHeight * 0.85;
      if (show) flyInFromSky();
      else flyAwayToSky();
    };
    const heroObs = new IntersectionObserver(checkHero, { threshold: [0, 0.15, 0.25, 0.35, 0.5, 0.85] });
    heroObs.observe(owlHero);
    window.addEventListener('scroll', () => {
      if (!heroTick) heroTick = requestAnimationFrame(checkHero);
    }, { passive: true });
    checkHero();
  }
})();
