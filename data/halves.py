import pandas as pd,json,numpy as np
W='/home/claude/data/ext/lab/warehouse/2026-27/'
t=pd.read_parquet(W+'team_box.parquet');t=t.merge(t[['game','team','pts','fga','fta','oreb','tov']],left_on=['game','opponent'],right_on=['game','team'],suffixes=('','_o'))
ps=lambda q,s:q['fga'+s]+.44*q['fta'+s]-q['oreb'+s]+q['tov'+s]
t['p']=(ps(t,'')+ps(t,'_o'))/2;R=json.load(open('data/real.json'))
g=sorted(t.game.unique());r=np.random.default_rng(4);A=set(r.permutation(g)[:len(g)//2])
for n,m in (('A',t.game.isin(A)),('B',~t.game.isin(A))):
    s=t[m].groupby('team').sum(numeric_only=True);o=s.pts/s.p*100;d=s.pts_o/s.p*100;q=json.loads(json.dumps(R))
    for k in q['t']: q['t'][k][0]=round(o[k]-o.mean(),2);q['t'][k][1]=round(d[k]-d.mean(),2)
    json.dump(q,open(f'/tmp/real{n}.json','w'))
a,b=[json.load(open(f'/tmp/real{n}.json'))['t'] for n in 'AB'];print('half vs half: OFF',round(np.corrcoef([a[k][0] for k in a],[b[k][0] for k in a])[0,1],2),'DEF',round(np.corrcoef([a[k][1] for k in a],[b[k][1] for k in a])[0,1],2),'NET',round(np.corrcoef([a[k][0]-a[k][1] for k in a],[b[k][0]-b[k][1] for k in a])[0,1],2))
