import pandas as pd,numpy as np,json,re,math,datetime
exec(open('data/build.py').read().split("rows=[]")[0].split("YW=")[0])
d=pd.read_pickle('data/d2.pkl');a=pd.read_pickle('data/a2.pkl');OW=json.load(open('data/ovrw.json'))
ATT=list(a.columns)
TM=['ATL','BOS','BRK','CHO','CHI','CLE','DAL','DEN','DET','GSW','HOU','IND','LAC','LAL','MEM','MIA','MIL','MIN','NOP','NYK','OKC','ORL','PHI','PHO','POR','SAC','SAS','TOR','UTA','WAS']
s=open('/home/claude/data/ext/nba-salary-builder/players-data.js').read();P=json.loads(s[s.index('{'):s.rindex('}')+1])['players']
sal={nm(p['name']):(p['team'],p['salary']/1e6,p['name']) for p in P}
fut={}
for e in open('data/future.txt').read().replace('\n','').split(';'):
    n,v=e.rsplit(':',1); fut[nm(n)]=[float(x) for x in v.split(',') if float(x)>0]
miss=[k for k in fut if k not in sal];print('future without salary row',miss)
fix={'damianlillard':('POR',13.4),'bradleybeal':('LAC',6.4),'kentaviouscaldwellpope':('PHI',2.4),'klaythompson':('MIA',5.6),'oliviermaxenceprosper':('MEM',2.5),'kevinporter':('ORL',2.4),'jonathanisaac':('ORL',2.4)}
for k,(t,v) in fix.items(): sal[k]=(t,v,sal[k][2])
dead={'MIL':[22.5,22.5,22.5,22.5],'PHO':[19.4,19.4,19.4,19.4],'MEM':[17.8+6.0+3.7+.5,3.7],'DAL':[7.5+1.0],'ORL':[8.0],'POR':[.3,.3,.3],'CLE':[.4+1.8,1.8,1.8],'MIN':[2.1,2.1,2.1],'NOP':[.1],'UTA':[2.4],'SAC':[.6]}
gone={nm(x) for x in ['Ricky Rubio','Didi Louzada','Taj Gibson','Vasilije Micić','Mamadi Diakite','John Konchar','E.J. Liddell','Nassir Little',"D'Angelo Russell",'Cole Anthony','Cam Whitmore','Mason Plumlee','Tony Bradley','Haywood Highsmith']}
waived={nm(x) for x in ['Reece Beekman','Mason Plumlee','Tony Bradley','Haywood Highsmith',"D'Angelo Russell",'Cole Anthony','Cam Whitmore','Kevin McCullar Jr.']}
retired={nm(x) for x in ['Chris Paul','Kyle Lowry','Russell Westbrook','Al Horford X','Garrett Temple','Joe Ingles','P.J. Tucker']}
FS=R('Player Career Info')
out=[];have=set()
pg=R('Player Per Game')
def line(pid):
    L=[]
    q=pg[(pg.player_id==pid)&(pg.season>=2024)]
    for y in (2027,2026,2025,2024):
        r=q[q.season==y]
        if not len(r): continue
        m=r.sort_values('g',ascending=False).iloc[0]; tms=[t for t in r.team if 'TM' not in t]
        f=lambda v:0 if v!=v else round(float(v),1)
        g=lambda v:0 if v!=v else int(round(v*1000))
        L.append([y,'/'.join(tms[-2:]),int(m.g),f(m.mp_per_game),f(m.pts_per_game),f(m.trb_per_game),f(m.ast_per_game),f(m.stl_per_game),f(m.blk_per_game),g(m.fg_percent),g(m.x3p_percent),g(m.ft_percent),f(m.tov_per_game),g(m.pts_per_game/(2*(m.fga_per_game+.44*m.fta_per_game)) if m.fga_per_game+m.fta_per_game>0 else float("nan"))])
    return L
def split(n):
    f,_,l=n.partition(' ');return f,l
season_out={nm(x):y for x,y in {'Ajay Mitchell':82,'Goga Bitadze':82,'Ariel Hukporti':82,'Ben Simmons':82,'Henri Veesaar':82}.items()}
for i,r in d.iterrows():
    k=r.k; tw=0;team=None;con=None
    if k in gone and k not in waived: continue
    if k in sal and k not in gone:
        team,v,_=sal[k];con=[round(v,2)]+fut.get(k,[])
    elif r.team27 and k not in waived and r.team27==r.team27:
        team=r.team27;tw=1
    else:
        if k in retired: continue
        if k not in waived and (r.age>36.5 or r.lastmp.get(2026,0)<250): continue
    if k=='blakewesley': team,tw,con='IND',0,[1.6]
    if k in have: continue
    have.add(k)
    ex=max(0,int(r.exp)-1+(2027-int(r.expseason))); 
    u=float(r.usg_percent) if r.usg_percent==r.usg_percent else 16
    sm=r.wmp/(r.wmp+350)
    u=sm*u+(1-sm)*17; r3=sm*(r.x3p_ar if r.x3p_ar==r.x3p_ar else .4)+(1-sm)*.4; rr=sm*(r.percent_fga_from_x0_3_range if r.percent_fga_from_x0_3_range==r.percent_fga_from_x0_3_range else .25)+(1-sm)*.25
    pf=sm*(r.pf_per_100_poss if r.pf_per_100_poss==r.pf_per_100_poss else 4.5)+(1-sm)*4.5
    f,l=split(r['name'])
    col=str(r.col).split(',')[-1].strip() if r.col==r.col else ''
    out.append(dict(f=f,l=l,t=TM.index(team) if team else -1,tw=tw,p=[int(r.p1),int(r.p2)],b=str(r.bd)[:10],ht=int(r.ht),wt=int(r.wt),ws=None if r.ws!=r.ws else float(r.ws),ex=ex,dy=int(r.dy),dk=int(r.dk),co=col,a=[int(x) for x in a.loc[i]],o=int(r.ovr),td=[round(u,1),round(float(r3),2),round(float(rr),2),round(float(pf),1)],c=con,h=line(r.pid),inj=season_out.get(k,0),as_=int(bool(r['as']))))
# signed men with no NBA minutes yet
new={'jaydenquaintance':('Jayden','Quaintance',5,4,82,255,19.4,'Kentucky',2026,20,69),'henriveesaar':('Henri','Veesaar',5,4,84,225,22.6,'UNC',2026,52,63),'khalifadiop':('Khalifa','Diop',5,0,83,230,24.9,'',2022,39,64),'thomassorber':('Thomas','Sorber',5,0,81,255,21.0,'Georgetown',2025,15,68),'tarikbiberovic':('Tarik','Biberovic',3,2,79,215,25.9,'',2023,56,67)}
for k,v in sal.items():
    if k in have or k in gone: continue
    if k in new:
        f,l,p1,p2,ht,wt,ag,co,dy,dk,o=new[k]
        prof={5:[8,-14,-14,-10,3,-12,-8,-4,8,6,-6,10,-6,5,-14,8],3:[-2,2,8,8,-3,0,-3,0,-6,-3,0,-6,0,-2,-1,2]}[p1]
        w=OW[str(p1)];base=[60+q for q in prof]
        for it in range(40):
            X=np.array(base,float);ww=np.array([w['w'][z] for z in ATT[:16]]);top=np.sort(np.where(ww>=.03,X,0))[::-1][:5].mean()
            cur=w['off']+w['gain']*(.7*(X@ww)+.3*top); g=o-cur
            if abs(g)<.3: break
            base=[min(99,max(25,b+g*.6/w['gain'])) for b in base]
        by=2026.97-ag
        q=an_=pd.read_csv('/home/claude/data/ext/nba-season-data/data/combine/anthro.csv');q=q[q.player.map(nm)==k]
        out.append(dict(f=f,l=l,t=TM.index(v[0]),tw=0,p=[p1,p2],b='%d-06-15'%int(by),ht=ht,wt=wt,ws=float(q.wingspan.iloc[-1]) if len(q) and q.wingspan.iloc[-1]==q.wingspan.iloc[-1] else None,ex=0,dy=dy,dk=dk,co=co,a=[int(round(x)) for x in base]+[70,75],o=o,td=[17,.1 if p1==5 else .5,.5 if p1==5 else .2,4.5],c=[round(v[1],2)]+fut.get(k,[]),h=[],inj=season_out.get(k,0),as_=0));have.add(k)
    else: print('UNMATCHED',k,v)
# trim to 15 standard + 3 two-way
from collections import defaultdict
by=defaultdict(list)
for o in out:
    if o['t']>=0: by[o['t']].append(o)
for t in range(30):
    std=[o for o in by[t] if not o['tw']];tws=[o for o in by[t] if o['tw']]
    if len(std)>15 or len(tws)>3: print(TM[t],len(std),len(tws),[x['f']+' '+x['l'] for x in sorted(std,key=lambda o:(sum(h[2]*h[3] for h in o['h'] if h[0]==2027)))[:max(0,len(std)-15)]])
    while len(std)>15:
        c=[o for o in std if not (o['dy']>=2025 and 0<o['dk']<=30) and o['inj']==0 and (o['c'][0]<8)]
        x=min(c,key=lambda o:o['o']+(12 if any(h[0]>=2026 and h[3]>13 for h in o['h']) else 0)); std.remove(x)
        if x['c'][0]<3 and len(tws)<3 and x['ex']<=3: x['tw']=1;x['c']=None;tws.append(x);print('  two-way',x['l'])
        else: x['t']=-1; dead.setdefault(TM[t],[0]);dead[TM[t]][0]=round(dead[TM[t]][0]+x['c'][0],2);x['c']=None;print('  released',x['l'])
    tws.sort(key=lambda o:-o['o'])
    for o in tws[3:]: o['t']=-1;o['tw']=0
print(len(out),[ (TM[t],len([o for o in by[t] if not o['tw']]),len([o for o in by[t] if o['tw'] and o['t']>=0]),round(sum(o['c'][0] for o in by[t] if o['c'])+dead.get(TM[t],[0])[0],1)) for t in range(30)])
json.dump(dict(pl=out,dead=dead),open('data/pl.json','w'),ensure_ascii=False)
for t in ['PHO','SAC','OKC']:
    print(t,[(o['l'],o['o'],o['c']) for o in sorted(by[TM.index(t)],key=lambda o:-o['o'])])

cls=[]
for l in open('data/tank.txt').read().split('\n'):
    q=l.split('|');f,ln=split(q[3]);cls.append([f,ln,{'PG':1,'SG':2,'SF':3,'PF':4,'C':5}[q[4]],int(q[5]),int(q[6]),q[7],q[8],float(q[9]),[float(x) for x in q[10].split('/')]])
own2=[]
for l in open('data/tank.txt').read().split('\n')[30:60]:
    q=l.split('|')
    if q[1]!=q[2]: own2.append([TM.index(q[2]),TM.index(q[1])])
I=TM.index
def fp(x):
    r=[]
    for l in x.strip().split('\n'):
        y,rest=l.split(':')
        for z in rest.split(','):
            z=z.strip();
            if '~' in z:
                q=re.match(r'([A-Z]{3})~([A-Z]{3})(?:p(\d+))?',z);r.append([int(y),'s',I(q[1]),I(q[2]),int(q[3] or 0)])
            elif z.endswith('x'): r.append([int(y),'x',I(z[:-1]),0,0])
            else:
                q=re.match(r'([A-Z]{3})>([A-Z]{3})(?:p(\d+))?(?:/(\w+))?',z);r.append([int(y),'o',I(q[1]),I(q[2]),int(q[3] or 0)]+([I(q[4])] if q[4] else []))
    return r
# "A>B pN/C": A's first goes to B, top-N protected, falling back to C (or home). "A~B": A may swap with B
firsts=fp("""2027:ATL>SAS,LAC>OKC,TOR>LAC,DEN>TOR,SAS>OKC p16/SAC,MIL>ATL p4/NOP,HOU~BRK,PHO>HOU,UTA>MEM,CLE>UTA,MIN>PHO,LAL>MEM p4,DAL>CHO p2,MIA>CHO p14,NYK>NOP p16/BRK
2028:SAS~BOS p1,OKC~DAL,LAC>BOS,UTA~LAL,POR~MIL,CHO~MIN,BRK~NYK,ORL>POR,PHI>BRK p8
2029:INDx,BOS>POR,CLE>UTA,DAL>HOU,PHO>HOU,HOU>NOP,PHI~LAC p3,LAL>DAL,NYK>BRK,MIN>UTA p5,DEN>OKC p5,MEM~ORL p2
2030:LACx,GSW>MEM p20,SAS~DAL,MIN>SAS p1,UTA~LAL,MIL~MIA,ORL>MEM,MEM~PHO
2031:LACx,TOR>LAC,CLE>LAC,LAL>UTA,MIA>MIL,MIN>SAC,NYK>BRK,PHI>BOS,PHO>MEM
2032:LACx,DEN>BRK
2033:LACx,TOR>LAC,LAL>UTA,MIA>MIL,MIN>CHO,PHO>CHO""".replace(' p','p'))
import sys;sys.path.insert(0,'data')
from badges import make
BD=make(d)
for o in out: o['bd']=BD.get(nm(o['f']+' '+o['l']),[])
def col(o): return [o['f'],o['l'],o['t'],o['tw'],o['p'],o['b'],o['ht'],o['wt'],o['ws'],o['ex'],o['dy'],o['dk'],o['co'],o['a'],o['td'],o['c'],o['h'],o['inj'],o['as_'],o['bd']]
PCT=['pg_percent','sg_percent','sf_percent','pf_percent','c_percent'];SHR={r.k:[0 if r[c]!=r[c] else int(round(r[c])) for c in PCT] for _,r in d.iterrows()}
TVR={r.k:round(float(r.tvr),1) for _,r in d.iterrows()}
_col=col
col=lambda o:_col({**o,'td':list(o['td'])[:4]+[TVR.get(nm(o['f']+' '+o['l']),12.8)]})+[SHR.get(nm(o['f']+' '+o['l']),[0]*5)]
js='const OVRW='+json.dumps(OW,separators=(',',':'))+';\nconst REAL='+json.dumps([col(o) for o in out],ensure_ascii=False,separators=(',',':'))+';\nconst DEAD='+json.dumps({I(k):v for k,v in dead.items()},separators=(',',':'))+';\nconst CLASS27='+json.dumps(cls,ensure_ascii=False,separators=(',',':'))+';\nconst FIRSTS='+json.dumps(firsts,separators=(',',':'))+';\nconst SEC27='+json.dumps(own2,separators=(',',':'))+';\n'
ix={nm(o['f']+' '+o['l']):i for i,o in enumerate(out)};PM={}
for f_,w_ in (('data/pair27.json',1),('data/pair26.json',.5)):
    for a_,b_,m_ in json.load(open(f_)):
        if a_ in ix and b_ in ix and out[ix[a_]]['t']==out[ix[b_]]['t']>=0: PM[(ix[a_],ix[b_])]=PM.get((ix[a_],ix[b_]),0)+m_*w_
PR=[x for (i,j),m in sorted(PM.items()) if m>=60 for x in (i,j,round(m/10))]
RT=pd.read_pickle('data/teamreal.pkl');NBA=['ATL','BOS','BKN','CHA','CHI','CLE','DAL','DEN','DET','GSW','HOU','IND','LAC','LAL','MEM','MIA','MIL','MIN','NOP','NYK','OKC','ORL','PHI','PHX','POR','SAC','SAS','TOR','UTA','WAS'];RT=RT.loc[NBA];dv=lambda c,k,n:((RT[c]-RT[c].mean())*k).round(n).tolist()
TEND=[list(x) for x in zip(dv('pace',.8,1),dv('r3',.8,3),dv('orb',.8,3),dv('tovo',.8,3),dv('dep',1,1),dv('top5',.8,1))]
js+='const PAIRS='+json.dumps(PR,separators=(',',':'))+';\nconst TEND='+json.dumps(TEND,separators=(',',':'))+';\n'
print('pairs',len(PR)//3)
js+=open('data/opts.js').read()
open('src/00data.js','w').write(js);print('bytes',len(js.encode()),'max',max(len(json.dumps(col(o))) for o in out))
