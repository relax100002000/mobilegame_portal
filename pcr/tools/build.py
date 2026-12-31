"""公主連結 日服資料：python build.py master_jp.db <輸出 data 目錄>
master_jp.db 下載：https://media.githubusercontent.com/media/Expugn/priconne-database/master/master_jp.db（git LFS）
日服 db 的表名／欄名已混淆（v1_<hash>），以下用「表名前 14 字」對應，欄位用位置；對應是 2026-12 用 EN db 比對內容推出來的：
  v1_1e83e7e56ec unit_data：10 unit_id, 6 名前, 4 かな, 11 初期★, 1 站位距離, 19 atk_type(1物2魔), 15 限定, 16 guild_id, 13 開始, 8 說明
  v1_4888879e8dc unit_profile：14 unit_id, 0 CV, 1 年齢, 2 月, 9 日, 4 血型, 5 趣味, 6 自我介紹, 7 身長, 8 種族, 10 ギルド, 11 体重, 13 キャッチコピー
  v1_06c76e28c8c unit_skill_data：25 unit_id, 29 UB, 9 UB★6, 22 S1, 30 S1+, 13 S2, 28 S2+, 5 EX, 12 EX+
  v1_febe932bb34 skill_data：44 skill_id, 26 名前, 1 說明, 27 icon
  v1_715aaf6b606 unit_rarity：25 unit_id, 28 ★, 8/0 HP, 12/18 物攻, 11/29 魔攻, 21/36 物防, 23/31 魔防（值/成長）
  v1_f57f8d8ccdd unique_equipment_data：2 id, 25 名前, 7 說明, 17 HP, 11 物攻, 21 魔攻, 22 物防, 10 魔防, 26 物暴, 20 魔暴
  v1_596a212022e unit_unique_equip：0 slot, 1 unit_id, 2 equip_id；v1_2a10cba4d95 unit_promotion：0 unit_id, 6 rank
若之後 hash 改變，用 EN db（master_en.db，可讀）比對同 unit_id 的列重新找。
"""
import sqlite3,json,re,sys,os,datetime
jp=sqlite3.connect(sys.argv[1]); out=sys.argv[2]
JT={r[0][:14]:r[0] for r in jp.execute("select name from sqlite_master where type='table'")}
def rows(p): return jp.execute(f'select * from "{JT[p]}"').fetchall()
UD={r[10]:r for r in rows('v1_1e83e7e56ec')}
PF={r[14]:r for r in rows('v1_4888879e8dc')}
SK={r[25]:r for r in rows('v1_06c76e28c8c')}
SD={r[44]:r for r in rows('v1_febe932bb34')}
RA={}
for r in rows('v1_715aaf6b606'): RA.setdefault(r[25],{})[r[28]]=r
UE={r[2]:r for r in rows('v1_f57f8d8ccdd')}
UUE={}
for r in rows('v1_596a212022e'): UUE.setdefault(r[1],[]).append((r[0],r[2]))
PR={}
for r in rows('v1_2a10cba4d95'): PR[r[0]]=max(PR.get(r[0],0),r[6])
T=lambda s:(s or '').replace('\\n','\n')
used=set()
def sk(i):
    if not i or i not in SD: return None
    used.add(i); return i
units=[]
for uid,u in UD.items():
    if not (100000<uid<200000) or uid not in PF or uid not in RA or uid not in SK: continue
    p=PF[uid]; s=SK[uid]
    ra=RA[uid]
    st={k:[v[8],v[0],v[12],v[18],v[11],v[29],v[21],v[36],v[23],v[31]] for k,v in ra.items()}
    ue=[]
    for slot,eid in sorted(UUE.get(uid,[])):
        e=UE.get(eid)
        if e: ue.append({'s':slot,'i':eid,'n':e[25],'d':T(e[7]),'st':[e[17],e[11],e[21],e[22],e[10],e[26],e[20]]})
    units.append({'i':uid,'n':u[6],'k':u[4],'r':u[11],'w':u[1],'at':u[19],'lim':u[15],'t':u[13],'c':T(u[8]),
      'g':p[10],'pf':[['年齢',p[1]],['誕生日',f'{p[2]}月{p[9]}日'],['身長',p[7]],['体重',p[11]],['血液型',p[4]],['種族',p[8]],['趣味',p[5]],['CV',p[0]]],
      'cc':T(p[13]),'self':T(p[6]),'six':6 in ra,'mr':PR.get(uid,0),
      'sk':{'ub':sk(s[29]),'ub6':sk(s[9]),'s1':sk(s[22]),'s1p':sk(s[30]),'s2':sk(s[13]),'s2p':sk(s[28]),'ex':sk(s[5]),'exp':sk(s[12])},'ue':ue,'st':st})
units.sort(key=lambda x:(x['t'],x['i']),reverse=True)
skills={i:{'n':SD[i][26],'d':T(SD[i][1]),'ic':SD[i][27]} for i in used}
today=datetime.date.today().strftime('%Y/%m/%d')
units=[x for x in units if x['t'][:10]<=today]
keep={v for x in units for v in x['sk'].values() if v}
skills={k:v for k,v in skills.items() if k in keep}
os.makedirs(out,exist_ok=True)
open(os.path.join(out,'units.js'),'w',encoding='utf-8').write('/* 公主連結 Re:Dive 日服角色（Expugn/priconne-database master_jp.db %s 萃取；tools/build.py） */\nwindow.PCR={d:"%s",u:%s};\n'%(today,today,json.dumps(units,ensure_ascii=False,separators=(',',':'))))
open(os.path.join(out,'skills.js'),'w',encoding='utf-8').write('window.PCR_SK=%s;\n'%json.dumps(skills,ensure_ascii=False,separators=(',',':')))
print(len(units),len(skills),sum(u['six'] for u in units),sum(1 for u in units if u['ue']))
