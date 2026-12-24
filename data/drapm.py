# own ridge lineup model on this season's stints: defence and offence per 100, each player shrunk to zero
import pandas as pd,numpy as np,scipy.sparse as sp
from scipy.sparse.linalg import spsolve
exec(open('data/build.py').read().split("R=lambda")[0])
W='/home/claude/data/ext/lab/warehouse/2026-27/'
s=pd.read_parquet(W+'stints.parquet');pl=pd.read_parquet(W+'players.parquet').set_index('player').name
s['poss']=s.fga-s.oreb+s.tov+.44*s.fta
s=s[s.poss>0]
sp_=lambda x:[str(i) for i in (x.replace(',',' ').replace('-',' ').split() if isinstance(x,str) else list(x))]
o=s.players.map(sp_);d=s.opp_players.map(sp_);ids=sorted(set(i for l in o for i in l)|set(i for l in d for i in l));ix={i:n for n,i in enumerate(ids)};N=len(ids)
r=[];c=[]
for n,(a,b) in enumerate(zip(o,d)):
    for i in a: r.append(n);c.append(ix[i])
    for i in b: r.append(n);c.append(N+ix[i])
X=sp.csr_matrix((np.ones(len(r)),(r,c)),shape=(len(s),2*N));w=s.poss.values;y=s.pts.values/w*100;y=y-np.average(y,weights=w)
L=2200
b=spsolve((X.T@sp.diags(w)@X+L*sp.eye(2*N)).tocsc(),X.T@(w*y))
q=pd.DataFrame(dict(name=[pl.get(i,pl.get(int(i)) if i.isdigit() else i) for i in ids],orapm=b[:N],drapm=-b[N:],dp=np.asarray(X[:,N:].T@w).ravel()));q['k']=q.name.map(nm);q.to_pickle('data/drapm.pkl')
print(len(s),s.poss.sum()/s.game.nunique()/2,q[q.dp>700].sort_values('drapm',ascending=False).head(20)[['name','drapm']].values.tolist())
print(q[q.name.isin(['Dillon Brooks','Ryan Dunn','Khaman Maluach','Collin Gillespie','Dejounte Murray','Amen Thompson','Stephen Curry','LeBron James','Kevin Durant','Zion Williamson'])])
