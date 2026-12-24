import pandas as pd,numpy as np,json,re,math
exec(open('data/build.py').read().split("rows=[]")[0].split("YW=")[0])
d=pd.read_pickle('data/d.pkl');a=pd.read_pickle('data/a.pkl')
ATT=['fin','mid','thr','ftr','drw','hnd','pas','iq','orb','drb','per','rim','stl','ath','spd','str','sta','dur']
SK=ATT[:16]
order=d.imp.rank(ascending=False)
KR=[1,3,8,15,30,60,100,150,220,300,400,500,650,900];KO=[98,95.5,92,89,85.5,81.5,78,75,71.5,68,64,60.5,56,50]
d['tgt']=np.interp(np.log(order),np.log(KR),KO)
SHIFT=dict(MEM=4.4,POR=1.4,MIN=1.8,SAS=1.0,DAL=1.3,ATL=1.2,BOS=.6,GSW=.1,NYK=.5,PHX=.3,CLE=-1.2,CHO=-1.6,WAS=-1.3,BRK=-1.1,DET=-.5,DEN=-.8,SAC=-.9,UTA=-.7,CHI=-.6,LAC=1.0,MIA=.8,MIL=.3)
d['tgt']=np.clip(d.tgt,45,99)  # team results come in through offence and defence below
d['tgt']=np.minimum(d.tgt,np.interp(d.mpg.fillna(8),[8,14,18,22,26,29,31],[66,71,75,78.5,83,90,99]))
# ---- weights: NNLS pulled toward a basketball prior, by position
PRI={1: {'fin': 0.0765, 'mid': 0.072, 'thr': 0.133, 'ftr': 0.03, 'drw': 0.036, 'hnd': 0.13, 'pas': 0.15, 'iq': 0.144, 'orb': 0.029, 'drb': 0.035, 'per': 0.114, 'rim': 0.01, 'stl': 0.04, 'ath': 0.045, 'spd': 0.05, 'str': 0.02}, 2: {'fin': 0.085, 'mid': 0.081, 'thr': 0.1615, 'ftr': 0.03, 'drw': 0.036, 'hnd': 0.1, 'pas': 0.09, 'iq': 0.132, 'orb': 0.0362, 'drb': 0.04, 'per': 0.1425, 'rim': 0.01, 'stl': 0.04, 'ath': 0.045, 'spd': 0.05, 'str': 0.02}, 3: {'fin': 0.0935, 'mid': 0.063, 'thr': 0.1425, 'ftr': 0.02, 'drw': 0.036, 'hnd': 0.07, 'pas': 0.07, 'iq': 0.132, 'orb': 0.058, 'drb': 0.06, 'per': 0.1615, 'rim': 0.04, 'stl': 0.04, 'ath': 0.045, 'spd': 0.04, 'str': 0.03}, 4: {'fin': 0.1105, 'mid': 0.054, 'thr': 0.1045, 'ftr': 0.02, 'drw': 0.036, 'hnd': 0.05, 'pas': 0.06, 'iq': 0.132, 'orb': 0.0798, 'drb': 0.095, 'per': 0.1235, 'rim': 0.1, 'stl': 0.03, 'ath': 0.045, 'spd': 0.03, 'str': 0.04}, 5: {'fin': 0.1275, 'mid': 0.036, 'thr': 0.0475, 'ftr': 0.02, 'drw': 0.036, 'hnd': 0.02, 'pas': 0.06, 'iq': 0.12, 'orb': 0.1232, 'drb': 0.12, 'per': 0.0665, 'rim': 0.22, 'stl': 0.03, 'ath': 0.045, 'spd': 0.01, 'str': 0.05}}
from scipy.optimize import nnls
# the floor doesn't care what position a skill comes from: half of every position's weights are the league-wide ones
_m={k:sum(PRI[p][k] for p in PRI)/5 for k in SK}
PRI={p:{k:.5*PRI[p][k]+.5*_m[k] for k in SK} for p in PRI}
# what the game engine itself pays for, by position (residuals of 220 players priced on a neutral team)
import json as _j,os as _o
_g=dict(per=1.3,iq=1.25,orb=1.3,ath=1.3,stl=1.15,drw=.6,hnd=.8,pas=.85,ftr=.7,spd=.75,fin=.95) # v0.9.1 engine, 220 men, split-half check
PRI={p:{k:PRI[p][k]*_g.get(k,1) for k in SK} for p in PRI}
_a=_j.load(open('data/adj.json')) if _o.path.exists('data/adj.json') else {}
PRI={p:{k:max(.004,PRI[p][k]+_a.get(str(p),{}).get(k,0)) for k in SK} for p in PRI}
OV={}
use=d.wmp>700
STAR=.30 # share carried by a man's five best relevant skills
def topk(X,w): # weighted best-of: mean of the 5 highest (skill) values, skills weighted by relevance
    rel=np.array(w)>=.025
    Y=np.where(rel,X,0);Y=np.sort(Y,axis=1)[:,::-1][:,:5];return Y.mean(1)
AF={}
for p in range(1,6):
    m=(use&(d.p1.between(p-1,p+1))).values; ww=np.where(d.p1.values[m]==p,1.,.4)*np.sqrt(d.wmp.values[m]/3000)
    X=a.loc[m,SK].values; t=d.tgt.values[m]; w0=np.array([PRI[p][k] for k in SK]);w=w0/w0.sum()
    for it in range(6):
        mix=(1-STAR)*(X@w)+STAR*topk(X,w)
        mu=np.average(mix,weights=ww);mt=np.average(t,weights=ww)
        c=np.average((mix-mu)*(t-mt),weights=ww);g=min(2.1,math.sqrt(np.average((t-mt)**2,weights=ww)/np.average((mix-mu)**2,weights=ww)))
        y=((t-mt)/g+mu-STAR*topk(X,w))/(1-STAR)
        lam=520*w0**-.5
        AA=np.vstack([X*ww[:,None],np.diag(lam)*.9,np.ones((1,16))*3000]);bb=np.concatenate([y*ww,w0*lam*.9,[3000]])
        w,_=nnls(AA,bb);w=np.maximum(w,.005);w/=w.sum()
    mix=(1-STAR)*(X@w)+STAR*topk(X,w);mu=np.average(mix,weights=ww)
    OV[p]=w;AF[p]=(mt-g*mu,g);print(p,'gain',round(g,2),'corr',round(np.corrcoef(mix,t)[0,1],3))
W=np.array([OV[p] for p in d.p1])
def ovr(Xr,p):
    w=OV[p];rel=w>=.025;top=np.sort(np.where(rel,Xr,0))[::-1][:5].mean()
    return min(99,AF[p][0]+AF[p][1]*((1-STAR)*(Xr@w)+STAR*top))
X=a[SK].values.copy();X0=X.copy()
o=np.array([ovr(X[i],d.p1.iloc[i]) for i in range(len(d))])
res=d.tgt.values-o
print('before: rmse',np.sqrt((res[use]**2).mean()),'corr',np.corrcoef(o[use],d.tgt[use])[0,1])
# close the gap through the skills least visible in a box score first, then everything
SOFT=np.array([.9,.8,.5,.1,.6,.8,.7,.5,.5,.5,.45,.35,.5,.8,.25,.4])
for i in range(len(d)):
    for it in range(25):
        g=d.tgt.iloc[i]-ovr(X[i],d.p1.iloc[i])
        if abs(g)<.25: break
        X[i]=np.clip(X[i]+g*SOFT*.75/AF[d.p1.iloc[i]][1],np.maximum(25,X0[i]-11),np.minimum(99,X0[i]+11))
# team results: the offence and defence a team actually has per 100 possessions, spread over the men who play
import os
if os.path.exists('data/shift.json'):
    SH=json.load(open('data/shift.json'));SAL=json.load(open('data/pl.json'))['pl'];TMx=['ATL','BOS','BKN','CHA','CHI','CLE','DAL','DEN','DET','GSW','HOU','IND','LAC','LAL','MEM','MIA','MIL','MIN','NOP','NYK','OKC','ORL','PHI','PHX','POR','SAC','SAS','TOR','UTA','WAS']
    now={nm(o['f']+' '+o['l']):TMx[o['t']] for o in SAL if o['t']>=0}
    OF={'fin':1,'mid':.8,'thr':1,'hnd':.9,'pas':.9,'orb':.5};DF={'per':1.1,'rim':1,'drb':.6,'stl':.6}
    for i in range(len(d)):
        t=now.get(d.k.iloc[i])
        if t is None: continue
        w=float(np.clip((d.mpg.iloc[i] if d.mpg.iloc[i]==d.mpg.iloc[i] else 0)/24,.25,1.1));so,sd=SH[t]
        for k,v in OF.items(): j=SK.index(k);X[i,j]=np.clip(X[i,j]+so*v*w,25,99)
        for k,v in DF.items(): j=SK.index(k);X[i,j]=np.clip(X[i,j]+sd*v*w,25,99)
X=np.round(X)
o2=np.array([ovr(X[i],d.p1.iloc[i]) for i in range(len(d))])
print('after rmse',np.sqrt(((d.tgt-o2)[use]**2).mean()), 'mean shift',(X-a[SK].values)[use].mean(0).round(1), 'abs',np.abs(X-a[SK].values)[use].mean(0).round(1))
a2=pd.DataFrame(X,columns=SK,index=d.index);a2['sta']=a.sta.round();a2['dur']=a.dur.round();d['ovr']=np.round(o2)
for p in OV: print(p,' '.join(f'{k}{v:.2f}' for k,v in zip(SK,OV[p])))
d.to_pickle('data/d2.pkl');a2.to_pickle('data/a2.pkl');json.dump({p:dict(w=dict(zip(SK,[round(float(x),4) for x in OV[p]])),off=round(AF[p][0],3),gain=round(AF[p][1],4)) for p in OV},open('data/ovrw.json','w'))
sel=['Nikola Jokić','Victor Wembanyama','Stephen Curry','Rudy Gobert','Luka Dončić','Dyson Daniels','Cooper Flagg','AJ Dybantsa','Jalen Brunson','Draymond Green','Buddy Hield','Dillon Brooks','LeBron James','Zion Williamson','Darryn Peterson','Alex Caruso','Tyler Herro']
v=a2[d.name.isin(sel)].copy();v.insert(0,'n',d.name);v.insert(1,'o',d.ovr);print(v.astype({k:int for k in ATT}).to_string())
