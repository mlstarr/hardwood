# Defensive evidence by player-season, from public NBA tracking tables (defended shots, on/off, matchups, hustle)
import pandas as pd,numpy as np,json,glob
exec(open('data/build.py').read().split("R=lambda")[0])
ROOT='/home/claude/data/def/nba-stats/public/data/'
rows=[]
for y in (2023,2024,2025,2026):
    for f in glob.glob(f'{ROOT}{y}/teams/*.json'):
        j=json.load(open(f)); oo={x['playerId']:x for x in (j.get('onOff') or [])}; tm=int(f.split('/')[-1][:-5])
        mins={p['playerId']:sum(l['min'] or 0 for l in p.get('logs') or []) for p in j['roster']}
        for p in j['roster']:
            r=dict(s=y+1,id=p['playerId'],name=p['name'],k=nm(p['name']),tm=tm,mins=mins[p['playerId']])
            for x in p.get('shotDefend') or []: r[x['c']+'_n']=x['fga'];r[x['c']+'_d']=x['diff']
            o=oo.get(p['playerId'])
            if o: r.update(mon=o['minOn'],don=o['defOn'],ddiff=o['defDiff'])
            rows.append(r)
S=pd.DataFrame(rows);print(S.groupby('s').agg(n=('id','size'),sd=('all_d','count'),oo=('ddiff','count')))
# matchups 2025-26: how good are the men he is sent to guard, and what do they do against him
M=pd.read_csv('/home/claude/data/def/nba_defense/data/matchup_stats.csv');M['pp']=M.PARTIAL_POSS
adv=pd.read_csv('/home/claude/data/def/StatToStars_ML/data/bronze/league_dash_player_stats/advanced/season_2025-26.csv').set_index('PLAYER_ID')
off=M.groupby('OFF_PLAYER_ID').agg(pts=('PLAYER_PTS','sum'),pp=('pp','sum'));off['r']=(off.pts+.19*400)/(off.pp+400)
M['oq']=M.OFF_PLAYER_ID.map(off.r);M['ou']=M.OFF_PLAYER_ID.map(adv.USG_PCT).fillna(.16)
M['x']=M.oq*M.pp
g=M.groupby('DEF_PLAYER_ID');mu=pd.DataFrame(dict(mposs=g.pp.sum(),mpts=g.PLAYER_PTS.sum(),mx=g.x.sum()))
mu['mdiff']=(mu.mpts-mu.mx)/(mu.mposs+800)*100                      # points allowed over expected, per 100 matchup poss
mu['musg']=M.ou.mul(M.pp).groupby(M.DEF_PLAYER_ID).sum()/mu.mposs   # usage of the men guarded
st=M[M.ou>=.27].groupby('DEF_PLAYER_ID').pp.sum();mu['star']=(st/mu.mposs).reindex(mu.index).fillna(0)
H=pd.read_csv('/home/claude/data/def/nba_defense/data/hustle_stats.csv').set_index('PLAYER_ID')
for c in ['CONTESTED_SHOTS','DEFLECTIONS','CHARGES_DRAWN']: mu[c[:6]]=(H[c]/H.MIN*36).where(H.MIN>200)
S.to_pickle('data/dshot.pkl');mu.to_pickle('data/dmatch.pkl')
nmx=S.drop_duplicates('id').set_index('id').name
mu['n']=mu.index.map(nmx)
q=mu[mu.mposs>1500]
for n in ['Dillon Brooks','Ryan Dunn','Collin Gillespie','Jordan Goodwin','Devin Booker','Amen Thompson','Stephen Curry','Dyson Daniels','Luguentz Dort','Derrick White','LeBron James','Kawhi Leonard','Zion Williamson']:
    x=mu[mu.n==n]
    if len(x): x=x.iloc[0];print(n,'usg pct',round((q.musg<x.musg).mean(),2),'star pct',round((q.star<x.star).mean(),2),'mdiff',round(x.mdiff,2),round((q.mdiff>x.mdiff).mean(),2),'defl',round(x.DEFLEC,1),'cont',round(x.CONTES,1))
print(q.sort_values('star',ascending=False).n.head(30).tolist())
for y in(2026,2027):print(S[(S.s==y)&S.name.isin(['Dillon Brooks','Ryan Dunn','Khaman Maluach','Collin Gillespie','Dejounte Murray','Amen Thompson','Rudy Gobert'])][['s','name','all_n','all_d','3pt_d','2pt_d','lt6_n','lt6_d','mon','don','ddiff']].to_string())
