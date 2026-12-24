# styles, records, shared minutes and team tendencies, from this season's play-by-play and box scores (through Dec 22, 2026)
import pandas as pd,numpy as np,json,glob,collections,itertools
exec(open('data/build.py').read().split("R=lambda")[0])
W='/home/claude/data/ext/lab/warehouse/2026-27/'
pl=pd.read_parquet(W+'players.parquet');K={int(p):nm(n) for p,n in zip(pl.player,pl.name)}
fin=pd.read_parquet(W+'games.parquet');b=pd.read_parquet(W+'box.parquet');b=b[b.seconds>0]
g=b.groupby('player').agg(g=('game','nunique'),sec=('seconds','sum'),tech=('tech','sum'),pf=('pf','sum'),off=('pf_off','sum'))
sh=pd.read_parquet(W+'shots.parquet');sh['player']=sh.player.astype(int);ds=sh.descriptor.fillna('')
F=pd.DataFrame(index=g.index);n=sh.groupby('player').size();F['n']=n
F['lob']=sh[ds.str.contains('alley')].groupby('player').made.sum()
F['cut']=sh[ds.str.contains('cutting')].groupby('player').size();F['put']=sh[ds.str.contains('putback|tip')].groupby('player').made.sum()
c3=sh[(sh.pts==3)|(sh.distance>=22)];pu=c3.descriptor.fillna('').str.contains('pullup|step back')
F['cs']=c3[~pu].groupby('player').made.sum();F['csa']=c3[~pu].groupby('player').size();F['pu']=c3[pu].groupby('player').made.sum();F['pua']=c3[pu].groupby('player').size()
dp3=c3[c3.distance.between(27,40)];F['dp']=dp3.groupby('player').made.sum();F['dpa']=dp3.groupby('player').size()
F['fb']=sh[sh.qualifiers.map(lambda q:'fastbreak' in list(q))].groupby('player').made.sum()
F['sb']=sh[ds.str.contains('step back')].groupby('player').size()
cl=sh[(sh.period>=4)&(sh.clock<=300)&((sh.score_home-sh.score_away).abs()<=5)];F['clp']=(cl.made*cl.pts).groupby(cl.player).sum();F['cla']=cl.groupby('player').size()
e=pd.read_parquet(W+'events.parquet');fo=e[(e.action_type=='foul')];F['chg']=0
o=fo[fo.descriptor.fillna('').str.contains('charge')&fo.foul_drawn_player.notna()].groupby('foul_drawn_player').size();F['chg']=o.reindex(F.index)
F=F.join(g).fillna(0);F['k']=[K.get(int(i),'') for i in F.index]
print('unmatched names',(F.k=='').sum());print('cat',{c:F.sort_values(c,ascending=False).k.head(12).tolist() for c in('lob','cut','put','dp','chg','clp','tech')})
F.to_pickle('data/style.pkl')
# ---- minutes shared by teammates: this season's stints, plus last season's five-man lineups
st=pd.read_parquet(W+'stints.parquet');pair=collections.Counter()
for ps,s,t in zip(st.players,st.sec,st.team):
    q=sorted({K.get(int(i),'') for i in (ps.replace(',',' ').replace('-',' ').split() if isinstance(ps,str) else ps)})
    for a,c in itertools.combinations(q,2): pair[(a,c)]+=s/60
last=collections.Counter();ex=None
for f in glob.glob('/home/claude/data/def/nba-stats/public/data/2025/teams/*.json'):
    j=json.load(open(f));idk={p['playerId']:nm(p['name']) for p in j['roster']}
    for L in j.get('lineups') or []:
        ex=ex or L; q=sorted({idk.get(int(i),'') for i in L['id'].strip('-').split('-')}-{''})
        for a,c in itertools.combinations(q,2): last[(a,c)]+=L.get('min') or 0
print('lineup sample',json.dumps(ex)[:400]);print(pair.most_common(5),last.most_common(5))
json.dump([[a,c,round(v)] for (a,c),v in pair.items()],open('data/pair27.json','w'));json.dump([[a,c,round(v)] for (a,c),v in last.items()],open('data/pair26.json','w'))
# ---- what teams actually do
tb=pd.read_parquet(W+'team_box.parquet');tb=tb.merge(tb[['game','team']+['pts','fga','fta','oreb','dreb','tov','fg3a','stl']],left_on=['game','opponent'],right_on=['game','team'],suffixes=('','_o'))
poss=lambda q,s:q['fga'+s]+.44*q['fta'+s]-q['oreb'+s]+q['tov'+s]
tb['p']=(poss(tb,'')+poss(tb,'_o'))/2;T=tb.groupby('team').sum(numeric_only=True);T['g']=tb.groupby('team').size();mm=tb.groupby('team').seconds.sum()/tb.groupby('team').size()
R=pd.DataFrame(dict(g=T.g,o=T.pts/T.p*100,d=T.pts_o/T.p*100,pace=T.p/T.g,r3=T.fg3a/T.fga,r3o=T.fg3a_o/T.fga_o,orb=T.oreb/(T.oreb+T.dreb_o),drb=T.dreb/(T.dreb+T.oreb_o),tov=T.tov/T.p,tovo=T.tov_o/T.p,ast=T.ast/T.fgm))
bb=b.merge(tb[['game','team']],on=['game','team']);bb['r']=bb.groupby(['game','team']).seconds.rank(ascending=False)
R['dep']=bb[bb.seconds>=600].groupby(['game','team']).size().groupby('team').mean();R['top5']=bb[bb.r<=5].groupby('team').seconds.sum()/60/R.g/5;R['top1']=bb[bb.r==1].groupby('team').seconds.mean()/60
R['net']=R.o-R.d;print(R.round(3).to_string());R.to_pickle('data/teamreal.pkl')
