exec(open('/home/claude/nba/test/hist.py').read().split("n=a.copy()")[0])
import numpy.linalg as L
full=R('Advanced');full=full[full.lg.isin(['NBA'])].sort_values('g',ascending=False).drop_duplicates(['player_id','season']).sort_values('season')
full['cmp']=full.groupby('player_id').mp.cumsum();full['cg']=full.groupby('player_id').g.cumsum()
a=a.merge(full[['player_id','season','cmp','cg']],on=['player_id','season'])
tg=a.groupby('season').g.max().clip(upper=82);a['gs']=(a.g/a.season.map(tg)).clip(upper=1)
k=a[['player_id','season','o','gs','mpg','mp']]
nx=k.rename(columns=dict(o='o2',gs='gs2',mpg='mpg2',mp='mp2')).assign(season=lambda d:d.season-1)
pv=k.rename(columns=dict(o='o0',gs='gs0',mpg='mpg0',mp='mp0')).assign(season=lambda d:d.season+1)
m=a.merge(nx,on=['player_id','season'],how='left').merge(pv,on=['player_id','season'],how='left');m=m[m.season<2026]
m['d']=m.o2-m.o;m['lvl']=m[['o','o0']].mean(axis=1)   # two-year level, so one noisy season doesn't fake a rebound
m['d2']=m.o2-m.lvl
def ols(d,y,x,t):
    d=d.dropna(subset=x+[y]);X=np.column_stack([np.ones(len(d)),d[x].astype(float)]);b,*_=L.lstsq(X,d[y],rcond=None);r=d[y]-X@b
    cl=d.player_id.values;Xi=L.inv(X.T@X);S=np.zeros((X.shape[1],)*2)
    u=pd.DataFrame(X*r.values[:,None]).groupby(cl).sum().values;V=Xi@(u.T@u)@Xi;se=np.sqrt(np.diag(V))
    print(f'\n{t}  n={len(d)}');[print(f'   {n:12s}{c:8.3f}  t={c/s:5.1f}') for n,c,s in zip(['const']+x,b,se)]
m['cm1k']=m.cmp/1000;m['age2']=(m.age-26)**2/10;m['miss']=1-m.gs;m['mpg10']=m.mpg/10
Y=m[(m.age<=24)&(m.mp>=300)]
ols(Y,'d',['age','o','miss','mpg10'],'YOUNG <=24: next-year change')
# within the same mpg and level, does playing more GAMES matter?
print(Y.dropna(subset=['d']).groupby([pd.cut(Y.o,[50,66,74,82,99]),pd.cut(Y.gs,[0,.4,.65,.85,1.01])]).d.agg(['size','mean']).round(2).unstack().to_string())
# longer horizon: level three years on
f=k[['player_id','season','o']].rename(columns={'o':'o3'}).assign(season=lambda d:d.season-3);Z=Y.merge(f,on=['player_id','season'],how='left');Z['d3']=Z.o3.fillna(56)-Z.o;Z=Z[Z.season<=2023]
ols(Z,'d3',['age','o','miss','mpg10'],'YOUNG <=24: change three years later (washouts=56)')
P_=m[(m.age.between(25,29))&(m.mp>=500)];ols(P_,'d2',['age','lvl','miss','cm1k'],'PRIME 25-29')
O=m[(m.age>=30)&(m.mp>=500)];ols(O,'d2',['age','lvl','miss','cm1k','mpg10'],'OLD 30+: change vs two-year level')
O=O.assign(o2f=O.o2.fillna(56));O['df']=O.o2f-O.lvl;ols(O,'df',['age','lvl','miss','cm1k'],'OLD 30+, counting men who left the league')
O2=O.copy();O2['q']=O2.groupby('age').cm1k.transform(lambda x:pd.qcut(x,3,labels=['low','mid','high'],duplicates='drop') if len(x)>30 else np.nan)
print(O2.groupby([pd.cut(O2.age,[29,31,33,36,42]),'q']).agg(n=('df','size'),lvl=('lvl','mean'),stay=('d2','mean'),all=('df','mean')).round(2).to_string())
ols(m[(m.mp>=300)].assign(g2=lambda d:d.gs2.fillna(0)).loc[lambda d:d.o>=74],'g2',['age','miss','cm1k','o'],'NEXT-YEAR AVAILABILITY, rotation men')
big=m[(m.o0>=74)&(m.gs<=.35)&m.o2.notna()&(m.gs0>=.6)];c=m[(m.o0>=74)&(m.gs>=.8)&m.o2.notna()&(m.gs0>=.6)]
print('\nLost-season test: rating before vs the year after');
for n_,q in [('<=24',(0,24)),('25-29',(25,29)),('30+',(30,45))]:
    x=big[big.age.between(*q)];w=c[c.age.between(*q)];print(f"  {n_:6s} missed most of a year n={len(x)}: {(x.o2-x.o0).mean():5.2f}    healthy n={len(w)}: {(w.o2-w.o0).mean():5.2f}")
