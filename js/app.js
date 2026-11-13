/* ============ Kadence v3.5.7 · single-file build ============ */
/* ---------- storage ---------- */
const KEY = 'kadence.v1';
function fresh(){ return { version:1, seeded:false, habits:[], checks:{} }; }
function load(){
  try{ const raw = localStorage.getItem(KEY);
    if(raw){ const d = JSON.parse(raw); if(d && d.version === 1) return d; }
  }catch(e){}
  return fresh();
}
function save(s){ try{ localStorage.setItem(KEY, JSON.stringify(s)); }catch(e){ console.warn('save failed', e); } }
/* ---------- boot error trap · any crash shows as readable text instead of a mystery screen ---------- */
(function(){
  function showBootErr(msg){
    try{
      let b = document.getElementById('booterr');
      if(!b){
        b = document.createElement('div'); b.id = 'booterr';
        b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:9999;background:#2b0000;color:#ff9c9c;border:1px solid #ff5c5c;border-radius:8px;padding:10px;font:12px/1.5 monospace;white-space:pre-wrap';
        (document.body || document.documentElement).appendChild(b);
      }
      b.textContent = 'Kadence error · ' + msg;
    }catch(_){}
  }
  window.addEventListener('error', e => showBootErr((e.message || 'unknown') + '  (line ' + (e.lineno || '?') + ')'));
  window.addEventListener('unhandledrejection', e => showBootErr('promise · ' + ((e.reason && e.reason.message) || e.reason || 'unknown')));
})();
/* ---------- security headers (hosted only — skipped on file:// so local use never breaks) ---------- */
(function(){
  try{
    if(/^https?:$/.test(location.protocol)){
      const csp = document.createElement('meta');
      csp.setAttribute('http-equiv','Content-Security-Policy');
      csp.setAttribute('content',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self' https://*.supabase.co wss://*.supabase.co; base-uri 'none'; form-action 'none'");
      document.head.appendChild(csp);
      const ref = document.createElement('meta');
      ref.setAttribute('name','referrer'); ref.setAttribute('content','no-referrer');
      document.head.appendChild(ref);
    }
  }catch(e){}
})();
/* ---------- ui ---------- */
const panel = (title, body, dot='') => `
<section class="panel">
  <header class="phead"><span>${title}</span>${dot ? `<span class="pdot ${dot}"></span>` : ''}</header>
  <div class="pbody">${body}</div>
</section>`;
const ICON = {
  flame: '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
};
/* ---------- themes ---------- */
const THEMES = [
  { id:'kadence', name:'Kadence Classic', sw:['#212121','#0D7377','#14FFEC'] },
  { id:'ruby', name:'Ruby Noir', sw:['#000000','#E6526B','#FF001E'] },
  { id:'sentinel', name:'Sentinel', sw:['#0B0B0C','#3F3F46','#F5F5F5'] },
  { id:'cobalt', name:'Cobalt', sw:['#0D0F1A','#4338CA','#22D3EE'] },
  { id:'sakura', name:'Sakura', sw:['#1B1116','#D6336C','#FFB7C5'] },
  { id:'amber', name:'Amber Terminal', sw:['#141210','#7A4A12','#FFB000'] },
  { id:'sunset', name:'Sunset', sw:['#171019','#C2410C','#FB923C'] },
  { id:'mist', name:'Mist (light)', sw:['#EEF2F5','#0F766E','#115E59'] },
  { id:'volt', name:'Volt', sw:['#07090F','#2563EB','#B4FF39'] },
  { id:'neo-mint', name:'Neo Mint', sw:['#06110D','#0D9488','#2CFFC0'] },
  { id:'custom', name:'Custom Studio', sw:['#111111','#888888','#CCCCCC'] },
];
const EXCLUSIVE_RANK = 700; /* COMMANDER · unlocks all exclusive THEMES (effects gate per-rank below) */
/* ---------- exclusive glow effects · prestige layer v2 (multi-equip + rank gates) ---------- */
const FX_LIMIT = 3; /* non-owner equip limit */
const EFFECTS = [
  { id:'rainfall',  name:'Rainfall',  rank:1, desc:'matrix cells ripple + rain drifts down the screen' },
  { id:'heartbeat', name:'Heartbeat', rank:1, desc:'the strip pulses softly on perfect days' },
  { id:'spark',     name:'Spark',     rank:2, desc:'fireflies drift up the screen + sparkle burst on every check' },
  { id:'comet',     name:'Comet',     rank:2, desc:'xp floats leave a light trail' },
  { id:'foil',      name:'Foil',      rank:3, desc:'holographic border on journey cards' },
  { id:'aurora',    name:'Aurora',    rank:4, desc:'living light sweeps the top edge' },
  { id:'halo',      name:'Halo',      rank:5, desc:'twin plasma orbits + breathing aura circle your avatar' },
];
function effectRankName(e){ return (RANKS[Math.min(e.rank||0, RANKS.length-1)] || ['','GHOST'])[1]; }
function effectUnlocked(st, e){
  if(st.admin) return true;
  if(rankIdx(st.xp||0) >= (e.rank||0)) return true;
  const g = st.perms || {};
  if(g.effects === 'all') return true;
  return Array.isArray(g.effects) && g.effects.includes(e.id);
}
function equippedFx(st){
  st = st || state;
  if(!Array.isArray(st.equippedFx)) st.equippedFx = st.effect ? [st.effect] : [];
  return st.equippedFx;
}
function fxLimit(){ return state.admin ? Infinity : FX_LIMIT; }
function setEffect(id){
  const eq = equippedFx();
  if(eq.includes(id)){ state.equippedFx = eq.filter(x => x !== id); }
  else{
    if(eq.length >= fxLimit()){ pushToast(state.admin ? 'every effect is already equipped' : `equip limit · ${FX_LIMIT} effects at once (owner: unlimited)`); return; }
    state.equippedFx = eq.concat(id);
  }
  commit();
}
function applyEffect(){
  EFFECTS.forEach(e => document.body.classList.remove('fx-'+e.id));
  equippedFx().forEach(id => { if(EFFECTS.some(e => e.id === id)) document.body.classList.add('fx-'+id); });
}
function migrateState(st){
  if(!Array.isArray(st.equippedFx)) st.equippedFx = st.effect ? [st.effect] : [];
  delete st.effect;
  if(st.theme === 'forest') st.theme = 'sakura';
  return st;
}
function isFx(id){ return document.body.classList.contains('fx-'+id); }
function fxRipple(x, y){
  if(!isFx('rainfall')) return;
  const d = document.createElement('span'); d.className = 'fx-ripple';
  d.style.left = x+'px'; d.style.top = y+'px';
  document.body.appendChild(d); setTimeout(() => d.remove(), 700);
}
function fxSparks(x, y){
  if(!isFx('spark')) return;
  for(let i=0;i<12;i++){
    /* class is fx-sparkbit (NOT fx-spark) — fx-spark is the body effect class and must never style the body */
    const s = document.createElement('span'); s.className = 'fx-sparkbit';
    const a = Math.random()*Math.PI*2, dist = 16 + Math.random()*28;
    s.style.left = x+'px'; s.style.top = y+'px';
    s.style.setProperty('--dx', Math.cos(a)*dist+'px');
    s.style.setProperty('--dy', Math.sin(a)*dist+'px');
    s.style.animationDelay = (i*22)+'ms';
    document.body.appendChild(s); setTimeout(() => s.remove(), 650);
  }
}
function applyTheme(id){
  if(id==='custom') ensureCustomStyle();
  document.documentElement.dataset.theme = id;
  try{
    /* keep the mobile status bar / browser chrome in sync with the theme */
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    if(bg){
      let m = document.querySelector('meta[name="theme-color"]');
      if(!m){ m = document.createElement('meta'); m.setAttribute('name','theme-color'); document.head.appendChild(m); }
      m.setAttribute('content', bg);
    }
  }catch(e){}
}
/* ---------- custom studio · balanced 3-color themes ---------- */
const customStyle = document.createElement('style');
document.head.appendChild(customStyle);
function hexRgb(hex){
  hex = String(hex||'').replace('#','');
  if(hex.length===3) hex = hex.split('').map(c=>c+c).join('');
  const num = parseInt(hex.slice(0,6),16);
  return [(num>>16)&255,(num>>8)&255,num&255];
}
function rgbHsl(r,g,b){
  r/=255; g/=255; b/=255;
  const mx=Math.max(r,g,b), mn=Math.min(r,g,b); let h=0,s=0,l=(mx+mn)/2;
  if(mx!==mn){
    const d=mx-mn;
    s = l>.5 ? d/(2-mx-mn) : d/(mx+mn);
    h = mx===r ? (g-b)/d+(g<b?6:0) : mx===g ? (b-r)/d+2 : (r-g)/d+4;
    h *= 60;
  }
  return [h, s*100, l*100];
}
function hslHex(h,s,l){
  h=((h%360)+360)%360; s=Math.min(100,Math.max(0,s))/100; l=Math.min(100,Math.max(0,l))/100;
  const c=(1-Math.abs(2*l-1))*s, x=c*(1-Math.abs((h/60)%2-1)), m=l-c/2;
  let [r,g,b] = h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return '#'+[r,g,b].map(v=>Math.round((v+m)*255).toString(16).padStart(2,'0')).join('');
}
function lum(hex){ const[r,g,b]=hexRgb(hex); return (0.2126*r+0.7152*g+0.0722*b)/255; }
function mixHex(a,b,t){
  const A=hexRgb(a), B=hexRgb(b);
  return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');
}
const CUSTOM_DEFAULT = { bg:'#0D0F14', primary:'#4F7CFF', accent:'#00E6A8' };
function getCustom(st){
  st = st || state;
  const c = (st && st.custom) || {};
  return { bg:c.bg||CUSTOM_DEFAULT.bg, primary:c.primary||CUSTOM_DEFAULT.primary, accent:c.accent||CUSTOM_DEFAULT.accent };
}
function balancedCustom(raw){
  /* auto-balance: clamp lightness/saturation so text & surfaces stay readable.
     LIGHT backgrounds are now respected — pick white/pastel and you get a light theme. */
  let[h,s,l] = rgbHsl(...hexRgb(raw.bg));
  const wantLight = l >= 50;
  if(wantLight){ l = Math.min(97, Math.max(80, l)); s = Math.min(22, Math.max(0, s)); }
  else { l = Math.min(16, Math.max(4, l)); s = Math.min(30, Math.max(0, s)); }
  const bg = hslHex(h,s,l), dark = lum(bg) < 0.35;
  let[ph,ps,pl] = rgbHsl(...hexRgb(raw.primary));
  pl = dark ? Math.min(62, Math.max(38, pl)) : Math.min(48, Math.max(26, pl));
  ps = Math.max(35, ps);
  const primary = hslHex(ph,ps,pl);
  let[ah,as,al] = rgbHsl(...hexRgb(raw.accent));
  al = dark ? Math.min(78, Math.max(58, al)) : Math.min(46, Math.max(30, al));
  as = Math.max(45, as);
  const accent = hslHex(ah,as,al);
  return { bg, primary, accent };
}
function ensureCustomStyle(){
  const b = balancedCustom(getCustom());
  const dark = lum(b.bg) < 0.35;
  const text = dark ? '#F2F4F8' : '#171A20';
  customStyle.textContent = `[data-theme="custom"]{
    --bg:${b.bg};
    --surface:${mixHex(b.bg, dark?'#FFFFFF':'#000000', dark?0.07:0.05)};
    --border:${mixHex(b.bg, dark?'#FFFFFF':'#000000', dark?0.16:0.14)};
    --primary:${b.primary};
    --accent:${b.accent};
    --text:${text};
    --muted:${mixHex(text, b.bg, 0.45)};
    --onprimary:${lum(b.primary)>0.55?'#0B0D12':'#FFFFFF'};
    --ok:${dark?'#4ADE80':'#15803D'};
    --warn:${dark?'#FFB000':'#B45309'};
    --bad:${dark?'#FF5C5C':'#B91C1C'};
  }`;
  return b;
}
function setCustomColors(c){ state.custom = Object.assign({}, getCustom(), balancedCustom(c)); commit(); }
/* ---------- rewards ---------- */
const RANKS = [[0,'GHOST'],[100,'OPERATOR'],[300,'SPECIALIST'],[700,'COMMANDER'],[1500,'LEGEND'],[3000,'ROOT']];
function rankOf(xp){ let r = RANKS[0]; for(const t of RANKS) if(xp >= t[0]) r = t; return r; }
function nextRank(xp){ for(const t of RANKS) if(xp < t[0]) return t; return null; }
function rankIdx(xp){ let i = 0; RANKS.forEach((t,j) => { if((xp||0) >= t[0]) i = j; }); return i; }
const GLOW_PACKS = [
  { rank:0, name:'SPECTRA', cols:['rgba(20,255,236,.6)','rgba(255,0,30,.5)','rgba(242,167,181,.6)','rgba(255,176,0,.55)','rgba(134,239,172,.6)','rgba(167,139,250,.6)','rgba(56,189,248,.6)'] },
  { rank:1, name:'EMBER', cols:['rgba(255,176,0,.7)','rgba(255,94,0,.6)','rgba(255,0,30,.6)','rgba(255,214,10,.6)'] },
  { rank:2, name:'CRYO', cols:['rgba(147,224,255,.7)','rgba(56,189,248,.7)','rgba(255,255,255,.55)','rgba(2,132,199,.6)'] },
  { rank:3, name:'VOID', cols:['rgba(167,139,250,.7)','rgba(240,171,252,.7)','rgba(124,58,237,.6)','rgba(236,72,153,.6)'] },
  { rank:4, name:'AURUM', cols:['rgba(255,215,0,.75)','rgba(255,193,7,.7)','rgba(212,175,55,.65)','rgba(255,241,181,.6)'] },
];
function glowPool(st){ let pool = []; const ri = rankIdx(st.xp); GLOW_PACKS.forEach(p => { if(ri >= p.rank) pool = pool.concat(p.cols); }); return pool; }
function pushToast(t){
  let el = document.getElementById('toasts');
  if(!el){ el = document.createElement('div'); el.id = 'toasts'; document.body.appendChild(el); }
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = '> ' + t;
  el.appendChild(d); setTimeout(() => d.remove(), 3200);
}
function floatXP(txt, x, y){
  const d = document.createElement('span'); d.className = 'xpfloat'; d.textContent = txt;
  d.style.left = x + 'px'; d.style.top = y + 'px';
  document.body.appendChild(d); setTimeout(() => d.remove(), 850);
  if(isFx('comet')){ /* comet: light trail chasing the float */
    for(let i=1;i<=4;i++){
      const t = document.createElement('span'); t.className = 'fx-trail';
      t.style.left = x+'px'; t.style.top = (y + i*6)+'px';
      t.style.animationDelay = (i*60)+'ms';
      document.body.appendChild(t); setTimeout(() => t.remove(), 950);
    }
  }
}
function pushTrophy(st, kind, title){ st.trophies = st.trophies || []; st.trophies.push({ ts: Date.now(), kind, title }); if(st.trophies.length > 200) st.trophies.shift(); }
function addXP(st, n){
  const before = rankOf(st.xp||0)[1];
  st.xp = Math.max(0, (st.xp||0) + n);
  const after = rankOf(st.xp)[1];
  if(after !== before){ pushToast(`clearance upgraded · ${after}`); pushTrophy(st, 'rank', `rank ${after}`); }
}
function trophyGlyph(k){
  if(k === 'palette') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>';
  return k === 'rank' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 17l4-10 4 6 4-6 4 10"/></svg>' :
    k === 'week' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M8 13l3 3 5-6"/></svg>' :
    k === 'goal' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 21V4"/><path d="M6 4h11l-2.5 3.5L17 11H6"/></svg>' :
    ICON.flame;
}
/* ---------- stats ---------- */
const toKey = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const checksOn = (state,id,key) => !!(state.checks[id]||{})[key];
const kindOf = h => h.kind || 'task';
const cutMonthOn = (it, mk) => !!((it.monthCut||{})[mk]);
const nameOn = (it, mk) => (it.monthName||{})[mk] || it.name;
const cut = (it, k) => cutMonthOn(it, k.slice(0,7));
const dayDone = (st,h,k) => checksOn(st,h.id,k) || ((h.protected||[]).includes(k));
function isDue(h, date){
  const s = h.schedule;
  if(s.type === 'daily') return true;
  if(s.type === 'days') return (s.days||[]).includes(date.getDay());
  if(s.type === 'weekly') return true;
  return false;
}
function currentStreak(state, h){
  if(h.schedule.type === 'weekly') return weekCount(state, h);
  const d = new Date();
  if(isDue(h,d) && !cut(h,toKey(d)) && !dayDone(state,h,toKey(d))) d.setDate(d.getDate()-1);
  let n = 0, guard = 0;
  while(guard++ < 3650){
    if(isDue(h,d) && !cut(h,toKey(d))){ if(dayDone(state,h,toKey(d))) n++; else break; }
    d.setDate(d.getDate()-1);
  }
  return n;
}
function bestStreak(state, h){
  if(h.schedule.type === 'weekly') return 0;
  const m = state.checks[h.id]||{}, keys = Object.keys(m);
  if(!keys.length) return 0;
  let d = new Date(keys.sort()[0] + 'T12:00:00');
  const today = new Date(); let run = 0, best = 0, guard = 0;
  while(d <= today && guard++ < 3650){
    if(isDue(h,d) && !cut(h,toKey(d))){ if(dayDone(state,h,toKey(d))){ run++; if(run>best) best=run; } else run = 0; }
    d.setDate(d.getDate()+1);
  }
  return best;
}
function weekCount(state, h){
  const now = new Date(), start = new Date(now); start.setDate(now.getDate() - now.getDay());
  let n = 0;
  for(let i=0;i<7;i++){ const d = new Date(start); d.setDate(start.getDate()+i); if(d > now) break;
    if(checksOn(state,h.id,toKey(d))) n++; }
  return n;
}
/* ---------- streak repair · spend a freeze token or 20 xp to fill yesterday's gap ---------- */
function repairStreak(hid){
  const h = state.habits.find(x => x.id === hid); if(!h) return;
  const yest = new Date(); yest.setDate(yest.getDate()-1); const yestKey = toKey(yest);
  if(checksOn(state, h.id, yestKey)) return; /* already done */
  if((h.protected||[]).includes(yestKey)) return; /* already protected */
  if(state.freezes > 0){
    state.freezes--;
    h.protected = (h.protected||[]).concat(yestKey);
    commit(); pushToast('streak repaired · freeze used');
  }else if(state.xp >= 20){
    state.xp -= 20;
    h.protected = (h.protected||[]).concat(yestKey);
    commit(); pushToast('streak repaired · −20 xp');
  }else{
    pushToast('no freezes & insufficient xp (need 20)');
  }
}
function weekCount(state, h){
  const now = new Date(), start = new Date(now); start.setDate(now.getDate() - now.getDay());
  let n = 0;
  for(let i=0;i<7;i++){ const d = new Date(start); d.setDate(start.getDate()+i); if(d > now) break;
    if(checksOn(state,h.id,toKey(d))) n++; }
  return n;
}
function monthCompletion(state){
  const now = new Date(); let due = 0, done = 0;
  for(const h of state.habits){
    if(h.archived || h.schedule.type === 'weekly') continue;
    for(let d=1; d<=now.getDate(); d++){
      const dt = new Date(now.getFullYear(), now.getMonth(), d), k = toKey(dt);
      if(!isDue(h,dt) || cut(h,k)) continue;
      due++; if(checksOn(state,h.id,k)) done++;
    }
  }
  return due ? Math.round(100*done/due) : 0;
}
function completionByWeekday(state, weeks=12){
  const acc = [...Array(7)].map(() => ({ due:0, done:0 }));
  const today = new Date(), start = new Date(today); start.setDate(today.getDate() - weeks*7 + 1);
  for(let d = new Date(start); d <= today; d.setDate(d.getDate()+1)){
    const k = toKey(d);
    for(const h of state.habits){
      if(h.archived || h.schedule.type === 'weekly' || h.createdAt > k || cut(h,k) || !isDue(h,d)) continue;
      acc[d.getDay()].due++; if(checksOn(state,h.id,k)) acc[d.getDay()].done++;
    }
  }
  return acc.map(a => a.due ? Math.round(100*a.done/a.due) : 0);
}
function weeklyTrend(state, weeks=12){
  const out = [], today = new Date();
  for(let w = weeks-1; w >= 0; w--){
    const end = new Date(today); end.setDate(today.getDate() - w*7);
    const start = new Date(end); start.setDate(end.getDate() - 6);
    let due = 0, done = 0;
    for(let d = new Date(start); d <= end && d <= today; d.setDate(d.getDate()+1)){
      const k = toKey(d);
      for(const h of state.habits){
        if(h.archived || h.schedule.type === 'weekly' || h.createdAt > k || cut(h,k) || !isDue(h,d)) continue;
        due++; if(checksOn(state,h.id,k)) done++;
      }
    }
    out.push(due ? Math.round(100*done/due) : 0);
  }
  return out;
}
function perItemRate(state, days=30){
  const today = new Date(), start = new Date(today); start.setDate(today.getDate() - days + 1);
  return state.habits.filter(h => !h.archived).map(h => {
    let due = 0, done = 0;
    for(let d = new Date(start); d <= today; d.setDate(d.getDate()+1)){
      const k = toKey(d);
      if(h.schedule.type === 'weekly' || h.createdAt > k || cut(h,k) || !isDue(h,d)) continue;
      due++; if(checksOn(state,h.id,k)) done++;
    }
    return { name:h.name, kind:kindOf(h), rate: due ? Math.round(100*done/due) : 0, done, due };
  }).sort((a,b) => b.rate - a.rate);
}
function spark(vals){
  const w = 120, h = 32, n = Math.max(vals.length - 1, 1);
  const pts = vals.map((v,i) => `${(i*(w/n)).toFixed(1)},${(h-2-v*(h-6)/100).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="1.5"/></svg>`;
}
function mondayStart(d){ const x=new Date(d); x.setDate(x.getDate() - (x.getDay()+6)%7); x.setHours(0,0,0,0); return x; }
function periodKey(period, d){ return period==='week' ? toKey(mondayStart(d)) : `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; }
function periodStart(period, d){ return period==='week' ? mondayStart(d) : new Date(d.getFullYear(), d.getMonth(), 1); }
function goalDayValue(state, g, key){ return (g.log||{})[key] || 0; }
function goalProgress(state, g){
  const today = new Date();
  if(g.habitId){
    const h = state.habits.find(h => h.id === g.habitId);
    let n = 0;
    let start = periodStart(g.period, today); if(g.createdAt > toKey(start)) start = new Date(g.createdAt+'T12:00:00');
    for(let d = new Date(start); d <= today; d.setDate(d.getDate()+1)){
      const k = toKey(d);
      if(cut(g,k) || (h && cut(h,k))) continue;
      if(checksOn(state, g.habitId, k)) n++;
    }
    return n;
  }
  const pk = periodKey(g.period, today); let n = 0;
  for(const [k,v] of Object.entries(g.log||{})){
    if(cut(g,k)) continue;
    if(g.period === 'week'){ if(toKey(mondayStart(new Date(k+'T12:00:00'))) === pk) n += v; }
    else if(k.slice(0,7) === pk) n += v;
  }
  return n;
}
function goalLocked(state, g){
  if(!g.habitId) return false;
  const h = state.habits.find(x => x.id === g.habitId); if(!h) return false;
  const yest = new Date(); yest.setDate(yest.getDate()-1);
  let start = periodStart(g.period, new Date()); if(g.createdAt > toKey(start)) start = new Date(g.createdAt+'T12:00:00');
  for(let d = new Date(start); d <= yest; d.setDate(d.getDate()+1)){
    const k = toKey(d);
    if(cut(g,k) || cut(h,k)) continue;
    if(isDue(h,d) && !checksOn(state, g.habitId, k)) return true;
  }
  return false;
}
function goalDays(state, g){
  const today = new Date(), out = [];
  let start = periodStart(g.period, today); if(g.createdAt > toKey(start)) start = new Date(g.createdAt+'T12:00:00');
  for(let d = new Date(start); d <= today; d.setDate(d.getDate()+1)){
    const k = toKey(d);
    out.push({ done: !cut(g,k) && (g.habitId ? checksOn(state, g.habitId, k) : goalDayValue(state, g, k) > 0) });
  }
  return out;
}
function allDoneDays(state, days=84){
  const today = new Date(), out = [];
  for(let i = days-1; i >= 0; i--){
    const d = new Date(today); d.setDate(today.getDate()-i); const k = toKey(d);
    const due = state.habits.filter(h => !h.archived && h.createdAt <= k && h.schedule.type !== 'weekly' && !cut(h,k) && isDue(h,d));
    out.push({ done: due.length > 0 && due.every(h => checksOn(state, h.id, k)) });
  }
  return out;
}
function dayRatios(state, days){
  const today = new Date(), out = [];
  for(let i = days-1; i >= 0; i--){
    const d = new Date(today); d.setDate(today.getDate()-i); const k = toKey(d);
    const act = state.habits.filter(h => !h.archived && h.createdAt <= k && h.schedule.type !== 'weekly' && !cut(h,k) && isDue(h,d));
    const done = act.filter(h => checksOn(state, h.id, k)).length;
    out.push({ r: act.length ? done/act.length : 0 });
  }
  return out;
}
/* ---------- store + audits ---------- */
const makeId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()+Math.random()));
const mkHabit = (name, schedule, kind) => ({ id: makeId(), name, schedule, kind: kind || 'task', archived:false, createdAt: toKey(new Date()) });
let state = load();
(state.habits||[]).forEach(h => { if(!h.kind) h.kind = 'task'; });
(state.goals||[]).forEach(g => { if(!g.log) g.log = {}; });
state.profile = state.profile || { name:'guest', avatar:null };
state.xp = state.xp || 0; state.freezes = state.freezes || 0; state.trophies = state.trophies || []; state.admin = false; /* never trust a persisted admin flag — cloud.js loadPerms re-derives it from the server */
migrateState(state);
if(state.theme && !THEMES.some(t => t.id === state.theme)) state.theme = 'kadence';
if(!state.seeded){
  state.habits = [
    mkHabit('Morning meditation', { type:'daily' }, 'task'),
    mkHabit('Read 20 min', { type:'daily' }, 'hobby'),
    mkHabit('Strength training', { type:'weekly', target:3 }, 'task'),
  ];
  state.seeded = true; save(state);
}
function auditPerfDay(st){
  const k = toKey(new Date());
  st.perfDays = st.perfDays || {};
  if(st.perfDays[k]) return;
  const due = st.habits.filter(h => !h.archived && h.schedule.type !== 'weekly' && h.createdAt <= k && !cut(h,k) && isDue(h,new Date()));
  if(due.length && due.every(h => checksOn(st,h.id,k))){ st.perfDays[k] = true; addXP(st,25); pushToast('perfect day · +25'); }
}
function auditWeeks(st){
  st.audit = st.audit || { week: toKey(mondayStart(new Date())) };
  const cur = toKey(mondayStart(new Date()));
  while(st.audit.week < cur){
    const start = new Date(st.audit.week + 'T12:00:00');
    let due = 0, done = 0;
    for(let i=0;i<7;i++){ const d = new Date(start); d.setDate(start.getDate()+i); const k = toKey(d);
      for(const h of st.habits){ if(h.archived || h.schedule.type==='weekly' || h.createdAt>k || cut(h,k) || !isDue(h,d)) continue;
        due++; if(checksOn(st,h.id,k)) done++; } }
    if(due > 0 && done === due){ addXP(st,100); st.freezes = Math.min(3, st.freezes+1); pushToast('perfect week · +100 · freeze banked'); pushTrophy(st,'week','perfect week'); }
    const nx = new Date(start); nx.setDate(start.getDate()+7); st.audit.week = toKey(nx);
  }
}
function auditFreezes(st){
  const y = new Date(); y.setDate(y.getDate()-1); const k = toKey(y);
  for(const h of st.habits){
    if(h.archived || h.schedule.type === 'weekly' || h.createdAt > k || cut(h,k) || !isDue(h,y)) continue;
    if(checksOn(st,h.id,k)) continue;
    h.protected = h.protected || [];
    if(h.protected.includes(k)) continue;
    let hasPrev = false;
    for(let i=1;i<=7;i++){ const d = new Date(y); d.setDate(y.getDate()-i); if(checksOn(st,h.id,toKey(d))){ hasPrev = true; break; } }
    if(hasPrev && st.freezes > 0){ h.protected.push(k); st.freezes--; pushToast('freeze consumed · streak protected'); }
  }
}
/* ---------- missed-day penalty · −5 xp per due-but-unchecked beat (freeze-protected days are spared) ---------- */
const MISS_FINE = 5;
function auditMisses(st){
  st.audit = st.audit || { week: toKey(mondayStart(new Date())) };
  const y = new Date(); y.setDate(y.getDate()-1); const yk = toKey(y);
  if(!st.audit.miss) st.audit.miss = yk; /* baseline · no retroactive fines for existing saves */
  let misses = 0;
  const d = new Date(st.audit.miss + 'T12:00:00'); d.setDate(d.getDate()+1);
  while(toKey(d) <= yk){
    const k = toKey(d);
    for(const h of st.habits){
      if(h.archived || h.schedule.type === 'weekly' || h.createdAt > k || cut(h,k) || !isDue(h,d)) continue;
      if(checksOn(st,h.id,k) || (h.protected||[]).includes(k)) continue;
      misses++; addXP(st, -MISS_FINE);
    }
    st.audit.miss = k;
    d.setDate(d.getDate()+1);
  }
  if(misses) pushToast(`missed ${misses} beat${misses===1?'':'s'} · −${misses*MISS_FINE} xp`);
}
function auditGoals(st){
  for(const g of (st.goals||[])){
    const pkk = periodKey(g.period, new Date());
    g.rewarded = g.rewarded || {};
    if(goalProgress(st,g) >= g.target && !g.rewarded[pkk]){ g.rewarded[pkk] = true; addXP(st,50); pushToast('goal complete · +50'); pushTrophy(st,'goal',g.name); }
  }
}
function auditStreaks(st){
  const vals = {7:30, 30:80, 100:200, 365:500};
  for(const h of st.habits){
    if(h.archived || h.schedule.type === 'weekly') continue;
    const cs = currentStreak(st, h);
    h.marks = h.marks || [];
    for(const t of [7,30,100,365]){
      if(cs >= t && !h.marks.includes(t)){ h.marks.push(t); addXP(st, vals[t]); pushToast(`${h.name} · ${t}d streak · +${vals[t]}`); pushTrophy(st,'streak',`${h.name} · ${t}d`); }
    }
  }
}
/* early supporters who earned an exclusive theme keep the honor as a trophy */
function auditPalette(st){
  const earned = (st.xp||0) >= EXCLUSIVE_RANK || (st.perms && st.perms.exThemes !== undefined);
  if(earned && !(st.trophies||[]).some(t => t.title === 'Palette Collector')){
    pushTrophy(st, 'palette', 'Palette Collector');
    pushToast('palette collector · early-supporter honor');
  }
}
/* ---------- access audit · unequip anything the user no longer has access to
   (owner revoked a grant · rank dropped from a penalty · signed out) ---------- */
function auditFx(st){
  const eq = equippedFx(st);
  const valid = eq.filter(id => { const e = EFFECTS.find(x => x.id === id); return e && effectUnlocked(st, e); });
  if(valid.length !== eq.length){
    const lost = eq.length - valid.length;
    st.equippedFx = valid;
    pushToast(`${lost} effect${lost===1?'':'s'} revoked · access changed`);
  }
}
function runAudits(st){ auditPerfDay(st); auditWeeks(st); auditFreezes(st); auditMisses(st); auditGoals(st); auditStreaks(st); auditPalette(st); auditFx(st); }
const listeners = new Set();
const getState = () => state;
function subscribe(fn){ listeners.add(fn); return () => listeners.delete(fn); }
const commit = () => { runAudits(state); save(state); listeners.forEach(f => f(state)); };
function addHabit(name, schedule, kind){ state.habits.push(mkHabit(name, schedule, kind)); commit(); }
function toggleCheck(id, key){
  const m = state.checks[id] || (state.checks[id] = {});
  const h = state.habits.find(h => h.id === id);
  if(m[key]){ delete m[key]; if(h) addXP(state, -(kindOf(h)==='hobby'?8:10)); }
  else { m[key] = true; if(h) addXP(state, kindOf(h)==='hobby'?8:10); }
  commit();
}
function setArchived(id, archived){ const h = state.habits.find(h => h.id === id); if(h){ h.archived = archived; if(!archived) delete h.deleted; commit(); } }
function removeHabit(id){ const h = state.habits.find(h => h.id === id); if(h){ h.deleted = true; h.archived = true; h.deletedAt = toKey(new Date()); commit(); } }
function restoreHabit(id){ const h = state.habits.find(h => h.id === id); if(h){ delete h.deleted; delete h.deletedAt; h.archived = false; commit(); } }
function purgeHabit(id){ state.habits = state.habits.filter(h => h.id !== id); delete state.checks[id]; commit(); }
function renameHabit(id, name){ const h = state.habits.find(h => h.id === id); if(h){ h.name = name; commit(); } }
function findItem(type, id){ return type === 'habit' ? state.habits.find(h => h.id === id) : (state.goals||[]).find(g => g.id === id); }
function setMonthCut(type, id, mk, on){
  const it = findItem(type, id); if(!it) return;
  it.monthCut = it.monthCut || {};
  if(on) it.monthCut[mk] = true; else delete it.monthCut[mk];
  commit();
}
function setMonthName(type, id, mk, name){
  const it = findItem(type, id); if(!it) return;
  it.monthName = it.monthName || {};
  if(name) it.monthName[mk] = name; else delete it.monthName[mk];
  commit();
}
function setProfile(p){ state.profile = p; commit(); }
function setAdmin(v){ state.admin = v; if(v) console.warn('Kadence · owner clearance active — every privileged action is gated by Supabase RLS (is_owner()), so the client flag is cosmetic.'); commit(); }
function themeUnlocked(st, t){
  if(!t.ex) return true;
  if(st.admin) return true;
  if((st.xp||0) >= EXCLUSIVE_RANK) return true;
  const g = st.perms || {};
  if(g.exThemes === 'all') return true;
  return Array.isArray(g.exThemes) && g.exThemes.includes(t.id);
}
function importData(json){
  const d = JSON.parse(json);
  if(d && d.version === 1 && Array.isArray(d.habits)){
    state = d; state.seeded = true;
    (state.habits||[]).forEach(h => { if(!h.kind) h.kind = 'task'; });
    (state.goals||[]).forEach(g => { if(!g.log) g.log = {}; });
    state.profile = state.profile || { name:'guest', avatar:null };
    state.xp = state.xp || 0; state.freezes = state.freezes || 0; state.trophies = state.trophies || []; state.admin = !!state.admin;
    migrateState(state);
    commit(); return true;
  }
  return false;
}
function resetAll(){ state = fresh(); state.seeded = true; state.profile = { name:'guest', avatar:null }; state.xp = 0; state.freezes = 0; state.trophies = []; commit(); }
function setTheme(id){ state.theme = id; commit(); }
function addGoal(name, period, target, habitId){
  state.goals = state.goals || [];
  state.goals.push({ id: makeId(), name, period, target, habitId: habitId || null, log: {}, createdAt: toKey(new Date()) });
  commit();
}
function bumpGoal(id, delta){ logGoalDay(id, toKey(new Date()), delta); }
function logGoalDay(id, key, delta){
  const g = (state.goals||[]).find(g => g.id === id); if(!g || g.habitId) return;
  const v = Math.max(0, (g.log[key]||0) + delta);
  if(v === 0) delete g.log[key]; else g.log[key] = v;
  commit();
}
function editGoal(id, name, target){
  const g = (state.goals||[]).find(g => g.id === id); if(!g) return;
  g.name = name; g.target = target; commit();
}
function removeGoal(id){ state.goals = (state.goals||[]).filter(g => g.id !== id); commit(); }
/* ---------- profile ---------- */
function identicon(seed){
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const x = c.getContext('2d'); const col = jcols();
  let h = 2166136261;
  for(const ch of String(seed || 'kadence')){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  x.fillStyle = col.bg; x.fillRect(0,0,96,96);
  const cell = 96/5;
  for(let ry=0; ry<5; ry++) for(let cx=0; cx<3; cx++){
    h = (Math.imul(h,1103515245) + 12345) >>> 0;
    if((h >> 16) & 1){
      x.fillStyle = (h >> 20) & 1 ? col.accent : col.primary;
      x.fillRect(cx*cell, ry*cell, cell, cell);
      if(cx < 2) x.fillRect((4-cx)*cell, ry*cell, cell, cell);
    }
  }
  return c.toDataURL();
}
function fileToAvatar(file, cb){
  const r = new FileReader();
  r.onload = () => { const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 96;
      const x = c.getContext('2d'); const m = Math.min(img.width, img.height);
      x.drawImage(img, (img.width-m)/2, (img.height-m)/2, m, m, 0, 0, 96, 96);
      cb(c.toDataURL('image/png')); };
    img.src = r.result; };
  r.readAsDataURL(file);
}
function openProfileEditor(st){
  const ov = document.createElement('div'); ov.className = 'overlay';
  const p = st.profile || { name:'guest', avatar:null };
  let avatar = p.avatar;
  ov.innerHTML = `<div class="mpanel pmodal" style="width:min(430px,94vw)">
    <div class="hrow" style="justify-content:space-between;margin-bottom:12px">
      <span class="muted" style="font-size:10px;letter-spacing:2px;text-transform:uppercase">profile · local only</span>
      <button class="btn mini" id="pclose">close</button></div>
    <div class="prof" style="margin-bottom:12px">
      <div class="avatar" id="pav">${avatar ? `<img src="${esc(avatar)}" alt="">` : '<svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 5-5.5 8-5.5s6.5 1.5 8 5.5"/></svg>'}</div>
      <div class="pinfo" style="gap:6px;flex:1;min-width:0">
        <span class="fieldlbl">display name</span>
        <input id="pname" maxlength="24" value="${esc(p.name)}" aria-label="Display name"
          enterkeyhint="done" autocapitalize="none" autocomplete="off" spellcheck="false"
          style="background:var(--bg);border:1px solid var(--border);border-radius:8px;color:var(--text);font:inherit;padding:10px;width:100%">
        <span class="muted" style="font-size:9px">stored on this device only.</span>
      </div>
    </div>
    <div class="pgrid">
      <label class="btn">upload photo<input type="file" id="pup" accept="image/*" hidden></label>
      <button class="btn" id="pid">generate identicon</button>
      <button class="btn" id="prm">remove photo</button>
      <button class="btn primary" id="psave">save profile</button>
    </div></div>`;
  document.body.appendChild(ov);
  const prev = () => { ov.querySelector('#pav').innerHTML = avatar ? `<img src="${esc(avatar)}" alt="">` : '<span class="muted">—</span>'; };
  ov.querySelector('#pclose').onclick = () => ov.remove();
  ov.addEventListener('click', e => { if(e.target === ov) ov.remove(); });
  ov.querySelector('#pup').onchange = e => {
    const f = e.target.files[0];
    if(f && f.size > 4*1024*1024){ pushToast('image too large · max 4mb'); return; }
    if(f) fileToAvatar(f, d => { avatar = d; prev(); });
  };
  ov.querySelector('#pid').onclick = () => { avatar = identicon(ov.querySelector('#pname').value); prev(); };
  ov.querySelector('#prm').onclick = () => { avatar = null; prev(); };
  ov.querySelector('#psave').onclick = () => {
    setProfile({ name: ov.querySelector('#pname').value.trim() || 'guest', avatar });
    ov.remove(); pushToast('profile updated');
  };
}
function weekDots(st){
  const now = new Date(), mon = mondayStart(now);
  let out = '';
  for(let i=0;i<7;i++){
    const d = new Date(mon); d.setDate(mon.getDate()+i); const k = toKey(d);
    out += `<i class="wd${(st.perfDays||{})[k]?' on':''}${d>now?' fut':''}" title="${k}"></i>`;
  }
  return out;
}
function profileHtml(state){
  const p = state.profile || { name:'guest', avatar:null };
  const rk = rankOf(state.xp||0), nx = nextRank(state.xp||0);
  const pct = nx ? Math.min(100, Math.round(100 * (state.xp - rk[0]) / (nx[0] - rk[0]))) : 100;
  const fr = state.freezes || 0;
  const first = (state.habits.map(h => h.createdAt).sort()[0]) || toKey(new Date());
  const total = Object.values(state.checks).reduce((n,m) => n + Object.keys(m).length, 0);
  let best = 0; for(const h of state.habits){ const b = bestStreak(state,h); if(b > best) best = b; }
  const perf = Object.keys(state.perfDays||{}).length;
  const honors = (state.trophies||[]).slice(-3).reverse();
  return `<div class="pcard">
    <div class="prof">
      <div class="avatar">${p.avatar ? `<img src="${esc(p.avatar)}" alt="">` : '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 5-5.5 8-5.5s6.5 1.5 8 5.5"/></svg>'}</div>
      <div class="pinfo">
        <span class="pname">${esc(p.name)}${state.admin ? ' <span class="rankchip">OWNER</span>' : ''} <button class="btn mini" id="pedit">edit</button></span>
        <span class="rankchip">${rk[1]} · ${'◆'.repeat(fr)}${'◇'.repeat(Math.max(0,3-fr))}</span>
        <span class="xpbar"><span class="fill" style="width:${pct}%"></span></span>
        <span class="muted">${state.xp||0} xp · since ${first}</span>
      </div>
    </div>
    <div class="pstats">
      <div class="ps"><span class="num">${total}</span><span class="lbl">checks</span></div>
      <div class="ps"><span class="num">${best}</span><span class="lbl">best streak</span></div>
      <div class="ps"><span class="num">${perf}</span><span class="lbl">perfect days</span></div>
      <div class="ps"><span class="num">${(state.trophies||[]).length}</span><span class="lbl">trophies</span></div>
    </div>
    <div class="pweek">
      <span class="albl" style="margin:0">this week</span>
      <span class="wdots">${weekDots(state)}</span>
      <span class="muted" style="font-size:9px">${nx ? (nx[0]-state.xp)+' xp to '+nx[1] : 'max rank'}</span>
    </div>
    <div class="phons">${honors.map(t => `<span class="hon tk-${t.kind}" title="${esc(t.title)}">${trophyGlyph(t.kind)}</span>`).join('')
      || '<span class="muted" style="font-size:9px">no honors yet — your first medal is one perfect day away</span>'}</div>
  </div>`;
}
/* ---------- journey ---------- */
function jcols(){
  const css = getComputedStyle(document.documentElement), C = n => css.getPropertyValue(n).trim();
  return { bg:C('--bg'), border:C('--border'), accent:C('--accent'), primary:C('--primary'), text:C('--text'), muted:C('--muted') };
}
function frame(x, W, H, col){
  x.fillStyle = col.bg; x.fillRect(0,0,W,H);
  x.strokeStyle = col.border; x.lineWidth = 1; x.strokeRect(8.5,8.5,W-17,H-17);
  x.strokeStyle = col.accent; x.lineWidth = 2;
  [[8,8,1,1],[W-8,8,-1,1],[8,H-8,1,-1],[W-8,H-8,-1,-1]].forEach(([cx,cy,sx,sy]) => {
    x.beginPath(); x.moveTo(cx+20*sx,cy); x.lineTo(cx,cy); x.lineTo(cx,cy+20*sy); x.stroke(); });
  x.strokeRect(40,40,34,34);
  x.beginPath(); x.moveTo(48,57); x.lineTo(55,64); x.lineTo(67,50); x.stroke();
  x.fillStyle = col.text; x.font = '800 26px "JetBrains Mono", monospace'; x.fillText('Kadence', 88, 66);
  x.fillStyle = col.muted; x.font = '12px "JetBrains Mono", monospace';
  x.textAlign = 'right'; x.fillText(new Date().toLocaleDateString(), W-40, 62); x.textAlign = 'left';
}
function watermark(x, W, H, col, tag){
  x.fillStyle = col.muted; x.font = '12px "JetBrains Mono", monospace';
  x.fillText('made with Kadence — build your rhythm', 40, H-28);
  x.textAlign = 'right'; x.fillStyle = col.accent; x.fillText(tag || 'local-first · no account', W-40, H-28); x.textAlign = 'left';
}
function tick(x, cx, cy, s, col){
  x.strokeStyle = col.text; x.lineWidth = Math.max(1.5, s*0.14); x.lineCap = 'round';
  x.beginPath(); x.moveTo(cx+s*0.22, cy+s*0.52); x.lineTo(cx+s*0.42, cy+s*0.72); x.lineTo(cx+s*0.78, cy+s*0.28); x.stroke();
}
function rankTag(state){ return `${rankOf(state.xp||0)[1]} · local-first`; }
function drawSingle(state, col, o){
  const W = 1000, H = 520, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'); frame(x, W, H, col);
  x.fillStyle = col.text; x.font = '800 38px "JetBrains Mono", monospace'; x.fillText(String(o.title||'').slice(0,24), 40, 165);
  x.fillStyle = col.accent; x.font = '16px "JetBrains Mono", monospace'; x.fillText(o.subtitle||'', 40, 196);
  if(o.days && o.days.length){
    const s = 14, g = 5, cN = Math.floor((W-80)/(s+g));
    o.days.forEach((d,i) => {
      const cx = 40 + (i%cN)*(s+g), cy = 235 + Math.floor(i/cN)*(s+g);
      if(d.done){ x.fillStyle = col.primary; x.fillRect(cx,cy,s,s); x.strokeStyle = col.accent; x.strokeRect(cx+.5,cy+.5,s,s); tick(x,cx,cy,s,col); }
      else { x.strokeStyle = col.border; x.strokeRect(cx+.5,cy+.5,s,s); }
    });
  } else { x.fillStyle = col.primary; x.fillRect(40,240,W-80,16); }
  watermark(x, W, H, col, rankTag(state)); return cv;
}
function drawMerged(state, col){
  const W = 1000;
  const tasks = state.habits.filter(h=>!h.archived && kindOf(h)==='task').map(h=>({name:h.name,val:`streak ${currentStreak(state,h)}`}));
  const hobbies = state.habits.filter(h=>!h.archived && kindOf(h)==='hobby').map(h=>({name:h.name,val:`streak ${currentStreak(state,h)}`}));
  const goals = (state.goals||[]).map(g=>({name:g.name,val:`${goalProgress(state,g)}/${g.target} ${g.period}`}));
  const days = dayRatios(state, 120);
  const s = 14, g = 5, cN = Math.floor((W-80)/(s+g));
  const heatRows = Math.ceil(days.length / cN);
  const secH = n => 26 + (n ? Math.min(n,4) : 1)*22 + (n > 4 ? 22 : 0) + 18;
  const H = 225 + secH(tasks.length) + secH(hobbies.length) + secH(goals.length) + 8 + 20 + heatRows*(s+g) + 24 + 46;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'); frame(x, W, H, col);
  x.fillStyle = col.text; x.font = '800 34px "JetBrains Mono", monospace'; x.fillText('Full Journey', 40, 150);
  x.fillStyle = col.accent; x.font = '14px "JetBrains Mono", monospace';
  x.fillText('tasks · hobbies · goals — combined export', 40, 178);
  let y = 225;
  const section = (label, items) => {
    x.fillStyle = col.accent; x.font = '700 14px "JetBrains Mono", monospace'; x.fillText(label, 40, y); y += 26;
    x.font = '13px "JetBrains Mono", monospace';
    if(!items.length){ x.fillStyle = col.muted; x.fillText('— none yet —', 40, y); y += 22; }
    items.slice(0,4).forEach(it => {
      x.fillStyle = col.text; x.fillText(it.name.slice(0,34), 40, y);
      x.fillStyle = col.muted; x.textAlign = 'right'; x.fillText(it.val, W-40, y); x.textAlign = 'left';
      y += 22;
    });
    if(items.length > 4){ x.fillStyle = col.muted; x.fillText(`+${items.length-4} more…`, 40, y); y += 22; }
    y += 18;
  };
  section('TASKS', tasks); section('HOBBIES', hobbies); section('GOALS', goals);
  y += 8;
  x.fillStyle = col.accent; x.font = '700 14px "JetBrains Mono", monospace'; x.fillText('DAILY HEATMAP · 120d', 40, y); y += 20;
  days.forEach((d,i) => {
    const cx = 40 + (i%cN)*(s+g), cy = y + Math.floor(i/cN)*(s+g);
    if(d.r >= 1){ x.fillStyle = col.primary; x.fillRect(cx,cy,s,s); x.strokeStyle = col.accent; x.lineWidth = 1; x.strokeRect(cx+.5,cy+.5,s,s); tick(x,cx,cy,s,col); }
    else if(d.r > 0){ x.globalAlpha = .55; x.fillStyle = col.primary; x.fillRect(cx,cy,s,s); x.globalAlpha = 1; x.strokeStyle = col.border; x.lineWidth = 1; x.strokeRect(cx+.5,cy+.5,s,s); }
    else { x.strokeStyle = col.border; x.lineWidth = 1; x.strokeRect(cx+.5,cy+.5,s,s); }
  });
  y += heatRows*(s+g) + 24;
  x.font = '11px "JetBrains Mono", monospace';
  x.strokeStyle = col.border; x.strokeRect(40.5, y-11, 12, 12);
  x.fillStyle = col.muted; x.fillText('missed', 60, y);
  x.globalAlpha = .55; x.fillStyle = col.primary; x.fillRect(150, y-11, 12, 12); x.globalAlpha = 1;
  x.fillStyle = col.muted; x.fillText('partial', 170, y);
  x.fillStyle = col.primary; x.fillRect(260, y-11, 12, 12); tick(x, 260, y-11, 12, col);
  x.fillStyle = col.muted; x.fillText('perfect', 280, y);
  watermark(x, W, H, col, rankTag(state));
  return cv;
}
function openMergedJourney(state){ openJourney(state, { merged:true }); }
function openJourney(state, o = {}){
  const col = jcols();
  let merged = !!o.merged;
  const ov = document.createElement('div'); ov.className = 'overlay';
  ov.innerHTML = `<div class="mpanel">
    <div class="hrow" style="justify-content:space-between;margin-bottom:10px">
      <span class="muted" style="font-size:10px;letter-spacing:2px;text-transform:uppercase">journey card</span>
      <button class="btn mini" id="jclose">close</button></div>
    <div id="jc"></div>
    <div class="hrow" style="margin-top:12px">
      <button class="btn primary" id="jdl">download png</button>
      <button class="btn" id="jcopy">copy image</button>
      <button class="btn" id="jtext">copy text</button>
      <button class="btn accentb" id="jmerge">merge all sections</button>
    </div></div>`;
  const slot = ov.querySelector('#jc');
  const current = () => merged ? drawMerged(state, col) : drawSingle(state, col, o);
  const show = () => {
    slot.innerHTML = '';
    try{ slot.appendChild(current()); }
    catch(err){ slot.innerHTML = `<p class="muted">card error: ${esc(err.message)}</p>`; console.error(err); }
  };
  show();
  document.body.appendChild(ov);
  ov.querySelector('#jclose').onclick = () => ov.remove();
  ov.addEventListener('click', e => { if(e.target === ov) ov.remove(); });
  ov.querySelector('#jmerge').onclick = e => { merged = !merged;
    e.target.textContent = merged ? 'single view' : 'merge all sections'; show(); };
  ov.querySelector('#jdl').onclick = () => current().toBlob(b => {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: merged ? 'kadence-full-journey.png' : 'kadence-journey.png' });
    a.click(); URL.revokeObjectURL(a.href); });
  ov.querySelector('#jcopy').onclick = async () => {
    try{ const b = await new Promise(r => current().toBlob(r));
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); alert('Image copied.'); }
    catch{ alert('Image copy not supported here — use download.'); } };
  ov.querySelector('#jtext').onclick = async () => {
    const t = merged ? `Kadence · ${rankTag(state)} · full journey`
                     : `Kadence · ${o.title||''} · ${o.subtitle||''} · build your rhythm`;
    try{ await navigator.clipboard.writeText(t); alert('Text copied.'); }catch{ alert('Copy not supported.'); } };
}
/* ---------- PWA · service worker + install prompt (https/localhost only — skipped on file://) ---------- */
(function(){
  try{
    if(!/^https?:$/.test(location.protocol)) return;
    if('serviceWorker' in navigator){
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').then(reg => {
          /* auto-refresh when a new version has been installed — installed apps never run stale code */
          reg.addEventListener('updatefound', () => {
            const nw = reg.installing; if(!nw) return;
            nw.addEventListener('statechange', () => {
              if(nw.state === 'installed' && navigator.serviceWorker.controller){
                pushToast('update ready · refreshing');
                setTimeout(() => location.reload(), 900);
              }
            });
          });
        }).catch(() => {});
      });
    }
    let deferred = null;
    const btn = document.getElementById('installBtn');
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault(); deferred = e;
      if(btn) btn.hidden = false;
    });
    if(btn) btn.onclick = async () => {
      if(!deferred) return;
      deferred.prompt();
      try{ const res = await deferred.userChoice; if(res && res.outcome === 'accepted') pushToast('kadence installed'); }catch(e){}
      deferred = null; btn.hidden = true;
    };
    window.addEventListener('appinstalled', () => { if(btn) btn.hidden = true; });
  }catch(e){}
})();
/* ---------- view: today · tasks + hobbies in one list ---------- */
const CHECK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l5 5L20 7"/></svg>';
const PEN = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';
let tAddOpen = false, lastToggled = null;
function renderToday(el, state){
  const key = toKey(new Date());
  const due = state.habits.filter(h => !h.archived && isDue(h, new Date()))
    .sort((a,b) => (kindOf(a)==='task'?0:1)-(kindOf(b)==='task'?0:1) || a.name.localeCompare(b.name));
  const allDone = due.length > 0 && due.every(h => checksOn(state, h.id, key));
  const doneN = due.filter(h => checksOn(state, h.id, key)).length;
  const yest = new Date(); yest.setDate(yest.getDate()-1); const yestKey = toKey(yest);
  el.innerHTML = `
  ${allDone ? '<button class="banner" id="jall">all clear — save your journey card</button>' : ''}
  <span class="listmeta muted">${doneN}/${due.length} done today</span>
  <section class="list">${due.map(h => {
    const done = checksOn(state, h.id, key);
    const hob = kindOf(h) === 'hobby';
    const wasMissed = !done && !checksOn(state, h.id, yestKey) && !((h.protected||[]).includes(yestKey));
    const meta = h.schedule.type === 'weekly'
      ? `<span class="meta2">${weekCount(state,h)}/${h.schedule.target}× wk</span>`
      : `<span class="meta2 streak">${ICON.flame}${currentStreak(state,h)}</span>`;
    return `<div class="rowline"><button type="button" class="row${done?' done':''}${done && rankIdx(state.xp)>=2?' aura':''}${done && rankIdx(state.xp)>=5?' chroma':''}" data-id="${h.id}" aria-pressed="${done}">
      <span class="box">${CHECK}</span><i class="k ${hob?'h':'t'}" title="${hob?'hobby':'task'}">${hob?'H':'T'}</i><span class="name">${esc(h.name)}</span>${meta}</button>
      <span class="rowacts">
        <button type="button" class="ricon" data-hedit="${h.id}" aria-label="edit ${esc(h.name)}" title="edit">${PEN}</button>
        <button type="button" class="ricon rdanger" data-hdel="${h.id}" aria-label="delete ${esc(h.name)}" title="delete">×</button>
        ${wasMissed ? `<button type="button" class="ricon rrepair" data-hrepair="${h.id}" aria-label="repair streak" title="repair streak (costs 1 freeze or 20 xp)">⟳</button>` : ''}
      </span></div>`;
  }).join('') || '<p class="muted empty">Nothing due today — add a beat below.</p>'}</section>
  <div id="addwrap"></div>`;
  el.querySelectorAll('.row.done .box').forEach(b =>
    b.style.setProperty('--glow', glowPool(state)[Math.floor(Math.random()*glowPool(state).length)]));
  if(lastToggled){
    const b = el.querySelector(`.row[data-id="${lastToggled}"].done .box`);
    if(b) b.classList.add('beep');
    lastToggled = null;
  }
  el.querySelector('.list').addEventListener('click', e => {
    const eb = e.target.closest('[data-hedit]');
    if(eb){ openHabitEditor(eb.dataset.hedit); return; }
    const db = e.target.closest('[data-hdel]');
    if(db){ const h = state.habits.find(x => x.id === db.dataset.hdel);
      if(h && confirm(`Delete “${h.name}”? History stays in the recycle bin.`)) removeHabit(h.id); return; }
    const rb = e.target.closest('[data-hrepair]');
    if(rb){ const h = state.habits.find(x => x.id === rb.dataset.hrepair); if(h) repairStreak(h.id); return; }
    const r = e.target.closest('.row'); if(!r) return;
    const wasDone = checksOn(state, r.dataset.id, key);
    lastToggled = r.dataset.id;
    toggleCheck(r.dataset.id, key);
    if(!wasDone){
      const h = state.habits.find(h => h.id === r.dataset.id);
      const rect = r.querySelector('.box').getBoundingClientRect();
      floatXP('+' + (kindOf(h) === 'hobby' ? 8 : 10), rect.right + 6, rect.top - 4);
      fxSparks(rect.left + rect.width/2, rect.top + rect.height/2);
    }
  });
  if(allDone){
    const jb = el.querySelector('#jall');
    if(jb) jb.onclick = () => openJourney(state, { title:'Perfect Day',
      subtitle:`${due.length}/${due.length} cleared · ${new Date().toLocaleDateString()}`, days: allDoneDays(state) });
  }
  const wrap = el.querySelector('#addwrap');
  /* ----- inline quick-add (always visible at bottom) ----- */
  if(!tAddOpen){
    const todayStr = new Date().toLocaleDateString(undefined, {weekday:'short', month:'short', day:'numeric'});
    wrap.innerHTML = `<form class="add inline" id="addform">
      <input id="hname" class="growname" maxlength="60" required placeholder="new beat… task or hobby" aria-label="Name" enterkeyhint="done" autocapitalize="none" autocomplete="off" spellcheck="false">
      <select id="hkind" aria-label="Type" title="task or hobby"><option value="task">task</option><option value="hobby">hobby</option></select>
      <select id="htype" aria-label="Schedule"><option value="daily">every day</option><option value="days">specific days</option><option value="weekly">weekly quota</option></select>
      <span id="hopts" class="opts"></span>
      <button class="btn primary" type="submit">add</button>
      <button class="btn" type="button" id="addcancel">×</button>
    </form>`;
    wireTodayForm(wrap, el, state);
  } else wireTodayForm(wrap, el, state);
}
function wireTodayForm(wrap, el, state){
  wrap.innerHTML = `<form class="add" id="addform">
    <input id="hname" class="growname" maxlength="60" required placeholder="new beat… task or hobby" aria-label="Name" enterkeyhint="done" autocapitalize="none" autocomplete="off" spellcheck="false">
    <select id="hkind" aria-label="Type" title="task or hobby"><option value="task">task</option><option value="hobby">hobby</option></select>
    <select id="htype" aria-label="Schedule"><option value="daily">every day</option><option value="days">specific days</option><option value="weekly">weekly quota</option></select>
    <span id="hopts" class="opts"></span>
    <button class="btn primary" type="submit">add</button>
    <button class="btn" type="button" id="addcancel">×</button>
  </form>`;
  const form = wrap.querySelector('#addform'), type = wrap.querySelector('#htype'), opts = wrap.querySelector('#hopts');
  const days = new Set([1,2,3,4,5]);
  const drawOpts = () => {
    if(type.value === 'days')
      opts.innerHTML = ['S','M','T','W','T','F','S'].map((l,i) =>
        `<button type="button" class="chip${days.has(i)?' on':''}" data-d="${i}">${l}</button>`).join('');
    else if(type.value === 'weekly')
      opts.innerHTML = `<label class="tgt">target <input id="htarget" type="number" min="1" max="7" value="3" inputmode="numeric"> ×/wk</label>`;
    else opts.innerHTML = '';
  };
  drawOpts();
  type.addEventListener('change', drawOpts);
  opts.addEventListener('click', e => {
    const c = e.target.closest('.chip'); if(!c) return;
    const d = +c.dataset.d; days.has(d) ? days.delete(d) : days.add(d); c.classList.toggle('on');
  });
  wrap.querySelector('#addcancel').onclick = () => { tAddOpen = false; renderToday(el, state); };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = wrap.querySelector('#hname').value.trim(); if(!name) return;
    const schedule = { type: type.value };
    if(type.value === 'days'){ if(!days.size){ alert('Pick at least one day.'); return; } schedule.days = [...days]; }
    if(type.value === 'weekly') schedule.target = Math.min(7, Math.max(1, +(wrap.querySelector('#htarget').value) || 3));
    addHabit(name, schedule, wrap.querySelector('#hkind').value);
    tAddOpen = false;
  });
}
/* ---------- habit editor · opened from dashboard rows ---------- */
function openHabitEditor(id){
  const h = state.habits.find(x => x.id === id); if(!h) return;
  const ov = document.createElement('div'); ov.className = 'overlay';
  const days = new Set(h.schedule.days || []);
  ov.innerHTML = `<div class="mpanel hedit">
    <div class="hrow" style="justify-content:space-between;margin-bottom:14px">
      <span class="muted" style="font-size:10px;letter-spacing:2px;text-transform:uppercase">edit item</span>
      <button class="btn mini" id="hex">×</button></div>
    <label class="fld"><span>name</span><input id="hen" maxlength="60" value="${esc(h.name)}" enterkeyhint="done" autocapitalize="none" autocomplete="off" spellcheck="false"></label>
    <div class="hrow2">
      <label class="fld"><span>type</span><select id="hek"><option value="task"${kindOf(h)==='task'?' selected':''}>task</option><option value="hobby"${kindOf(h)==='hobby'?' selected':''}>hobby</option></select></label>
      <label class="fld"><span>schedule</span><select id="het">
        <option value="daily"${h.schedule.type==='daily'?' selected':''}>every day</option>
        <option value="days"${h.schedule.type==='days'?' selected':''}>specific days</option>
        <option value="weekly"${h.schedule.type==='weekly'?' selected':''}>weekly quota</option></select></label>
    </div>
    <div id="heo" class="opts" style="margin-top:10px"></div>
    <div class="hrow" style="margin-top:16px;justify-content:flex-end">
      <button class="btn" id="hecancel">cancel</button>
      <button class="btn primary" id="hesave">save changes</button></div>
    <p class="muted" style="font-size:9px;margin:10px 0 0">past months keep their history — changes apply going forward.</p>
  </div>`;
  document.body.appendChild(ov);
  const typeSel = ov.querySelector('#het'), opts = ov.querySelector('#heo');
  const drawOpts = () => {
    if(typeSel.value === 'days')
      opts.innerHTML = ['S','M','T','W','T','F','S'].map((l,i) =>
        `<button type="button" class="chip${days.has(i)?' on':''}" data-d="${i}">${l}</button>`).join('');
    else if(typeSel.value === 'weekly')
      opts.innerHTML = `<label class="tgt">target <input id="hetg" type="number" min="1" max="7" value="${h.schedule.target||3}" inputmode="numeric"> ×/wk</label>`;
    else opts.innerHTML = '';
  };
  drawOpts();
  typeSel.addEventListener('change', drawOpts);
  opts.addEventListener('click', e => {
    const c = e.target.closest('.chip'); if(!c) return;
    const d = +c.dataset.d; days.has(d) ? days.delete(d) : days.add(d); c.classList.toggle('on');
  });
  const close = () => ov.remove();
  ov.querySelector('#hex').onclick = close;
  ov.querySelector('#hecancel').onclick = close;
  ov.addEventListener('click', e => { if(e.target === ov) close(); });
  ov.querySelector('#hesave').onclick = () => {
    const name = ov.querySelector('#hen').value.trim();
    if(!name){ pushToast('name required'); return; }
    const t = typeSel.value, sched = { type:t };
    if(t === 'days'){ if(!days.size){ pushToast('pick at least one day'); return; } sched.days = [...days]; }
    if(t === 'weekly'){ const tg = ov.querySelector('#hetg'); sched.target = Math.min(7, Math.max(1, +(tg ? tg.value : h.schedule.target) || 3)); }
    h.name = name; h.kind = ov.querySelector('#hek').value; h.schedule = sched;
    commit(); close(); pushToast('item updated');
  };
  ov.querySelector('#hen').focus();
}
/* ---------- view: matrix ---------- */
const WD = ['Su','Mo','Tu','We','Th','Fr','Sa'];
let mExtra = 0;
let mMode = localStorage.getItem('kadence.mgrid') === '2x3' ? '2x3' : '3x3';
let showNames = localStorage.getItem('kadence.mnames') !== '0';
let mDashMin = localStorage.getItem('kadence.mmin') === '1'; /* dashboard single-month minimized */
const namesMap = new Map(), bigSet = new Set();
const minSet = new Set(); /* minimized months in the grid view */
let mLast = null;
let mLastView = null, mCentered = false;
function canEditKey(key){
  const y = new Date(); y.setDate(y.getDate()-1);
  return state.admin || (state.perms||{}).pastEdit || key >= toKey(y);
}
/* completion % for one month card (active items, up to today for current month) */
function monthStat(st, rows, view){
  const now = new Date();
  const days = new Date(view.getFullYear(), view.getMonth()+1, 0).getDate();
  const lastD = (view.getFullYear()===now.getFullYear() && view.getMonth()===now.getMonth()) ? now.getDate() : days;
  const mk = `${view.getFullYear()}-${String(view.getMonth()+1).padStart(2,'0')}`;
  let due = 0, done = 0;
  for(const r of rows){
    if(cutMonthOn(r.ref, mk)) continue;
    if(r.type === 'habit'){
      if(r.ref.schedule.type === 'weekly') continue;
      if(r.ref.archived && !r.ref.deleted) continue;
      for(let d=1; d<=lastD; d++){
        const dt = new Date(view.getFullYear(), view.getMonth(), d), k = toKey(dt);
        if(!isDue(r.ref, dt)) continue;
        due++; if(checksOn(st, r.ref.id, k)) done++;
      }
    } else {
      const g = r.ref;
      for(let d=1; d<=lastD; d++){
        const k = toKey(new Date(view.getFullYear(), view.getMonth(), d));
        if(k < g.createdAt) continue;
        due++; if(g.habitId ? checksOn(st, g.habitId, k) : goalDayValue(st, g, k) > 0) done++;
      }
    }
  }
  return due ? Math.round(100*done/due) : null;
}
function renderMatrix(el, state, months = 9, layout = 'grid'){
  mLast = { months, layout };
  const today = new Date();
  const rows = [
    ...state.habits.map(h => ({ type:'habit', ref:h, del:!!h.deleted, arch:!!h.archived && !h.deleted })),
    ...(state.goals || []).map(g => ({ type:'goal', ref:g })),
  ];
  if(layout === 'single'){
    const stat = monthStat(state, rows, new Date(today.getFullYear(), today.getMonth(), 1));
    el.innerHTML = `
    <div class="mhead"><span class="mhtitle"><h2>this month</h2>${stat!=null?`<span class="mpct">${stat}%</span>`:''}</span>
      <span class="hrow">
        <button class="btn mini" id="mmin">${mDashMin ? 'expand' : 'minimize'}</button>
        <button class="btn mini" id="mnames">${showNames ? 'hide names' : 'show names'}</button>
      </span></div>
    <div class="matrix msmall${mDashMin?' mind':''}${showNames ? '' : ' noname'}">${monthBlock(new Date(today.getFullYear(), today.getMonth(), 1), rows, state, today, false, true, false)}</div>`;
    el.querySelector('#mnames').onclick = () => { showNames = !showNames; localStorage.setItem('kadence.mnames', showNames?'1':'0'); renderMatrix(el, getState(), months, layout); };
    el.querySelector('#mmin').onclick = () => { mDashMin = !mDashMin; localStorage.setItem('kadence.mmin', mDashMin?'1':'0'); renderMatrix(el, getState(), months, layout); };
    wireCells(el.querySelector('.matrix'));
    /* on first paint of this view entry, bring today's column into view */
    if(mLastView !== current){ mCentered = false; mLastView = current; }
    if(!mCentered){
      mCentered = true;
      requestAnimationFrame(() => {
        const mx = el.querySelector('.matrix'), tc = mx && mx.querySelector('.cell.today');
        if(tc && mx.scrollWidth > mx.clientWidth + 4){
          const mr = mx.getBoundingClientRect(), tr = tc.getBoundingClientRect();
          mx.scrollLeft += (tr.left + tr.width/2) - (mr.left + mx.clientWidth/2);
        }
      });
    }
    return;
  }
  const count = (mMode === '2x3' ? 6 : 9) + mExtra;
  let cards = '';
  for(let mi = count-1; mi >= 0; mi--){
    const v = new Date(today.getFullYear(), today.getMonth()-mi, 1);
    const mk = `${v.getFullYear()}-${String(v.getMonth()+1).padStart(2,'0')}`;
    const big = bigSet.has(mk);
    const names = namesMap.has(mk) ? namesMap.get(mk) : big;
    const min = minSet.has(mk);
    const stat = monthStat(state, rows, v);
    cards += `<div class="mcard${big?' big':''}${names?' names':''}${min?' min':''}" data-mk="${mk}">
      <div class="mlabel"><span class="ml-l"><span>${v.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</span>${stat!=null?`<span class="mpct">${stat}%</span>`:''}</span>
        <span class="ctools">
          <button class="btn mini" data-ct="min" data-mk="${mk}">${min?'show':'minimize'}</button>
          <button class="btn mini" data-ct="names" data-mk="${mk}">${names?'hide names':'names'}</button>
          <button class="btn mini" data-ct="big" data-mk="${mk}">${big?'shrink':'expand'}</button>
        </span></div>
      ${monthBlock(v, rows, state, today, true, names, big)}</div>`;
  }
  el.innerHTML = `
  <div class="mhead"><h2>last ${count} months</h2>
    <span class="hrow">
      <button class="btn mini" id="mmode">${mMode === '3x3' ? '3×3' : '2×3'}</button>
      <button class="btn mini" id="molder">+ older</button>
      <button class="btn mini" id="mnow">now</button>
    </span></div>
  <div class="mgrid${mMode === '2x3' ? ' cols2' : ''}">${cards}</div>`;
  el.querySelector('#mmode').onclick = () => { mMode = mMode === '3x3' ? '2x3' : '3x3'; localStorage.setItem('kadence.mgrid', mMode); renderMatrix(el, getState(), months, layout); };
  el.querySelector('#molder').onclick = () => { mExtra += mMode === '2x3' ? 6 : 9; renderMatrix(el, getState(), months, layout); };
  el.querySelector('#mnow').onclick = () => { mExtra = 0; renderMatrix(el, getState(), months, layout); };
  el.querySelector('.mgrid').addEventListener('click', e => {
    const ct = e.target.closest('[data-ct]');
    if(ct){ const mk = ct.dataset.mk;
      if(ct.dataset.ct === 'min'){
        minSet.has(mk) ? minSet.delete(mk) : minSet.add(mk);
      } else if(ct.dataset.ct === 'names'){
        const big = bigSet.has(mk);
        const cur = namesMap.has(mk) ? namesMap.get(mk) : big;
        namesMap.set(mk, !cur);
      } else { bigSet.has(mk) ? bigSet.delete(mk) : bigSet.add(mk); }
      renderMatrix(el, getState(), months, layout); return; }
    const rc = e.target.closest('[data-rc]');
    if(rc){ const [type,id] = rc.dataset.rc.split(':'); setMonthCut(type, id, rc.dataset.mk, false); renderMatrix(el, getState(), months, layout); return; }
    const mb = e.target.closest('.rmenu');
    if(mb){ openMenu(mb, el); return; }
    const c = e.target.closest('.cell'); if(!c || c.disabled) return;
    const cr = c.getBoundingClientRect();
    fxRipple(cr.left + cr.width/2, cr.top + cr.height/2);
    if(c.dataset.goal) logGoalDay(c.dataset.goal, c.dataset.key, c.dataset.on === '1' ? -1 : 1);
    else if(c.dataset.id) toggleCheck(c.dataset.id, c.dataset.key);
  });
}
function wireCells(container){
  container.addEventListener('click', e => {
    const c = e.target.closest('.cell'); if(!c || c.disabled) return;
    const r = c.getBoundingClientRect();
    fxRipple(r.left + r.width/2, r.top + r.height/2);
    if(c.dataset.goal) logGoalDay(c.dataset.goal, c.dataset.key, c.dataset.on === '1' ? -1 : 1);
    else if(c.dataset.id) toggleCheck(c.dataset.id, c.dataset.key);
  });
}
function openMenu(btn, el){
  const old = document.getElementById('rpop'); if(old) old.remove();
  const { type, id, mk, mname } = btn.dataset;
  const st = getState();
  const item = type === 'habit' ? st.habits.find(h => h.id === id) : (st.goals||[]).find(g => g.id === id);
  const pop = document.createElement('div'); pop.className = 'rpop'; pop.id = 'rpop';
  const B = (act, label, dis='') => `<button data-act="${act}" ${dis}>${label}</button>`;
  const cutNow = cutMonthOn(item, mk);
  let html = B('rmonth', `rename · ${mname} only`) + B('cut', cutNow ? `restore ${mname}` : `remove from ${mname} only`);
  if(type === 'habit'){
    html += B('rename', 'rename · all months') + B('arch', item.archived && !item.deleted ? 'restore' : 'archive') + B('del', 'delete (keep history)');
  } else {
    const locked = goalLocked(st, item);
    html += B('edit', 'rename / target · all', locked ? 'disabled title="locked — missed day"' : '') + B('del', 'delete goal');
  }
  pop.innerHTML = html;
  document.body.appendChild(pop);
  if(window.matchMedia('(max-width:760px)').matches){
    pop.classList.add('sheet'); /* bottom sheet on phones */
  } else {
    const r = btn.getBoundingClientRect();
    pop.style.top = Math.min(r.bottom + 4, innerHeight - 230) + 'px';
    pop.style.left = Math.min(r.left, innerWidth - 200) + 'px';
  }
  pop.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if(!b) return;
    const act = b.dataset.act;
    if(act === 'cut') setMonthCut(type, id, mk, !cutNow);
    if(act === 'rmonth'){ const n = prompt(`Rename for ${mname} only:`, nameOn(item, mk)); if(n !== null) setMonthName(type, id, mk, n.trim()); }
    if(act === 'rename'){ const n = prompt('Rename (all months):', item.name); if(n && n.trim()) renameHabit(id, n.trim()); }
    if(act === 'arch') setArchived(id, !(item.archived && !item.deleted));
    if(act === 'del'){
      if(type === 'habit' && confirm('Delete habit? Past months stay visible.')) removeHabit(id);
      if(type === 'goal' && confirm('Delete this goal?')) removeGoal(id);
    }
    if(act === 'edit'){ const n = prompt('Rename goal:', item.name); if(n === null) return;
      const t = parseInt(prompt('New target:', item.target), 10); if(!t) return; editGoal(id, n.trim() || item.name, t); }
    pop.remove();
    renderMatrix(el, getState(), mLast.months, mLast.layout);
  });
  setTimeout(() => document.addEventListener('pointerdown', function oc(e){
    if(!pop.contains(e.target)){ pop.remove(); document.removeEventListener('pointerdown', oc); }
  }), 0);
}
function monthBlock(view, rows, state, today, withMenu, names, big){
  const days = new Date(view.getFullYear(), view.getMonth()+1, 0).getDate();
  const mk = `${view.getFullYear()}-${String(view.getMonth()+1).padStart(2,'0')}`;
  const mname = view.toLocaleDateString(undefined,{month:'short'}).toLowerCase();
  const isToday = d => view.getFullYear()===today.getFullYear() && view.getMonth()===today.getMonth() && d===today.getDate();
  const head = `<div class="mrow" style="--days:${days}"><span class="mname"></span>${Array.from({length:days},(_,i) => {
    const wd = WD[new Date(view.getFullYear(), view.getMonth(), i+1).getDay()];
    return `<span class="dcol${isToday(i+1)?' today':''}"><i>${wd}</i><b>${i+1}</b></span>`; }).join('')}</div>`;
  const visible = rows.filter(r => !cutMonthOn(r.ref, mk));
  const ghosts = rows.filter(r => cutMonthOn(r.ref, mk));
  const body = visible.map(r => `<div class="mrow${r.del?' del':''}${r.arch?' arch':''}" style="--days:${days}"><span class="mname">${
    withMenu ? `<button class="rmenu" data-type="${r.type}" data-id="${r.ref.id}" data-mk="${mk}" data-mname="${mname}" aria-label="manage">⋯</button>` : ''
  }${tagOf(r)}<span class="mtxt">${esc(nameOn(r.ref, mk))}</span></span>${
    Array.from({length:days},(_,i) => cellOf(r, new Date(view.getFullYear(), view.getMonth(), i+1), state, today, isToday(i+1), nameOn(r.ref, mk))).join('')}</div>`).join('')
    || '<p class="muted">Nothing here.</p>';
  const ghostHtml = ghosts.map(r => `<div class="ghostrow"><button class="btn mini" data-rc="${r.type}:${r.ref.id}" data-mk="${mk}">restore</button>
    <span>${esc(r.ref.name)} · hidden this month</span></div>`).join('');
  return head + body + ghostHtml;
}
function tagOf(r){
  if(r.type === 'goal') return '<i class="k g">G</i>';
  return kindOf(r.ref) === 'hobby' ? '<i class="k h">H</i>' : '<i class="k t">T</i>';
}
function cellOf(r, date, state, today, isToday, name){
  const key = toKey(date), future = date > today;
  let cls = 'cell', attrs = '';
  if(r.type === 'habit'){
    const due = isDue(r.ref, date), done = checksOn(state, r.ref.id, key);
    const prot = (r.ref.protected||[]).includes(key);
    cls += done ? ' done' : prot ? ' froz' : due ? ' due' : ' off';
    attrs = `data-id="${r.ref.id}"`;
  } else {
    const g = r.ref;
    const done = g.habitId ? checksOn(state, g.habitId, key) : goalDayValue(state, g, key) > 0;
    const inWin = key >= g.createdAt && !future;
    cls += done ? ' done' : (g.habitId ? ' due' : (inWin ? ' due' : ' off'));
    attrs = g.habitId ? `data-id="${g.habitId}"` : `data-goal="${g.id}" data-on="${done?'1':'0'}"`;
  }
  const locked = !canEditKey(key);
  return `<button class="${cls}${isToday?' today':''}" data-key="${key}" ${attrs} ${(future||locked)?'disabled':''} title="${esc(name)} · ${key}${locked?' · locked':''}" aria-label="${esc(name)} ${key}"></button>`;
}
/* ---------- view: goals ---------- */
let gAddOpen = false;
function renderGoals(el, state, layout = 'list'){
  const goals = state.goals || [];
  const cards = goals.map(g => {
    const p = goalProgress(state, g), locked = goalLocked(state, g), done = p >= g.target;
    const pct = Math.min(100, Math.round(100 * p / g.target));
    return `<div class="gcard">
      <div class="grow">
        <span class="dot ${done ? 'ok' : locked ? 'bad' : 'warn'}"></span>
        <div class="gmain">
          <span class="gname">${esc(g.name)}${locked ? `<span class="lock" title="locked — a scheduled day was missed">${ICON.lock}</span>` : ''}</span>
          <div class="track"><div class="fill" style="width:${pct}%"></div></div>
        </div>
        <span class="gmeta">${p}/${g.target} · ${g.period}</span>
      </div>
      <div class="gacts">
        ${g.habitId ? '' : `<button class="btn mini" data-inc="${g.id}">+1</button><button class="btn mini" data-dec="${g.id}">-1</button>`}
        <button class="btn mini" data-edit="${g.id}" ${locked ? 'disabled title="locked — missed day detected"' : ''}>edit</button>
        ${done ? `<button class="btn mini accentb" data-j="${g.id}">journey card</button>` : ''}
        <button class="btn mini danger" data-gdel="${g.id}">×</button>
      </div>
    </div>`;
  }).join('') || '<p class="muted empty">No goals yet. Set a weekly or monthly target below.</p>';
  el.innerHTML = layout === 'grid'
    ? `<div class="ggrid">${cards}<div id="gaddwrap" class="span2"></div></div>`
    : `<section class="list">${cards}</section><div id="gaddwrap"></div>`;
  (el.querySelector('.ggrid') || el.querySelector('.list')).addEventListener('click', e => {
    const inc = e.target.closest('[data-inc]'), dec = e.target.closest('[data-dec]'),
          ed = e.target.closest('[data-edit]'), j = e.target.closest('[data-j]'),
          del = e.target.closest('[data-gdel]');
    if(inc) bumpGoal(inc.dataset.inc, 1);
    if(dec) bumpGoal(dec.dataset.dec, -1);
    if(ed){
      const g = goals.find(g => g.id === ed.dataset.edit);
      const name = prompt('Rename goal:', g.name); if(name === null) return;
      const t = parseInt(prompt('New target:', g.target), 10); if(!t) return;
      editGoal(g.id, name.trim() || g.name, t);
    }
    if(j){
      const g = goals.find(g => g.id === j.dataset.j);
      openJourney(state, { title: g.name, subtitle: `${goalProgress(state,g)}/${g.target} · ${g.period} goal complete`, days: g.habitId ? goalDays(state,g) : null });
    }
    if(del && confirm('Delete this goal?')) removeGoal(del.dataset.gdel);
  });
  const wrap = el.querySelector('#gaddwrap');
  if(!gAddOpen){
    wrap.innerHTML = '<button class="btn addmini" id="gopen">+ new goal</button>';
    wrap.querySelector('#gopen').onclick = () => { gAddOpen = true; renderGoals(el, state, layout); };
    return;
  }
  wrap.innerHTML = `<form class="add" id="gform">
    <input id="gname" class="growname" maxlength="60" required placeholder="goal… e.g. 100 push-ups" aria-label="Goal name" enterkeyhint="done" autocapitalize="none" autocomplete="off" spellcheck="false">
    <select id="gperiod"><option value="week">per week</option><option value="month">per month</option></select>
    <input id="gtarget" type="number" min="1" max="999" value="4" inputmode="numeric" style="width:64px" aria-label="Target">
    <select id="ghabit"><option value="">manual count</option>${
      state.habits.filter(h => !h.archived).map(h => `<option value="${h.id}">${esc(h.name)}</option>`).join('')}</select>
    <button class="btn primary" type="submit">set</button>
    <button class="btn" type="button" id="gcancel">×</button>
  </form>`;
  wrap.querySelector('#gcancel').onclick = () => { gAddOpen = false; renderGoals(el, state, layout); };
  wrap.querySelector('#gform').addEventListener('submit', e => {
    e.preventDefault();
    const name = wrap.querySelector('#gname').value.trim(); if(!name) return;
    addGoal(name, wrap.querySelector('#gperiod').value,
      Math.max(1, +(wrap.querySelector('#gtarget').value) || 1),
      wrap.querySelector('#ghabit').value || null);
    gAddOpen = false;
  });
}
/* ---------- view: analytics ---------- */
let aRange = +(localStorage.getItem('kadence.arange') || 12);
function miniBars(vals, n = 10){
  const v = vals.slice(-n), w = v.length*4.4, H = 18;
  return `<span class="kbars"><svg viewBox="0 0 ${w} ${H}" width="${w}" height="${H}" aria-hidden="true">${
    v.map((x,i) => { const h = Math.max(2, x/100*(H-2)); return `<rect x="${(i*4.4).toFixed(1)}" y="${(H-h).toFixed(1)}" width="3" height="${h.toFixed(1)}" rx="1" fill="currentColor"/>`; }).join('')
  }</svg></span>`;
}
function pixCols(vals){
  const STEPS = 12;
  return vals.map((v,i) => {
    const steps = v > 0 ? Math.max(1, Math.round(v/100*STEPS)) : 0;
    return `<div class="pcol${v===Math.max(...vals)&&v>0?' peak':''}" data-i="${i}" data-v="${v}" aria-label="week ${v}%">${
      Array.from({length:steps}, () => '<i class="blk"></i>').join('')
    }</div>`;
  }).join('');
}
function pixLabels(dates){
  let prevM = -1, lastLab = '';
  return dates.map((d,i) => {
    const m = d.getMonth(), show = m !== prevM || i === dates.length-1;
    let lab = show ? d.toLocaleDateString(undefined,{month:'short'}).toUpperCase() : '';
    if(i === dates.length-1 && lab === lastLab) lab = '·';
    if(show && i !== dates.length-1) lastLab = lab;
    prevM = m;
    return `<span>${lab || '·'}</span>`;
  }).join('');
}
function renderAnalytics(el, state){
  const tr = weeklyTrend(state, aRange);
  const dates = [];
  { const today = new Date();
    for(let w = aRange-1; w >= 0; w--){ const end = new Date(today); end.setDate(today.getDate()-w*7); dates.push(end); } }
  const wd = completionByWeekday(state);
  const items = perItemRate(state);
  const total = Object.values(state.checks).reduce((n,m) => n + Object.keys(m).length, 0);
  let best = 0, bestName = '—';
  for(const h of state.habits){ const b = bestStreak(state,h); if(b > best){ best = b; bestName = h.name; } }
  const perf = Object.keys(state.perfDays||{}).length;
  const cur = tr[tr.length-1] || 0, prev = tr.length > 1 ? tr[tr.length-2] : cur;
  const dTrend = cur - prev;
  const dayCount = new Map();
  { const today = new Date();
    for(let i = 0; i < 14; i++){ const d = new Date(today); d.setDate(today.getDate()-i); dayCount.set(toKey(d), 0); }
    for(const m of Object.values(state.checks)) for(const k of Object.keys(m)) if(dayCount.has(k)) dayCount.set(k, dayCount.get(k)+1); }
  let c7 = 0, p7 = 0, di = 0;
  for(const v of dayCount.values()){ if(di < 7) c7 += v; else p7 += v; di++; }
  const dChecks = c7 - p7;
  const hi = Math.max(...tr, 1);
  const arrow = d => d > 0 ? `<b class="up">+${d}</b>` : d < 0 ? `<b class="down">${d}</b>` : '<b>±0</b>';
  const bestWd = wd.indexOf(Math.max(...wd));
  const sumDone = items.reduce((n,p) => n + p.done, 0), sumDue = items.reduce((n,p) => n + p.due, 0);
  el.innerHTML = `<div class="afull">
    <div class="kpis">
      <div class="kpi"><div class="kpi-top"><span class="lbl">month completion</span>${miniBars(tr)}</div>
        <span class="kpi-num">${monthCompletion(state)}<small>%</small></span>
        <span class="kpi-foot">rhythm this month</span></div>
      <div class="kpi"><div class="kpi-top"><span class="lbl">total checks</span>${miniBars([...dayCount.values()].reverse())}</div>
        <span class="kpi-num">${total}</span>
        <span class="kpi-foot">${arrow(dChecks)} vs last week</span></div>
      <div class="kpi"><div class="kpi-top"><span class="lbl">weekly rate</span>${miniBars(tr)}</div>
        <span class="kpi-num">${cur}<small>%</small></span>
        <span class="kpi-foot">${arrow(dTrend)} vs prev week · peak ${hi}%</span></div>
      <div class="kpi"><div class="kpi-top"><span class="lbl">best streak</span></div>
        <span class="kpi-num">${best}<small>d</small></span>
        <span class="kpi-foot">${esc(bestName).slice(0,22)} · ${perf} perfect days</span></div>
    </div>
    <div class="an-grid">
      <section class="apanel">
        <header><span class="atitle">consistency trend</span>
          <span class="seg">${[8,12,26].map(n =>
            `<button data-ar="${n}"${aRange===n?' class="on"':''}>${n}W</button>`).join('')}</span></header>
        <div class="legend"><span><i></i>completion / week</span><span class="mut">hover a column</span></div>
        <div class="pchart-wrap">
          <div class="pchart">${pixCols(tr)}</div>
          ${tr.every(v => !v) ? '<div class="pempty">your rhythm appears here once you start checking beats</div>' : ''}
          <div class="pxlab">${pixLabels(dates)}</div>
          <div class="ptip"></div>
        </div>
      </section>
      <section class="apanel">
        <header><span class="atitle">by weekday</span><span class="mut">12wk avg</span></header>
        <div class="wpix">${wd.map((v,i) =>
          `<span class="wcell${i===bestWd&&v>0?' top':''}" title="${'SMTWTFS'[i]} · ${v}%"><span class="wbar">${
            Array.from({length: v > 0 ? Math.max(1, Math.round(v/100*10)) : 0}, () => '<i class="blk"></i>').join('')
          }</span><span class="day">${'SMTWTFS'[i]}</span></span>`).join('')}</div>
        <div class="tfoot"><span>strongest <b>${'SMTWTFS'[bestWd]}</b></span><span>avg <b>${Math.round(wd.reduce((a,b)=>a+b,0)/7)}%</b></span></div>
      </section>
    </div>
    <section class="apanel wide">
      <header><span class="atitle">item breakdown · last 30 days</span><span class="mut">${items.length} items · sorted by rate</span></header>
      <div class="atable"><table>
        <thead><tr><th>item</th><th>type</th><th class="tprog">progress</th><th class="tar">done / due</th><th class="tar">rate</th></tr></thead>
        <tbody>${items.map(p => `<tr>
          <td class="itm"><span class="k ${p.kind==='hobby'?'h':'t'}">${p.kind==='hobby'?'H':'T'}</span>${esc(p.name)}</td>
          <td class="mut">${p.kind}</td>
          <td class="tprog"><div class="track"><div class="fill" style="width:${p.rate}%"></div></div></td>
          <td class="tar mut">${p.done}/${p.due}</td>
          <td class="tar pct">${p.rate}%</td></tr>`).join('') ||
          '<tr><td colspan="5" class="mut">no data yet — check something today</td></tr>'}</tbody>
        ${items.length ? `<tfoot><tr><td colspan="3">total · 30 days</td><td class="tar mut">${sumDone}/${sumDue}</td><td class="tar pct">${sumDue ? Math.round(100*sumDone/sumDue) : 0}%</td></tr></tfoot>` : ''}
      </table></div>
    </section>
  </div>`;
  el.querySelectorAll('[data-ar]').forEach(b => b.onclick = () => {
    aRange = +b.dataset.ar; localStorage.setItem('kadence.arange', String(aRange));
    renderAnalytics(el, getState(), false);
  });
  const wrap = el.querySelector('.pchart-wrap'), tip = el.querySelector('.ptip');
  if(wrap && tip){
    el.querySelectorAll('.pcol').forEach(c => {
      const move = () => {
        const d = dates[+c.dataset.i];
        tip.innerHTML = `<b>${c.dataset.v}%</b> · week of ${d.toLocaleDateString(undefined,{month:'short',day:'numeric'})}`;
        tip.style.display = 'block';
        const wr = wrap.getBoundingClientRect(), cr = c.getBoundingClientRect();
        tip.style.left = Math.max(4, Math.min(cr.left - wr.left + cr.width/2 - tip.offsetWidth/2, wr.width - tip.offsetWidth - 4)) + 'px';
        tip.style.top = Math.max(0, cr.top - wr.top - tip.offsetHeight - 8) + 'px';
      };
      c.addEventListener('pointerenter', move);
      c.addEventListener('pointerdown', move);
      c.addEventListener('pointerleave', () => tip.style.display = 'none');
    });
  }
}
/* ---------- view: trophies ---------- */
let tFilter = 'all';
function renderTrophies(el, state){
  const T = (state.trophies||[]).slice().reverse();
  const kinds = [['all','all'],['streak','streaks'],['week','perfect wks'],['goal','goals'],['rank','ranks'],['palette','collector']];
  const count = k => k==='all' ? T.length : T.filter(t => t.kind === k).length;
  const shown = tFilter==='all' ? T : T.filter(t => t.kind === tFilter);
  el.innerHTML = `<div class="twrap">
    <div class="thead">
      <span class="big-num">${T.length}</span>
      <span class="rankchip">${rankOf(state.xp||0)[1]} · trophy case</span>
    </div>
    <div class="tfilters">${kinds.map(([k,l]) =>
      `<button class="fchip${tFilter===k?' on':''}" data-tf="${k}">${l} <b>${count(k)}</b></button>`).join('')}</div>
    <div class="tshelf">${shown.map(t => `<div class="tcard2 tk-${t.kind}">
      <span class="tmed">${trophyGlyph(t.kind)}</span>
      <span class="tbody">
        <span class="tt">${esc(t.title)}</span>
        <span class="tkind">${t.kind}</span>
        <span class="td muted">${new Date(t.ts).toLocaleDateString()}</span>
      </span></div>`).join('')
      || '<p class="muted empty">nothing here yet — earn your first: a 7-day streak, a perfect day, or a completed goal.</p>'}</div>
  </div>`;
  el.querySelectorAll('[data-tf]').forEach(b => b.onclick = () => { tFilter = b.dataset.tf; renderTrophies(el, getState()); });
}
/* ---------- view: insights ---------- */
function computeInsights(state){
  const ins = [], today = new Date(), key = toKey(today);
  const WD = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const active = (state.habits||[]).filter(h => !h.archived && h.schedule.type !== 'weekly');
  if(!active.length) return ins;
  /* enough data? count days since first check */
  let earliest = new Date();
  for(const h of active){ const ct = new Date(h.createdAt); if(ct < earliest) earliest = ct; }
  const daysSince = Math.floor((today - earliest) / 86400000);
  if(daysSince < 7) return [{ icon:'<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="var(--accent)" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>', title:'insights need data', body:`Keep tracking for a few more days — insights unlock after 7 days of history (${daysSince}/7 so far).`, tone:'neutral' }];
  /* 1. best / worst weekday */
  const wd = completionByWeekday(state, 12);
  const wdVals = wd.filter(v => v > 0);
  if(wdVals.length >= 2){
    const bestIdx = wd.indexOf(Math.max(...wd));
    const worstIdx = wd.indexOf(Math.min(...wd.filter(v => v > 0)));
    if(bestIdx !== worstIdx){
      ins.push({ icon:'<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="var(--ok)" stroke-width="1.5"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.27 5.82 21 7 14.14l-5-4.87 6.91-1.01L12 2z"/></svg>', title:`strongest day: ${WD[bestIdx]}`, body:`You average ${wd[bestIdx]}% on ${WD[bestIdx]}s — keep that rhythm alive.`, tone:'positive' });
      ins.push({ icon:'<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="var(--warn)" stroke-width="1.5"><path d="M12 9v4M12 17h.01"/><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>', title:`watch out: ${WD[worstIdx]}`, body:`${WD[worstIdx]}s are your weakest at ${wd[worstIdx]}% — ${wd[worstIdx] < 50 ? 'try anchoring a small win early that day' : 'focus a little extra effort here'}.`, tone:'warn' });
    }
  }
  /* 2. consistency champion & fragile habit */
  const rates = perItemRate(state, 30).filter(p => p.due >= 5);
  if(rates.length){
    const best = rates[0], worst = rates[rates.length - 1];
    if(best.name !== worst.name){
      ins.push({ icon:'<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="var(--accent)" stroke-width="1.5"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>', title:`consistent: ${best.name}`, body:`${best.done}/${best.due} checks over 30 days (${best.rate}%) — your most reliable beat.`, tone:'positive' });
      if(worst.rate < 60 && best.rate !== worst.rate){
        ins.push({ icon:'<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="var(--bad)" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>', title:`fragile: ${worst.name}`, body:`Only ${worst.rate}% (${worst.done}/${worst.due}) in 30 days — ${worst.rate < 30 ? 'consider rescheduling or archiving' : 'try setting it next to a habit you always do'}.`, tone:'bad' });
      }
    }else if(rates.length > 1){
      ins.push({ icon:'<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="var(--accent)" stroke-width="1.5"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>', title:'even keel', body:`All your habits track within a few percent of each other — nice consistency.`, tone:'positive' });
    }
  }
  /* 3. momentum (trend) */
  const tr = weeklyTrend(state, 8);
  if(tr.length >= 2){
    const recent4 = tr.slice(-4), prev4 = tr.slice(-8, -4);
    const rAvg = Math.round(recent4.reduce((a,b) => a+b, 0) / recent4.length);
    const pAvg = prev4.length ? Math.round(prev4.reduce((a,b) => a+b, 0) / prev4.length) : rAvg;
    const diff = rAvg - pAvg;
    if(Math.abs(diff) >= 5){
      ins.push({ icon: diff > 0 ? '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="var(--ok)" stroke-width="1.5"><path d="M7 17l5-5 5 5M7 13l5-5 5 5"/></svg>' : '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="var(--bad)" stroke-width="1.5"><path d="M7 7l5 5 5-5M7 11l5 5 5-5"/></svg>', title: diff > 0 ? 'momentum building' : 'slipping a little', body: diff > 0 ? `+${diff}% avg over last 4 weeks vs prior — you're on an upswing.` : `${diff}% avg vs prior 4 weeks — ${rAvg < 50 ? 'time to reset? pick one beat and nail it today' : 'a small dip, shake it off'}.`, tone: diff > 0 ? 'positive' : 'warn' });
    }else{
      ins.push({ icon:'<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="var(--accent)" stroke-width="1.5"><path d="M5 12h14"/></svg>', title:'steady pace', body:`Last 4 weeks averaging ${rAvg}% — holding steady.`, tone:'neutral' });
    }
  }
  /* 4. perfect-day cadence */
  const perf = Object.keys(state.perfDays||{});
  if(perf.length >= 2){
    const sorted = perf.sort();
    let gaps = [];
    for(let i = 1; i < sorted.length; i++){
      gaps.push(Math.round((new Date(sorted[i]) - new Date(sorted[i-1])) / 86400000));
    }
    const avgGap = Math.round(gaps.reduce((a,b)=>a+b,0) / gaps.length * 10) / 10;
    ins.push({ icon:'<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="var(--ok)" stroke-width="1.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4L12 14.01l-3-3"/></svg>', title:'perfect-day rhythm', body:`You hit a perfect day every ~${avgGap} days (${perf.length} total) — ${avgGap <= 3 ? "that's elite consistency" : avgGap <= 7 ? 'solid rhythm' : 'keep building momentum'}.`, tone:'positive' });
  }
  /* 5. comeback kid */
  for(const h of active){
    const m = state.checks[h.id]||{};
    const keys = Object.keys(m).sort();
    if(keys.length < 3) continue;
    let maxGap = 0;
    let prevDate = null;
    for(const k of keys){
      if(prevDate){
        const diff = Math.round((new Date(k) - new Date(prevDate)) / 86400000);
        if(diff > 1 && diff > maxGap) maxGap = diff;
      }
      prevDate = k;
    }
    if(maxGap >= 5){
      const currentSt = currentStreak(state, h);
      if(currentSt >= 2){
        ins.push({ icon:'<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="var(--ok)" stroke-width="1.5"><path d="M1 4v6h6M23 20v-6h-6"/><path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"/></svg>', title:`comeback: ${h.name}`, body:`Bounced back after a ${maxGap}-day gap — now on a ${currentSt}-day streak. That's resilience.`, tone:'positive' });
        break; /* only show one comeback insight */
      }
    }
  }
  /* 6. streak risk (live nudge) */
  for(const h of active){
    if(!isDue(h, today) || checksOn(state, h.id, key)) continue;
    const cs = currentStreak(state, h);
    if(cs >= 5){
      ins.push({ icon:'<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="var(--warn)" stroke-width="1.5"><path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67z"/></svg>', title:`streak at risk: ${h.name}`, body:`Your ${cs}-day streak is due today — don't let it break now.`, tone:'warn' });
      break; /* one nudge is enough */
    }
  }
  /* 7. co-occurrence correlation */
  if(active.length >= 2){
    const today2 = new Date();
    let bestPair = null, bestRate = 0;
    for(let i = 0; i < active.length; i++){
      for(let j = i+1; j < active.length; j++){
        let shared = 0, coDone = 0;
        for(let d = 0; d < 60; d++){
          const dt = new Date(today2); dt.setDate(dt.getDate() - d);
          const k = toKey(dt);
          if(active[i].createdAt > k || active[j].createdAt > k || cut(active[i],k) || cut(active[j],k)) continue;
          const aDue = isDue(active[i], dt), bDue = isDue(active[j], dt);
          if(aDue && bDue){
            shared++;
            if(checksOn(state, active[i].id, k) && checksOn(state, active[j].id, k)) coDone++;
          }
        }
        if(shared >= 10){
          const rate = Math.round(100 * coDone / shared);
          if(rate > bestRate){ bestRate = rate; bestPair = [active[i].name, active[j].name]; }
        }
      }
    }
    if(bestPair && bestRate >= 75){
      ins.push({ icon:'<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="var(--accent)" stroke-width="1.5"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>', title:'linked habits', body:`When you do ${esc(bestPair[0])}, you also do ${esc(bestPair[1])} ${bestRate}% of the time — consider bundling them.`, tone:'neutral' });
    }
  }
  return ins;
}
function renderInsights(el, state){
  const ins = computeInsights(state);
  el.innerHTML = `<div class="afull ins-wrap">
    ${ins.length ? `<div class="ins-list">${ins.map(i => `
      <div class="icard itone-${i.tone||'neutral'}">
        <span class="iicon">${i.icon}</span>
        <div class="itext"><span class="ititle">${esc(i.title)}</span><span class="ibody">${esc(i.body)}</span></div>
      </div>`).join('')}</div>`
    : `<div class="empty-ins">
        <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="var(--muted)" stroke-width="1.2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/></svg>
        <p>not enough data for insights yet — keep tracking for a few more days</p>
      </div>`}
    <div class="ins-foot"><span>All patterns computed locally from your check history.</span><span>No AI. No network. Just your data.</span></div>
  </div>`;
}
/* ---------- view: dash ---------- */
function renderDash(el, state){
  const now = new Date(), key = toKey(now);
  const dueAll = state.habits.filter(h => !h.archived && isDue(h, now));
  const doneN = dueAll.filter(h => checksOn(state, h.id, key)).length;
  const topS = Math.max(0, ...state.habits.filter(h => !h.archived).map(h => currentStreak(state,h)));
  const p = state.profile || { name:'guest' };
  const hr = now.getHours();
  const greet = hr < 5 ? 'still grinding' : hr < 12 ? 'good morning' : hr < 18 ? 'good afternoon' : 'good evening';
  const leftN = dueAll.length - doneN;
  el.innerHTML = `<div class="dash">
    <div class="a-hero hero">
      <div class="hl">
        <h1>${greet}, <em>${esc(p.name)}</em></h1>
        <span class="hsub muted">${now.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})} · ${
          leftN > 0 ? `${leftN} beat${leftN===1?'':'s'} left today` : dueAll.length ? 'all clear · perfect rhythm' : 'no beats scheduled today'}</span>
      </div>
      <div class="hr">
        <span class="hchip">${doneN}/${dueAll.length}<i>today</i></span>
        <span class="hchip acc">${ICON.flame}${topS}d</span>
        <span class="hchip">${rankOf(state.xp||0)[1]}<i>${state.xp||0} xp</i></span>
      </div>
    </div>
    <div class="a-profile">${panel('profile', profileHtml(state))}</div>
    <div class="a-beats">${panel('todays beats', '<div data-slot="tasks"></div>', 'ok')}</div>
    <div class="a-pulse">${panel('pulse', pulseHtml(state), 'ok')}</div>
    <div class="a-goals">${panel('goals', '<div data-slot="goals"></div>')}</div>
    <div class="a-matrix">${panel('month matrix', '<div data-slot="matrix"></div>')}</div>
  </div>`;
  renderToday(el.querySelector('[data-slot="tasks"]'), state);
  renderGoals(el.querySelector('[data-slot="goals"]'), state, 'list');
  renderMatrix(el.querySelector('[data-slot="matrix"]'), state, 1, 'single');
  const mcb = el.querySelector('#mcard');
  if(mcb) mcb.onclick = () => openMergedJourney(state);
  const peb = el.querySelector('#pedit');
  if(peb) peb.onclick = () => openProfileEditor(state);
}
function pulseHtml(state){
  const now = new Date(), key = toKey(now);
  const due = state.habits.filter(h => !h.archived && isDue(h, now));
  const done = due.filter(h => checksOn(state, h.id, key)).length;
  let best = 0;
  for(const h of state.habits){ const b = bestStreak(state,h); if(b > best) best = b; }
  return `
  <div class="cards">
    <div class="card"><span class="num">${done}/${due.length}</span><span class="lbl">today</span></div>
    <div class="card"><span class="num">${best}</span><span class="lbl">best streak</span></div>
  </div>
  <span class="albl">12-week trend</span>${spark(weeklyTrend(state))}
  <button class="btn mini accentb" id="mcard" style="margin-top:8px;width:100%">merged journey card</button>`;
}
/* ---------- view: settings ---------- */
function renderSettings(el, state){
  const bin = state.habits.filter(h => h.deleted || h.archived);
  el.innerHTML = panel('setup', `<div class="sgrid">
    <div>
      <section class="cstudio"><h2 style="margin:0">theme</h2>
        <div class="tgrid">${THEMES.map(t => {
          const un = themeUnlocked(state, t);
          const sw = t.id==='custom' ? (()=>{ const b = balancedCustom(getCustom()); return [b.bg,b.primary,b.accent]; })() : t.sw;
          return `<button class="tcard${(state.theme||'kadence')===t.id?' on':''}${un?'':' locked'}" data-th="${t.id}">
            <span class="sw">${sw.map(c => `<i style="background:${c}"></i>`).join('')}</span>${t.name}
            ${un ? '' : `<span class="req">${ICON.lock} COMMANDER</span>`}</button>`; }).join('')}</div>
        <p class="muted" style="font-size:10px;margin:0">owner clearance activates automatically when the owner account is signed in (Account view).</p>
      </section>
      <div class="cstudio" style="margin-top:14px">
        <h2 style="margin:0">custom studio</h2>
        <p class="muted" style="font-size:10px;margin:0">paint-style palette — tap a slot, then tap a swatch. Kadence auto-balances contrast so it always stays readable.</p>
        <div class="palbar">
          <select id="palSel" aria-label="Saved palettes"></select>
          <button class="btn mini" id="palLoad">load…</button>
          <button class="btn mini" id="palSave">save…</button>
        </div>
        <div class="ptargets" id="ptargets">
          <button type="button" class="ptarget on" data-t="bg"><i></i>background</button>
          <button type="button" class="ptarget" data-t="primary"><i></i>primary</button>
          <button type="button" class="ptarget" data-t="accent"><i></i>accent</button>
        </div>
        <div class="palgrid" id="palgrid"></div>
        <div class="cprev" id="cprev"></div>
        <div class="hrow">
          <button class="btn primary" id="capply">apply custom theme</button>
          <button class="btn" id="crevert">reset colors</button>
        </div>
      </div>
      <div class="cstudio" style="margin-top:14px">
        <h2 style="margin:0">effects</h2>
        <p class="muted" style="font-size:10px;margin:0">exclusive glow effects — stack ${state.admin ? 'as many as you want (owner)' : 'up to '+FX_LIMIT+' at once'} · higher ranks unlock more · the owner can grant any.</p>
        <div class="fxgrid">${EFFECTS.map(e => {
          const un = effectUnlocked(state, e), on = equippedFx().includes(e.id);
          const rn = effectRankName(e);
          return `<button class="fxcard${on?' on':''}${un?'':' locked'}" data-fx="${e.id}">
            <span class="fxname">${e.name}</span><span class="fxdesc">${e.desc}</span>
            <span class="fxrank">${rn}${un ? '' : ' · locked'}</span>
            ${un ? '' : `<span class="req">${ICON.lock} ${rn}</span>`}</button>`; }).join('')}</div>
        <span class="muted" style="font-size:9px" id="fxcount"></span>
      </div>
    </div>
    <div>
      <section class="cstudio"><h2 style="margin:0">data</h2>
        <div class="hrow">
          <button class="btn" id="exp">export json</button>
          <label class="btn">import json<input type="file" id="imp" accept=".json,application/json" hidden></label>
          <button class="btn danger" id="reset">reset all</button>
        </div>
      </section>
      <section class="cstudio" style="margin-top:14px"><h2 style="margin:0">recycle bin</h2>
        <p class="muted" style="font-size:10px;margin:0 0 8px">active habits are managed right on the dashboard (hover a row → edit / ×) or in the Matrix view (⋯ menu)</p>
        <section class="list">${bin.map(h => `
          <div class="row static"><span class="name">${esc(h.name)} <span class="muted">(${h.deleted?'deleted':'archived'})</span></span>
            <span class="acts">
              <button class="btn" data-rest="${h.id}">restore</button>
              ${h.deleted ? `<button class="btn danger" data-purge="${h.id}">purge</button>` : ''}
            </span></div>`).join('') || '<p class="muted empty">empty</p>'}</section>
      </section>
      <section class="cstudio" style="margin-top:14px"><h2 style="margin:0">about</h2>
        <p class="muted" style="font-size:10px;margin:0">Kadence v3.5.7 · local-first · no account required · your data never leaves this device</p>
        <p class="muted" style="font-size:10px;margin:6px 0 0">smart insights — patterns computed locally from your own check history · no AI, no network</p>
      </section>
    </div>
  </div>`);
  el.querySelectorAll('[data-th]').forEach(b => b.onclick = () => {
    const t = THEMES.find(t => t.id === b.dataset.th);
    if(!themeUnlocked(state, t)){ pushToast('locked · reach COMMANDER or be granted by the owner'); return; }
    setTheme(t.id);
  });
  /* — palette-grid color studio — */
  const PALETTE_KEY = 'kadence.palettes';
  const BUILTIN_PALETTES = {
    'default': Object.assign({}, CUSTOM_DEFAULT),
    'midnight': { bg:'#0B1020', primary:'#3B5BDB', accent:'#66D9E8' },
    'sakura dusk': { bg:'#1C1218', primary:'#E64980', accent:'#FFB7C5' },
    'ocean floor': { bg:'#07161B', primary:'#0E7490', accent:'#67E8F9' },
    'ember': { bg:'#170D0A', primary:'#C2410C', accent:'#FB923C' },
  };
  const savedPals = (() => { try{ return JSON.parse(localStorage.getItem(PALETTE_KEY)) || {}; }catch(e){ return {}; } })();
  const persistPals = () => { try{ localStorage.setItem(PALETTE_KEY, JSON.stringify(savedPals)); }catch(e){} };
  let palTarget = 'bg';
  const pick = Object.assign({}, getCustom());
  const palSel = el.querySelector('#palSel');
  const fillPalSel = sel => {
    palSel.innerHTML = [['built-in', BUILTIN_PALETTES], ['my palettes', savedPals]].map(([g, obj]) =>
      Object.keys(obj).length ? `<optgroup label="${g}">${Object.keys(obj).map(n =>
        `<option value="${esc(n)}"${n===sel?' selected':''}>${esc(n)}</option>`).join('')}</optgroup>` : '').join('');
  };
  const buildGrid = () => {
    const cells = [];
    for(let i=0;i<16;i++){ const v = Math.round(i*255/15).toString(16).padStart(2,'0'); cells.push('#'+v+v+v); }
    [350,25,48,70,105,150,175,200,230,270,300,325].forEach(h => {
      for(let c=0;c<16;c++) cells.push(hslHex(h, Math.max(58, 92-Math.abs(c-7)*2), Math.max(18, 84-c*4.4)));
    });
    el.querySelector('#palgrid').innerHTML = cells.map(c =>
      `<button type="button" class="psw" data-c="${c}" style="background:${c}" aria-label="${c}" title="${c}"></button>`).join('');
  };
  const syncTargets = () => {
    el.querySelectorAll('.ptarget[data-t]').forEach(b => {
      b.classList.toggle('on', b.dataset.t === palTarget);
      b.querySelector('i').style.background = pick[b.dataset.t];
    });
  };
  const drawPrev = () => {
    const b = balancedCustom(pick);
    const surf = mixHex(b.bg, lum(b.bg)<0.35?'#FFFFFF':'#000000', lum(b.bg)<0.35?0.07:0.05);
    el.querySelector('#cprev').innerHTML =
      `<span class="sw"><i style="background:${b.bg}"></i><i style="background:${surf}"></i><i style="background:${b.primary}"></i><i style="background:${b.accent}"></i></span>
       <span class="muted" style="font-size:9px">balanced preview</span>`;
    syncTargets();
  };
  buildGrid(); fillPalSel(); drawPrev();
  el.querySelector('#palgrid').addEventListener('click', e => {
    const s = e.target.closest('.psw'); if(!s) return;
    pick[palTarget] = s.dataset.c; drawPrev();
  });
  el.querySelector('#ptargets').addEventListener('click', e => {
    const t = e.target.closest('.ptarget[data-t]'); if(!t) return;
    palTarget = t.dataset.t; syncTargets();
  });
  el.querySelector('#palLoad').onclick = () => {
    const n = palSel.value;
    const src = BUILTIN_PALETTES[n] || savedPals[n];
    if(src){ Object.assign(pick, balancedCustom(src)); drawPrev(); pushToast('palette loaded · ' + n); }
  };
  el.querySelector('#palSave').onclick = () => {
    const n = (prompt('Save current three colors as…', 'my palette ' + (Object.keys(savedPals).length+1)) || '').trim();
    if(!n) return;
    savedPals[n] = Object.assign({}, pick); persistPals(); fillPalSel(n); pushToast('palette saved · ' + n);
  };
  el.querySelector('#capply').onclick = () => {
    setCustomColors(Object.assign({}, pick));
    setTheme('custom');
  };
  el.querySelector('#crevert').onclick = () => { Object.assign(pick, CUSTOM_DEFAULT); drawPrev(); };
  /* — multi-equip effects — */
  const fxCount = el.querySelector('#fxcount');
  const updFxCount = () => { fxCount.textContent = equippedFx().length + (state.admin ? ' equipped · owner ∞' : ' / ' + FX_LIMIT + ' equipped'); };
  updFxCount();
  el.querySelectorAll('[data-fx]').forEach(b => b.onclick = () => {
    const e = EFFECTS.find(x => x.id === b.dataset.fx);
    const equipped = equippedFx().includes(e.id);
    if(!effectUnlocked(state, e) && !equipped){ pushToast('locked · reach ' + effectRankName(e) + ' or be granted by the owner'); return; }
    if(!effectUnlocked(state, e) && equipped) pushToast('access revoked · unequipping ' + e.name);
    setEffect(e.id); updFxCount();
  });
  el.querySelector('#exp').onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type:'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download:'kadence-export.json' });
    a.click(); URL.revokeObjectURL(a.href);
  };
  el.querySelector('#imp').onchange = async e => {
    const f = e.target.files[0]; if(!f) return;
    try{ alert(importData(await f.text()) ? 'Imported.' : 'Not a valid Kadence file.'); }
    catch{ alert('Could not read that file.'); }
  };
  el.querySelector('#reset').onclick = () => { if(confirm('Delete ALL Kadence data on this device?')) resetAll(); };
  el.querySelector('.list').addEventListener('click', e => {
    const r = e.target.closest('[data-rest]'), p = e.target.closest('[data-purge]');
    if(r) restoreHabit(r.dataset.rest);
    if(p && confirm('PURGE forever including all history?')) purgeHabit(p.dataset.purge);
  });
}
/* ---------- init ---------- */
const viewEl = document.getElementById('view');
const strip = document.getElementById('strip');
const rail = document.getElementById('rail');
let current = 'dash';
if(localStorage.getItem('kadence.rail') === 'max') rail.classList.add('max');
document.getElementById('railToggle').addEventListener('click', () => {
  rail.classList.toggle('max');
  localStorage.setItem('kadence.rail', rail.classList.contains('max') ? 'max' : 'min');
});
const views = {
  dash: renderDash,
  matrix: (el,s) => { el.innerHTML = panel('month matrix', '<div data-slot="m"></div>'); renderMatrix(el.querySelector('[data-slot="m"]'), s, 9, 'grid'); },
  analytics: (el,s) => { el.innerHTML = panel('analytics', '<div data-slot="a"></div>'); renderAnalytics(el.querySelector('[data-slot="a"]'), s); },
 insights: (el,s) => { el.innerHTML = panel('insights', '<div data-slot="i"></div>'); renderInsights(el.querySelector('[data-slot="i"]'), s); },
  goals: (el,s) => { el.innerHTML = panel('goals', '<div data-slot="g"></div>'); renderGoals(el.querySelector('[data-slot="g"]'), s, 'grid'); },
  trophies: (el,s) => { el.innerHTML = panel('trophy shelf', '<div data-slot="t"></div>'); renderTrophies(el.querySelector('[data-slot="t"]'), s); },
  settings: renderSettings,
};
function draw(){
  const s = getState();
  applyTheme(s.theme || 'kadence');
  applyEffect();
  const vtop = viewEl.scrollTop;
  const scrollEls = [...viewEl.querySelectorAll('.matrix,.list,.pbody,.mcard')];
  const scrolls = scrollEls.map(el => ({ t: el.scrollTop, l: el.scrollLeft }));
  const now = new Date(), key = toKey(now);
  const due = s.habits.filter(h => !h.archived && isDue(h, now));
  const done = due.filter(h => checksOn(s, h.id, key)).length;
  document.body.classList.toggle('perfect-day', due.length > 0 && done === due.length);
  document.getElementById('dateline').textContent =
    now.toLocaleDateString(undefined, { weekday:'short', month:'short', day:'numeric' }).toUpperCase();
  document.getElementById('progress').textContent = due.length ? `${done}/${due.length}` : '';
  const top = Math.max(0, ...s.habits.filter(h=>!h.archived).map(h => currentStreak(s,h)));
  document.getElementById('streakTop').innerHTML = top > 0 ? `${ICON.flame}${top}` : '';
  viewEl.innerHTML = '';
  try{
    const fn = views[current];
    if(fn) fn(viewEl, s);
    else viewEl.innerHTML = '<p class="muted" style="padding:12px">view not available</p>';
  }catch(err){
    viewEl.innerHTML = `<pre style="color:var(--bad);white-space:pre-wrap;padding:12px">Kadence crashed:\n${esc(err.message)}\n\n(paste this to your dev)</pre>`;
    console.error(err);
  }
  renderStrip(s);
  viewEl.scrollTop = vtop;
  viewEl.querySelectorAll('.matrix,.list,.pbody,.mcard').forEach((el, i) => {
    const m = scrolls[i];
    if(m){ el.scrollTop = m.t; el.scrollLeft = m.l; }
  });
}
function renderStrip(s){
  const now = new Date(), key = toKey(now);
  strip.innerHTML = s.habits.filter(h => !h.archived).map(h => {
    const weekly = h.schedule.type === 'weekly', due = isDue(h, now), done = checksOn(s, h.id, key);
    let dot = '', meta = 'rest day';
    if(weekly){ const c = weekCount(s,h); dot = c >= h.schedule.target ? 'ok' : 'warn'; meta = `${c}/${h.schedule.target}× wk`; }
    else if(due){ dot = done ? 'ok' : 'warn'; meta = done ? 'done' : 'pending'; }
    return `<button class="hcard${rankIdx(s.xp)>=4?' lglow':''}" data-id="${h.id}"><span class="dot ${dot}"></span>
      <span class="hname">${esc(h.name)}</span><span class="hmeta">${meta} · ${currentStreak(s,h)}d</span></button>`;
  }).join('') || '<span class="muted">no habits yet — add one from the Tasks panel</span>';
}
strip.addEventListener('click', e => {
  const c = e.target.closest('.hcard'); if(c) toggleCheck(c.dataset.id, toKey(new Date()));
});
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
  if(navigator.vibrate) navigator.vibrate(5);
  current = b.dataset.view;
  document.querySelectorAll('[data-view]').forEach(x => x.classList.toggle('active', x.dataset.view === current));
  draw();
}));
const themeBtn = document.getElementById('themeBtn'), themePop = document.getElementById('themePop');
themePop.innerHTML = THEMES.map(t => `
  <button class="trow" data-th="${t.id}"><span class="sw">${t.sw.map(c => `<i style="background:${c}"></i>`).join('')}</span>${t.name}${t.ex?' ·':' '}</button>`).join('');
themePop.addEventListener('click', e => {
  const b = e.target.closest('[data-th]');
  if(b){
    const t = THEMES.find(t => t.id === b.dataset.th);
    if(!themeUnlocked(state, t)){ pushToast('locked · reach COMMANDER or be granted by the owner'); return; }
    setTheme(t.id); themePop.hidden = true;
  }
});
document.addEventListener('keydown', e => {
  if(e.key === 'Escape'){ themePop.hidden = true; const np = document.getElementById('newsPop'); if(np) np.hidden = true; }
});
const tickClock = () => { document.getElementById('clock').textContent =
  new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' }); };
tickClock(); setInterval(tickClock, 15000);
runAudits(state); save(state);
subscribe(draw);
draw();
/* ---------- news · changelog (bell in the topbar) ---------- */
const NEWS = [
  { ts:'2026-08-23', tag:'security', title:'v3.5.6 · red-team hardening', items:[
    'SECURITY · supabase-js is now bundled locally — the esm.sh CDN dependency is gone, and the CSP no longer allows any remote script source (supply-chain + XSS payload route closed)',
    'SECURITY · the admin flag is never persisted anymore — it is derived from the server on every boot, so tampering with localStorage gains nothing',
    'SECURITY · database guardrails (lockdown kit v2, run once more): 500kb blob size caps, server-side updated_at timestamps, server-side history pruning to 10, case-insensitive unique index on grant emails',
  ]},
  { ts:'2026-08-23', tag:'security', title:'v3.5.5 · sync disaster-proofing', items:[
    'SAFETY · empty devices can no longer erase a cloud save with records — auto-sync is blocked, manual push asks for confirmation',
    'NEW · cloud backups — every push snapshots the last 10 saves (Account → cloud backups) with one-tap restore, plus one-time table setup SQL',
  ]},
  { ts:'2026-08-23', tag:'fix', title:'v3.5.4 · cloud sync everywhere', items:[
    'FIX · signing in from the Account view now always syncs — this was the missing-pull bug: devices that signed in there never fetched the cloud save',
    'NEW · sync now button (push + pull in one tap) · if the cloud is empty on sign-in, the local save uploads automatically',
    'FIX · installed apps auto-refresh when a new version ships — no more stale code on first open after an update',
    'NEW · dashboard month matrix minimize/expand — collapse this month to a one-liner',
    'UI · welcome card shortened and scrolls on small phones — the enter button can no longer be pushed off-screen · update/news popovers clamp to the screen',
  ]},
  { ts:'2026-08-23', tag:'security', title:'v3.5.3 · owner hint removed for regular users', items:[
    'SECURITY · the one-time owner bootstrap SQL is no longer shown to non-owner accounts — it now lives only in the README owner section',
    'NOTE · it was never exploitable (RLS blocks non-owners from writing grants), but regular users should never see owner tooling',
  ]},
  { ts:'2026-08-23', tag:'fix', title:'v3.5.2 · revoke actually revokes', items:[
    'FIX \u00b7 revoked effects now auto-unequip \u2014 an access audit runs on every sync/sign-in/sign-out and strips anything you no longer have access to (grant revoked, rank dropped, signed out)',
    'FIX \u00b7 locked effect cards can still be clicked to unequip \u2014 no more stuck-active effects with no off switch',
    'NEW \u00b7 welcome card now explains what Kadence is and how it works on first sign-in',
  ]},
  { ts:'2026-08-23', tag:'release', title:'v3.5.1 · installable app (PWA)', items:[
    'NEW · Kadence is now installable — on PC (Chrome/Edge install icon in the address bar or the topbar button) and phone (Add to Home Screen / Install)',
    'NEW · runs offline — a service worker caches the app shell; your beats keep working with zero connection',
    'SECURITY · the service worker never touches cloud traffic — Supabase auth/data requests pass through uncached and unmodified',
    'NEW · installed app gets its own window, Kadence icon, and standalone look on Android, iOS, Windows, macOS and Linux',
  ]},
  { ts:'2026-08-23', tag:'release', title:'v3.5 · focused dashboard + stealth owner', items:[
    'NEW · tasks & hobbies merged into one "todays beats" list — the add form has a task/hobby dropdown, every row shows its T/H tag',
    'UI · analytics panel removed from the dashboard — goals now get the full width; the full analytics console still lives in its own view',
    'SECURITY · the owner email no longer exists anywhere in client code — ownership is a server-side flag (grants.perms.owner) verified by RLS, so DevTools reveals nothing',
    'SECURITY · lockdown kit v2: generic is_owner() helper, owner can read all grants, owner can delete a users cloud data (moderation/GDPR)',
    'NEW · account filled out for everyone: profile editing, one-tap theme switcher, security & privacy card; owners get bootstrap + stats + oversight tools',
    'ANALYTICS · totals footer in the breakdown table, strongest weekday highlighted, empty-state message on a fresh chart',
  ]},
  { ts:'2026-08-23', tag:'balance', title:'v3.4.1 · missed-day penalty', items:[
    'BALANCE \u00b7 missed days now cost \u22125 xp per due-but-unchecked beat \u2014 ranks are XP-driven, so slacking can drop your clearance',
    'FAIR \u00b7 freeze-protected days are never fined \u2014 bank freezes from perfect weeks as insurance',
    'FAIR \u00b7 rest days, removed-from-month items and brand-new habits are never fined; no retroactive fines on old saves',
  ]},
  { ts:'2026-08-23', tag:'release', title:'v3.4 · console redesign', items:[
    'NEW \u00b7 dashboard opens with a welcome hero \u2014 greeting, live today-count, top streak and rank chips',
    'NEW \u00b7 analytics rebuilt console-style: KPI cards with sparklines, pixel-block trend chart on a dotted grid (hover for tooltips, switch 8W/12W/26W), weekday bars, and a sortable-feel item breakdown table',
    'NEW \u00b7 edit or delete tasks & hobbies right from the dashboard \u2014 hover a row for the pencil / \u00d7 tools; editing opens a proper dialog (name, type, schedule)',
    'UI \u00b7 setup view regrouped into clean cards (theme · custom studio · effects · data · recycle bin · about)',
    'UI \u00b7 account sign-in rebuilt with labeled fields + full-width buttons; admin panels get icons',
    'MOBILE \u00b7 hero stacks, KPIs go 2-up, charts shrink gracefully, breakdown table scrolls horizontally',
  ]},
  { ts:'2026-08-23', tag:'security', title:'v3.3.3 · database lockdown kit', items:[
    'SECURITY · added a one-click RLS lockdown kit (Account → admin → database lockdown) — run it once so users can only ever touch their own data and only the owner can write grants',
    'NOTE · the Supabase anon key visible in DevTools is public by design — it is not a secret; your data is protected by row-level-security, not by hiding keys',
  ]},
  { ts:'2026-08-23', tag:'patch', title:'v3.3.2 · light themes & matrix minimize', items:[
    'FIX \u00b7 custom theme background no longer forced dark \u2014 pick white or any pastel and it stays light',
    'NEW \u00b7 minimize button on every month card in the month-matrix grid \u2014 collapse months you are not focusing on',
    'GLOW \u00b7 spark effect boosted \u2014 brighter fireflies across the whole screen + bigger bursts on every check',
    'UI \u00b7 removed the RGB native color input \u2014 the paint-style palette grid is now the only picker',
    'UI \u00b7 palette swatches reshaped into wide bars for easier tapping',
    'MOBILE \u00b7 notification popover tuned for small screens \u2014 wider, larger text, safer margins',
  ]},
  { ts:'2026-08-23', tag:'release', title:'v3.3 · sakura & multi-fx', items:[
    'NEW · studio color picker rebuilt as a paint-style palette grid — tap a slot, tap a swatch, save your own palettes',
    'FIX · spark effect was invisible — ambient fireflies now drift up the screen while it is equipped',
    'NEW · exclusive effects are stackable — equip up to 3 at once (owner: unlimited)',
    'BALANCE · effects unlock by rank — OPERATOR: rainfall + heartbeat · SPECIALIST: spark + comet · COMMANDER: foil · LEGEND: aurora · ROOT: halo',
    'ADMIN · grant system upgraded — type an email to load its current grants, hand out single effects, ALL effects, and/or ALL exclusive themes',
    'GLOW · halo reworked — twin counter-rotating plasma orbits + breathing aura',
    'THEME · forest retired — sakura blooms in its place',
    'POLISH · softer surfaces, glow accents, smoother motion across every view',
    'META · this changelog — every update, fix and addition lands here from now on',
  ]},
];
const newsBtn = document.getElementById('newsBtn'), newsPop = document.getElementById('newsPop'), newsDot = document.getElementById('newsDot');
function newsUnread(){ try{ return localStorage.getItem('kadence.newsRead') !== NEWS[0].ts; }catch(e){ return true; } }
function markNewsRead(){ try{ localStorage.setItem('kadence.newsRead', NEWS[0].ts); }catch(e){} if(newsDot) newsDot.hidden = true; }
function renderNews(){
  newsPop.innerHTML = NEWS.map(n => `
    <div class="nitem">
      <div class="nhead"><span class="ntag">${esc(n.tag)}</span><span class="ntitle">${esc(n.title)}</span><span class="ndate">${esc(n.ts)}</span></div>
      <ul class="nlist">${n.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
    </div>`).join('') || '<p class="muted" style="padding:10px;font-size:11px">no news yet</p>';
}
if(newsDot) newsDot.hidden = !newsUnread();
/* detach popovers from the topbar — no ancestor stacking context (for example from backdrop-filter) can ever bury them */
document.body.appendChild(themePop);
if(newsPop) document.body.appendChild(newsPop);
/* popovers anchor to their buttons via fixed coords — immune to ancestor
   backdrop-filter / sticky / transform containing-block quirks.
   On mobile (<760px) the npop/tpop rules want full-width pinning; clear the
   inline right/top so the media-query styles can apply. */
function placePop(pop, btn){
  if(innerWidth <= 760){
    pop.style.top = ''; pop.style.right = ''; pop.style.left = '';
    return;
  }
  const r = btn.getBoundingClientRect();
  pop.style.top = (Math.round(r.bottom) + 6) + 'px';
  pop.style.right = Math.max(8, Math.round(innerWidth - r.right)) + 'px';
  pop.style.left = 'auto';
}
function togglePop(pop, btn){
  const opening = pop.hidden;
  themePop.hidden = true; newsPop.hidden = true;
  if(opening){
    placePop(pop, btn);
    pop.hidden = false;
    if(pop === newsPop){ renderNews(); markNewsRead(); }
  }
}
themeBtn.addEventListener('click', e => { e.stopPropagation(); togglePop(themePop, themeBtn); });
if(newsBtn && newsPop){
  newsBtn.addEventListener('click', e => { e.stopPropagation(); togglePop(newsPop, newsBtn); });
}
document.addEventListener('pointerdown', e => {
  if(!themePop.hidden && !themePop.contains(e.target) && !themeBtn.contains(e.target)) themePop.hidden = true;
  if(!newsPop.hidden && !newsPop.contains(e.target) && !newsBtn.contains(e.target)) newsPop.hidden = true;
}, true);
window.addEventListener('resize', () => { themePop.hidden = true; newsPop.hidden = true; });
/* ---------- ambient particle loops (rainfall · spark) ---------- */
setInterval(() => {
  if(!isFx('rainfall')) return;
  const d = document.createElement('span'); d.className = 'fx-drop';
  d.style.left = (Math.random()*100)+'vw';
  d.style.animationDuration = (0.8 + Math.random()*0.9).toFixed(2)+'s';
  document.body.appendChild(d); setTimeout(() => d.remove(), 1900);
}, 150);
setInterval(() => {
  if(!isFx('spark')) return;
  const s = document.createElement('span'); s.className = 'fx-amb';
  s.style.left = (Math.random()*100)+'vw';
  s.style.top = (12 + Math.random()*82)+'vh';
  document.body.appendChild(s); setTimeout(() => s.remove(), 2600);
}, 300);
window.Kadence = { get state(){ return state; }, set state(v){ state = v; }, commit, draw, subscribe, pushToast, save, views, themes: THEMES, effects: EFFECTS, migrateState, equippedFx, fxLimit, setTheme, themeUnlocked, openProfileEditor };
console.info('Kadence v3.3 ready');
