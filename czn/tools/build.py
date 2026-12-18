"""卡厄思夢境 靜態資料：python build.py czn_raw.json <輸出 data 目錄>
czn_raw.json＝在 wiki.biligame.com/czn 用 tools/export_console.js 匯出（各頁 wikitext＋圖片網址），簡中→繁中用 OpenCC s2tw。
"""
import json, re, sys, os, datetime
from opencc import OpenCC
cc = OpenCC('s2tw')
R = json.load(open(sys.argv[1], encoding='utf-8')); out = sys.argv[2]
Z, IU = R['Z'], R['IU']
def parse(w):
    m = re.match(r'\s*\{\{(\w+)', w or '')
    if not m: return None, {}
    body = w[m.end():]; depth = 0; parts = []; cur = ''; i = 0
    while i < len(body):
        if body.startswith('{{', i): depth += 1; cur += '{{'; i += 2; continue
        if body.startswith('}}', i):
            if depth == 0: break
            depth -= 1; cur += '}}'; i += 2; continue
        if body[i] == '|' and depth == 0: parts.append(cur); cur = ''; i += 1; continue
        cur += body[i]; i += 1
    parts.append(cur)
    f = {}
    for p in parts:
        if '=' in p: k, v = p.split('=', 1); f[k.strip()] = v.strip()
    return m.group(1), f
def tpl(m):
    ps = [p for p in m.group(1).split('|')[1:] if '=' not in p]
    return ps[-1] if ps else ''
def clean(s):
    s = s or ''
    for _ in range(6): s = re.sub(r'\{\{([^{}]*)\}\}', tpl, s)
    s = re.sub(r'<br\s*/?>', '\n', s); s = re.sub(r'<[^>]+>', '', s)
    s = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', s).replace("'''", '')
    return cc.convert(s.strip())
def img(f):
    if not f: return ''
    f = f.strip(); f = (f[0].upper() + f[1:]).replace('_', ' ')
    u = IU.get(f)
    return u[0].replace('https://patchwiki.biligame.com/images/czn/', '') if u else ''
C, P, CARD = [], [], {}
for t, w in Z.items():
    ty, f = parse(w)
    if ty == 'Cards' and f.get('card_id'): CARD[f['card_id']] = f
    elif ty == 'Combatant': C.append(f)
    elif ty == 'Partner': P.append(f)
def card(cid):
    f = CARD.get(cid)
    if not f: return None
    e = {'id': cid, 'n': cc.convert(f.get('name', '')), 'd': clean(f.get('description')), 's': cc.convert(f.get('sort', '')), 'k': cc.convert(f.get('card_category', '')),
         'r': cc.convert(f.get('rarity', '')), 'c': f.get('cost', ''), 'a': img(f.get('art'))}
    if f.get('talent'): e['t'] = f['talent'].replace('TALENT_', '')
    return {k: v for k, v in e.items() if v != ''}
def date(s):
    m = re.match(r'(\d+)年(\d+)月(\d+)日', s or '')
    return '%s-%02d-%02d' % (m.group(1), int(m.group(2)), int(m.group(3))) if m else ''
byChar = {}
for cid, f in CARD.items(): byChar.setdefault(f.get('char_id', ''), []).append(cid)
TALENT = {}
cs = []
for f in C:
    i = f['combatant_id']
    deck = []
    ids = [x.strip() for x in f.get('cards', '').split(',') if x.strip()]
    for cid in dict.fromkeys(ids):
        b = card(cid)
        if not b: continue
        if ids.count(cid) > 1: b['x'] = ids.count(cid)
        b['v'] = [v for v in (card(cid + '_rsp%d' % k) for k in range(1, 6)) if v]
        for suf, lab in (('_pot', 'pot'), ('_lbk', 'lbk')):
            x = card(cid + suf)
            if x: b[lab] = x
        deck.append(b)
    eps = card('c_%s_eps' % i)
    if eps:
        x = card('c_%s_eps_lbk' % i)
        if x: eps['lbk'] = x
    cs.append({'i': int(i), 'n': cc.convert(f['name']), 'r': int(f.get('rarity', 4)), 'cl': cc.convert(f.get('char_class', '')), 'eg': cc.convert(f.get('ego', '')),
        'fa': cc.convert(f.get('faction', '')), 'sf': cc.convert(f.get('sub_faction', '')), 'g': cc.convert(f.get('gender_type', '')), 'bd': cc.convert(f.get('birth', '')),
        'cv': [f.get('cv_ja', ''), cc.convert(f.get('cv_ko', '')), cc.convert(f.get('cv_zhs', ''))], 'rc': cc.convert(f.get('race_type', '')), 'sp': cc.convert(f.get('specialty', '')),
        'ld': date(f.get('launch_date')), 'bt': cc.convert(f.get('banner_type', '') or '常駐'), 'bp': f.get('banner_period', ''),
        'st': [int(f.get('s_atk') or 0), int(f.get('s_def') or 0), int(f.get('s_hp') or 0)], 'ds': clean(f.get('background_text')), 'nk': cc.convert(f.get('nickname', '')),
        'pot': [[k, clean(f[k])] for k in ('pot_3_1', 'pot_5', 'pot_5_1', 'pot_6', 'pot_7') if f.get(k)],
        'lbk': [[k, clean(f.get('lbk_%d' % k, ''))] for k in range(1, 7)],
        'so': f.get('sort_order', ''), 'img': [img('Portrait_character_crop_half_%s.png' % i), img('Portrait_character_%s.png' % i), img('Icon_tp_skill_%s.png' % i)],
        'deck': deck, 'eps': eps})
ps = []
for f in P:
    i = f['partner_id']
    eps = [card(c) for c in byChar.get(i, []) if CARD[c].get('sort') == '辅战员EGO技能']
    ps.append({'i': int(i), 'n': cc.convert(f['name']), 'r': int(f.get('rarity', 4)), 'cl': cc.convert(f.get('char_class', '')),
        'fa': cc.convert(f.get('faction', '')), 'sf': cc.convert(f.get('sub_faction', '')), 'g': cc.convert(f.get('gender_type', '')), 'bd': cc.convert(f.get('birth', '')),
        'cv': [f.get('cv_ja', ''), cc.convert(f.get('cv_ko', '')), cc.convert(f.get('cv_zhs', ''))], 'rc': cc.convert(f.get('race_type', '')),
        'ld': date(f.get('launch_date')), 'bt': cc.convert(f.get('banner_type', '') or '常駐'), 'st': [int(f.get('atk') or 0), int(f.get('def') or 0), int(f.get('hp') or 0)],
        'ds': clean(f.get('background_text')), 'nk': cc.convert(f.get('nickname', '')),
        'c1': [clean(f.get('c1_lv%d' % k, '')) for k in range(1, 6)], 'c2': [clean(f.get('c2_lv%d' % k, '')) for k in range(1, 6)],
        'img': [img('List_portrait_character_wide_%s.png' % i), img('Portrait_character_%s.png' % i), img('Icon_tp_skill_%s.png' % i)], 'eps': [e for e in eps if e]})
icons = {k: img(f'Icon_type_job_{k}.png') for k in ['前锋', '守卫', '游侠', '猎人', '奥义师', '操控师']}
icons.update({k: img(f'Icon_type_ego_{k}.png') for k in ['热情', '秩序', '正义', '本能', '虚无']})
icons = {cc.convert(k): v for k, v in icons.items()}
os.makedirs(out, exist_ok=True)
today = datetime.date.today().isoformat()
open(os.path.join(out, 'czn.js'), 'w', encoding='utf-8').write('/* 卡厄思夢境 戰鬥員／夥伴（BWIKI 卡厄思夢境 WIKI 靜態快照 %s，簡→繁 OpenCC；tools/build.py 產生） */\nwindow.CZN={d:"%s",ic:%s,c:%s,p:%s};\n' % (
    today, today, json.dumps(icons, ensure_ascii=False), json.dumps(cs, ensure_ascii=False, separators=(',', ':')), json.dumps(ps, ensure_ascii=False, separators=(',', ':'))))
print(len(cs), len(ps), sum(len(c['deck']) for c in cs))
