import json,glob,re
txt={}
for f in glob.glob('/root/.claude/projects/-home-claude/*.jsonl'):
    for line in open(f):
        if 'antml:' not in line and 'span' not in line: pass
        try: d=json.loads(line)
        except: continue
        def walk(o):
            if isinstance(o,str): yield o
            elif isinstance(o,dict):
                for v in o.values(): yield from walk(v)
            elif isinstance(o,list):
                for v in o: yield from walk(v)
        for s in walk(d):
            if 'Stephen Curry|GSW|62.6' in s: txt['c1']=s
            if 'Paul Reed|DET|5.6' in s: txt['c2']=s
            if '1|Sacramento|-|Tyran Stokes' in s: txt['tank']=s
rows=[]
for k in ('c1','c2'):
    print(k,k in txt, len(txt.get(k,'')))
    s=re.sub(r'<[^>]+>','\n',txt.get(k,''))
    for l in s.split('\n'):
        p=l.strip().split('|')
        if len(p)>=4 and re.fullmatch('[A-Z]{3}',p[1]) and p[0]!='name':
            v=[float(x) if re.fullmatch(r'[\d.]+',x) else None for x in p[2:8]]
            rows.append([p[0],p[1],v])
print(len(rows)); json.dump(rows,open('data/contracts.json','w'),ensure_ascii=False)
s=re.sub(r'<[^>]+>','\n',txt['tank']); t=[l.strip().split('|') for l in s.split('\n')]
t=[p for p in t if len(p)>=11 and p[0].isdigit()]; print(len(t),t[0]); json.dump(t,open('data/tank.json','w'),ensure_ascii=False)
from collections import Counter
print([n for n,c in Counter(r[0] for r in rows).items() if c>1])
