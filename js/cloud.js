/* ============ Kadence cloud v3.5 · smart sync + gate + welcome + tour + grants + owner tools ============ */
const SUPABASE_URL = 'https://zpypdluxgkbhvvorakie.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpweXBkbHV4Z2tiaHZ2b3Jha2llIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcwMjc0NTgsImV4cCI6MjEwMjYwMzQ1OH0.rLLLNqYeU-wi6gnqMB4FGrOo4EVqS4Pf9bzzR-dstFI';
/* NOTE · no admin email lives in client code. ownership = your grants row has perms.owner=true,
   verified server-side via the is_owner() RLS helper — DevTools reveals nothing about who the owner is. */
const ALLOW_GUEST = true;
/* ---------- tripwire · refuse to boot if a NON-anon key (e.g. service_role) was ever pasted here.
   the anon key is safe to expose; the service_role key bypasses ALL row-level security. ---------- */
try{
  const p = JSON.parse(atob(SUPABASE_ANON.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
  if(p.role !== 'anon'){
    document.body.innerHTML = '<pre style="color:#ff9c9c;background:#1a0000;padding:24px;font:13px/1.6 monospace">CONFIG ERROR · wrong key in js/cloud.js\n\n"' + esc(String(p.role).replace(/[^a-z_]/g,'')) + '" keys must NEVER be in client code.\nPaste the ANON / publishable key instead, then hard-refresh.</pre>';
    throw new Error('non-anon supabase key detected in client — aborted');
  }
}catch(e){ if(/service_role|non-anon/.test(String(e.message))) throw e; }
const K = window.Kadence;
let sb = null, ready = null, email = null, timer = null;
/* ---------- sign-in throttling (brute-force guard) ---------- */
let failCount = 0, lockUntil = 0;
function lockMsg(){
  const s = Math.ceil((lockUntil - Date.now())/1000);
  return s > 0 ? `too many attempts · wait ${s}s` : null;
}
function registerFail(){
  failCount++;
  lockUntil = Date.now() + Math.min(300, 15*Math.pow(2, failCount-1))*1000;
}
const LADDER = [['GHOST',0],['OPERATOR',100],['SPECIALIST',300],['COMMANDER',700],['LEGEND',1500],['ROOT',3000]];

function configured(){ return SUPABASE_URL.startsWith('http'); }
function supa(){
  if(!configured()) return Promise.reject(new Error('cloud not configured'));
  if(!window.supabase || !window.supabase.createClient) return Promise.reject(new Error('supabase-js failed to load'));
  /* vendored locally (js/vendor/supabase.min.js) — no CDN, no supply chain */
  if(!ready) ready = Promise.resolve(window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON));
  return ready;
}
async function session(){ const c = await supa(); const { data } = await c.auth.getSession(); return data.session; }
async function refresh(){ try{ const s = await session(); email = s ? s.user.email : null; }catch{ email = null; } }
function norm(s){
  s = s || {};
  (s.habits||[]).forEach(h => { if(!h.kind) h.kind = 'task'; });
  (s.goals||[]).forEach(g => { if(!g.log) g.log = {}; });
  s.profile = s.profile || { name:'guest', avatar:null };
  s.xp = s.xp||0; s.freezes = s.freezes||0; s.trophies = s.trophies||[]; s.checks = s.checks||{};
  s.admin = false; /* admin is never restored from a blob — loadPerms re-derives it server-side */
  if(K.migrateState) K.migrateState(s);
  return s;
}
function localChecksCount(s){ return Object.values(s.checks||{}).reduce((n,m) => n + Object.keys(m).length, 0); }
async function loadPerms(){
  try{
    const c = await supa(); const s = await session(); if(!s) return;
    const em = (s.user.email||'').toLowerCase();
    const { data } = await c.from('grants').select('perms').eq('email', em).maybeSingle();
    const before = JSON.stringify(K.state.perms||{});
    K.state.perms = (data && data.perms) || {};
    K.state.admin = K.state.perms.owner === true; /* owner flag lives ONLY in the database */
    if(JSON.stringify(K.state.perms) !== before) K.commit(); /* re-runs access audit · strips revoked effects */
    else K.save(K.state);
  }catch(e){}
}
/* ---------- sync ---------- */
async function push(silent, _retried){
  try{
    const c = await supa(); const s = await session(); if(!s) return;
    /* disaster guard · an empty device must never silently erase a cloud save with records */
    const localEmpty = localChecksCount(K.state) === 0 && (K.state.xp||0) === 0;
    if(localEmpty){
      const { data: cur } = await c.from('sync_blobs').select('data').eq('user_id', s.user.id).maybeSingle();
      const cloudChecks = cur ? localChecksCount(norm(cur.data||{})) : 0;
      if(cloudChecks > 0){
        if(silent){ K.pushToast('blocked empty sync · cloud save kept'); return; }
        if(!confirm(`This device has ZERO checks but your cloud save has ${cloudChecks}.\nPushing will ERASE them. Continue?`)) return;
      }
    }
    const blob = JSON.parse(JSON.stringify(K.state));
    const { error } = await c.from('sync_blobs').upsert({ user_id: s.user.id, data: blob, updated_at: new Date().toISOString() });
    if(error) throw error;
    try{ localStorage.setItem('kadence.lastPush', String(Date.now())); }catch(e){}
    /* snapshot for disaster recovery · keeps the last 10 pushes restorable */
    try{
      await c.from('sync_history').insert({ user_id: s.user.id, data: blob });
      const { data: olds } = await c.from('sync_history').select('id').eq('user_id', s.user.id).order('created_at', { ascending:false }).range(10, 999);
      if(olds && olds.length) await c.from('sync_history').delete().in('id', olds.map(r => r.id));
    }catch(e){}
    if(!silent) K.pushToast('pushed to cloud');
  }catch(e){
    if(!silent) K.pushToast('push failed · ' + e.message);
    else if(!_retried) setTimeout(() => push(true, true), 4000); /* one silent retry */
  }
}
async function pull(){
  try{
    const c = await supa(); const s = await session(); if(!s) return;
    const { data, error } = await c.from('sync_blobs').select('data,updated_at').eq('user_id', s.user.id).maybeSingle();
    if(error) throw error;
    if(!data){ K.pushToast('no cloud save yet'); return; }
    if(confirm('Replace LOCAL data with cloud save from ' + new Date(data.updated_at).toLocaleString() + '?')){
      K.state = norm(data.data); await loadPerms(); K.save(K.state); K.draw(); K.pushToast('cloud data loaded');
    }
  }catch(e){ K.pushToast('pull failed · ' + e.message); }
}
/* smart sync: fresh device auto-pulls; device with data asks once */
async function smartSync(){
  try{
    const c = await supa(); const s = await session(); if(!s) return;
    const { data } = await c.from('sync_blobs').select('data,updated_at').eq('user_id', s.user.id).maybeSingle();
    if(!data) return false;
    const local = K.state;
    if(localChecksCount(local) === 0 && (local.xp||0) === 0){
      K.state = norm(data.data);
      K.save(K.state);
      K.pushToast('synced from cloud · ' + localChecksCount(K.state) + ' checks');
    } else if(localChecksCount(local) > 0){
      if(confirm('This device has its own local data.\n\nOK = replace it with your cloud save\nCancel = keep local (use PUSH later to upload it)')){
        K.state = norm(data.data);
        K.save(K.state);
        K.pushToast('cloud save loaded');
      }
    }
    return true;
  }catch(e){ return false; }
}
/* ---------- full sync after sign-in · pulls cloud save, or seeds an empty cloud from this device.
   runs on EVERY sign-in path (gate, account view, fresh boot) so devices never miss the pull ---------- */
async function syncAfterSignIn(){
  try{
    const c = await supa(); const s = await session(); if(!s) return;
    const { data } = await c.from('sync_blobs').select('updated_at').eq('user_id', s.user.id).maybeSingle();
    if(!data){
      if(localChecksCount(K.state) > 0 || (K.state.xp||0) > 0){
        await push(true);
        K.pushToast('cloud was empty · local save uploaded');
      }
      return;
    }
    await smartSync();
  }catch(e){}
}
/* ---------- cloud backups · one-time table setup (run in Supabase SQL editor) ---------- */
const SYNC_HISTORY_SQL = `-- ===== Kadence · cloud backups (disaster recovery) =====
-- keeps the last 10 pushes per user · restore from Account → cloud backups
create table if not exists public.sync_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.sync_history enable row level security;
drop policy if exists "hist_own" on public.sync_history;
create policy "hist_own" on public.sync_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists sync_history_user_idx on public.sync_history (user_id, created_at desc);`;
/* ---------- backup list + restore ---------- */
async function listHistory(out){
  out.innerHTML = '<p class="muted" style="font-size:10px;margin:8px 0 0">loading backups…</p>';
  try{
    const c = await supa(); const s = await session(); if(!s) return;
    const { data, error } = await c.from('sync_history').select('id,data,created_at').eq('user_id', s.user.id).order('created_at', { ascending:false }).limit(10);
    if(error) throw error;
    if(!data || !data.length){ out.innerHTML = '<p class="muted" style="font-size:10px;margin:8px 0 0">no backups yet — one is created on every push.</p>'; return; }
    out.innerHTML = data.map(r => {
      const d = norm(r.data||{});
      const n = localChecksCount(d);
      return `<div class="histrow">
        <span class="histwhen">${new Date(r.created_at).toLocaleString()}</span>
        <span class="histinfo">${n} checks · ${d.xp||0} xp</span>
        <button class="btn mini primary" data-hrest="${r.id}">restore</button></div>`;
    }).join('');
    out.querySelectorAll('[data-hrest]').forEach(b => b.onclick = () => restoreBlob(b.dataset.hrest, out));
  }catch(e){
    out.innerHTML = `<p class="muted" style="font-size:10px;margin:8px 0 0">backups unavailable — ${esc(e.message||String(e))}. one-time setup: run this in the Supabase SQL editor:</p>
      <pre class="sqlbox">${esc(SYNC_HISTORY_SQL)}</pre>
      <div class="hrow" style="margin-top:8px"><button class="btn mini primary" id="hist-sql">copy sql</button><button class="btn mini" id="hist-retry">retry</button></div>`;
    const cp = out.querySelector('#hist-sql');
    if(cp) cp.onclick = async () => { try{ await navigator.clipboard.writeText(SYNC_HISTORY_SQL); K.pushToast('sql copied'); }catch{ K.pushToast('copy failed'); } };
    const rt = out.querySelector('#hist-retry');
    if(rt) rt.onclick = () => listHistory(out);
  }
}
async function restoreBlob(id, out){
  try{
    const c = await supa(); const s = await session(); if(!s) return;
    const { data, error } = await c.from('sync_history').select('data,created_at').eq('id', id).maybeSingle();
    if(error || !data){ K.pushToast('restore failed · ' + (error ? error.message : 'not found')); return; }
    const when = new Date(data.created_at).toLocaleString();
    if(!confirm(`Restore the backup from ${when}?\nYour CURRENT local data will be replaced, then pushed to the cloud.`)) return;
    K.state = norm(data.data);
    K.commit();
    await push(true);
    K.pushToast('backup restored · ' + when);
    if(out) listHistory(out);
  }catch(e){ K.pushToast('restore failed · ' + e.message); }
}
/* ---------- haptic tick on checks (mobile) ---------- */
document.addEventListener('click', e => {
  if(e.target.closest('.row,.hcard,.cell')){ if(navigator.vibrate) navigator.vibrate(8); }
}, true);
/* ---------- spotlight tutorial ---------- */
const TOUR = [
  { sel:'.a-beats .panel', t:'your beats', d:'tap a row to check today. the glow means alive; the flame is your streak.' },
  { sel:'.a-matrix .panel', t:'your memory', d:'months of truth. the past locks itself; today + yesterday stay yours.' },
  { sel:'.a-profile .panel', t:'your identity', d:'xp, ranks, freeze tokens, honors. consistency compounds.' },
  { sel:'.a-pulse .panel', t:'your proof', d:'the merged journey card turns your rhythm into a shareable poster.' },
  { sel:'.rail', t:'your cockpit', d:'switch views here — it lives at the bottom on phones.' },
];
function startTour(){
  if(localStorage.getItem('kadence.tour')) return;
  let i = 0, alive = true, lastSig = '';
  const ring = document.createElement('div'); ring.className = 'tour-ring';
  const card = document.createElement('div'); card.className = 'tour-card';
  document.body.appendChild(ring); document.body.appendChild(card);
  /* wait until the target stops moving (smooth scroll on mobile takes a while),
     then paint the ring exactly over it — keeps the spotlight synced to sections */
  function paint(r){
    ring.style.top = r.top-4+'px'; ring.style.left = r.left-4+'px';
    ring.style.width = r.width+8+'px'; ring.style.height = r.height+8+'px';
    ring.style.display = 'block';
  }
  function settle(el, tries){
    if(!alive) return;
    const r = el.getBoundingClientRect();
    const sig = [r.top,r.left,r.width,r.height].map(x => Math.round(x)).join(',');
    if(sig === lastSig || tries <= 0){ lastSig = ''; paint(r); }
    else { lastSig = sig; setTimeout(() => settle(el, tries-1), 110); }
  }
  function onResize(){ if(alive) place(); }
  function end(){
    alive = false;
    localStorage.setItem('kadence.tour','1');
    ring.remove(); card.remove();
    window.removeEventListener('resize', onResize);
  }
  function place(){
    const st = TOUR[i];
    const el = document.querySelector(st.sel);
    if(el){ el.scrollIntoView({ block:'center', behavior:'smooth' }); setTimeout(() => settle(el, 12), 320); }
    else ring.style.display = 'none';
    card.innerHTML = `<div class="tc-t">${st.t}</div><div class="tc-d">${st.d}</div>
      <div class="tc-row"><span class="tc-dots">${TOUR.map((_,j) => `<i class="${j===i?'on':''}"></i>`).join('')}</span>
      <span style="display:flex;gap:6px"><button class="btn mini" id="tskip">skip</button>
      <button class="btn mini primary" id="tnext">${i===TOUR.length-1?'done':'next'}</button></span></div>`;
    card.querySelector('#tskip').onclick = end;
    card.querySelector('#tnext').onclick = () => { i < TOUR.length-1 ? (i++, place()) : end(); };
  }
  window.addEventListener('resize', onResize);
  place();
}
/* ---------- styles ---------- */
const gateStyle = document.createElement('style');
gateStyle.textContent = `
body.gated .topbar,body.gated .shell,body.gated .strip{filter:blur(14px) saturate(1.15) brightness(.75);pointer-events:none;user-select:none}
.lgate{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;background:rgba(5,8,9,.22)}
.lcard{width:min(880px,94vw);max-height:92vh;overflow:auto;display:grid;grid-template-columns:1.05fr .95fr;border-radius:16px;
 border:1px solid color-mix(in srgb,var(--text) 14%,transparent);
 background:color-mix(in srgb,var(--surface) 52%,transparent);
 backdrop-filter:blur(22px) saturate(1.3);-webkit-backdrop-filter:blur(22px) saturate(1.3);
 box-shadow:0 30px 80px rgba(0,0,0,.55)}
.lleft{padding:30px;display:flex;flex-direction:column;gap:14px;background:linear-gradient(160deg,color-mix(in srgb,var(--accent) 14%,transparent),transparent 65%);border-right:1px solid color-mix(in srgb,var(--text) 10%,transparent)}
.lbrand{font-size:11px;letter-spacing:1px;color:var(--muted)}
.lbig{font-size:76px;font-weight:800;line-height:1;color:var(--text);text-shadow:0 4px 30px color-mix(in srgb,var(--accent) 35%,transparent)}
.lsub{font-size:12px;color:var(--text);opacity:.9}
.ltag{font-size:9px;letter-spacing:2px;text-transform:uppercase;color:var(--muted)}
.llad{margin-top:auto;display:flex;flex-direction:column;gap:4px;font-size:9px;color:var(--muted)}
.llad span{display:flex;justify-content:space-between;border-bottom:1px dashed color-mix(in srgb,var(--text) 12%,transparent);padding-bottom:3px}
.llad b{color:var(--accent);font-weight:600}
.lright{padding:30px;display:flex;flex-direction:column;gap:14px}
.ltop{display:flex;justify-content:space-between;align-items:center}
.ltop span:first-child{font-size:11px;letter-spacing:2px;text-transform:uppercase;color:var(--text)}
.lsq{width:36px;height:36px;background:var(--accent);color:var(--bg);border-radius:8px;display:flex;align-items:center;justify-content:center}
.lright input{background:color-mix(in srgb,var(--bg) 65%,transparent);border:1px solid var(--border);border-radius:8px;color:var(--text);font:inherit;font-size:13px;padding:11px 12px;outline:none}
.lright input:focus{border-color:var(--accent)}
.lbtn{background:var(--accent);color:var(--bg);border:none;border-radius:8px;padding:11px 14px;font:inherit;font-weight:700;cursor:pointer}
.lbtn.ghost{background:transparent;color:var(--accent);border:1px solid var(--accent)}
.llink{background:none;border:none;color:var(--muted);font:inherit;font-size:11px;cursor:pointer;text-align:left;padding:0}
.llink:hover{color:var(--accent)}
.ldet{margin-top:auto;display:flex;flex-direction:column;gap:5px;font-size:9px;color:var(--muted);border-top:1px solid color-mix(in srgb,var(--text) 12%,transparent);padding-top:10px}
.ldet span{display:flex;justify-content:space-between}
.wcard{width:min(560px,92vw);max-height:86vh;overflow:auto;border-radius:16px;border:1px solid color-mix(in srgb,var(--text) 14%,transparent);
 background:color-mix(in srgb,var(--surface) 55%,transparent);backdrop-filter:blur(22px) saturate(1.3);-webkit-backdrop-filter:blur(22px) saturate(1.3);
 padding:28px;display:flex;flex-direction:column;gap:16px;box-shadow:0 30px 80px rgba(0,0,0,.55)}
#wtxt{display:flex;flex-direction:column;gap:2px;font-size:12px;line-height:1.7;color:var(--text);min-height:0}
.wl.p{color:var(--accent)}
#wtxt + .lbtn,#wtxt ~ .lbtn{flex:none;margin-top:6px}
.awrap2{display:flex;flex-direction:column;gap:10px;max-width:680px}
.acard{background:color-mix(in srgb,var(--surface) 70%,transparent);border:1px solid var(--border);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:10px}
.acard.head{flex-direction:row;align-items:center;gap:12px}
.aava{width:46px;height:46px;flex:none;border-radius:12px;background:color-mix(in srgb,var(--accent) 15%,transparent);border:1px solid var(--accent);color:var(--accent);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:16px}
.aname{font-size:13px;font-weight:700;color:var(--text);display:block}
.achip{font-size:8px;letter-spacing:1px;border:1px solid var(--border);border-radius:4px;padding:2px 6px;color:var(--muted)}
.achip.own{border-color:var(--accent);color:var(--accent)}
.acard h3{margin:0;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:var(--muted)}
.gexl{display:flex;flex-wrap:wrap;gap:6px}
@media (max-width:760px){.lcard{grid-template-columns:1fr}.lleft{display:none}.wcard{padding:18px;max-height:80vh}#wtxt{font-size:11px}}`;
document.head.appendChild(gateStyle);
/* ---------- welcome boot card ---------- */
const wesc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function showWelcome(done){
  const old = document.getElementById('wgate'); if(old) old.remove();
  const st = K.state;
  const lines = [
    '> handshake accepted · ' + (email || 'guest'),
    '> clearance: ' + (st.admin ? 'OWNER' : 'USER'),
    '> syncing rhythm… ok',
    '',
    'welcome to kadence —',
    'a local-first habit tracker.',
    '',
    'tasks & hobbies are beats.',
    'check them daily · earn xp ·',
    'build streaks · climb ranks.',
    'miss a day? streaks break —',
    'freezes can save them.',
    '',
    'data stays on this device',
    'until you push it to your cloud.'
  ];
  const ov = document.createElement('div'); ov.className = 'lgate'; ov.id = 'wgate';
  ov.innerHTML = `<div class="wcard"><div id="wtxt"></div><button class="lbtn" id="win" style="display:none">enter the dashboard →</button></div>`;
  document.body.appendChild(ov);
  const box = ov.querySelector('#wtxt');
  let i = 0;
  const t = setInterval(() => {
    i++;
    box.innerHTML = lines.slice(0, i).map(l =>
      `<div class="wl${l.startsWith('>') ? ' p' : ''}">${l ? wesc(l) : '&nbsp;'}</div>`).join('');
    if(i >= lines.length){ clearInterval(t); ov.querySelector('#win').style.display = 'inline-block'; }
  }, 190);
  const finish = () => { clearInterval(t); ov.remove(); done(); };
  ov.querySelector('#win').onclick = finish;
  ov.querySelector('.wcard').addEventListener('click', e => {
    if(e.target.id === 'win') return;
    if(i < lines.length){ clearInterval(t); i = lines.length;
      box.innerHTML = lines.map(l => `<div class="wl${l.startsWith('>')?' p':''}">${l ? wesc(l) : '&nbsp;'}</div>`).join('');
      ov.querySelector('#win').style.display = 'inline-block'; }
  });
}
/* ---------- glass gate ---------- */
function showGate(){
  const old = document.getElementById('lgate'); if(old) old.remove();
  const now = new Date();
  const ov = document.createElement('div'); ov.className = 'lgate'; ov.id = 'lgate';
  ov.innerHTML = `<div class="lcard">
    <div class="lleft">
      <span class="lbrand">kadence_</span>
      <div>
        <div class="lbig">${String(now.getDate()).padStart(2,'0')}°</div>
        <div class="lsub">${now.toLocaleDateString(undefined,{weekday:'long', month:'long', day:'numeric'})}</div>
        <div class="ltag">build your rhythm · rain or shine</div>
      </div>
      <div class="llad">${LADDER.map(l => `<span><b>${l[0]}</b><i>${l[1]} xp</i></span>`).join('')}</div>
    </div>
    <div class="lright">
      <div class="ltop"><span>sign in</span>
        <span class="lsq"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/></svg></span></div>
      <input id="lemail" type="email" placeholder="email" autocomplete="email" enterkeyhint="next" autocapitalize="none">
      <input id="lpass" type="password" placeholder="password" autocomplete="current-password" enterkeyhint="go">
      <div class="hrow"><button class="lbtn" id="lin">sign in</button><button class="lbtn ghost" id="lup">create account</button></div>
      ${ALLOW_GUEST ? '<button class="llink" id="lguest">continue locally without an account →</button>' : ''}
      <div class="ldet">
        <span>storage <b>local-first</b></span>
        <span>sync <b>smart · auto</b></span>
        <span>your data <b>yours</b></span>
      </div>
    </div>
  </div>`;
  document.body.appendChild(ov);
  document.body.classList.add('gated');
  const enter = async (silent) => {
    ov.remove();
    await loadPerms();
    showWelcome(async () => {
      document.body.classList.remove('gated');
      await syncAfterSignIn();
      await loadPerms();
      K.draw();
      if(!silent) K.pushToast(K.state.admin ? 'owner clearance active' : 'signed in');
      startTour();
    });
  };
  ov.querySelector('#lin').onclick = async () => {
    const lm = lockMsg(); if(lm){ K.pushToast(lm); return; }
    try{ const c = await supa();
      const { error } = await c.auth.signInWithPassword({ email: ov.querySelector('#lemail').value.trim(), password: ov.querySelector('#lpass').value });
      if(error) throw error;
      await refresh(); failCount = 0; lockUntil = 0; enter(false);
    }catch(e){ registerFail(); console.warn('sign-in failed', e); K.pushToast('sign-in failed'); }
  };
  ov.querySelector('#lup').onclick = async () => {
    const lm = lockMsg(); if(lm){ K.pushToast(lm); return; }
    if((ov.querySelector('#lpass').value||'').length < 8){ K.pushToast('password · minimum 8 characters'); return; }
    try{ const c = await supa();
      const { error } = await c.auth.signUp({ email: ov.querySelector('#lemail').value.trim(), password: ov.querySelector('#lpass').value });
      if(error) throw error;
      await refresh();
      if(email){ failCount = 0; lockUntil = 0; enter(false); } else K.pushToast('check your email to confirm');
    }catch(e){ registerFail(); console.warn('sign-up failed', e); K.pushToast('sign-up failed'); }
  };
  const g = ov.querySelector('#lguest');
  if(g) g.onclick = () => { localStorage.setItem('kadence.guest','1'); K.state.admin = false; K.state.perms = K.state.perms || {}; K.save(K.state); document.body.classList.remove('gated'); ov.remove(); K.pushToast('local mode · no account'); startTour(); };
}
/* ---------- database lockdown kit v2 · RLS policies (generic — no emails anywhere) ----------
   owner bootstrap lives in README.md (owner section) — never shown to non-owner users in-app. */
const LOCKDOWN_SQL = `-- ===== Kadence lockdown v2 · ownership = grants.perms.owner flag =====
-- step 0 - helper: is the current signed-in user the owner? (security definer avoids RLS recursion)
create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.grants g
    where g.email = auth.jwt()->>'email' and g.perms->>'owner' = 'true'
  );
$$;
revoke execute on function public.is_owner() from public;
grant execute on function public.is_owner() to authenticated;

-- step 1 - sync_blobs: users touch only their own row; owner may moderate (delete)
alter table public.sync_blobs enable row level security;
drop policy if exists "blob_select_own" on public.sync_blobs;
create policy "blob_select_own" on public.sync_blobs for select using (auth.uid() = user_id);
drop policy if exists "blob_insert_own" on public.sync_blobs;
create policy "blob_insert_own" on public.sync_blobs for insert with check (auth.uid() = user_id);
drop policy if exists "blob_update_own" on public.sync_blobs;
create policy "blob_update_own" on public.sync_blobs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "blob_delete_own" on public.sync_blobs;
create policy "blob_delete_own" on public.sync_blobs for delete using (auth.uid() = user_id);
drop policy if exists "blob_delete_owner" on public.sync_blobs;
create policy "blob_delete_owner" on public.sync_blobs for delete using (public.is_owner());

-- step 2 - grants: read own (+ owner reads all); ONLY the owner writes
alter table public.grants enable row level security;
drop policy if exists "grants_read_own" on public.grants;
create policy "grants_read_own" on public.grants for select using (auth.jwt()->>'email' = email or public.is_owner());
drop policy if exists "grants_owner_write" on public.grants;
drop policy if exists "grants_read_all" on public.grants;
create policy "grants_owner_write" on public.grants for all using (public.is_owner()) with check (public.is_owner());

-- step 3 - anonymous requests: with RLS on and no anon policies, logged-out calls see 0 rows.

-- step 4 - oversight rpc (owner-only; returns every user's progress to the owner)
create or replace function admin_user_overview()
returns table(user_id uuid, email text, updated_at timestamptz, data jsonb)
language sql security definer set search_path = public as $$
  select s.user_id, u.email::text, s.updated_at, s.data::jsonb
  from public.sync_blobs s
  left join auth.users u on u.id = s.user_id
  where public.is_owner();
$$;
revoke execute on function admin_user_overview() from public;
grant execute on function admin_user_overview() to authenticated;

-- step 5 - guardrails · blob size cap (500kb) · server timestamps · server-side history prune
alter table public.sync_blobs drop constraint if exists blob_size_cap;
alter table public.sync_blobs add constraint blob_size_cap check (pg_column_size(data) < 512000) not valid;
alter table public.sync_history drop constraint if exists hist_size_cap;
alter table public.sync_history add constraint hist_size_cap check (pg_column_size(data) < 512000) not valid;

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;
drop trigger if exists sync_blobs_touch on public.sync_blobs;
create trigger sync_blobs_touch before insert or update on public.sync_blobs
for each row execute function public.touch_updated_at();

create or replace function public.prune_history() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.sync_history
  where user_id = new.user_id
    and id not in (select id from public.sync_history where user_id = new.user_id order by created_at desc limit 10);
  return null;
end $$;
drop trigger if exists sync_history_prune on public.sync_history;
create trigger sync_history_prune after insert on public.sync_history
for each statement execute function public.prune_history();

-- step 6 - grants email hardening · one row per email, case-insensitive
create unique index if not exists grants_email_lower_idx on public.grants (lower(email));`;

let oCache = null;

function blobStats(s){
  const total = Object.values(s.checks||{}).reduce((n,m) => n + Object.keys(m).length, 0);
  let best = 0;
  for(const h of (s.habits||[])){ const b = bestStreak(s,h); if(b > best) best = b; }
  return {
    total, best,
    rank: rankOf(s.xp||0)[1], xp: s.xp||0,
    active: (s.habits||[]).filter(h => !h.archived).length,
    perfect: Object.keys(s.perfDays||{}).length,
    trophies: (s.trophies||[]).length,
    month: monthCompletion(s),
  };
}

function oversightUser(u){
  const s = u.blob, t = blobStats(s), key = toKey(new Date());
  const habits = (s.habits||[]).filter(h => !h.archived).map(h => {
    const due = isDue(h, new Date());
    const stateTxt = h.schedule.type === 'weekly'
      ? `${weekCount(s,h)}/${h.schedule.target}× wk`
      : due ? (checksOn(s,h.id,key) ? 'done today' : 'pending') : 'rest day';
    return `<div class="ovline"><i class="k ${kindOf(h)==='hobby'?'h':'t'}">${kindOf(h)==='hobby'?'H':'T'}</i>
      <span class="ovname">${esc(h.name)}</span><span>${ICON.flame}${currentStreak(s,h)}d · ${stateTxt}</span></div>`;
  }).join('') || '<p class="muted" style="margin:0">no habits</p>';
  const goals = (s.goals||[]).map(g =>
    `<div class="ovline"><i class="k g">G</i><span class="ovname">${esc(g.name)}</span><span>${goalProgress(s,g)}/${g.target} ${g.period}${goalLocked(s,g)?' · locked':''}</span></div>`
  ).join('') || '<p class="muted" style="margin:0">no goals</p>';
  const when = u.at ? new Date(u.at).toLocaleString() : 'never synced';
  return `<details class="ovu">
    <summary><span class="ovmail">${esc(u.email || 'deleted user · ' + String(u.uid).slice(0,8))}</span><span class="ovat">${when}</span></summary>
    <div class="ovbody">
      <div class="ovstats">
        <span class="ovchip">rank <b>${t.rank}</b></span>
        <span class="ovchip">xp <b>${t.xp}</b></span>
        <span class="ovchip">checks <b>${t.total}</b></span>
        <span class="ovchip">best streak <b>${t.best}d</b></span>
        <span class="ovchip">month <b>${t.month}%</b></span>
        <span class="ovchip">active <b>${t.active}</b></span>
        <span class="ovchip">perfect days <b>${t.perfect}</b></span>
        <span class="ovchip">trophies <b>${t.trophies}</b></span>
      </div>
      <div class="ovsec"><b>habits</b>${habits}</div>
      <div class="ovsec"><b>goals</b>${goals}</div>
      <div class="ovtools"><button class="btn mini" data-oraw="${u.uid}">copy raw json</button>
        <button class="btn mini danger" data-odel="${u.uid}">delete cloud data</button></div>
    </div>
  </details>`;
}

function drawOversight(out){
  if(!oCache) return;
  const si = out.parentElement.querySelector('#osearch');
  const q = ((si && si.value) || '').trim().toLowerCase();
  const rows = oCache
    .filter(u => !q || String(u.email||'').toLowerCase().includes(q) || String(u.uid).toLowerCase().includes(q))
    .sort((a,b) => new Date(b.at||0) - new Date(a.at||0));
  const totalChecks = oCache.reduce((n,u) => n + (Object.values(u.blob.checks||{}).reduce((a,mm) => a + Object.keys(mm).length, 0)), 0);
  const lastActive = oCache.length ? oCache.reduce((a,u) => new Date(u.at||0) > new Date(a.at||0) ? u : a).at : null;
  out.innerHTML = `<div class="ovstats" style="margin:8px 0">
      <span class="ovchip">users <b>${oCache.length}</b></span>
      <span class="ovchip">total checks <b>${totalChecks}</b></span>
      <span class="ovchip">last active <b>${lastActive ? new Date(lastActive).toLocaleDateString() : '—'}</b></span>
    </div>
    <div class="hrow" style="justify-content:space-between">
      <span class="muted" style="font-size:9px">${rows.length} shown · owner tools</span>
      <button class="btn mini" id="orefresh">refresh</button></div>
    <div class="ovlist">${rows.map(oversightUser).join('') || '<p class="muted empty">no matching users</p>'}</div>`;
  out.querySelector('#orefresh').onclick = () => loadOversight(out);
}

function oversightHelp(msg){
  return `<p class="muted" style="font-size:10px;margin:0 0 6px">could not load roster — ${esc(msg)}</p>
    <p class="muted" style="font-size:10px;margin:0 0 6px">one-time setup: run the lockdown kit (Account → owner tools → database lockdown v2) in the Supabase SQL editor, then press reload.</p>
    <div class="hrow" style="margin-top:8px">
      <button class="btn mini primary" id="osqlcopy">copy lockdown sql</button>
      <button class="btn mini" id="oretry">reload</button>
    </div>`;
}

async function loadOversight(out){
  out.innerHTML = '<p class="muted" style="font-size:10px">loading roster…</p>';
  try{
    const c = await supa();
    const { data, error } = await c.rpc('admin_user_overview');
    if(error) throw error;
    oCache = (data||[]).map(r => ({ uid:r.user_id, email:r.email, at:r.updated_at, blob:norm(r.data||{}) }));
    drawOversight(out);
  }catch(e){
    oCache = null;
    out.innerHTML = oversightHelp(e.message || String(e));
    out.querySelector('#osqlcopy').onclick = async () => {
      try{ await navigator.clipboard.writeText(LOCKDOWN_SQL); K.pushToast('sql copied'); }
      catch{ K.pushToast('copy failed — select manually'); }
    };
    out.querySelector('#oretry').onclick = () => loadOversight(out);
  }
}
/* ---------- account room ---------- */
K.views.account = function(el){
  if(!configured()){
    el.innerHTML = panel('account', `<div class="awrap2"><div class="acard"><h3>cloud</h3><p class="muted" style="margin:0;font-size:11px">not configured — paste your Supabase URL + anon key at the top of <b>js/cloud.js</b>. Kadence works 100% without it.</p></div></div>`);
    return;
  }
  if(!email){
    el.innerHTML = panel('account', `<div class="awrap2">
      <div class="acard"><h3><svg class="sumic" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 5-5.5 8-5.5s6.5 1.5 8 5.5"/></svg>sign in · optional</h3>
        <p class="desc muted">adds cross-device sync + (for the owner) admin powers.</p>
        <label class="fld"><span>email</span><input id="aemail" type="email" placeholder="you@example.com" autocomplete="email" enterkeyhint="next" autocapitalize="none"></label>
        <label class="fld"><span>password</span><input id="apass" type="password" placeholder="••••••••" autocomplete="current-password" enterkeyhint="go"></label>
        <button class="btn primary wfull" id="ain">sign in</button>
        <button class="btn ghostb wfull" id="aup">create account</button>
      </div></div>`);
    el.querySelector('#ain').onclick = async () => {
      const lm = lockMsg(); if(lm){ K.pushToast(lm); return; }
      try{ const c = await supa();
        const { error } = await c.auth.signInWithPassword({ email: el.querySelector('#aemail').value.trim(), password: el.querySelector('#apass').value });
        if(error) throw error;
        await refresh(); await loadPerms(); failCount = 0; lockUntil = 0;
        K.pushToast(K.state.admin ? 'owner clearance active' : 'signed in');
        await syncAfterSignIn();   /* pull cloud save · or seed an empty cloud from this device */
        await loadPerms(); K.draw();
      }catch(e){ registerFail(); console.warn('sign-in failed', e); K.pushToast('sign-in failed'); }
    };
    el.querySelector('#aup').onclick = async () => {
      const lm = lockMsg(); if(lm){ K.pushToast(lm); return; }
      if((el.querySelector('#apass').value||'').length < 8){ K.pushToast('password · minimum 8 characters'); return; }
      try{ const c = await supa();
        const { error } = await c.auth.signUp({ email: el.querySelector('#aemail').value.trim(), password: el.querySelector('#apass').value });
        if(error) throw error;
        await refresh(); await loadPerms(); failCount = 0; lockUntil = 0; K.pushToast('check your email to confirm');
        if(email) await syncAfterSignIn();
        K.draw();
      }catch(e){ registerFail(); console.warn('sign-up failed', e); K.pushToast('sign-up failed'); }
    };
    return;
  }
  const st = K.state;
  const ini = (email[0]||'K').toUpperCase();
  const exl = K.effects || [];
  const cur = st.perms || {};
  const curAll = cur.effects === 'all';
  const curList = Array.isArray(cur.effects) ? cur.effects : (curAll ? exl.map(e => e.id) : []);
  const prof = st.profile || { name:'guest', avatar:null };
  el.innerHTML = panel('account', `<div class="awrap2">
    <div class="acard head">
      <div class="aava">${prof.avatar ? `<img src="${esc(prof.avatar)}" alt="">` : ini}</div>
      <div style="flex:1;min-width:0">
        <span class="aname">${esc(prof.name || 'guest')}</span>
        <span class="muted" style="font-size:10px">${esc(email)}</span>
      </div>
      <span class="achip${st.admin?' own':''}">${st.admin?'OWNER':'USER'}</span>
      <button class="btn mini" id="aprof" title="edit name & avatar">edit profile</button>
      <button class="btn danger" id="aout">sign out</button>
    </div>
    <div class="acard">
      <h3><svg class="sumic" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3v12m0 0l-4-4m4 4l4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>cloud sync</h3>
      <div class="syncline"><span class="dot ok"></span><span id="synctime"></span></div>
      <div class="hrow">
        <button class="btn primary" id="apush">push to cloud</button>
        <button class="btn" id="apull">pull (overwrite local)</button>
        <button class="btn" id="async">sync now</button>
        <button class="btn" id="tour">replay tutorial</button>
      </div>
      <p class="muted" style="margin:0;font-size:9px">auto-push on · sync runs on every sign-in · empty devices can never erase a cloud save with records</p>
    </div>
    <details class="acard">
      <summary><span class="sl"><svg class="sumic" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.4"/><circle cx="8" cy="17" r="2.4"/></svg>cloud backups · last 10 pushes</summary>
      <p class="muted" style="margin:0 0 8px;font-size:9px">every push snapshots your save here — if a device ever overwrites the cloud with empty data, restore any snapshot below. one-time setup: create the backups table via the button after the first load attempt.</p>
      <div class="hrow"><button class="btn primary" id="hview">view backups</button></div>
      <div id="hist-out"></div>
    </details>
    <div class="acard">
      <h3><svg class="sumic" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1.3" fill="currentColor" stroke="none"/><circle cx="14" cy="8.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="15.5" cy="13" r="1.3" fill="currentColor" stroke="none"/></svg>appearance</h3>
      <div class="athemes">${(K.themes||[]).map(t => {
        const un = K.themeUnlocked(st, t);
        const sw = t.id==='custom' ? t.sw : t.sw;
        return `<button class="ath${(st.theme||'kadence')===t.id?' on':''}${un?'':' locked'}" data-at="${t.id}" title="${t.name}${un?'':' · locked'}">
          <span class="sw">${sw.map(c => `<i style="background:${c}"></i>`).join('')}</span></button>`; }).join('')}</div>
      <p class="muted" style="margin:0;font-size:9px">tap a palette to switch instantly · full studio + glow effects live in Setup</p>
    </div>
    <div class="acard">
      <h3><svg class="sumic" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="M9 12l2 2 4-4"/></svg>security & privacy</h3>
      <ul class="seclist">
        <li>local-first — your beats live on this device and nowhere else until you push</li>
        <li>row-level security — even with the public anon key, nobody can read your rows</li>
        <li>owner identity is verified server-side — never stored in this page's code</li>
        <li>passwords hashed by Supabase auth · sign-ins throttled against brute force</li>
      </ul>
    </div>
    ${st.admin ? `<details class="acard">
      <summary><span class="sl"><svg class="sumic" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.4"/><circle cx="8" cy="17" r="2.4"/></svg>owner · grant permissions</span></summary>
      <p class="muted" style="margin:0 0 8px;font-size:9px">ranks auto-unlock effects (OPERATOR rainfall+heartbeat · SPECIALIST spark+comet · COMMANDER foil · LEGEND aurora · ROOT halo). grants stack on top — type an email to load its current grants, adjust, save.</p>
      <input id="gemail" placeholder="user email" inputmode="email" enterkeyhint="done" autocapitalize="none" autocomplete="off" spellcheck="false" style="background:var(--bg);border:1px solid var(--border);border-radius:8px;color:var(--text);font:inherit;padding:10px;width:100%">
      <div class="hrow" style="margin-top:8px">
        <label class="btn" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="gpast"> past editing</label>
        <label class="btn" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="gall"> ALL effects</label>
        <label class="btn" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="gthemes"> ALL exclusive themes</label>
      </div>
      <div class="gexl" style="margin-top:8px">${exl.map(e => `
        <label class="btn" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-ex="${e.id}"> ${e.name}</label>`).join('')}
      </div>
      <div class="hrow" style="margin-top:8px">
        <button class="btn primary" id="gsave">grant / update</button>
        <button class="btn danger" id="grevoke">revoke all</button>
      </div>
    </details>` : ''}
    ${st.admin ? `<details class="acard">
      <summary><span class="sl"><svg class="sumic" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="M9 12l2 2 4-4"/></svg>owner · database lockdown v2 (RLS)</span></summary>
      <p class="muted" style="margin:0 0 8px;font-size:9px">v2 · ownership is now a server-side flag — your email no longer appears in any policy or client code. run this ONCE in the Supabase SQL editor (replaces v1 policies): users touch only their own data, only the owner writes grants, owner can moderate cloud saves.</p>
      <pre class="sqlbox">${esc(LOCKDOWN_SQL)}</pre>
      <div class="hrow" style="margin-top:8px"><button class="btn mini primary" id="locksql-copy">copy sql</button></div>
    </details>` : ''}
    ${st.admin ? `<details class="acard">
      <summary><span class="sl"><svg class="sumic" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1.2-3.4 4-5 6.5-5s5.3 1.6 6.5 5"/><circle cx="17.5" cy="9" r="2.8"/><path d="M16 15.2c2.3.2 4.5 1.7 5.5 4.8"/></svg>owner · user oversight</span></summary>
      <p class="muted" style="margin:0;font-size:9px">progress of every synced user — security checks, reports, and data deletion requests (owner can delete a user's cloud save).</p>
      <div class="hrow">
        <button class="btn primary" id="oroster">view user progress</button>
      </div>
      <input id="osearch" placeholder="filter by email…" enterkeyhint="search" autocapitalize="none" autocomplete="off" spellcheck="false"
        style="background:var(--bg);border:1px solid var(--border);border-radius:8px;color:var(--text);font:inherit;padding:10px;width:100%">
      <div id="oroster-out"></div>
    </details>` : ''}
  </div>`);
  el.querySelector('#aprof').onclick = () => K.openProfileEditor(st);
  el.querySelector('#aout').onclick = async () => {
    try{ const c = await supa(); await c.auth.signOut(); }catch(e){}
    email = null; K.state.admin = false; K.state.perms = {}; K.commit(); /* access audit strips granted effects */
    localStorage.removeItem('kadence.guest');
    document.querySelector('[data-view="dash"]').click();
    showGate();
  };
  el.querySelector('#apush').onclick = () => push(false);
  el.querySelector('#apull').onclick = () => pull();
  el.querySelector('#hview').onclick = () => {
    const out = el.querySelector('#hist-out');
    if(!out.innerHTML.trim()) listHistory(out);
  };
  el.querySelector('#async').onclick = async () => {
    K.pushToast('syncing…');
    await push(true);
    await smartSync();
    K.pushToast('sync complete · ' + syncAgoText());
  };
  const stEl = el.querySelector('#synctime');
  if(stEl) stEl.textContent = syncAgoText();
  el.querySelector('#tour').onclick = () => { localStorage.removeItem('kadence.tour'); document.querySelector('[data-view="dash"]').click(); startTour(); };
  el.querySelectorAll('[data-at]').forEach(b => b.onclick = () => {
    const t = (K.themes||[]).find(t => t.id === b.dataset.at);
    if(!t) return;
    if(!K.themeUnlocked(st, t)){ K.pushToast('locked · reach COMMANDER or be granted by the owner'); return; }
    K.setTheme(t.id); K.pushToast('theme · ' + t.name);
  });
  if(st.admin){
    /* load a user's existing grants into the form so edits never wipe unrelated permissions */
    const applyPermsToForm = p => {
      p = p || {};
      el.querySelector('#gpast').checked = !!p.pastEdit;
      el.querySelector('#gall').checked = p.effects === 'all';
      el.querySelector('#gthemes').checked = p.exThemes === 'all';
      const list = Array.isArray(p.effects) ? p.effects : (p.effects === 'all' ? exl.map(e => e.id) : []);
      el.querySelectorAll('[data-ex]').forEach(cb => cb.checked = list.includes(cb.dataset.ex));
    };
    const fetchGrants = async em => {
      try{ const c = await supa();
        const { data } = await c.from('grants').select('perms').eq('email', em).maybeSingle();
        applyPermsToForm((data && data.perms) || {});
        K.pushToast((data ? 'current grants loaded · ' : 'no existing grants · ') + em);
      }catch(e){ K.pushToast('could not load grants · ' + e.message); }
    };
    el.querySelector('#gemail').addEventListener('change', () => {
      const em = el.querySelector('#gemail').value.trim().toLowerCase();
      if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) fetchGrants(em);
    });
    el.querySelector('#gall').addEventListener('change', e => {
      if(e.target.checked) el.querySelectorAll('[data-ex]').forEach(cb => cb.checked = true);
    });
    el.querySelector('#gsave').onclick = async () => {
      const em = el.querySelector('#gemail').value.trim().toLowerCase(); if(!em) return;
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){ K.pushToast('enter a valid email'); return; }
      const gall = el.querySelector('#gall').checked;
      const list = [...el.querySelectorAll('[data-ex]')].filter(c => c.checked).map(c => c.dataset.ex);
      const perms = { pastEdit: el.querySelector('#gpast').checked, effects: gall ? 'all' : list };
      if(el.querySelector('#gthemes').checked) perms.exThemes = 'all';
      try{ const c = await supa();
        const { error } = await c.from('grants').upsert({ email: em, perms });
        if(error) throw error;
        K.pushToast('granted · ' + em);
      }catch(e){ K.pushToast('grant failed · ' + e.message); }
    };
    el.querySelector('#grevoke').onclick = async () => {
      const em = el.querySelector('#gemail').value.trim().toLowerCase(); if(!em) return;
      try{ const c = await supa();
        const { error } = await c.from('grants').delete().eq('email', em);
        if(error) throw error;
        K.pushToast('revoked · ' + em);
      }catch(e){ K.pushToast('revoke failed · ' + e.message); }
    };
    el.querySelector('#locksql-copy').onclick = async () => {
      try{ await navigator.clipboard.writeText(LOCKDOWN_SQL); K.pushToast('rls sql copied — paste into supabase sql editor'); }
      catch{ K.pushToast('copy failed — select manually'); }
    };
    const oout = el.querySelector('#oroster-out');
    el.querySelector('#oroster').onclick = () => loadOversight(oout);
    el.querySelector('#osearch').addEventListener('input', () => { if(oCache) drawOversight(oout); });
    oout.addEventListener('click', async e => {
      const b = e.target.closest('[data-oraw]');
      if(b){
        const u = (oCache||[]).find(x => x.uid === b.dataset.oraw); if(!u) return;
        navigator.clipboard.writeText(JSON.stringify(u.blob, null, 2))
          .then(() => K.pushToast('raw json copied'))
          .catch(() => K.pushToast('copy failed'));
        return;
      }
      const del = e.target.closest('[data-odel]');
      if(del){
        const u = (oCache||[]).find(x => x.uid === del.dataset.odel); if(!u) return;
        if(!confirm(`Delete ALL cloud data for ${u.email || u.uid}?\nTheir device copy is untouched. This cannot be undone.`)) return;
        try{
          const c = await supa();
          const { error } = await c.from('sync_blobs').delete().eq('user_id', u.uid);
          if(error) throw error;
          K.pushToast('cloud data deleted · ' + (u.email || u.uid));
          loadOversight(oout);
        }catch(err){ K.pushToast('delete failed · ' + err.message); }
      }
    });
  }
};
/* auto-push */
K.subscribe(() => {
  if(!email) return;
  clearTimeout(timer);
  timer = setTimeout(() => push(true), 2500);
});
/* flush pending sync when the tab/app closes */
window.addEventListener('pagehide', () => {
  if(email && navigator.onLine){ clearTimeout(timer); push(true, true); }
});
function syncAgoText(){
  try{
    const t = +(localStorage.getItem('kadence.lastPush')||0);
    if(!t) return 'never pushed · auto-push arms on change';
    const s = Math.round((Date.now()-t)/1000);
    return 'last push · ' + (s<60 ? s+'s ago' : s<3600 ? Math.round(s/60)+'m ago' : s<86400 ? Math.round(s/3600)+'h ago' : Math.round(s/86400)+'d ago');
  }catch{ return ''; }
}
/* boot */
K.draw();
if(!configured()){ K.state.admin = false; K.save(K.state); startTour(); }
if(configured()){
  refresh().then(async () => {
    if(email){ await loadPerms(); await syncAfterSignIn(); await loadPerms(); K.draw(); startTour(); }
    else if(ALLOW_GUEST && localStorage.getItem('kadence.guest')){ K.state.admin = false; K.state.perms = K.state.perms || {}; K.save(K.state); startTour(); }
    else showGate();
  }).catch(() => {});
}
console.info('Kadence cloud v3.3 loaded');
