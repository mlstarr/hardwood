"""Career lines for today's players and an era-adjusted history for comparisons (1980 on). Writes data/hist.js."""
import pandas as pd,numpy as np,json,unicodedata,re
D='/home/claude/data/bref/Data/'
t=pd.read_csv(D+'Player Totals.csv',low_memory=False);a=pd.read_csv(D+'Advanced.csv',low_memory=False)
t=t[(t.lg=='NBA')&(t.season>=1980)];a=a[(a.lg=='NBA')&(a.season>=1980)]
multi=t.team.str.match(r'^\dTM$|^TOT$');last=t[~multi].drop_duplicates(['player_id','season'],keep='last').set_index(['player_id','season']).team
m=t.sort_values('g',ascending=False).drop_duplicates(['player_id','season']).merge(a.sort_values('g',ascending=False).drop_duplicates(['player_id','season'])[['player_id','season','vorp','bpm']],on=['player_id','season'],how='left')
inf=pd.read_csv(D+'Player Career Info.csv').drop_duplicates('player_id').set_index('player_id');m['ht']=m.player_id.map(inf.ht_in_in)
for c in ['orb','drb','stl','blk','tov','x3p','x3pa','fta','ft','ast','pts','fga','fg']: m[c]=m[c].fillna(0)
m=m[m.mp>0]
lg=m.groupby('season')[['x3p','x3pa','ft','fta']].sum();p3=(lg.x3p/lg.x3pa);pf=(lg.ft/lg.fta)
F=pd.DataFrame(index=m.index);per=36/m.mp
F['mpg']=m.mp/m.g
for k,c in dict(pts='pts',orb='orb',drb='drb',ast='ast',stl='stl',blk='blk',tov='tov',fga='fga',tpa='x3pa',fta='fta').items(): F[k]=m[c]*per
s3,sf=m.season.map(p3),m.season.map(pf)
F['tp']=(m.x3p+s3*60)/(m.x3pa+60);F['ft']=(m.ft+sf*25)/(m.fta+25);F['ts']=(m.pts+.54*2*60)/(2*(m.fga+.44*m.fta)+2*60)
K=list(F.columns);ok=m.mp>=500*np.where(m.season==2027,.4,1);LG={}
Z=F.copy()
for y,g in F[ok].groupby(m.season[ok]):
    w=m.mp[g.index];mu=(g.mul(w,axis=0)).sum()/w.sum();sd=np.sqrt(((g-mu)**2).mul(w,axis=0).sum()/w.sum());LG[y]=[[round(float(v),4) for v in mu],[round(float(v),4) for v in sd]]
    ix=m.index[m.season==y];Z.loc[ix]=(F.loc[ix]-mu)/sd
R=json.load(open('data/rankovr.json'));nt=t[~multi].groupby('season').team.nunique()
rk=m.groupby('season').vorp.rank(ascending=False,method='first')*30/m.season.map(nt);m['gr']=np.interp(rk,np.arange(1,len(R)+1),R)
C='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
c1=lambda v:C[int(min(63,max(0,round(v))))]
c2=lambda v:(lambda n:C[n//64]+C[n%64])(int(min(4095,max(0,round(v)))))
tot=m.groupby('player_id').mp.sum();cur=set(m[m.season>=2026].player_id);H=[];keep=m[ok&(m.season<2027)]
for pid,g in keep.sort_values('season').groupby('player_id',sort=False):
    if tot[pid]<2500 or pd.isna(g.ht.iloc[0]): continue
    top=g.nlargest(3,'gr');pk=top.gr.mean()*(1 if len(top)==3 else .985);rows=''
    for i,x in g.iterrows():
        rows+=c1(x.season-1980)+c1(x.age-17)+c1(x.gr-40)+''.join(c1((Z.at[i,k]+3)/7*63) for k in K)+c2(x.pts/x.g*10)+c2((x.orb+x.drb)/x.g*10)+c2(x.ast/x.g*10)
    pos=max(set(g.pos.astype(str).str[:2].str.strip('-')),key=lambda q:g[g.pos.astype(str).str[:2].str.strip('-')==q].mp.sum());pos={'PG':1,'SG':2,'SF':3,'PF':4,'C':5}.get(pos,3)
    H.append([g.player.iloc[-1].replace('*',''),int(g.ht.iloc[0]),pos,int(round(pk)),1 if pid in cur else 0,int(tot[pid]/1000),rows])
REAL=json.load(open('data/realnames.json'));nm=lambda x:re.sub(r' (jr|sr|ii|iii|iv)$','',re.sub(r"[.']",'',''.join(c for c in unicodedata.normalize('NFD',x) if not unicodedata.combining(c)).lower()).replace('-',' ')).strip()
by={}
for pid in cur: by.setdefault(nm(inf.player.get(pid,'')),[]).append(pid)
CR={};miss=[]
for n in REAL:
    p=by.get(nm(n),[])
    if not p: miss.append(n);continue
    pid=max(p,key=lambda q:m[(m.player_id==q)].season.max()*1e6+tot[q]);L=[]
    for _,x in m[m.player_id==pid].sort_values('season',ascending=False).iterrows():
        q=lambda c:int(round(x[c]/x.g*10));L.append([int(x.season),last.get((pid,x.season),x.team),int(x.g),q('mp'),q('pts'),q('orb'),q('drb'),q('ast'),q('stl'),q('blk'),q('tov'),q('fga'),q('x3pa'),q('fta')]+[int(round(1000*u/v)) if v else -1 for u,v in ((x.fg,x.fga),(x.x3p,x.x3pa),(x.ft,x.fta))]+[int(round(x.age)),int(round(x.gr))])
    CR[nm(n)]=L
js='/* careers and era-adjusted history from public box scores, 1980-2027 */\nconst HK='+json.dumps(K)+',HLG='+json.dumps(LG,separators=(',',':'))+';\nconst HIST='+json.dumps(H,ensure_ascii=False,separators=(',',':'))+';\nconst CAREER='+json.dumps({k:';'.join(','.join(map(str,r)) for r in v) for k,v in CR.items()},ensure_ascii=False,separators=(',',':'))+';\n'
open('data/hist.js','w').write(js);print(len(H),'players',sum(len(h[6])//22 for h in H),'seasons','KB',len(js.encode())//1024,'careers',len(CR),'no NBA games',len(miss),miss[:12])
M="/* === history === */\n"
d=open('src/00data.js').read().split(M)[0].rstrip()+"\n";open('src/00data.js','w').write(d+M+js)
