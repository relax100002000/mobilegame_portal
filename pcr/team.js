/* 公主連結 簡易 5 人隊：依站位距離排列（小＝前）
 * 依賴 index.html 的全域：L, owned, icon, esc, ATK, stats, pushedHash
 */
const TEAM = (() => {
  function score(u){
    const v = owned[u.i];
    let s = v[0] * 6 + v[1] * 0.8 + (v[2] ? 6 : 0) + (v[3] ? 4 : 0);
    s += Math.max(0, +u.t.slice(0, 4) - 2018) * 1.5;   // 新角色通常較強
    if (u.lim) s += 3;
    return s;
  }
  function pick(){
    const at = +document.getElementById('tmAt').value || 0, mode = document.getElementById('tmPos').value;
    const own = L.filter(u => owned[u.i] && (!at || u.at === at)).map(u => ({u, sc:score(u)})).sort((a, b) => b.sc - a.sc);
    const team = [], used = new Set(), base = new Set();
    const nm = u => u.n.replace(/（.*）/, '');   // 同一角色不同版本只選一位
    const take = (f, n) => { for (const x of own){ if (n <= 0) break; if (used.has(x.u.i) || base.has(nm(x.u)) || !f(x.u)) continue; team.push(x); used.add(x.u.i); base.add(nm(x.u)); n--; } };
    if (mode === 'bal'){ take(u => u.ps === '前', 2); take(u => u.ps === '中', 1); take(u => u.ps === '後', 2); }
    take(() => true, 5 - team.length);
    team.sort((a, b) => a.u.w - b.u.w);
    return {team, own};
  }
  function mem(x){
    const u = x.u, v = owned[u.i];
    return `<div class="tm-mem" data-goto="u-${u.i}"><img src="${icon(u, v[0])}" data-fb="${icon(u, 1)}" onerror="imgErr(this)" alt=""><span class="tm-tag ${u.ps === '前' ? 't-own' : u.ps === '中' ? 't-friend' : 't-dps'}">${u.ps}衛</span>
      <div class="tm-nm"><b>${esc(u.n)}</b><br>★${v[0]} R${v[1]}${v[2] ? ' 專' : ''}</div></div>`;
  }
  function render(){
    const out = document.getElementById('teamOut'), info = document.getElementById('teamInfo');
    const {team, own} = pick();
    if (team.length < 1){ out.innerHTML = '<div class="msg">請先在「キャラクター」分頁勾選持有的角色。</div>'; info.innerHTML = ''; return; }
    info.innerHTML = `符合條件的持有角色 ${own.length} 位（前衛 ${own.filter(x => x.u.ps === '前').length}・中衛 ${own.filter(x => x.u.ps === '中').length}・後衛 ${own.filter(x => x.u.ps === '後').length}）。<br>
      分數＝星級 ×6＋RANK ×0.8＋專武 +6（專武2 +4）＋實裝年份（2019 起每年 +1.5）＋限定 +3；同一角色不同版本只選一位，隊伍依站位距離由前到後排列。
      不考慮技能搭配與屬性（クラバト／PvP 請依實際情況調整），僅供參考。`;
    const ids = new Set(team.map(x => x.u.i));
    let h = `<div class="tm-card main"><div class="tm-head"><span class="tm-b ok">推薦隊伍（前 → 後）</span><small style="color:var(--sub)">${team.length} 人｜物理 ${team.filter(x => x.u.at === 1).length}・魔法 ${team.filter(x => x.u.at === 2).length}</small></div>
      <div class="tm-mems">${team.map(mem).join('')}</div>
      <table class="tm-w"><tr><th>角色</th><th>站位距離</th><th>類型</th><th>星級</th><th>RANK</th><th>分數</th></tr>
      ${team.map(x => `<tr><td>${esc(x.u.n)}</td><td>${x.u.w}</td><td>${ATK[x.u.at]}</td><td>★${owned[x.u.i][0]}</td><td>${owned[x.u.i][1]}</td><td>${x.sc.toFixed(1)}</td></tr>`).join('')}</table></div>`;
    for (const p of ['前', '中', '後']){
      const rest = own.filter(x => x.u.ps === p && !ids.has(x.u.i)).slice(0, 10);
      if (rest.length) h += `<div class="tm-card"><div class="tm-head"><span class="tm-b mid">候補・${p}衛</span></div><div class="tm-mems">${rest.map(mem).join('')}</div></div>`;
    }
    out.innerHTML = h;
  }
  function init(){
    ['tmAt', 'tmPos'].forEach(id => document.getElementById(id).addEventListener('change', render));
    document.getElementById('teamOut').addEventListener('click', ev => {
      const g = ev.target.closest('[data-goto]');
      if (g){ pushedHash = true; location.hash = g.dataset.goto; }
    });
  }
  return {init, render};
})();
