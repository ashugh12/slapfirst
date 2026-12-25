// GitHub Pages has no Python server. Preserve play with browser-local scores.
(() => {
  const config = window.SLAPFIRST_CONFIG || {};
  const countryOf = { USA:'US', CHN:'CN', IND:'IN', RUS:'RU', FRA:'FR', GBR:'GB', DEU:'DE' };
  const key = 'slapfirst-pages-scores-v1';
  let memory = {};
  function read() {
    try { return JSON.parse(localStorage.getItem(key) || '{}'); } catch { return memory; }
  }
  function save(value) {
    memory = value;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }
  function metrics(leader, rows) {
    const entry = rows[leader] || {};
    const same = entry[countryOf[leader]] || 0;
    return {same, other: Object.values(entry).reduce((a,b)=>a+b,0)-same};
  }
  async function request(path, options = {}) {
    if (!config.staticSite) return fetch(path, options);
    const url = new URL(path, location.origin);
    const rows = read();
    let result;
    if (url.pathname === '/api/metrics') {
      result = metrics(url.searchParams.get('leader'), rows);
    } else if (url.pathname === '/api/leaderboard') {
      result = Object.keys(countryOf).map(leader => ({
        leader, total: Object.values(rows[leader] || {}).reduce((a,b)=>a+b,0)
      })).sort((a,b)=>b.total-a.total || a.leader.localeCompare(b.leader));
    } else if (url.pathname === '/api/slap' && options.method === 'POST') {
      const {leader,country} = JSON.parse(options.body);
      if (!countryOf[leader] || !/^[A-Z]{2}$/.test(country)) return new Response('{}',{status:400});
      rows[leader] ||= {};
      rows[leader][country] = (rows[leader][country] || 0) + 1;
      save(rows);
      result = metrics(leader,rows);
    } else return new Response('{}',{status:404});
    return new Response(JSON.stringify(result), {status:200,headers:{'Content-Type':'application/json'}});
  }
  window.SlapData = {request, shared: !config.staticSite};
  const badge = document.querySelector('#visitBadge');
  const status = document.querySelector('#visitStatus');
  if (config.staticSite && config.visitCounterPath && badge) {
    badge.referrerPolicy = 'no-referrer';
    badge.onload = () => { badge.hidden=false; if(status) status.hidden=true; };
    badge.onerror = () => { if(status) status.textContent='Visit counter unavailable'; };
    badge.src = 'https://hits.sh/' + config.visitCounterPath + '.svg?style=flat-square&label=Visits';
  } else if (status) status.textContent = 'Visits counted on the published site';
})();
