'use strict';
const $ = s => document.querySelector(s);
const list = s => [...document.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function theme(dark) {
  root.dataset.theme = dark ? 'dark' : 'light';
  $('#themeToggle').setAttribute('aria-pressed', String(dark));
}
theme(root.dataset.theme === 'dark');
$('#themeToggle').onclick = () => {
  theme(root.dataset.theme !== 'dark');
  try { localStorage.setItem('owlest-theme',root.dataset.theme); } catch {}
};
window.addEventListener('storage', e => {
  if(e.key === 'owlest-theme') theme(e.newValue === 'dark');
});
const menu = $('#mobileMenu'), toggle = $('#menuBtn');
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
