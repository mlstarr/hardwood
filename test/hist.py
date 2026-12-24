import pandas as pd,numpy as np,warnings;warnings.filterwarnings('ignore')
D='/home/claude/data/bref/Data/'
R=lambda f:pd.read_csv(D+f+'.csv',low_memory=False)
def one(d): return d[(d.lg=='NBA')&(d.season>=1997)&(d.season<=2026)].sort_values('g',ascending=False).drop_duplicates(['player_id','season'])
a=one(R('Advanced'));p=one(R('Per 100 Poss'))[['player_id','season','ft_percent','fta_per_100_poss','x3p_percent','x3pa_per_100_poss','ast_per_100_poss']];s=one(R('Player Shooting'))[['player_id','season','percent_dunks_of_fga','fg_percent_from_x0_3_range']]
a=a.merge(p,on=['player_id','season'],how='left').merge(s,on=['player_id','season'],how='left')
a['mpg']=a.mp/a.g
role=np.interp(a.mpg,[0,8,14,20,26,31,35],[-5,-4.2,-3.2,-2,-.7,.6,1.9])
a['imp']=.66*(a.bpm.clip(-9,16)*a.mp+role*1100)/(a.mp+1100)+.34*role+.055*(a.usg_percent-20).clip(-8,12)
a['rk']=a.groupby('season').imp.rank(ascending=False)
KR=[1,3,8,15,30,60,100,150,220,300,400,500,650];KO=[98,95.5,92,89,85.5,81.5,78,75,71.5,68,64,60.5,56]
a['o']=np.interp(np.log(a.rk),np.log(KR),KO)
dr=R('Draft Pick History').drop_duplicates('player_id',keep='last').set_index('player_id')
a['pk']=a.player_id.map(dr.overall_pick);a['dy']=a.player_id.map(dr.season)
n=a.copy();n['season']-=1
m=a[a.mp>=500].merge(n,on=['player_id','season'],suffixes=('','2'),how='left')
# leaving the league / losing the rotation counts as falling to replacement
m['o2f']=m.o2.fillna(56);m=m[m.season<2026]
m['d']=m.o2-m.o;m['df']=m.o2f-m.o
print('REAL yearly change by age: n, mean(stayed), median, sd, mean incl. washouts, P(+5), P(-5)')
g=m.groupby(m.age.clip(19,38).astype(int));print(pd.DataFrame(dict(n=g.size(),stay=g.d.mean(),med=g.d.median(),sd=g.d.std(),all=g.df.mean(),up5=g.d.apply(lambda x:(x>=5).mean()),dn5=g.d.apply(lambda x:(x<=-5).mean()),gone=g.o2.apply(lambda x:x.isna().mean()))).round(2).to_string())
# outcome by pick: best 3-year average rating
b=a.sort_values(['player_id','season']);c=b[(b.dy>=1997)&(b.dy<=2017)&b.pk.notna()]
pk=c.groupby('player_id').o.apply(lambda x:x.nlargest(3).mean()).rename('peak').to_frame().join(dr[['overall_pick','season']])
al=dr[(dr.season>=1997)&(dr.season<=2017)&dr.overall_pick.notna()].copy();al['peak']=pk.peak;al['peak']=al.peak.fillna(54)
al['b']=pd.cut(al.overall_pick,[0,1,3,5,10,14,20,30,45,60]);g=al.groupby('b').peak
print('\nREAL peak (best 3 yrs) by pick');print(pd.DataFrame(dict(n=g.size(),mean=g.mean(),p10=g.quantile(.1),p50=g.median(),p90=g.quantile(.9),star85=g.apply(lambda x:(x>=85).mean()),start78=g.apply(lambda x:(x>=78).mean()))).round(2).to_string())
pa=b.loc[b[b.mp>=1000].groupby('player_id').o.idxmax()];pa=pa[pa.o>=80];print('\nage at peak season, 80+ peak: mean',pa.age.mean().round(1),pa.age.quantile([.1,.25,.5,.75,.9]).tolist())
# what predicts growth for young men, holding age and level fixed
import numpy.linalg as L
y=m[(m.age<=23)&m.o2.notna()&(m.mp>=700)].copy()
i0=y[['player_id','season']].copy()
f=b[['player_id','season','o']].copy();f3=f.merge(f.rename(columns={'season':'s2','o':'o9'}),on='player_id');f3=f3[(f3.s2>f3.season)&(f3.s2<=f3.season+4)].groupby(['player_id','season']).o9.max()
y=y.join(f3.rename('best4'),on=['player_id','season']);y=y[y.season<=2022].dropna(subset=['best4','percent_dunks_of_fga','stl_percent','blk_percent']);y['gr']=y.best4-y.o
y['lpk']=np.log(y.pk.fillna(70));cand=['age','o','lpk','percent_dunks_of_fga','stl_percent','blk_percent','ft_percent','ast_percent','tov_percent','usg_percent','orb_percent']
X=y[cand].astype(float);X=X.fillna(X.mean());Z=(X-X.mean())/X.std();A=np.column_stack([np.ones(len(Z)),Z]);co,res,_,_=L.lstsq(A,y.gr,rcond=None);r=y.gr-A@co;se=np.sqrt(np.diag(L.inv(A.T@A))*(r@r)/(len(y)-12))
print('\ngrowth to best of next 4 yrs, age<=23, n',len(y),'mean',y.gr.mean().round(1),'sd',y.gr.std().round(1),'R2',(1-(r@r)/((y.gr-y.gr.mean())**2).sum()).round(3))
for k,c_,s_ in zip(['const']+cand,co,se):print(f'  {k:24s}{c_:6.2f} per sd  t={c_/s_:5.1f}')
print(y.groupby('age').gr.agg(['size','mean','std']).round(1).T.to_string())
# decline from 30 on: does athletic reliance age worse?
v=m[(m.age>=30)&(m.mp>=1000)].copy().dropna(subset=['percent_dunks_of_fga','ast_percent','x3pa_per_100_poss']);X=v[['age','o','percent_dunks_of_fga','stl_percent','blk_percent','x3pa_per_100_poss','ast_percent','ft_percent','usg_percent']].astype(float);X=X.fillna(X.mean());Z=(X-X.mean())/X.std();A=np.column_stack([np.ones(len(Z)),Z]);co,*_=L.lstsq(A,v.df,rcond=None);r=v.df-A@co;se=np.sqrt(np.diag(L.inv(A.T@A))*(r@r)/(len(v)-10));print('\naging 30+, n',len(v));[print(f'  {k:24s}{c_:6.2f} t={c_/s_:5.1f}') for k,c_,s_ in zip(['const']+list(X),co,se)]
# skill aging, in sds of the league spread per year
print('\nskill change per year in league SDs');S=['x3p_percent','ft_percent','fg_percent_from_x0_3_range','percent_dunks_of_fga','ast_percent','orb_percent','drb_percent','stl_percent','blk_percent','tov_percent','fta_per_100_poss']
q=m[(m.mp>=900)&(m.mp2>=900)];sd=a[a.mp>=900][S].std();B=pd.cut(q.age,[17,21,24,27,30,33,42]);print(pd.DataFrame({k:((q[k+'2']-q[k])/sd[k]).groupby(B).mean() for k in S}).round(2).T.to_string())
rk1=a[(a.season==a.dy+1)&(a.dy>=1997)];print('\nREAL rookie-year rating by pick');print(rk1.groupby(pd.cut(rk1.pk,[0,1,3,5,10,14,20,30,45,60])).o.agg(['mean','std']).round(1).T.to_string());print(rk1[rk1.pk<=30].groupby(rk1.age.clip(19,23)).o.agg(['size','mean']).round(1).T.to_string())
