import pandas as pd,json
RT=pd.read_pickle('data/teamreal.pkl');d=pd.read_pickle('data/d2.pkl');o0,d0=RT.o.mean(),RT.d.mean()
import json as J,glob,numpy as np
exec(open('data/build.py').read().split("R=lambda")[0])
LG={}
for f in glob.glob('/home/claude/data/def/nba-stats/public/data/2026/teams/*.json'):
    for p in J.load(open(f))['roster']: LG.setdefault(nm(p['name']),[]).extend([x['min'] or 0 for x in p.get('logs') or []])
json.dump(dict(t={k:[round(r.o-o0,2),round(r.d-d0,2),round(r.pace,1),round(r.dep,2),round(r.top5,1)] for k,r in RT.iterrows()},p={k:[len(v),round(float(np.mean(v)),1)] for k,v in LG.items() if v}),open('data/real.json','w'))
