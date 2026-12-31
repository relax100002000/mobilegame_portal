/* 詳細資料視窗：左右滑動（手機）／← → 鍵／兩側按鈕（滑鼠）切換上一張、下一張（共用）
 * 依清單（#grid .item）目前的篩選與排序切換，用模擬點擊卡片開啟；按 × 或 Esc 關閉時直接回到清單，
 * 瀏覽器返回鍵則是回到上一張。
 */
(() => {
  const dlg = document.getElementById('dlg'), grid = document.getElementById('grid');
  if (!dlg || !grid) return;
  const isOpen = () => dlg.classList.contains('on');
  const items = () => grid.offsetParent === null ? [] : [...grid.querySelectorAll('.item')];
  // 依目前網址 hash 找出對應的卡片：hash 以卡片的某個 data-* 值結尾（取最長的符合）
  function current(list){
    let h = location.hash;
    try{ h = decodeURIComponent(h); }catch(e){}
    let best = null, bl = 0;
    for (const el of list){
      for (const v of Object.values(el.dataset)){
        if (!v || v.length <= bl || !h.endsWith(v)) continue;
        const pre = h.charAt(h.length - v.length - 1);
        if (/[A-Za-z0-9_]/.test(pre)) continue;
        best = el; bl = v.length;
      }
    }
    return best;
  }
  // 模擬點擊會多推一筆歷史；記在 history.state.sw（往後滑了幾張），關閉時一次退回，再交給頁面原本的關閉流程
  const depth = () => (history.state && history.state.sw) || 0;
  let closing = false;
  function go(dir){
    if (!isOpen() || closing) return;
    const list = items(), c = current(list);
    if (!c) return;
    const n = list[list.indexOf(c) + dir];
    if (!n){ nudge(dir); return; }
    let keep = null;
    try{ keep = pushedHash; }catch(e){}   // 各頁的 pushedHash（關閉時要不要 history.back）維持原值
    const d = depth(), before = location.hash;
    (n.querySelector('.nm') || n).click();
    try{ if (keep !== null) pushedHash = keep; }catch(e){}
    if (location.hash !== before){ history.replaceState({sw:d + 1}, '', location.href); anim(dir); }
  }
  function closeAll(ev){
    const n = depth();
    if (!n || typeof hideDetail !== 'function') return;   // 沒滑過：照頁面原本的方式關閉
    ev.preventDefault(); ev.stopImmediatePropagation();
    closing = true; dlg.style.visibility = 'hidden';
    history.go(-n);
  }
  window.addEventListener('hashchange', () => {
    if (closing){ setTimeout(() => { closing = false; hideDetail(); dlg.style.visibility = ''; }, 0); return; }
    setTimeout(update, 0);
  });
  document.addEventListener('click', ev => {
    if (!isOpen()) return;
    if (ev.target === dlg || (ev.target.closest && ev.target.closest('.dclose'))) closeAll(ev);
  }, true);
  window.addEventListener('keydown', ev => { if (isOpen() && ev.key === 'Escape') closeAll(ev); }, true);

  function anim(dir){
    const box = dlg.querySelector('.dbox'); if (!box || !box.animate) return;
    box.animate([{transform:`translateX(${dir * 40}px)`, opacity:.4}, {transform:'none', opacity:1}], {duration:180, easing:'ease-out'});
    dlg.scrollTop = 0;
  }
  function nudge(dir){
    const box = dlg.querySelector('.dbox'); if (!box || !box.animate) return;
    box.animate([{transform:'none'}, {transform:`translateX(${-dir * 14}px)`}, {transform:'none'}], {duration:200});
  }

  /* 手機：左右滑 */
  let sx = 0, sy = 0, st = 0, track = false;
  function scrollableX(el){
    for (; el && el !== dlg; el = el.parentElement){
      if (el.scrollWidth > el.clientWidth + 2){ const o = getComputedStyle(el).overflowX; if (o === 'auto' || o === 'scroll') return true; }
    }
    return false;
  }
  dlg.addEventListener('touchstart', ev => {
    track = false;
    if (ev.touches.length !== 1) return;
    const t = ev.target;
    if (t.closest('input,select,textarea') || scrollableX(t)) return;
    sx = ev.touches[0].clientX; sy = ev.touches[0].clientY; st = Date.now(); track = true;
  }, {passive:true});
  dlg.addEventListener('touchend', ev => {
    if (!track) return; track = false;
    const t = ev.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - st < 800) go(dx < 0 ? 1 : -1);
  }, {passive:true});

  /* 鍵盤 */
  document.addEventListener('keydown', ev => {
    if (!isOpen() || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ev.target.closest && ev.target.closest('input,select,textarea')) return;
    if (ev.key === 'ArrowLeft'){ ev.preventDefault(); go(-1); }
    if (ev.key === 'ArrowRight'){ ev.preventDefault(); go(1); }
  });

  /* 滑鼠裝置：兩側按鈕 */
  const mouse = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  const btn = {};
  if (mouse){
    const css = 'position:fixed;top:50%;transform:translateY(-50%);z-index:25;width:44px;height:64px;border:none;border-radius:10px;' +
      'background:rgba(0,0,0,.45);color:#fff;font-size:30px;line-height:64px;cursor:pointer;padding:0';
    for (const [k, d, side] of [['prev', -1, 'left'], ['next', 1, 'right']]){
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = d < 0 ? '‹' : '›'; b.title = d < 0 ? '上一張（←）' : '下一張（→）';
      b.style.cssText = css + ';' + side + ':10px';
      b.addEventListener('click', ev => { ev.stopPropagation(); go(d); });
      dlg.appendChild(b); btn[k] = b;
    }
  }
  function update(){
    if (!mouse) return;
    const list = isOpen() ? items() : [], c = current(list), i = c ? list.indexOf(c) : -1;
    btn.prev.style.display = i > 0 ? '' : 'none';
    btn.next.style.display = i >= 0 && i < list.length - 1 ? '' : 'none';
  }
  new MutationObserver(update).observe(dlg, {attributes:true, attributeFilter:['class']});
  update();
})();
