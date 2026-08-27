(function(){
  var m = document.createElement('div'); m.id = 'harness';
  try{
    var out = [];
    out.push('vendor:' + (window.supabase && window.supabase.createClient ? 'ok' : 'no'));
    out.push('repair-btn:' + (document.querySelector('.rrepair') ? 'yes' : 'NO'));
    out.push('inline-form:' + (document.querySelector('.add.inline') ? 'yes' : 'NO'));
    out.push('manifest-shortcuts:' + (navigator.serviceWorker && 'shortcuts' in navigator.serviceWorker ? 'supported' : 'n/a'));
    var mmin = document.getElementById('mmin');
    out.push('matrix-min-btn:' + (mmin ? 'yes' : 'NO'));
    m.textContent = out.join(' | ');
  }catch(e){ m.textContent = 'ERR ' + e.message; }
  document.body.appendChild(m);
})();