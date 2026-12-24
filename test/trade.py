"""Trades through the real trade screen: lopsided deals go the right way, and a club honors its own offers."""
import os,sys
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':844});er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto('file://'+ROOT+'/index.html');g.wait_for_timeout(300)
    r=g.evaluate("""()=>{const R={offers:0,honored:0,more:0,moreYes:0,better:0,betterYes:0,give:0,giveYes:0,take:0,takeYes:0,inbox:0,inboxOk:0,done:0,pathGive:0,pathGiveOk:0};
     const yes=()=>/would do this|They'll do it/.test(document.querySelector('.ph+.pb .callout').textContent), show=tr=>{go('trade');V.tr=tr;render(false);return yes();};
     for(const [team,days] of [[23,3],[10,40],[2,70],[17,90]]){ newLeague(team,{seed:team+1});V.slot=0;for(let i=0;i<days;i++)simDay();S.moment=null;const u=me();
      const f=(x,r)=>x.picks.filter(k=>k.r===r&&!k.void&&k.y>=2029).map(k=>({k}));
      for(const t of S.teams){ if(t.id===u.id) continue; const F=f(t,1)[1],G=f(u,1)[0]; if(F&&!tradeLegal(u,t,[],[F])){R.take++;R.takeYes+=show({t:t.id,a:[],b:[F]});} if(G&&!tradeLegal(u,t,[G],[])){R.give++;R.giveYes+=show({t:t.id,a:[G],b:[]});} }
      for(const p of std(u).slice(0,10)){ if(P(p.id).team!==u.id) continue; shopSheet([{p:p.id}]); const n=V.shop.out.length; for(let i=0;i<n;i++){ ACT.shoplook(i); R.offers++; if(yes()) R.honored++;
         const t=T(V.tr.t),base=V.tr; const x=f(t,1).find(a=>!base.b.some(q=>q.k===a.k)&&!tradeLegal(u,t,base.a,base.b.concat(a))); if(x){ R.more++; R.moreYes+=show({...base,b:base.b.concat(x)}); }
         const y=f(u,2)[0]; if(y&&!tradeLegal(u,t,base.a.concat(y),base.b)){ R.better++; R.betterYes+=show({...base,a:base.a.concat(y)}); } } }
      const q=std(u)[3]; for(const t of S.teams.slice(0,8)){ if(t.id===u.id) continue; V.tr={t:t.id,a:[{p:q.id}],b:[]};go('trade');V.tr={t:t.id,a:[{p:q.id}],b:[]};ACT.trgive(); if(V.tr.b.length){R.pathGive++;R.pathGiveOk+=yes();} }
      for(let k=0;k<30;k++) aiApproach(); S.inbox.slice().forEach((o,i)=>{ ACT.incou(i); R.inbox++; R.inboxOk+=yes(); });
      const w=std(u)[1]; shopSheet([{p:w.id}]); if(V.shop.out.length){ ACT.shoplook(0); ACT.trgo(); R.done+=w.team!==u.id; } else R.done++; }
     return R;}""")
    print(r,er[:3]);b.close()
    ok=r['honored']==r['offers']>0 and r['betterYes']==r['better'] and r['moreYes']<r['more']*.35 and r['giveYes']==r['give'] and r['takeYes']==0 and r['inboxOk']==r['inbox'] and r['pathGiveOk']==r['pathGive'] and r['done']==4 and not er
    print('PASS' if ok else 'FAIL');sys.exit(0 if ok else 1)
