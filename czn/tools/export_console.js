/* 卡厄思夢境資料匯出：在 https://wiki.biligame.com/czn/ 任一頁的 console 執行，約 1 分鐘後下載 czn_raw.json，
 * 再跑：python tools/build.py czn_raw.json data（需要 pip install opencc-python-reimplemented）。 */
(async () => {
  const api = p => fetch('/czn/api.php?format=json&' + p).then(r => r.json());
  const cm = async c => { let out = [], cont = ''; for (;;){ const d = await api('action=query&list=categorymembers&cmlimit=500&cmtitle=' + encodeURIComponent('Category:' + c) + cont); out.push(...d.query.categorymembers.map(x => x.title)); if (!d.continue) break; cont = '&cmcontinue=' + d.continue.cmcontinue; } return out; };
  const ap = async pre => { let out = [], cont = ''; for (;;){ const d = await api('action=query&list=allpages&aplimit=500&apprefix=' + encodeURIComponent(pre) + cont); out.push(...d.query.allpages.map(x => x.title)); if (!d.continue) break; cont = '&apcontinue=' + encodeURIComponent(d.continue.apcontinue); } return out; };
  const T = [...await cm('主战员'), ...await cm('辅战员'), ...await ap('Card:')], Z = {};
  for (let i = 0; i < T.length; i += 50){
    const d = await api('action=query&prop=revisions&rvprop=content&rvslots=main&titles=' + encodeURIComponent(T.slice(i, i + 50).join('|')));
    for (const p of Object.values(d.query.pages)) Z[p.title] = p.revisions?.[0]?.slots?.main?.['*'] || '';
    await new Promise(r => setTimeout(r, 400));
  }
  const files = new Set();
  for (const w of Object.values(Z)){
    let m = w.match(/\|\s*combatant_id\s*=\s*(\d+)/); if (m) ['Portrait_character_', 'Portrait_character_crop_half_', 'Icon_tp_skill_'].forEach(p => files.add(p + m[1] + '.png'));
    m = w.match(/\|\s*partner_id\s*=\s*(\d+)/); if (m) ['Portrait_character_', 'List_portrait_character_wide_', 'Icon_tp_skill_'].forEach(p => files.add(p + m[1] + '.png'));
    m = w.match(/\|\s*art\s*=\s*([^\n|]+)/); if (m){ const f = m[1].trim(); files.add(f[0].toUpperCase() + f.slice(1)); }
  }
  ['前锋', '守卫', '游侠', '猎人', '奥义师', '操控师'].forEach(x => files.add('Icon_type_job_' + x + '.png'));
  ['热情', '秩序', '正义', '本能', '虚无'].forEach(x => files.add('Icon_type_ego_' + x + '.png'));
  const FL = [...files], IU = {};
  for (let i = 0; i < FL.length; i += 50){
    const d = await api('action=query&prop=imageinfo&iiprop=url|size&titles=' + encodeURIComponent(FL.slice(i, i + 50).map(f => 'File:' + f).join('|')));
    for (const p of Object.values(d.query.pages)){ const ii = p.imageinfo?.[0]; IU[p.title.replace(/^文件:|^File:/, '')] = ii ? [ii.url, ii.width, ii.height] : null; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({Z, IU})], {type:'application/json'})); a.download = 'czn_raw.json'; a.click();
})();
