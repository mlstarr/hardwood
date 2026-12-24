# evidence badges for real men: k -> list of codes. Every one is a threshold on a measured number or an award list.
import pandas as pd,numpy as np,json
def make(d):
    F=pd.read_pickle('data/style.pkl').groupby('k').sum(numeric_only=True);mu=pd.read_pickle('data/dmatch.pkl')
    S=pd.read_pickle('data/dshot.pkl');mu['k']=mu.index.map(S.drop_duplicates('id').set_index('id').k);mu=mu.dropna(subset=['k']).drop_duplicates('k').set_index('k')
    F['m']=F.sec/60;B={}
    add=lambda c,ks:[B.setdefault(k,[]).append(c) for k in ks]
    q=F[F.m>=300]
    r=lambda c:q[c]/q.m*36
    add('lob',q[(r('lob')>=1.0)&(q.lob>=12)].index)
    add('cut',q[(r('cut')>=1.4)].index)
    add('cs',q[(q.csa>=70)&(q.cs/q.csa>=.40)].index)
    add('pu',q[(q.pua>=50)&(q.pu/q.pua>=.375)].index)
    add('deep',q[(q.dpa>=35)&(q.dp/q.dpa>=.35)].index)
    add('chg',q[q.chg>=6].index)
    add('late',q[(q.clp>=32)&(q.clp/q.cla.clip(lower=1)>=1.12)].index)
    add('edge',q[q.tech>=5].index)
    p1=d.drop_duplicates('k').set_index('k');mm=mu.join(p1[['p1','ws','ht']],how='inner');u=mm[(mm.mposs>=1800)&(mm.p1<=4)]
    add('cover',u[u.musg>=u.musg.quantile(.85)].index)
    add('long',p1[(p1.ws-p1.ht>=6.5)].index)
    # Clutch Player of the Year finalists 2025-26; Teammate of the Year finalists 2025-26 and earlier winners; Hustle Award
    add('clutch',['shaigilgeousalexander','jamalmurray','anthonyedwards'])
    add('leader',['desmondbane','jalenbrunson','patconnaughton','deaaronfox','jeffgreen','jrueholiday','deandrejordan','duncanrobinson','marcussmart','jaysontatum','garretttemple','jaylinwilliams','mikeconley','stephencurry','damianlillard'])
    add('hustle',['moussadiabate'])
    for c in 'lob cut cs pu deep chg late edge cover'.split(): print(c,[k for k in B if c in B[k]])
    print('long',sum('long' in v for v in B.values()));return B
