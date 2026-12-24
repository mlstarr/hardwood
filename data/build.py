import pandas as pd,numpy as np,json,re,unicodedata,math,datetime
D='/home/claude/data/bref/Data/'
def nm(x): 
    x=re.sub(r'[^a-z ]','',unicodedata.normalize('NFD',str(x).replace('đ','d')).encode('ascii','ignore').decode().lower())
    return re.sub(r' (jr|sr|ii|iii|iv)$','',x).replace(' ','')
R=lambda f:pd.read_csv(D+f+'.csv',low_memory=False)
adv,p100,sh,pbp,pg,ci,dp,ab=R('Advanced'),R('Per 100 Poss'),R('Player Shooting'),R('Player Play By Play'),R('Player Per Game'),R('Player Career Info'),R('Draft Pick History'),R('Team Abbrev')
exp=R('Player Season Info'); star=R('All-Star Selections')
YW={2027:2.4,2026:1.0,2025:.38,2024:.12}
def tot(df): # one row per player-season (the combined row for traded men), plus last team
    df=df[df.season.isin(YW)].copy()
    df['multi']=df.team.str.contains('TM')
    last=df[~df.multi].groupby(['season','player_id']).team.last()
    t=df.sort_values(['g'],ascending=False).drop_duplicates(['season','player_id'])
    return t.set_index(['player_id','season']),last
A,last=tot(adv);P,_=tot(p100);SH,_=tot(sh);PB,_=tot(pbp);PG,_=tot(pg)
T=R('Player Totals');TT,_=tot(T)
ids=sorted({i for i,s in A.index})
def wavg(tab,pid,col,w='mp'):
    n=d=0
    for y,k in YW.items():
        if (pid,y) in tab.index:
            v=tab.at[(pid,y),col]; m=A.at[(pid,y),'mp']*k if (pid,y) in A.index else 0
            if v==v and m>0: n+=v*m; d+=m
    return n/d if d else np.nan
def wsum(col,pid):
    return sum(TT.at[(pid,y),col]*k for y,k in YW.items() if (pid,y) in TT.index and TT.at[(pid,y),col]==TT.at[(pid,y),col])
info=ci.drop_duplicates('player_id').set_index('player_id')
draft=dp.drop_duplicates('player_id',keep='last').set_index('player_id')
expi=exp[exp.season>=2024].sort_values('season').drop_duplicates('player_id',keep='last').set_index('player_id')
allstar=set(star[star.season==2026].player_id)
rows=[]
for pid in ids:
    ys=[y for y in YW if (pid,y) in A.index]
    r=dict(pid=pid,ys=ys,name=A.at[(pid,ys[0]),'player'])
    r['wmp']=sum(A.at[(pid,y),'mp']*YW[y] for y in ys)
    r['lastmp']={y:float(A.at[(pid,y),'mp']) for y in ys}; r['g']={y:int(A.at[(pid,y),'g']) for y in ys}
    r['team27']=last.get((2027,pid)); r['team26']=last.get((2026,pid))
    r['pos']=PB.at[(pid,ys[0]),'pos'] if (pid,ys[0]) in PB.index else A.at[(pid,ys[0]),'pos']
    for c in ['ts_percent','x3p_ar','f_tr','orb_percent','drb_percent','ast_percent','stl_percent','blk_percent','tov_percent','usg_percent','obpm','dbpm','bpm']: r[c]=wavg(A,pid,c)
    for c in ['fta_per_100_poss','x3pa_per_100_poss','pts_per_100_poss','ast_per_100_poss','tov_per_100_poss','pf_per_100_poss','fga_per_100_poss']: r[c]=wavg(P,pid,c)
    for c in ['pg_percent','sg_percent','sf_percent','pf_percent','c_percent','net_plus_minus_per_100_poss','on_court_plus_minus_per_100_poss']: r[c]=wavg(PB,pid,c)
    for c in ['percent_fga_from_x0_3_range','percent_fga_from_x3_10_range','percent_fga_from_x10_16_range','percent_fga_from_x16_3p_range','percent_fga_from_x3p_range','fg_percent_from_x0_3_range','fg_percent_from_x3_10_range','fg_percent_from_x10_16_range','fg_percent_from_x16_3p_range','percent_dunks_of_fga','percent_assisted_x2p_fg','percent_assisted_x3p_fg']: r[c]=wavg(SH,pid,c)
    for c in ['fga','x3p','x3pa','ft','fta','x2pa']: r['T'+c]=wsum(c,pid)
    r['ht']=info.at[pid,'ht_in_in'];r['wt']=info.at[pid,'wt'];r['bd']=info.at[pid,'birth_date'];r['col']=info.at[pid,'colleges']
    r['exp']=expi.at[pid,'experience'] if pid in expi.index else 0; r['expseason']=expi.at[pid,'season'] if pid in expi.index else 2027
    r['dy']=int(draft.at[pid,'season']) if pid in draft.index else 0
    r['dk']=int(draft.at[pid,'overall_pick']) if pid in draft.index and draft.at[pid,'overall_pick']==draft.at[pid,'overall_pick'] else 0
    r['mpg']=wavg(PG,pid,'mp_per_game')
    r['as']=pid in allstar
    rows.append(r)
d=pd.DataFrame(rows)
print(len(d))
# rookies who have not played, but are under contract
d['ht']=d.ht.fillna(78);d['wt']=d.wt.fillna(215)
ref=datetime.date(2026,12,23)
def age(b):
    try: y,m,dd=map(int,str(b)[:10].split('-')); return (ref-datetime.date(y,m,dd)).days/365.25
    except: return 24.0
d['age']=d.bd.map(age)
C={'pg_percent':1,'sg_percent':2,'sf_percent':3,'pf_percent':4,'c_percent':5}
def poses(r):
    v={k:(r[c] if r[c]==r[c] else 0) for c,k in C.items()}
    if sum(v.values())<20:
        base={'PG':1,'SG':2,'SF':3,'PF':4,'C':5,'G':2,'F':3}.get(str(r.pos).split('-')[0],3); return base,0
    o=sorted(v,key=lambda k:-v[k]); return o[0],(o[1] if v[o[1]]>=18 else 0)
pp=d.apply(poses,axis=1);d['p1']=[x[0] for x in pp];d['p2']=[x[1] for x in pp]
# combine measurements
an=pd.read_csv('/home/claude/data/ext/nba-season-data/data/combine/anthro.csv').sort_values('combine_year');an['k']=an.player.map(nm)
an=an.drop_duplicates('k',keep='last').set_index('k')
d['k']=d.name.map(nm)
d['ws']=[an.at[k,'wingspan'] if k in an.index else np.nan for k in d.k]
d.loc[(d.k=='dejountemurray')&d.ws.isna(),'ws']=81.5  # 6-9.5, Nike Skills Academy 2014 (Timberwolves draft profile)
d['wsx']=(d.ws-d.ht); d['wsx']=d.wsx.fillna(d.wsx.median()+0.5)
pool=d.wmp>900
W=d.wmp.clip(upper=5000)
def shrink(x,k,prior=None):  # pull small samples to a positional prior
    x=x.astype(float); pr=prior if prior is not None else d.p1.map({p:np.average(x[pool&(d.p1==p)&x.notna()],weights=W[pool&(d.p1==p)&x.notna()]) for p in range(1,6)})
    return ((x.fillna(pr)*d.wmp+pr*k)/(d.wmp+k))
def z(x):
    m=np.average(x[pool],weights=W[pool]);s=math.sqrt(np.average((x[pool]-m)**2,weights=W[pool]));return (x-m)/s
def rt(x,m=66,s=11.5): return (m+s*x).clip(25,99)
lgft=.785
ft=(d.Tft+40*(.70+.04*(3-d.p1)))/(d.Tfta+40)
pr3=.300+.10*(ft-.62)+.06*shrink(d.x3p_ar,500)
p3=(d.Tx3p+260*pr3)/(d.Tx3pa+260)
vol3=shrink(d.x3pa_per_100_poss,500)
a=pd.DataFrame(index=d.index)
low3=(vol3<1.2)
a['thr']=rt(.80*z(p3)+.42*z(vol3)-low3*1.0)
rimf=shrink(d.fg_percent_from_x0_3_range,700);rimr=shrink(d.percent_fga_from_x0_3_range,500);usg=shrink(d.usg_percent,350)
a['fin']=rt(.72*z(rimf)+.40*z(rimr*usg)+.18*z(d.ht))
mfr=(d.percent_fga_from_x3_10_range.fillna(0)+d.percent_fga_from_x10_16_range.fillna(0)+d.percent_fga_from_x16_3p_range.fillna(0))
mfg=(d.percent_fga_from_x3_10_range*d.fg_percent_from_x3_10_range).fillna(0)+(d.percent_fga_from_x10_16_range*d.fg_percent_from_x10_16_range).fillna(0)+(d.percent_fga_from_x16_3p_range*d.fg_percent_from_x16_3p_range).fillna(0)
mpct=(mfg/mfr.replace(0,np.nan));matt=mfr*d.Tfga
mp_=((mpct.fillna(.42)*matt)+(.415+.10*(ft-lgft))*130)/(matt+130)
a['mid']=rt(.75*z(mp_)+.40*z(mfr.fillna(.2)*usg)+.15*z(ft))
a['ftr']=(30+(ft-.50)*165).clip(25,99)
a['drw']=rt(z(shrink(d.fta_per_100_poss,500)))
tovr=shrink(d.tov_percent,600);d['tvr']=tovr;ast=shrink(d.ast_percent,450)
un=1-shrink(d.percent_assisted_x2p_fg,400)
a['hnd']=rt(.55*z(un)+.50*z(ast)-.30*z(tovr)-.35*z(d.ht)+.20*z(usg))
a['pas']=rt(.95*z(ast)-.18*z(tovr)+.1*z(d.exp.astype(float)))
a['orb']=rt(z(shrink(d.orb_percent,500)));a['drb']=rt(z(shrink(d.drb_percent,500)))
st=shrink(d.stl_percent,900);bl=shrink(d.blk_percent,700);db=shrink(d.dbpm,900)
a['stl']=rt(z(st));
net=shrink(d.net_plus_minus_per_100_poss,2500,prior=pd.Series(0,index=d.index))
# --- defence: tracking and lineup evidence on top of the box score
S_=pd.read_pickle('data/dshot.pkl');S_=S_.sort_values('mon',ascending=False)
def sw(c,n,K,yw={2027:1.6,2026:1.0,2025:.5,2024:.25}):  # sample-weighted, pulled to average
    q=S_[S_[c].notna()&S_[n].notna()].drop_duplicates(['s','id'] if c!='ddiff' else ['s','id','tm']);w_=q[n]*q.s.map(yw);g_=pd.DataFrame(dict(k=q.k,x=q[c]*w_,w=w_)).groupby('k').sum()
    v=g_.x/(g_.w+K);return d.k.map(v).fillna(0),d.k.map(g_.w).fillna(0)
all_d,_=sw('all_d','all_n',450);two_d,_=sw('2pt_d','2pt_n',260);rim_d,rimn=sw('lt6_d','lt6_n',110);ddf,_=sw('ddiff','mon',2600)
rvol=shrink(d.k.map(S_[S_.s>=2026].groupby('k').lt6_n.sum()/S_[S_.s>=2026].groupby('k').mins.max().clip(lower=200)),400)
mu=pd.read_pickle('data/dmatch.pkl');i2k=S_.drop_duplicates('id').set_index('id').k;mu['k']=mu.index.map(i2k);mu=mu.dropna(subset=['k']).drop_duplicates('k').set_index('k')
mp_m=d.k.map(mu.mposs).fillna(0);mrel=mp_m/(mp_m+900)
md=d.k.map(mu.mdiff).fillna(0)
ug=d.k.map(mu.musg);ug=(ug-d.p1.map(ug.groupby(d.p1).mean()))/ug.std();assign=(ug.clip(-2,2.2).fillna(0)*mrel)   # who the coach sends him to guard
defl=d.k.map(mu.DEFLEC);defl=(defl.fillna(defl.median())-defl.mean())/defl.std()*mrel
dr=pd.read_pickle('data/drapm.pkl').drop_duplicates('k').set_index('k');drv=d.k.map(dr.drapm).fillna(0)
REC={nm(x):i for i,x in enumerate(open('data/recog.txt').read().strip().split('|'))};rec=d.k.map(REC);print('recognition unmatched',[k for k in REC if k not in set(d.k)])
rec=np.where(rec.notna(),.25+.95*np.exp(-rec.fillna(0)/45),0.)
big=np.select([d.p1==5,(d.p1==4)&(d.ht>=80.5)],[1.,.45],0.)
L_=z(d.ws.fillna(d.ht+d.wsx))-z(d.ht)*.35
perz=.24*z(db)+.16*z(st)+.10*defl-.17*z(all_d)-.12*z(two_d)-.14*z(md)+.46*assign+.14*z(drv)-.12*z(ddf)+.20*L_*(1-.6*big)+rec*(1-.65*big)*1.15-.45*big-.06*z(usg)
rimz=.44*z(bl)-.34*z(rim_d)*np.where(d.p1>=3,1,.5)+.10*z(rvol)+.10*z(db)+.08*z(drv)+.24*z(d.ht)+.16*L_+rec*big*.75
a['rim']=rt(rimz/1.04)
a['per']=rt((perz-np.average(perz[pool],weights=W[pool]))/.92,65,11)
STY=pd.read_pickle('data/style.pkl').groupby('k').sum(numeric_only=True)
pm=lambda x:x-d.p1.map({p:np.average(x[pool&(d.p1==p)],weights=W[pool&(d.p1==p)]) for p in range(1,6)})
# speed: combine sprint and lane agility where a man ran them (2009-17), tracked movement speed for his position, drives, fast breaks, size and age
cb=pd.read_csv('/home/claude/data/def/comb/nba_draft_combine_all_years.csv');cb['k']=cb.Player.map(nm);cb=cb.drop_duplicates('k',keep='last').set_index('k')
zc=lambda x:(x-x.mean())/x.std()
run=-(zc(cb.Sprint.astype(float))+zc(cb.Agility.astype(float)))/2;run=d.k.map(run)
def pt(f,c,lo=0,hi=1e9):
    n=0;dn=0
    for y,w_ in (('2025-26',1.),('2024-25',.6),('2023-24',.35)):
        q=pd.read_csv(f'/home/claude/data/def/StatToStars_ML/data/bronze/league_dash_pt_stats/season_{y}/{f}.csv');q['k']=q.PLAYER_NAME.map(nm);q['v']=c(q);q=q[(q.v>lo)&(q.v<hi)].drop_duplicates('k').set_index('k');m_=d.k.map(q.GP*q.MIN).fillna(0)*w_;n=n+d.k.map(q.v).fillna(0)*m_;dn=dn+m_
    v=n/dn.replace(0,np.nan);md_=d.p1.map(v.groupby(d.p1).mean());return (v.fillna(md_)*dn+md_*350)/(dn+350)
spd_=pt('speeddistance',lambda q:q.AVG_SPEED,3.2,5.6);drv_=pt('drives',lambda q:q.DRIVES/q.MIN*36,-1)
use_=pm(z(usg)); mv=pm((spd_-spd_.mean())/spd_.std())+.45*use_   # men with the ball walk it up: allow for that
fbk=d.k.map(STY.fb/(STY.sec/60)*36).where(d.k.map(STY.sec/60)>250);fbk=(fbk.fillna(fbk.median())-fbk.mean())/fbk.std()
spz=-.32*z(d.ht)-.27*z(d.wt)+.24*mv.clip(-2,2)+.27*((drv_-drv_.mean())/drv_.std())+.28*fbk.clip(-1.5,2.5)+.10*z(st)-.085*(d.age-26).clip(-6,14)
spz=(spz-np.average(spz[pool],weights=W[pool]))/np.sqrt(np.average((spz[pool]-np.average(spz[pool],weights=W[pool]))**2,weights=W[pool]))
spz=np.where(run.notna(),spz+.30*run.fillna(0).clip(-2,2)*np.clip(1-(d.age-24)/18,.3,1),spz)
a['spd']=rt(pd.Series(spz,index=d.index),66,12)
# big men guard in space only as well as they move
a['per']=(a.per+np.where(d.p1==5,-7+.30*(a.spd-52),np.where(big>0,-1.5+.16*(a.spd-60),.06*(a.spd-70)))).clip(25,99)
dk=shrink(d.percent_dunks_of_fga,500)
a['ath']=rt(.50*z(dk)*(1)+.30*z(bl)+.25*z(rimr)-.07*(d.age-26)-.15*z(d.ht),67,11)
a['str']=rt(.75*z(d.wt/d.ht)+.30*z(d.orb_percent.fillna(4))+.12*z(d.fta_per_100_poss.fillna(3)))
# court awareness: years in the league, care with the ball for his job, fouls, charges, what happens around him. Efficiency only a little.
chg=d.k.map(STY.chg/(STY.sec/60)*36);chg=chg.where(d.k.map(STY.sec/60)>250);chg=(chg.fillna(chg.median())-chg.mean())/chg.std()
care=pm(z(ast))*.75-pm(z(tovr))*.45+.12*z(usg);pfz=pm(z(shrink(d.pf_per_100_poss,700)));orv=d.k.map(dr.orapm).fillna(0)
iqz=.62*z(d.exp.astype(float).clip(upper=15))+.42*care-.20*pfz+.16*chg.clip(-1.5,2.5)+.20*z(orv+drv)+.18*z(net)+.14*z(shrink(d.ts_percent,600))+.22*z(shrink(d.obpm,900))+rec*.30
a['iq']=rt((iqz-np.average(iqz[pool],weights=W[pool]))/1.05);a['iq']=a.iq.where(a.iq>=60,60-(60-a.iq)*.62)
mpgr=d.mpg.fillna(8)
cur=S_[S_.s==2027].drop_duplicates('id').set_index('k').mins if 0 else None
import glob
LG={}
for f in glob.glob('/home/claude/data/def/nba-stats/public/data/2026/teams/*.json'):
    for p_ in json.load(open(f))['roster']:
        l_=[x['min'] or 0 for x in p_.get('logs') or []]
        LG.setdefault(nm(p_['name']),[]).extend(l_)
d['g27']=[len(LG.get(k,[])) for k in d.k];cm=pd.Series([np.mean(LG[k]) if len(LG.get(k,[]))>=10 else np.nan for k in d.k],index=d.index)
mpgr=pd.Series(np.where(cm.notna(),.6*cm+.4*mpgr,mpgr),index=d.index);d['mpg']=mpgr
a['sta']=(45+mpgr*1.38).clip(40,98)
def gshare(r):
    n=0;dn=0
    tg={2027:20,2026:82,2025:82}
    for y in (2027,2026,2025):
        if y in r.g: n+=min(r.g[y],tg[y]);dn+=tg[y]
        elif r.exp>=2 and y>2025: dn+=tg[y]*.8
    return n/dn if dn else .7
gs=d.apply(gshare,axis=1);gs=np.where(mpgr<12,.72,gs)
a['dur']=(38+gs*62).clip(25,97)
# --- impact target ---
# earlier seasons are moved to today's age with the measured BPM curve before they count (1998 on; steeper late, since those who fell off left the league)
DL=np.interp(np.arange(18,46),[18,20,22,24,26,28,30,32,34,36,38,42],[1.3,1.15,.6,.25,-.05,-.3,-.5,-.65,-.85,-1.1,-1.35,-1.6])
def bnow(r):
    lost=r.exp>=3 and sum(A.at[(r.pid,y),'mp'] for y in (2025,2026) if (r.pid,y) in A.index)<1800
    yw=({**YW,2027:1.5,2025:.6,2024:.8,2023:.3} if r.age<32 else {**YW,2027:1.6,2025:.7,2024:.4}) if lost else YW
    n=m=0;base=0
    for y,k in yw.items():
        if (r.pid,y) in A2.index:
            b=A2.at[(r.pid,y),'bpm']+sum(DL[int(np.clip(int(r.age)-j-18,0,27))] for j in range(1,2027-y+1));w=A2.at[(r.pid,y),'mp']*k;n+=b*w;m+=w;base+=w
    v=n/m if m else np.nan
    if r.age>=30:  # a mostly missed season costs an older man more (1997-2026 study)
        gm=len(LG.get(r.k,[]))/28; v-=1.2*max(0,1-gm/.6)
    if r.age>=30: m*=min(1,.6+.4*len(LG.get(r.k,[]))/14)  # little seen of him lately: lean less on old form
    return v,m
YW2=dict(YW);YW2[2023]=.1
_o=dict(YW);YW[2023]=.0;A2,_=tot(adv);YW.clear();YW.update(_o)
bn=d.apply(bnow,axis=1);bp=pd.Series([x[0] for x in bn],index=d.index).astype(float).fillna(-3);bw=pd.Series([x[1] for x in bn],index=d.index)
slot=lambda k:(-0.9-1.35*math.log(k)/math.log(3) if k else -5.0)
role=np.interp(mpgr,[0,8,14,20,26,31,35],[-5,-4.2,-3.2,-2.0,-.7,.6,1.9])
dp_=np.array([slot(k) if (y>=2025 and k) else r for k,y,r in zip(d.dk,d.dy,role)])
prior=np.where(d.dy>=2025,.5*dp_+.5*role,role)
K=2100
imp=(bp.clip(-9,16)*bw+prior*K)/(bw+K)
imp=.66*imp+.34*(role)+.16*net.clip(-8,8)*(d.wmp/(d.wmp+1500))+np.where(d['as']&((d.age<30)|(d.g27>=8)),.55,0)
# big men with small usage are flattered by the box score; big scorers a touch underrated by it
imp=imp+.055*(usg-20).clip(-8,12)-.35*((d.p1==5)&(usg<17))
# defence the box score misses: what the tracking skills say beyond DBPM
dz=np.where(d.p1==5,.25*z(a.per)+.75*z(a.rim),np.where(d.p1==4,.6*z(a.per)+.4*z(a.rim),.9*z(a.per)+.1*z(a.rim)));dz=pd.Series(dz,index=d.index)
b1=np.polyfit(z(db)[pool],dz[pool],1);dx=(dz-(b1[0]*z(db)+b1[1])).clip(-1.3,1.6)
imp=imp+.8*dx*np.clip(mpgr/28,.35,1.1);d['dx']=dx
# size at centre: 1998-2026 on/off says taller and longer centres help more than the box score shows; guards and wings show nothing extra
c5=(d.p1==5);sz=(.20*(d.ht-83)+.12*(d.wsx-d.wsx[c5].mean())).clip(-.7,.7);imp=imp+np.where(c5,sz-sz[c5&pool].mean(),0)*np.clip(mpgr/24,.3,1)
# men who only broke through at 25+ (under 2,000 career minutes before last season) give back more the next year: 1990-2025, n=226 of 3,118, -.30 and -.16 per point of BPM; x.66 for the blend above
_cm=adv[(adv.season<2026)].sort_values('g',ascending=False).drop_duplicates(['player_id','season']).groupby('player_id').mp.sum()
_late=(d.age>=25)&(d.pid.map(_cm).fillna(0)<2000)&(d.lastmp.map(lambda q:q.get(2026,0))>=1000)
imp=imp-np.where(_late,.20+.11*bp.clip(0,5),0);print('late bloomers',d[_late][['name','age']].values.tolist())
d['imp']=imp
d['age_']=d.age
d.to_pickle('data/d.pkl');a.to_pickle('data/a.pkl')
rk=d.sort_values('imp',ascending=False)
print(rk.head(70)[['name','team27','age','imp','bpm','mpg']].to_string())
