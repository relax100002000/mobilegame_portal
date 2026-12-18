/* 卡厄思夢境 簡易組隊：3 位戰鬥員＋各配 1 位夥伴
 * 依賴 index.html 的全域：D, owned, has, im, esc, sigOf, EGO, pushedHash
 */
const TEAM = (() => {
  const ROLE = c => c.cl === '守衛' ? 'tank' : c.cl === '操控師' ? 'sup' : 'dps';
  const RL = {tank:'守衛', sup:'操控師', dps:'輸出'};
  function cScore(c, eg){
    let s = {5:10, 4:6, 3:3}[c.r] + owned.c[c.i] * 1.5;
    if (c.bt !== '常駐') s += 2;
    if (eg && c.eg === eg) s += 6;
    return s;
  }
  function pScore(p, c){
    let s = {5:6, 4:3, 3:1}[p.r] + owned.p[p.i];
    if (p.cl === c.cl) s += 8; else s -= 20;   // 被動只對同職業生效
    if (sigOf(p, c)) s += 10;
    return s;
  }
  function pick(){
    const mode = document.getElementById('tmMode').value, eg = document.getElementById('tmEg').value;
    const own = D.c.filter(c => has('c', c.i)).map(c => ({c, sc:cScore(c, eg), role:ROLE(c)})).sort((a, b) => b.sc - a.sc);
    const team = [], used = new Set();
    const take = (f, n) => { for (const u of own){ if (n <= 0) break; if (used.has(u.c.i) || !f(u)) continue; team.push(u); used.add(u.c.i); n--; } };
    if (mode === 'bal'){ take(u => u.role === 'tank', 1); take(u => u.role === 'sup', 1); take(u => u.role === 'dps', 1); }
    else if (mode === 'atk'){ take(u => u.role !== 'dps', 1); take(u => u.role === 'dps', 2); }
    take(() => true, 3 - team.length);
    // 夥伴：依序從分數最高的組合分配，不重複
    const pus = new Set(), parts = D.p.filter(p => has('p', p.i));
    const pairs = [];
    team.forEach(u => parts.forEach(p => pairs.push({u, p, s:pScore(p, u.c)})));
    pairs.sort((a, b) => b.s - a.s);
    for (const x of pairs){ if (x.u.p || pus.has(x.p.i) || x.s < 0) continue; x.u.p = x.p; x.u.ps = x.s; pus.add(x.p.i); }
    return {team, own, parts};
  }
  function mem(u){
    const c = u.c, p = u.p;
    return `<div class="pair"><div class="tm-mem" data-goto="c-${c.i}"><img src="${im(c.img[2] || c.img[0])}" alt=""><span class="tm-tag ${u.role === 'dps' ? 't-dps' : u.role === 'tank' ? 't-own' : 't-friend'}">${RL[u.role]}</span> <span class="eg eg-${c.eg}">${esc(c.eg)}</span>
      <div class="tm-nm"><b>${esc(c.n)}</b> 突破${owned.c[c.i]}</div></div>
      ${p ? `<div class="ptn" data-goto="p-${p.i}"><img src="${im(p.img[2] || p.img[0])}" alt="">${esc(p.n)}<br>突破${owned.p[p.i]}${sigOf(p, c) ? '<br><span class="tm-tag t-dps">專屬</span>' : ''}</div>` : '<div class="ptn" style="color:var(--sub)">（無同職業夥伴）</div>'}</div>`;
  }
  function render(){
    const out = document.getElementById('teamOut'), info = document.getElementById('teamInfo');
    const {team, own, parts} = pick();
    if (team.length < 1){ out.innerHTML = '<div class="msg">請先在「戰鬥員」分頁勾選持有的戰鬥員。</div>'; info.innerHTML = ''; return; }
    info.innerHTML = `持有戰鬥員 ${own.length} 位（守衛 ${own.filter(u => u.role === 'tank').length}・操控師 ${own.filter(u => u.role === 'sup').length}・輸出 ${own.filter(u => u.role === 'dps').length}）、夥伴 ${parts.length} 位。<br>
      戰鬥員分數＝稀有度（5★10・4★6）＋突破 ×1.5＋限定 +2＋指定屬性 +6；前鋒／遊俠／獵人／奧義師算輸出。
      夥伴：被動只對同職業生效，所以只配同職業；專屬夥伴 +10，再看稀有度與突破，不重複分配。實際隊伍請依關卡與卡組調整，僅供參考。`;
    let h = `<div class="tm-card main"><div class="tm-head"><span class="tm-b ok">推薦隊伍</span><small style="color:var(--sub)">${team.length} 人｜${team.map(u => u.c.eg).join('・')}</small></div>
      <div class="tm-mems">${team.map(mem).join('')}</div>
      <table class="tm-w"><tr><th>戰鬥員</th><th>職業</th><th>屬性</th><th>EGO 技能</th><th>夥伴被動</th></tr>
      ${team.map(u => `<tr><td>${esc(u.c.n)}</td><td>${esc(u.c.cl)}</td><td>${esc(u.c.eg)}</td><td>${esc(u.c.eps ? u.c.eps.n : '-')}</td><td class="tm-plan">${u.p ? esc(u.p.c1[owned.p[u.p.i]].split('\n')[0]) : '-'}</td></tr>`).join('')}</table></div>`;
    const ids = new Set(team.map(u => u.c.i));
    for (const r of ['tank', 'sup', 'dps']){
      const rest = own.filter(u => u.role === r && !ids.has(u.c.i)).slice(0, 8);
      if (rest.length) h += `<div class="tm-card"><div class="tm-head"><span class="tm-b mid">候補・${RL[r]}</span></div><div class="tm-mems">${rest.map(u => `<div class="tm-mem" data-goto="c-${u.c.i}"><img src="${im(u.c.img[2] || u.c.img[0])}" alt=""><div class="tm-nm">${esc(u.c.n)}</div></div>`).join('')}</div></div>`;
    }
    out.innerHTML = h;
  }
  function init(){
    document.getElementById('tmEg').innerHTML += EGO.map(e => `<option value="${e}">${e}</option>`).join('');
    ['tmMode', 'tmEg'].forEach(id => document.getElementById(id).addEventListener('change', render));
    document.getElementById('teamOut').addEventListener('click', ev => {
      const g = ev.target.closest('[data-goto]');
      if (g){ pushedHash = true; location.hash = g.dataset.goto; }
    });
  }
  return {init, render};
})();
