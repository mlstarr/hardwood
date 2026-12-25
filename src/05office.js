/* ============================================================
   Module 5: running the building — money, facilities, staff,
   the owner, contracts, free agency and the trade market
   ============================================================ */
const FACS={train:{n:"Training center",d:"Skill coaches, the weight room, the practice floor. Young men develop faster.",c:22,u:2.2},med:{n:"Sports medicine",d:"Load management, imaging, recovery. Fewer injuries, quicker returns.",c:20,u:2.2},
  scout:{n:"Scouting department",d:"Travel, film, international offices. More scouting hours every week.",c:12,u:1.4},ana:{n:"Analytics group",d:"Tightens the range on every grade and filters bad intel.",c:13,u:1.4},arena:{n:"Arena",d:"Suites, seats, concessions. The biggest lever on what the club earns.",c:48,u:4.5}};
const FK=["train","med","scout","ana","arena"];
const facLvl=(t,k)=>(t.fac&&t.fac[k])||1;
const effLvl=(t,k)=>{const l=facLvl(t,k);return l<=5?l:5+(1-Math.pow(.72,l-5))*2.6;};
const facCost=(t,k)=>{const l=facLvl(t,k);return Math.round(FACS[k].c*Math.pow(l,1.35)*(l>=5?Math.pow(1.4,l-4):1)*cs());};
const anaEdge=t=>clamp((effLvl(t,"ana")-1)/4,0,1.35);
const scoutBudget=t=>{ const n=t.scouts.length||1, pro=t.scouts.filter(s=>s.duty==="pro").length; return Math.round((14+effLvl(t,"scout")*5+(t.inv||0)*3)*(1-pro/n*.85)); };
function capGrowth(){
  if(S.capRepay>0){ S.capRepay--; S.capNote="up sharply as the league makes up lost ground"; return Math.min(1.10,1+rf(.08,.10)); }
  if(chance(.03)){ S.capRepay=2; S.capNote="flat for the first time in years"; return 1; }
  const r=clamp(1+gauss(.066,.022),1.02,1.10); S.capNote=r>=1.085?"up the maximum the league allows":r<=1.045?"up only a little":"up as usual"; return r;
}
function ledger(t){
  const c=cs(),wp=winPct(t),m=t.market; const media=Math.round(188*c),gate=Math.round(88*c*m*(.62+.76*wp)*(1+.11*(effLvl(t,"arena")-2))),spons=Math.round(66*c*m*(.72+.5*wp));
  const post=Math.round((t.made?7+(t.out===undefined||S.champ===t.id?26:[0,0,7,14,21][t.out]||0):0)*c*m);
  const pay=payroll(t),tax=luxuryTax(t),staff=sum(Object.values(t.staff).filter(Boolean).map(x=>x.sal))+sum(t.scouts.map(s=>s.sal)),fac=sum(FK.map(k=>FACS[k].u*facLvl(t,k)))*c,ops=74*c,inv=t.inv||0;
  return {media,gate,spons,post,pay,tax,staff,fac,ops,inv,net:r2(media+gate+spons+post-pay-tax-staff-fac-ops-inv)};
}
function books(t){ const L=ledger(t); if(!L.tax) L.share=8*cs(); L.net=r2(L.net+(L.share||0)); t.paidTax=L.tax>0; t.cash=r2(t.cash+L.net); const lid=95*cs(); if(t.cash>lid){ L.div=r2((t.cash-lid)*.7); t.cash=r2(t.cash-L.div); if(t.id===S.user) news(`Ownership took ${fmtM(L.div)} out of the business. Spend it next year or lose it.`,"me"); } t.books.unshift(Object.assign({y:S.year},L)); if(t.books.length>12)t.books.length=12;
  if(t.cash<-40-OWN[t.id][2]*.7){ t.cash=-20; t.short=1; if(t.id===S.user) news("The owner had to write a check to cover the year. It won't be forgotten.","bad"); } }
/* ---------- the owner ---------- */
const MAND={winnow:{n:"Win now",d:"This group is supposed to contend. Anything short of a deep run is a wasted year.",f:t=>(t.w-46)*1.15+[-6,0,8,18,26][Math.max(0,(t.made?t.out||1:0))]+(S.champ===t.id?48:0)},
  playoffs:{n:"Get us relevant",d:"Meaningful basketball in April, and keep it that way.",f:t=>(t.w-39)*1.05+(t.made?15:-3)+(S.champ===t.id?50:0)+(t.made&&t.out>=2?6:0)},
  build:{n:"Build it right",d:"Patience for losses, none for wasted years. Show young talent worth watching.",f:t=>(std(t).filter(p=>p.age<=24&&p.ovr>=74).length-1.6)*9+(t.w-27)*.55+(t.made?9:0)+(S.champ===t.id?45:0)},
  frugal:{n:"Run it lean",d:"Win, and stay out of the luxury tax doing it.",f:t=>(t.w-38)*1.0+(t.made?10:0)-(luxuryTax(t)>0?16:-5)+(S.champ===t.id?45:0)}};
const patWord=p=>p>=75?"delighted":p>=55?"satisfied":p>=35?"restless":p>=18?"unhappy":"done with you";
function ownerReview(){
  const o=S.owner,t=me(); if(o.fired) return; let d=clamp(Math.round(barScore(t,o)),-36,42); if(o.dare){ d+=d<0?-10:6; o.dare=0; } o.pat=Math.round(o.pat+(55-o.pat)*(o.pat>55?.16:.05)); if(o.grace>0){ d=Math.round(d*(d<0?.55:1))+3;o.grace--; } if(t.short){ d-=8;t.short=0; } const ow=OWN[t.id], tb=luxuryTax(t); if(d<0) d=Math.round(d*(1.4-ow[3]/125)); if(tb>0&&S.champ!==t.id){ const x=Math.round(clamp((55-ow[2])/6,-3,9)*Math.min(1,tb/25)); if(x>0&&o.m!=="frugal"){ d-=x; news(`${ow[0]} didn't enjoy the ${fmtM(tb)} tax bill.`,"bad"); } }
  o.pat=clamp(o.pat+d,0,100); o.hist.unshift({y:S.year,w:t.w,l:t.l,d,pat:o.pat,m:o.m,bar:o.bar}); if(o.hist.length>15)o.hist.length=15; S.gm.yrs++;S.gm.w+=t.w;S.gm.l+=t.l;if(t.made)S.gm.po++;if(S.champ===t.id)S.gm.rings++;
  news(`Ownership is ${patWord(o.pat)} after ${rec(t)}. ${d>=0?"+":""}${d} on your standing.`,d>=0?"win":"bad");
  if(o.pat<=0){ o.fired=1; S.gm.fired.push({t:t.id,y:S.year}); raiseMoment("loss","Relieved of your duties",`${t.city} ${t.name}`,`${S.year} was one season too many. Clear your desk — somebody will call.`); }
  else if(chance(.3)||S.champ===t.id){ const s=strength(t),n=S.champ===t.id||s>4?"winnow":s>-.5?(luxuryTax(t)>40?"frugal":"playoffs"):o.pat<40||(o.by||0)>=2?"playoffs":"build"; if(n!==o.m){ o.m=n; news(`New brief from upstairs: ${MAND[n].n.toLowerCase()}.`,"me"); } }
}
function makeOffers(){ S.jobs=[]; if(S.owner.fired||S.gm.yrs>=2&&winPct(me())>=.6&&chance(.35)){ const c=S.teams.filter(t=>t.id!==S.user&&winPct(t)<(S.owner.fired?.5:.45)); shuffle(c); S.jobs=c.slice(0,S.owner.fired?4:2).map(t=>t.id); } }
function takeJob(id){ const old=me(); old.manual=0; S.user=id; S.owner={m:TEAMS[id][8],pat:62,grace:1+(OWN[id][3]>=60?1:0),hist:[],fired:0}; S.ask=null;S.prom=[]; S.jobs=[]; const t=me(); t.pts=t.pts||scoutBudget(t)*3; S.inbox=[];S.offers={};S.match=[]; S.scoutId=t.scouts[0]&&t.scouts[0].id; for(const pid of S.prospects) S.scout[pid]=blankFile(); news(`You take over the ${t.city} ${t.name}.`,"me"); if(S.owner.m==="build"&&strength(t)>1) S.owner.m="playoffs"; }
/* ---------- coaches ---------- */
function stockMarket(){ S.market=(S.market||[]).slice(0,4); for(const r of ["HC","HC","HC","OC","OC","DC","DC","PD","PD","PD","SD","SD"]) S.market.push(Object.assign(makeCoach(r,gauss(67,9)),{fog:ri(3,9)})); { const L=S.market.filter(c=>c.role==="PD").slice(-3), k=shuffle(Object.keys(PDS)); L.forEach((c,i)=>c.sp=k[i]); } S.scoutM=[0,1,2,3,4].map(makeScout); }
function coachCarousel(){ const open=[];
  for(const t of S.teams){ const wp=winPct(t),hc=t.staff.HC; if(!hc){ if(t.id!==S.user) open.push(t); continue; } const exp=clamp(.5+(t.s0||0)*.032,.25,.75), over=wp-exp; for(const k of ["off","def","dev","room"]) hc[k]=c99(hc[k]+over*3-(hc[k]-72)*.12+gauss(0,1.8)); hc.yrs--; hc.ten=(hc.ten||0)+1; hc.vo=clamp(voice(t)+(68-voice(t))*.35+4,4,98);
    if(t.id===S.user){ if(hc.yrs<=0){ hc.up=1; const a=hcAsk(t,hc); news(`${hc.name}'s contract is up. He wants ${plural(a.yrs,"year")} at ${fmtM(a.sal)}.`,"me"); } continue; }
    if((over<-.10&&chance(.45))||(over<-.05&&hc.yrs<=0&&chance(.5))||(t.staff.HC.vo<52&&chance(.4))){ news(`${t.city} fire ${hc.name} after ${rec(t)}.`,"lg"); if(hc.off+hc.def>=145){ hc.yrs=3;hc.fog=2;hc.ten=0;hc.vo=72; (S.market=S.market||[]).unshift(hc); } open.push(t); }
    else if(hc.yrs<=0) hc.yrs=ri(2,4); for(const r of ["OC","DC","PD","SD"]) if(chance(.12)) t.staff[r]=makeCoach(r); }
  for(const t of open){ const n=fillBench(t); n.yrs=4;n.ten=0;n.vo=72; delete n.fog; t.staff.HC=n;t.os=n.os;t.ds=n.ds; news(`${t.city} hire ${n.name}.`,"lg"); }
  const u=me(), c=["PD","SD"].filter(r=>u.staff[r]&&(r==="PD"?u.staff[r].dev:u.staff[r].eye)>=73); if(c.length&&chance(.42)&&!S.owner.fired) raiseAsk("raid",{r:pick(c),t:pick(S.teams.filter(t=>t.id!==S.user)).id});
  stockMarket();
}
/* nobody starts a season without a head coach */
function benchCheck(){ const t=me(),h=t.staff.HC; if(h&&h.up){ t.staff.HC=null; news(`${h.name} never got a new deal, and he's gone.`,"bad"); } if(!t.staff.HC){ const c=["OC","DC"].map(r=>t.staff[r]).filter(Boolean).sort((a,b)=>b.room-a.room)[0]; t.staff.HC=c?asHead(c):makeCoach("HC",60); if(c) t.staff[c.role]=null; t.os=t.staff.HC.os;t.ds=t.staff.HC.ds; news(`${t.staff.HC.name} takes over as head coach.`,"me"); } }
/* ---------- signing, waiving, keeping the roster legal ---------- */
function join(p,t,c,tw){ S.fa=S.fa.filter(x=>x!==p.id); p.pro=undefined; if(p.team>=0) T(p.team).roster=T(p.team).roster.filter(x=>x!==p.id); const same=p.bird===t.id; p.team=t.id;p.tw=tw?1:0;p.c=c;p.tenure=same?p.tenure||0:0;p.birdY=same?p.birdY||0:0;p.bird=t.id;p.signed=S.day;p.rfa=0;p.wants=0;p.mor=clamp(Math.max(p.mor,60)+4,20,95); if(!t.roster.includes(p.id))t.roster.push(p.id); if(t.id===S.user)p.us=1; if(!p.st)p.st=S.phase==="regular"?newLine():null; }
/* ---------- getting out of a contract ---------- */
const owedOf=p=>{ const s=p.c.s.slice(); if(p.c.o==="T"&&s.length>1) s.pop(); if(S.phase==="regular") s[0]=r2(s[0]*clamp(1-S.day/174,.05,1)); if(S.phase==="review"||S.phase==="draft") s[0]=0; return s; };
const owedNow=p=>r2(sum(owedOf(p)));
/* cap charges left behind. The season being played always counts in full; what comes after can be stretched over twice the years plus one, in summer or in season */
function deadPlan(p,back,stretch){ const s=p.c.s.slice(); if(p.c.o==="T"&&s.length>1) s.pop(); const live=!["fa","camp"].includes(S.phase), cut=1-(back||0), out=live?[r2(s[0]-owedOf(p)[0]*(back||0))]:[], rest=live?s.slice(1):s; const tot=sum(rest)*cut; if(!rest.length) return out; if(!stretch) return out.concat(rest.map(x=>r2(x*cut))); const n=rest.length*2+1; return out.concat(Array.from({length:n},()=>r2(tot/n))); }
const stretchOK=(p,back)=>{ const d=deadPlan(p,back,1), t=T(p.team); return d.every((x,i)=>i===0&&!["fa","camp"].includes(S.phase)||x+(t.dead[i]||0)<=S.cap*.15); };
/* what share he'd hand back to leave: he counts what somebody else would pay him, his age, and how badly he wants out */
function buyoutBack(p){ const tot=owedNow(p); if(tot<=0) return 0; const yrs=owedOf(p).length, left=S.phase==="regular"?clamp(1-S.day/174,.1,1):1; let mk=0; for(let i=0;i<yrs;i++) mk+=Math.min(marketSalary(p),p.ovr>=74?S.cap*.09:minSalary(p)*1.3)*(i===0?left:1)*Math.pow(.88,i); const lose=strength(T(p.team))<-1&&p.ovr>=70?.05:0; return clamp(.03+clamp(mk/tot,0,1)*.42+(p.wants?.09:0)+(p.mor<45?.06:0)+(p.age>=33?.04:0)+lose,.03,.5); }
function waive(p,quiet,o){ const t=T(p.team); o=o||{}; if(p.c&&!p.tw&&!(S.phase==="camp"&&p.c.k==="x")){ const d=deadPlan(p,o.back,o.stretch); d.forEach((x,i)=>{ t.dead[i]=r2((t.dead[i]||0)+x); }); for(let i=0;i<t.dead.length;i++) if(t.dead[i]===undefined)t.dead[i]=0; }
  t.roster=t.roster.filter(x=>x!==p.id); p.lastTeam=t.id; p.lastSal=sal(p); p.team=-1;p.c=null;p.tw=0;p.bird=-1;p.birdY=0;p.gl=0;p.wants=0; if(o.back) p.noBack=t.id; if(!S.fa.includes(p.id))S.fa.push(p.id); if(!quiet&&t.id===S.user) news(o.back?`${nameOf(p)} takes a buyout and gives back ${Math.round(o.back*100)}% of what we owed him.`:`Waived ${nameOf(p)}${o.stretch?" and stretched the money":""}.`,"me",p.id); }
/* who would take this contract off our hands, and what we'd have to put with it */
function dumpOffers(p){ const u=me(), out=[]; const mine=pickAssets(u,u).filter(a=>!a.sw); for(const t of S.teams){ if(t.id===u.id) continue; t.mode=modeOf(t);
  const back=std(t).filter(q=>yrsLeft(q)<Math.max(2,yrsLeft(p))&&sal(q)>1.5&&privValue(q,t).v<360).sort((a,b)=>yrsLeft(a)-yrsLeft(b)||sal(b)-sal(a)).slice(0,9), sets=[[]]; for(let i=0;i<back.length;i++){ sets.push([back[i]]); for(let j=i+1;j<back.length;j++) sets.push([back[i],back[j]]); }
  let best=null,tries=0; for(const s of sets){ if(tries>=14) break; const b=s.map(q=>({p:q.id})), a=[{p:p.id}]; if(tradeLegal(u,t,a,b)) continue; tries++; let v=verdict(t,a,b,u); const cand=mine.map(x=>[x,aval(x,t)]).filter(x=>x[1]>=10).sort((x,y)=>y[1]-x[1]); while(!v.ok&&a.length<4){ const g=-v.gap+1; let c=null; const L=cand.filter(x=>!a.some(q=>clash(q,x[0]))); for(const x of L) if(x[1]>=g) c=x; if(!c) c=L[0]; if(!c) break; a.push(c[0]); v=verdict(t,a,b,u); } if(!v.ok||tradeLegal(u,t,a,b)) continue;
    const price=sum(a.slice(1).map(x=>aval(x,u)))-sum(s.map(q=>Math.max(-120,Math.min(privValue(q,u).v,200)))), keep=sum(s.map(q=>sum(q.c.s.slice(1)))); const sc=price+keep*1.6; if(!best||sc<best.sc) best={t:t.id,give:a,b,price,sc}; } if(best) out.push(best); } return out.sort((a,b)=>a.sc-b.sc).slice(0,6); }
/* options: his to use in the last year, or ours. They come due when the season ends. */
const lastOpt=(p,k)=>p.c&&p.c.o===k&&yrsLeft(p)===2;
function optLean(p){ // above zero, he walks
  const s=p.c.s[1], mk=marketSalary(p), yrs=yearsWanted(p), hurt=p.inj>60||p.a.dur<50?.12:0; return mk/Math.max(1,s)-(p.age>=31&&yrs>=2?.86:.97)-hurt+clamp((52-p.mor)*.006,-.12,.2)+(yrs>=3&&mk*yrs>s*2.6?.05:0); }
const leanWord=p=>{ const x=optLean(p); return x>.15?"he'll almost surely opt out":x>.02?"he's leaning toward opting out":x>-.12?"he's leaning toward staying in":"he'll take the money"; };
function settleOptions(){ for(const t of S.teams) for(const p of std(t)){ if(lastOpt(p,"P")){ if(optLean(p)+gauss(0,.05)>0){ const v=p.c.s[1]; p.c.s=p.c.s.slice(0,1); delete p.c.o; if(t.id===S.user||p.ovr>=80) news(`${nameOf(p)} turns down his ${fmtM(v)} option and hits the market.`,t.id===S.user?"bad":"lg",p.id); } else { if(t.id===S.user) news(`${nameOf(p)} picks up his ${fmtM(p.c.s[1])} option.`,"me",p.id); delete p.c.o; } } else if(lastOpt(p,"T")){ if(t.id!==S.user&&p.c.s[1]>marketSalary(p)*1.12+.8){ p.c.s=p.c.s.slice(0,1); if(p.ovr>=76) news(`${t.city} decline their option on ${nameOf(p)}.`,"lg",p.id); } delete p.c.o; } } }
function buyouts(){ for(const t of S.teams){ if(t.id===S.user||t.mode!=="rebuild") continue; const p=std(t).find(p=>p.age>=31&&yrsLeft(p)===1&&p.ovr>=69&&p.ovr<=80); if(p&&chance(.35)){ waive(p,1,{back:buyoutBack(p)}); p.buy=1; news(`${t.city} buy out ${nameOf(p)}. He'll pick a contender.`,"lg",p.id); } } }
function modeOf(t){ const s=strength(t), wp=t.w+t.l>25?winPct(t):.5+s*.03, v=wp*.6+(.5+s*.03)*.4, ages=std(t).slice().sort((a,b)=>b.ovr-a.ovr).slice(0,6), a=avg(ages.map(p=>p.age)); return v>=.56?"contend":v<=.41?"rebuild":a>=29.5&&v<.47?"rebuild":"middle"; }
function needs(t){ const r=std(t).slice().sort((a,b)=>b.ovr-a.ovr).slice(0,9); return [1,2,3,4,5].map(p=>{ const f=r.filter(q=>q.pos===p).concat(r.filter(q=>q.pos2===p&&q.pos!==p).map(q=>({ovr:q.ovr-3}))).map(q=>q.ovr).sort((a,b)=>b-a); return {pos:p,v:clamp((81-(f[0]||58))*1.6+(73-(f[1]||56))*1.2,0,70)}; }).sort((a,b)=>b.v-a.v); }
const needAt=(t,p)=>{const n=needs(t);return Math.max((n.find(x=>x.pos===p.pos)||{v:0}).v,(n.find(x=>x.pos===p.pos2)||{v:0}).v*.7);};
/* ---------- what people are worth in a trade ---------- */
const curveV=o=>o<=63?0:Math.pow(o-63,2.3)*.95*(o>80?1+(o-80)*.045:1);
const AGEV=[[24,1.12],[27,1.06],[29,.95],[30,.86],[31,.75],[32,.64],[33,.53],[34,.43],[36,.29],[38,.18],[41,.08]];
function tradeValue(p,e){ // with no second opinion this is the public price
  const now=curveV(p.ovr)*lerpT(p.age,AGEV.map(x=>x[0]),AGEV.map(x=>x[1])); const est=e===undefined?pub(p):e; const fut=p.age<=26?curveV(est)*lerpT(p.age,[19,21,23,25,26],[.60,.60,.55,.45,.35]):0; let v=Math.max(now,now*.45+fut*.85);
  if(p.c&&!p.tw){ const y=yrsLeft(p),mk=marketSalary(p); let s=0; for(let i=0;i<Math.min(y,5);i++){ const drift=p.age+i>=33?Math.pow(.84,i):p.age+i<=25?1.06:1; let x=(mk*Math.pow(1.05,i)*drift-p.c.s[i])*Math.pow(.86,i); if(i===0&&S.phase==="regular") x*=1-clamp(S.day/174,0,1)*.75; if(i===0&&(S.phase==="review"||S.phase==="draft")) x=0; if(p.c.o&&i===y-1&&i>0) x=p.c.o==="P"?Math.min(0,x):Math.max(0,x); s+=x; } v+=clamp(s/cs()*(s>0?3.9:5.8),-1100,480); }
  // nobody gives up on a first-rounder in a year or two: he keeps some of the price paid for him
  const yo=p.dr&&p.dr.p&&p.dr.p<=30?S.year-p.dr.y:9; if(yo<=3&&p.age<=24&&!p.tw) v=Math.max(v,SLOTV[p.dr.p-1]*[1.05,.85,.58,.3][Math.max(0,yo)]*clamp(1+(est-Math.max(76-p.dr.p*.25,68))*.045,.35,1.4));
  if(p.inj>60) v*=v>0?.75:1; if(p.a.dur<55) v*=.9; return Math.round(v);
}
const SLOTV=[1500,1180,980,850,740,660,590,530,480,440,405,375,350,325,300,280,262,246,232,218,206,195,185,176,168,160,153,146,140,135];
const holdsPick=(t,y,r,o)=>t.picks.find(k=>k.y===y&&k.r===r&&k.o===o);
/* ---------- picks ----------
   A pick is worth the average of every slot it could still become. How bad the club will be is a
   guess that sharpens as the season goes, and then the lottery shuffles it again. */
let _LD=null; function lottoDist(){ if(_LD) return _LD; const keep=RNG; RNG=mulberry32(4711); const lot=Array.from({length:16},(_,i)=>({t:i,b:i<3?2:i<10?3:i<14?2:1,rel:i<3})), n=3000; _LD=Array.from({length:30},(_,i)=>{ const a=new Array(30).fill(0); if(i>=16)a[i]=1; return a; }); for(let q=0;q<n;q++) drawBalls(lot,null).forEach((t,s)=>_LD[t][s]+=1/n); RNG=keep; return _LD; }
let _SD=new Map(),_SS=""; function slotDist(o,y){ const st=S.year+S.phase+S.day+"|"+S.trades.length+(S.lot?S.lot.show||0:""); if(st!==_SS){ _SS=st;_SD=new Map(); } const key=o+"-"+y; let r=_SD.get(key); if(r) return r;
  let rk=_SD.get("rk"); if(!rk){ const done=["review","draft"].includes(S.phase), g=t=>t.w+t.l, seas=!["fa","camp"].includes(S.phase); rk={}; S.teams.map(t=>[t.id,seas&&g(t)>0?(t.w+(done?0:82-g(t))*clamp(.5+strength(t)*.022+net(t)*(g(t)>12?.012:0),.12,.88)):41+strength(t)*2.4]).sort((a,b)=>a[1]-b[1]).forEach((x,i)=>rk[x[0]]=i); _SD.set("rk",rk); }
  const out=Math.max(0,y-S.year+(S.phase==="fa"?1:0)), left=["review","draft"].includes(S.phase)?0:["fa","camp"].includes(S.phase)?1:clamp(1-(T(o).w+T(o).l)/82,0,1), w=clamp(1-out*.24,.12,1), m=rk[o]*w+14.5*(1-w), sd=Math.sqrt(Math.pow(5*left,2)+Math.pow(Math.min(out,3)*3.1,2))+.15;
  const L=lottoDist(), a=new Array(30).fill(0); let W=0; for(let i=0;i<30;i++){ const p=Math.exp(-Math.pow((i-m)/sd,2)/2); W+=p; if(p>1e-4) for(let s=0;s<30;s++) a[s]+=p*L[i][s]; } r=a.map(x=>x/W); _SD.set(key,r); return r; }
const PKK=.93, yrsOut=y=>Math.max(0,y-S.year+(S.phase==="fa"?1:0));
function pickValue(pk,prot){
  if(pk.void) return 0; prot=prot||pk.prot||0; const live=S.order&&S.order.find(x=>x.o===pk.o&&x.r===pk.r&&!x.pid&&pk.y===S.year);
  if(live) return Math.round(live.r===1?SLOTV[live.ov-1]:lerpT(live.ov,[31,60],[95,22])); if(pk.y<S.year||S.phase==="draft"&&pk.y===S.year||S.phase==="fa"&&pk.y<S.year) return 0;
  const D=slotDist(pk.o,pk.y), out=yrsOut(pk.y); let v; if(pk.r===2) v=sum(D.map((p,s)=>p*lerpT(29-s<14?s:s,[0,29],[72,22]))); else { let nc=0; v=sum(D.map((p,s)=>{ if(s<prot){ nc+=p; return 0; } return p*SLOTV[s]; })); v=v*PKK+(prot?nc*(pk.gm||!pk.prot?95:20):0); }
  return Math.round(v*Math.pow(.945,out)); }
/* the right to trade places: worth the times their pick lands ahead of yours */
function swapValue(w){ const A=slotDist(w.a,w.y),C=slotDist(w.b,w.y); let v=0; for(let i=0;i<30;i++) if(C[i]>1e-4) for(let j=i+1;j<30;j++) v+=C[i]*A[j]*(SLOTV[i]-SLOTV[j]); return Math.round(v*PKK*.9*Math.pow(.945,yrsOut(w.y))); }
const swapLock=k=>k.r===1&&S.swaps.some(s=>s.y===k.y&&(s.a===k.o||s.b===k.o));
const ownFirst=(t,y)=>t.picks.find(k=>k.y===y&&k.r===1&&k.o===t.id&&!k.void&&!k.prot);
const canSwap=(a,b,y)=>{ const x=ownFirst(a,y),z=ownFirst(b,y); return !!x&&!!z&&!swapLock(x)&&!swapLock(z); };
const freePick=k=>!k.void&&!swapLock(k)&&k.y>=S.year&&!(S.phase==="draft"&&k.y===S.year&&!(S.order.find(x=>x.o===k.o&&x.r===k.r&&!x.pid)));
const firstYear=()=>S.year+(["fa","camp","regular"].includes(S.phase)?0:1);
/* everything a club could put in besides men: picks, the same picks with protection, and swaps */
function pickAssets(t,to,max){ const o=[]; for(const k of t.picks) if(freePick(k)&&k.y<=S.year+(max||5)){ o.push({k}); if(k.r===1&&k.o===t.id&&!k.prot&&!(S.order.length&&k.y===S.year)) for(const p of [4,8,14]) o.push({k,prot:p}); } for(let y=firstYear();y<=firstYear()+5;y++) if(canSwap(to,t,y)) o.push({sw:{y,a:to.id,b:t.id}}); return o; }
const clash=(a,b)=>a.k&&b.k?a.k===b.k:a.sw&&b.sw?a.sw.y===b.sw.y:a.k&&b.sw?a.k.r===1&&a.k.y===b.sw.y&&(a.k.o===b.sw.a||a.k.o===b.sw.b):a.sw&&b.k?clash(b,a):false;
/* ---------- what he's worth to one club ----------
   Start from the public price, then everything that makes two honest people disagree:
   their own scouting, where they are in the standings, who is hurt, who plays that spot,
   how he'd fit, whether he's expiring, and whether the owner minds the bill. */
let _PV=new Map(),_PS=""; const pvStamp=()=>{ const k=S.year+S.phase+S.day+"|"+S.trades.length+"|"+(S.trades[0]?S.trades[0].ta:""); if(k!==_PS){_PS=k;_PV=new Map();} };
/* the most this owner will ever sign off on */
const ownerWall=t=>taxLine()*(.97+OWN[t.id][2]/800+(t.mode==="contend"?.04:0));
function hurtAt(t,pos){ return std(t).filter(p=>p.inj>=18&&p.ovr>=70&&posCosts(p)[pos]<=2.2).sort((a,b)=>b.ovr-a.ovr)[0]||null; }
function privValue(p,t){
  pvStamp(); const key=t.id*100000+p.id+(p.team===t.id?.5:0)+"/"+p.ovr+(t.mode||""); const hit=_PV.get(key); if(hit) return hit;
  const m=t.mode||"middle", base=tradeValue(p), q=readOf(t,p), why=[]; let v=p.age<=26?tradeValue(p,q.est):base; const mine=p.team===t.id, d=q.est-pub(p);
  if(p.age<=26&&d>=2.5) why.push([Math.abs(v-base),`They like ${p.l} more than the market does.`,1]); if(p.age<=26&&d<=-2.5) why.push([Math.abs(v-base),`They don't believe in ${p.l} the way the market does.`,-1]);
  if(v>0){ let k=1; const add=(x,txt)=>{ k+=x; if(txt&&Math.abs(x)>=.035) why.push([Math.abs(x)*v,txt,Math.sign(x)]); };
    if(m==="rebuild"){ if(p.age>=29) add(-.36,`${p.l} is too old for a rebuild.`); else if(p.age<=24) add(.11,`He fits their timeline.`); }
    if(m==="contend"){ if(p.ovr>=73&&p.age>=25) add(.08,`They want help now.`); else if(p.age<=21) add(-.12,`They can't wait on a ${p.age}-year-old.`); }
    if(!mine&&p.ovr>=68){ const nd=clamp(needAt(t,p),0,50)/50, hu=p.team!==t.id&&m!=="rebuild"?hurtAt(t,p.pos):null; if(hu) add(clamp((hu.ovr-64)*.007,.04,.15)*(S.phase==="regular"?1:.3),`${hu.l} is hurt and they need a ${POSNAME[p.pos].toLowerCase()}.`); if(p.ovr>=80){ const st=std(t).filter(x=>x.id!==p.id&&x.ovr>=84&&x.ten.u>=22).length; if(st>=2&&p.ten.u>=22) add(-.07*(st-1),`There's only one ball, and ${st} men there already use it.`); } add((nd-.18)*.17*(m==="rebuild"?.5:1),nd>.4?`They're thin at ${POSNAME[p.pos].toLowerCase()}.`:nd<.06?`They're already set at ${POSNAME[p.pos].toLowerCase()}.`:""); add(clamp((schemeFit(p,t)-50)*.0016,-.05,.05),schemeFit(p,t)>=78?`He suits how they play.`:"");
      const five=(t.start||[]).map(P).filter(Boolean); if(five.length===5&&p.ovr>=74){ const lu=five.map((x,i)=>five.map((y,j)=>i===j?p:y)); const bst=Math.max(...lu.map(f=>roleFit(f).v)), now=roleFit(five).v; add(clamp((bst-now)*.09,-.04,.05),bst-now>=.4?`He fixes what's missing in their lineup.`:""); } }
    if(mine){ if(payroll(t)>ownerWall(t)&&sal(p)>6*cs()) add(-.16,`They need to bring the payroll down.`); if(p.wants||p.mor<38) add(-.12,`He's unhappy there.`); else add(.05,""); const r=std(t).filter(x=>x.id!==p.id&&x.ovr>=p.ovr-4&&posCosts(x)[p.pos]<=1.5).length; if(r>=2) add(-.06,`They have others who do his job.`); }
    if(p.c&&yrsLeft(p)===1&&p.age>=25&&p.exp>=4) add(m==="contend"?(mine?0:-.02):mine?-.13:-.10,mine&&m!=="contend"?`He can walk this summer and they know it.`:!mine&&m!=="contend"?`They don't want to rent him.`:"");
    if(S.phase==="regular"&&S.day>=80&&!mine&&m==="contend"&&p.ovr>=72) add(.05,`The deadline is close and they're chasing.`);
    v*=Math.max(.3,k); }
  const o={v:Math.round(v),base,why:why.sort((a,b)=>b[0]-a[0]).slice(0,2),est:q.est}; _PV.set(key,o); return o;
}
/* how many clubs would be on the phone */
function suitors(p){ pvStamp(); const k="s"+p.id; let r=_PV.get(k); if(r) return r; const b=tradeValue(p); r=S.teams.filter(t=>t.id!==p.team&&t.id!==S.user).map(t=>{ if(!t.mode)t.mode=modeOf(t); return [t.id,privValue(p,t).v-b,needAt(t,p)]; }).filter(x=>x[1]>=Math.max(12,Math.abs(b)*.05)&&b>25).sort((x,y)=>y[1]-x[1]); _PV.set(k,r); return r; }
const aval=(a,t)=>{ if(a.p!==undefined) return privValue(P(a.p),t||me()).v; const m=t?t.mode:"middle"; return (a.sw?swapValue(a.sw):pickValue(a.k,a.prot))*(m==="rebuild"?1.14:m==="contend"?.9:1); };
const pickName2=k=>`${k.y} ${k.r===1?"first":"second"}${k.prot?` (top-${k.prot} protected)`:""}`;
const assetName=(a,h)=>a.p!==undefined?nameOf(P(a.p)):a.sw?`right to swap ${a.sw.y} firsts`:`${a.k.o!==h?T(a.k.o).abbr+" ":""}${pickName2(a.prot?{...a.k,prot:a.prot}:a.k)}`;
/* What a side is really giving up. Taking on a bad contract earns something extra, but nobody hands
   over a lottery pick to get out of one: the relief covers only part of the price of anything good. */
function giveVal(g,t){ let pos=0,neg=0; for(const a of g){ const v=aval(a,t); if(v>=0)pos+=v; else neg+=v; } return pos>0?pos+Math.max(neg*.7,-Math.min(pos*.4,190)):neg; }
/* salary matching, aprons, roster spots, the Stepien rule */
function tradeLegal(A,B,ga,gb){
  if(!tradesOpen()) return "Trades are closed right now."; if(!ga.length&&!gb.length) return "Nothing on the table."; const pk=ga.concat(gb).filter(a=>a.p===undefined); for(let i=0;i<pk.length;i++) for(let j=i+1;j<pk.length;j++) if(clash(pk[i],pk[j])) return "That pick is in this deal twice."; for(const [t,g] of [[A,ga],[B,gb]]) for(const a of g){ if(a.k){ if(swapLock(a.k)) return `The ${a.k.y} first is tied up in a swap.`; if(a.prot&&(a.k.o!==t.id||a.k.prot||a.k.r!==1)) return "Only your own first can carry a new protection."; } if(a.sw&&!canSwap(T(a.sw.a),T(a.sw.b),a.sw.y)) return `One side doesn't have a clean ${a.sw.y} first to swap.`; } const ps=g=>g.filter(a=>a.p!==undefined).map(a=>P(a.p));
  const test=(t,out,inn)=>{ const so=sum(out.filter(p=>!p.tw).map(sal)),si=sum(inn.filter(p=>!p.tw).map(sal)),post=payroll(t)-so+si,n=t.id===S.user?"You":t.city; const cnt=std(t).length-out.filter(p=>!p.tw).length+inn.filter(p=>!p.tw).length;
    if(twos(t).length-out.filter(p=>p.tw).length+inn.filter(p=>p.tw).length>TWOWAY_MAX) return `${n} would have too many two-way players.`;
    if(cnt>(S.phase==="regular"?ROSTER_MAX:CAMP_MAX)&&t.id===S.user) return `You'd be carrying ${cnt}. Waive somebody or send another body.`; if(cnt>ROSTER_MAX+2&&S.phase==="regular") return `${n} can't fit that many men.`;
    if(si<=so+.01||post<=S.cap+.01) return null; const k=cs(); if(post>apron1()+.01) return `${n} would finish over the first apron, so can't take back more salary than goes out (${fmtM(si)} in, ${fmtM(so)} out).`;
    const lim=so<=8.8*k?so*2+.25:so<=35*k?so+8.8*k+.25:so*1.25+.25; return si<=lim+.01?null:`Salaries don't match: ${n.toLowerCase()==="you"?"you":n} can take back ${fmtM(lim)}, this is ${fmtM(si)}.`; };
  const pa=ps(ga),pb=ps(gb); for(const p of pa.concat(pb)){ if(S.phase==="regular"&&p.signed&&p.signed>0&&S.day-p.signed<45&&p.c&&p.c.y===S.year) return `${nameOf(p)} signed too recently to be moved.`; }
  for(const [t,o,i] of [[A,pa,pb],[B,pb,pa]]){ const r=test(t,o,i); if(r) return r; if(o.length>1&&i.length&&payroll(t)>apron2()){ if(Math.max(...i.map(sal))>Math.max(...o.map(sal))+.01) return `${t.id===S.user?"You're":t.city+" are"} over the second apron and can't stack salaries for a bigger one.`; } }
  for(const [t,g,h] of [[A,ga,gb],[B,gb,ga]]){ const f=y=>t.picks.filter(k=>k.y===y&&k.r===1&&!k.void&&!g.some(a=>a.k===k)).length+h.filter(a=>a.k&&a.k.y===y&&a.k.r===1).length; const base=S.year+(S.phase==="fa"||S.phase==="camp"?0:1); if(g.some(a=>a.k&&a.k.r===1&&a.k.y>=base)) for(let y=base;y<base+6;y++) if(f(y)===0&&f(y+1)===0&&g.some(a=>a.k&&a.k.r===1&&(a.k.y===y||a.k.y===y+1))) return `The Stepien rule: ${t.id===S.user?"you":t.city} can't go without a first in both ${y} and ${y+1}.`; }
  return null;
}
/* what a club charges a buyer who is already good */
const favTax=b=>b?clamp((strength(b)-1)*.05,0,.28):0;
/* A GM who deals every day finds everybody on guard. Two a month is normal business; past that the price creeps up. */
const wheeling=()=>clamp(S.trades.filter(x=>x.y===S.year&&S.day-x.d<=40&&(x.a===S.user||x.b===S.user)).length-2,0,8);
function verdict(t,gets,gives,buyer){
  const g=sum(gets.map(a=>aval(a,t))),r=giveVal(gives,t), ps=x=>x.filter(a=>a.p!==undefined).map(a=>P(a.p)), pg_=ps(gets), pv=ps(gives);
  const bodies=Math.max(0,pg_.length-pv.length)*22, star=pv.some(p=>p.ovr>=88&&p.age<=30)?1.18:pv.some(p=>p.ovr>=80&&p.ovr>=Math.max(0,...pg_.map(q=>q.ovr))+3)?1.09:1, fav=pv.some(p=>p.ovr>=74)?favTax(buyer):0;
  // real money: what this does to the tax bill, and how much their owner minds
  const pay=payroll(t), dl=sum(pg_.filter(p=>!p.tw).map(sal))-sum(pv.filter(p=>!p.tw).map(sal)), rate=pay>taxLine()||pay+dl>taxLine()?1:0, over0=Math.max(0,pay-taxLine()), over1=Math.max(0,pay+dl-taxLine()); const money=rate?(over0-over1)*2.6*clamp(1.7-OWN[t.id][2]/62,.15,1.5):0;
  // several clubs calling about the same man pushes the price up
  const bid=pv.length&&t.id!==S.user?clamp((Math.max(...pv.map(p=>suitors(p).length))-2)*.012,0,.09):0;
  const wh=buyer&&buyer.id===S.user&&t.id!==S.user?wheeling()*.018:0;
  const need=(r>0?r*(1.04+bid+fav+wh)*star:r*.95)+(t.agg||.5)*18, eff=g-bodies+clamp(money,-160,160); const why=[]; for(const p of pg_.concat(pv)) for(const w of privValue(p,t).why) if((w[2]>0)===pg_.includes(p)||w[2]<0) why.push([w[0],w[1],pg_.includes(p)?w[2]:-w[2]]); if(bid>=.03) why.push([bid*r,`${plural(suitors(pv.slice().sort((a,b)=>suitors(b).length-suitors(a).length)[0]).length,"other club")} have asked about him.`,-1]); if(wh>=.03) why.push([wh*r+20,"You've been dealing a lot lately. They're on guard.",-1]); if(fav>=.05) why.push([fav*r,"They won't do a contender any favors.",-1]); if(money>=25) why.push([money,"It trims their tax bill.",1]); else if(money<=-25) why.push([-money,"It adds to a tax bill their owner already dislikes.",-1]);
  return {ok:eff>=need,eff:Math.round(eff),need:Math.round(need),gap:Math.round(eff-need),why:why.sort((a,b)=>b[0]-a[0]).slice(0,3)}; }
/* An offer they made is an offer they'll honor. verdict() prices a deal you bring to them, with a
   markup for asking; once they've named a package themselves, it stands for a week, and anything you
   change is weighed against it at their own prices. */
const sameA=(a,b)=>a.p!==undefined?a.p===b.p:a.sw?!!b.sw&&a.sw.y===b.sw.y&&a.sw.a===b.sw.a&&a.sw.b===b.sw.b:!!b.k&&a.k===b.k&&(a.prot||0)===(b.prot||0);
const offerOf=(t,want,give)=>({t:t.id,a:want.slice(),b:give.slice(),d:S.day,ph:S.phase,y:S.year});
const ownsA=(t,x)=>x.p!==undefined?!!P(x.p)&&P(x.p).team===t.id:x.sw?canSwap(T(x.sw.a),T(x.sw.b),x.sw.y):t.picks.includes(x.k);
function dealWith(t,R,u){ // R.a is what we send, R.b is what they send
  const v=verdict(t,R.a,R.b,u), o=R.of; if(!o||o.t!==t.id||o.y!==S.year||o.ph!==S.phase||S.day-o.d>7||!o.a.every(x=>ownsA(u,x))||!o.b.every(x=>ownsA(t,x))) return v;
  if(!o.a.every(x=>R.a.some(y=>sameA(x,y)))) return v; // the man they called about has to be in it
  const more=R.a.filter(y=>!o.a.some(x=>sameA(x,y))), cut=o.b.filter(x=>!R.b.some(y=>sameA(x,y))), ask=R.b.filter(y=>!o.b.some(x=>sameA(x,y)));
  if(ask.some(y=>y.p!==undefined&&P(y.p).ovr>=80)) return v;
  const d=sum(more.concat(cut).map(x=>aval(x,t)))-sum(ask.map(x=>Math.max(0,aval(x,t))*1.1))-Math.max(0,more.filter(x=>x.p!==undefined).length-ask.filter(x=>x.p!==undefined).length)*22;
  const same=!more.length&&!cut.length&&!ask.length; if(same||d>=0) return {...v,ok:true,own:same?1:2,why:same?[]:v.why};
  return v.ok?v:{...v,gap:Math.round(Math.max(v.gap,d)),stand:1}; }
function doTrade(A,B,ga,gb,quiet){
  const say=(g,h)=>g.map(a=>assetName(a,h)).join(", ")||"nothing"; const ta=say(ga,A.id),tb=say(gb,B.id);
  const mv=(F,G,g)=>{ for(const a of g){ if(a.p!==undefined){ const p=P(a.p); F.roster=F.roster.filter(x=>x!==p.id); G.roster.push(p.id); p.team=G.id; p.wants=0;p.gl=0;p.tenure=0;p.bird=G.id; p.mor=clamp(p.mor+(p.mor<45?18:0),5,95); if(G.id===S.user)p.us=1; } else if(a.sw){ S.swaps.push({y:a.sw.y,a:a.sw.a,b:a.sw.b,p:0,gm:1}); } else { if(a.prot){ a.k.prot=a.prot;a.k.back=F.id;a.k.gm=1; } const i=F.picks.indexOf(a.k); if(i>=0){ F.picks.splice(i,1); G.picks.push(a.k); } S.order.forEach(s=>{ if(!s.pid&&a.k.y===S.year&&s.o===a.k.o&&s.r===a.k.r)s.t=G.id; }); } } };
  mv(A,B,ga);mv(B,A,gb); for(const t of [A,B]){ if(t.id!==S.user) trimAI(t); t.manual=0; autoRotation(t,1); t.mode=modeOf(t); }
  const mine=A.id===S.user||B.id===S.user; news(mine?`Trade with ${(A.id===S.user?B:A).city}: ${A.id===S.user?ta:tb} out, ${A.id===S.user?tb:ta} in.`:`${A.city} send ${ta} to ${B.city} for ${tb}.`,mine?"me":"lg",(ga.concat(gb).find(a=>a.p!==undefined)||{}).p); S.trades.unshift({y:S.year,d:S.day,p:S.phase,a:A.id,b:B.id,ta,tb,big:Math.max(0,...(A.id===S.user?gb:ga).filter(a=>a.p!==undefined).map(a=>P(a.p).ovr))}); if(S.trades.length>60)S.trades.length=60;
}
function trimAI(t){ const max=S.phase==="regular"||S.phase==="playoffs"?ROSTER_MAX:CAMP_MAX; while(std(t).length>max){ const w=std(t).slice().sort((a,b)=>(tradeValue(a)+sal(a)*6)-(tradeValue(b)+sal(b)*6))[0]; waive(w,1); } while(twos(t).length>TWOWAY_MAX) waive(twos(t).sort((a,b)=>readOf(t,a).est-readOf(t,b).est)[0],1); }
/* put together a package: matching salary first, then sweeten it until the other side says yes */
function buildOffer(buyer,seller,want,opt){
  opt=opt||{}; const wp=want.filter(a=>a.p!==undefined).map(a=>P(a.p)), wv=Math.max(...wp.map(tradeValue),0); const keep=std(buyer).slice().sort((a,b)=>b.ovr-a.ovr).slice(0,buyer.mode==="contend"?3:2).map(p=>p.id);
  const cand=std(buyer).filter(p=>(!keep.includes(p.id)||wp.some(w=>w.ovr>p.ovr+3))&&!(p.signed&&S.phase==="regular"&&S.day-p.signed<45&&p.c.y===S.year)&&tradeValue(p)<wv*1.05+60).sort((a,b)=>tradeValue(a)-tradeValue(b)); const combos=[[]];
  const c=cand.slice(0,11); for(let i=0;i<c.length;i++){ combos.push([c[i]]); for(let j=i+1;j<c.length;j++){ combos.push([c[i],c[j]]); if(wp.length&&sum(wp.map(sal))>25) for(let k=j+1;k<c.length;k++) combos.push([c[i],c[j],c[k]]); } }
  const pk=pickAssets(buyer,seller).filter(a=>!want.some(w=>clash(a,w))).map(a=>[a,aval(a,seller)]).filter(x=>x[1]>=10).sort((a,b)=>b[1]-a[1]); let best=null;
  // the smallest thing that closes the gap, or the biggest that fits under it
  const nextPick=(give,gap)=>{ const L=pk.filter(x=>!give.some(g=>clash(g,x[0]))); let c=null; for(const x of L) if(x[1]>=gap&&x[1]<=gap*1.6+60) c=x; if(!c) c=L.find(x=>x[1]<gap); return c&&c[0]; };
  shuffle(combos).sort((a,b)=>a.length-b.length); let tries=0; for(const co of combos){ if(tries>45) break; const ps=co.map(p=>({p:p.id})); if(tradeLegal(buyer,seller,ps,want)) continue; tries++; const give=ps.slice(); let v=verdict(seller,give,want,buyer); while(!v.ok&&give.length<ps.length+(opt.maxPicks||4)){ const a=nextPick(give,-v.gap+1); if(!a) break; give.push(a); v=verdict(seller,give,want,buyer); } if(!v.ok) continue; if(tradeLegal(buyer,seller,give,want)) continue;
    const hag=seller.id===S.user?.2:1, cost=giveVal(give,buyer), gain=sum(want.map(a=>{ const v=aval(a,buyer); if(a.p===undefined) return v; const b=tradeValue(P(a.p)); return v>b?b+(v-b)*hag:v; })); const s=gain-cost; if(!best||s>best.s) best={give,s,cost,gain}; }
  const wy=seller.id===S.user?wheeling():0; return best&&best.s>-(opt.reach===undefined?60:opt.reach)-best.gain*(opt.reach<=35?.02:.06)+wy*(6+Math.max(0,best.gain)*.022)?best:null;
}
const sayFor=(w,c)=>w.replace(/^They're/,c+" is").replace(/^They want/,c+" wants").replace(/^They like/,c+" likes").replace(/^They need/,c+" needs").replace(/they need/,c+" needs");
function aiSwap(){ // two other clubs do business: a man moves when somebody else values him more than the club that has him
  const pool=S.teams.filter(t=>t.id!==S.user); pool.forEach(t=>t.mode=modeOf(t)); const c=[]; for(const s of shuffle(pool.slice()).slice(0,9)) for(const p of shuffle(std(s).filter(p=>p.ovr>=67&&!(p.ovr>=88&&p.age<30&&!p.wants)&&!(p.signed&&S.phase==="regular"&&S.day-p.signed<45))).slice(0,4)){ const own=privValue(p,s).v; for(const b of pool) if(b!==s){ const x=privValue(p,b); const gain=x.v-own; if(gain>Math.max(14,own*.05)) c.push([gain/(60+Math.abs(own))*(.6+rnd()*.8),p,s,b,x]); } }
  c.sort((a,b)=>b[0]-a[0]); for(const [,p,s,b,x] of c.slice(0,3)){ const o=buildOffer(b,s,[{p:p.id}],{reach:25}); if(o){ const w=x.why.find(z=>z[2]>0); doTrade(b,s,o.give,[{p:p.id}]); if(w&&p.ovr>=74&&S.trades[0]) S.trades[0].why=sayFor(w[1],T(b.id).city); return true; } } }
function aiApproach(){ // somebody rings about one of yours
  const u=me(), tg=std(u).filter(p=>p.ovr>=70).sort((a,b)=>(b.wants||0)*50+rnd()*40-(a.wants||0)*50-rnd()*40).slice(0,3); for(const p of tg){ const c=suitors(p).slice(0,6).map(x=>T(x[0])); shuffle(c); for(const t of c.slice(0,3)){ t.mode=modeOf(t); const m=u.mode; u.mode="middle"; const o=buildOffer(t,u,[{p:p.id}],{reach:35}); u.mode=m; if(o&&!S.inbox.some(x=>x.t===t.id&&x.want.includes(p.id))){ S.inbox.unshift({id:S.nextId++,t:t.id,want:[p.id],give:o.give,d:S.day,y:S.year}); if(S.inbox.length>4)S.inbox.length=4; news(`${t.city} called about ${nameOf(p)}. There's an offer on your desk.`,"me",p.id); return; } } } }
/* ---------- extensions ---------- */
function extAsk(p){ const mk=marketSalary(p); let a=mk*(p.mor>=80?.93:p.mor>=60?1:p.mor>=45?1.08:1.2)*(p.age<=25?1.04+Math.max(0,p.pot-p.ovr)*.006:1); return {first:r2(clamp(a,minSalary(p),Math.min(maxSalary(p),Math.max(sal(p)*1.4,S.cap*.098)*(p.c.k==="rk"?9:1)))),yrs:p.c.k==="rk"?5:yearsWanted(p),want:a}; }
const canExtend=p=>p.team===S.user&&p.c&&!p.c.o&&!p.tw&&yrsLeft(p)===1&&!["playoffs"].includes(S.phase)&&S.phase!=="fa"&&!(p.c.k==="rk"&&p.exp<3);
function offerExt(p,first,yrs,o){ o=o||{}; const a=extAsk(p); if(p.mor<34) return "He won't sign anything here right now."; if(a.want>a.first*1.12) return `The most you can extend him for is ${fmtM(a.first)}, and he can get more in July. He'll wait.`; if(first<a.first*(o.opt==="P"?.95:.985)*(o.sh===-1&&yrs>=3?1.03:1)) return `Not close enough. His people want ${fmtM(a.first)} to start.`; if(yrs<Math.min(a.yrs,3)-1&&p.age<33) return "He wants more years than that."; if(yrs>a.yrs) return `He'll go ${a.yrs} at most.`; if(o.opt==="T"&&p.ovr>=74) return "He won't give us a team option."; if(o.opt==="P") first=Math.max(first,a.first*.955); for(let i=0;i<yrs;i++)p.c.s.push(r2(first*(1+.08*i*(o.sh===undefined?1:o.sh)))); p.c.k="v"; if(o.opt&&yrs>=2) p.c.o=o.opt; p.mor=Math.min(99,p.mor+9); news(`${nameOf(p)} extends: ${plural(yrs,"year")}, ${fmtM(sum(p.c.s.slice(1)))}.`,"win",p.id); return null; }
/* ---------- free agency ---------- */
const askOf=p=>{ const d=S.phase==="fa"?S.faDay:20; let m=marketSalary(p); if(S.phase!=="fa") m=p.ovr>=76?m*.42:minSalary(p); else m*=lerpT(d,[1,4,8,13],[1.0,.92,.70,.42]); return r2(clamp(m,minSalary(p),maxSalary(p))); };
function offerScore(p,t,first,yrs,o){ o=o||{}; const vet=p.ovr>=74?1:.6; return offerScore0(p,t,first,yrs)+(yrs>=2?o.opt==="P"?4.2*vet:o.opt==="T"?-6:0:0)+(o.sh===-1?1.5:o.sh===0?-1:0); }
function offerScore0(p,t,first,yrs){ const mk=Math.max(.5,marketSalary(p)); const role=clamp((p.ovr-(std(t).filter(q=>q.id!==p.id&&(q.pos===p.pos||q.pos2===p.pos)).map(q=>q.ovr).sort((a,b)=>b-a)[0]||60))*.6,-8,8); const age=p.age>=31?1.5:p.age<=25?.55:1; const ys=yearsWanted(p); return first/mk*62+clamp(yrs-ys,-3,1)*4+clamp(strength(t),-6,5)*.65*age+(t.market-1)*13+role+(t.id===p.bird?4.5+(p.mor-60)*.12:0)+(t.staff.HC?(t.staff.HC.room-66)*.08:0)+(effLvl(t,"train")-2)*1.2+gauss(0,1.6); }
function aiBid(t,p){ // what this club would really pay, and with what
  const d=S.faDay; if(std(t).length>=(p.ovr>=74?CAMP_MAX+2:p.ovr>=69?17:d<9?13:15)) return null; const own=p.bird===t.id&&!p.renounced; const need=needAt(t,p), mk=askOf(p); const fitAge=t.mode==="rebuild"?(p.age>=30?.72:1):t.mode==="contend"?(p.age<=22?.92:1.03):1; let f=mk*(.88+need*.0042+(own?.07:0))*fitAge*rf(.95,1.08); f=clamp(f,minSalary(p),maxSalary(p)); const yrs=clamp(yearsWanted(p)+(chance(.25)?-1:0),1,own?5:4);
  let tool=signTool(t,p,f); if(!tool){ for(const x of [MLE_X,ROOM_X,TMLE_X]){ const v=r2(x*S.cap); if(v>=mk*.72&&signTool(t,p,v)){ f=v;tool=signTool(t,p,v);break; } } } if(!tool&&p.ovr<72&&signTool(t,p,minSalary(p))&&mk<=minSalary(p)*1.8){ f=minSalary(p);tool="minimum"; } if(!tool) return null;
  const lim=(t.mode==="contend"?(own?apron2():apron1()*.99)*(1+(OWN[t.id][2]-55)*.0011):t.mode==="middle"?taxLine()*(own?1.02:.97)*(1+(OWN[t.id][2]-55)*.0007):S.cap*(own?1.08:1.02))+(own&&p.ovr>=85?S.cap*.12:0); const wall=ownerWall(t);
  if(tool!=="minimum"&&payroll(t)+f>wall*(own&&p.ovr>=90?1.08:1)) return null; if(payroll(t)+f>lim&&tool!=="minimum"&&!(own&&p.ovr>=80&&S.faDay>=5)) return null; const y=tool==="minimum"?1:yrs; return {f:r2(f),yrs:y,tool,opt:y>=3&&p.ovr>=82&&chance(.55)?"P":y>=2&&p.ovr>=74&&chance(.2)?"P":y>=2&&p.ovr<74&&chance(.22)?"T":undefined}; }
function inkFA(p,t,o){ const c=mkContract(o.f,o.yrs,o.tool==="minimum"&&o.yrs===1?"m":"v",(o.tool==="Bird rights"?.08:.05)*(o.sh===undefined?1:o.sh)); if(o.opt&&o.yrs>=2) c.o=o.opt; if(/mid-level|room/.test(o.tool)) t.mle=1; join(p,t,c); p.offer=0; const big=p.ovr>=76||t.id===S.user||p.lastTeam===S.user; if(big) news(`${nameOf(p)} ${p.lastTeam===t.id?"stays in":"signs with"} ${t.city}: ${plural(o.yrs,"year")}, ${fmtM(sum(c.s))}.`,t.id===S.user?"win":p.lastTeam===S.user?"bad":"lg",p.id); }
function faNight(){ // one day of the market
  S.teams.forEach(t=>{ if(t.id!==S.user) t.mode=modeOf(t); }); const d=S.faDay; const list=S.fa.map(P).filter(p=>p&&!p.ret).sort((a,b)=>b.ovr-a.ovr); let signed=0;
  for(const p of list){ const u=S.offers[p.id]; const rk=p.ovr; const pr=rk>=84?.55:rk>=76?.45:rk>=70?.34:.22; if(!u&&rk<62) continue; if(!chance(clamp(pr+(d-1)*.06+(u?.1:0),0,1))) continue;
    const bids=[]; for(const t of S.teams){ if(t.id===S.user||p.noBack===t.id) continue; if(p.ovr<70&&!chance(.3)) continue; const b=aiBid(t,p); if(b) bids.push([t,b,offerScore(p,t,b.f,b.yrs,b)]); }
    if(u){ const t=me(); const tool=signTool(t,p,u.f); if(tool&&std(t).length<CAMP_MAX) bids.push([t,Object.assign({},u,{tool}),offerScore(p,t,u.f,u.yrs,u)+1.2]); else { delete S.offers[p.id]; news(`We no longer have a way to make good on the offer to ${nameOf(p)}.`,"bad",p.id); } }
    if(!bids.length&&p.ovr>=79&&d>=8){ // nobody has clean room: his old club does the sign-and-trade, and somebody takes on the money
      const c=S.teams.filter(t=>t.id!==S.user).sort((a,b)=>(payroll(a)-needAt(a,p)*.9-(a.id===p.bird?25:0))-(payroll(b)-needAt(b,p)*.9-(b.id===p.bird?25:0)))[0]; const f=r2(Math.max(minSalary(p),Math.min(askOf(p)*.95,maxSalary(p)))); bids.push([c,{f,yrs:Math.min(3,yearsWanted(p)),tool:"sign-and-trade"},60]); }
    if(!bids.length) continue; bids.sort((a,b)=>b[2]-a[2]); const [t,o,sc]=bids[0]; if(sc<48&&d<9) continue;
    if(p.rfa&&p.bird>=0&&t.id!==p.bird&&!p.renounced){ const h=T(p.bird); if(h.id===S.user){ S.match.push({p:p.id,t:t.id,f:o.f,yrs:Math.min(4,Math.max(2,o.yrs)),tool:o.tool}); p.sheet=1; S.fa=S.fa.filter(x=>x!==p.id); news(`${nameOf(p)} signs an offer sheet with ${t.city}. We can match.`,"me",p.id); continue; } if(o.f<=marketSalary(p)*1.22&&(h.mode!=="contend"||payroll(h)+o.f<apron2()*1.05)&&chance(.72)){ inkFA(p,h,{f:o.f,yrs:o.yrs,tool:"Bird rights"}); signed++; delete S.offers[p.id]; continue; } }
    if(u&&t.id!==S.user) news(`${nameOf(p)} turned us down.`,"bad",p.id); inkFA(p,t,o); delete S.offers[p.id]; signed++; }
  for(const pid in S.offers) if(!S.fa.includes(+pid)) delete S.offers[pid]; if(chance(.75)) aiSwap(); if(chance(.4)) aiSwap(); S.faDay++; return signed;
}
function answerSheet(i,yes){ const m=S.match.splice(i,1)[0]; if(!m) return; const p=P(m.p); p.sheet=0; S.fa.push(p.id); if(yes) inkFA(p,me(),{f:m.f,yrs:m.yrs,tool:"Bird rights"}); else inkFA(p,T(m.t),{f:m.f,yrs:m.yrs,tool:m.tool}); }
/* ---------- the rest of the league keeps house ---------- */
function aiFill(t,final){ const pool=S.fa.map(P).filter(p=>p&&!p.ret&&!p.sheet).sort((a,b)=>b.ovr-a.ovr); let g=0; while(std(t).length<(final?15:13)&&g++<20){ const n=needs(t)[0]; let p=pool.slice(0,14).filter(q=>!q.tk).sort((a,b)=>(b.ovr+(b.pos===n.pos||b.pos2===n.pos?2.5:0))-(a.ovr+(a.pos===n.pos||a.pos2===n.pos?2.5:0)))[0]; if(!p||p.ovr<60){ p=makePlayer(n.pos,gauss(61,2),ri(23,28)); S.players[p.id]=p; } else p.tk=1; join(p,t,mkContract(minSalary(p),1,"m")); }
  while(twos(t).length<TWOWAY_MAX){ const p=pool.filter(q=>!q.tk&&q.age<=24&&q.exp<=3).sort((a,b)=>readOf(t,b).est-readOf(t,a).est)[0]; if(!p) break; p.tk=1; join(p,t,null,1); } for(const p of pool) delete p.tk; }
function aiWeek(t){ if(std(t).length<14) aiFill(t); trimAI(t); if(t.manual) t.manual=0; const b=S.fa.map(P).filter(p=>p&&p.ovr>=69).sort((x,y)=>y.ovr-x.ovr)[0]; if(b&&chance(.12)&&(!b.buy||modeOf(t)==="contend")){ const w=std(t).slice().sort((x,y)=>x.ovr-y.ovr)[0]; if(w&&w.ovr<b.ovr-4&&yrsLeft(w)===1&&sal(w)<4*cs()){ waive(w,1); join(b,t,mkContract(minSalary(b),1,"m")); if(b.ovr>=74) news(`${t.city} pick up ${nameOf(b)}.`,"lg",b.id); } }
  if(S.day>70) for(const p of std(t)) if(yrsLeft(p)===1&&p.ovr>=79&&p.age<=31&&p.mor>=58&&chance(.018)&&t.mode!=="rebuild"&&sum(std(t).map(q=>q.c.s[1]||0))+marketSalary(p)<apron1()){ const f=r2(Math.min(marketSalary(p),p.c.k==="rk"?99:Math.max(sal(p)*1.4,S.cap*.12))); if(f>=marketSalary(p)*.9){ const y=p.c.k==="rk"?5:yearsWanted(p); for(let i=0;i<y;i++)p.c.s.push(r2(f*(1+.08*i))); p.c.k="v"; if(p.ovr>=84&&y>=3&&chance(.5)) p.c.o="P"; news(`${nameOf(p)} extends in ${t.city}.`,"lg",p.id); } } }
/* rookie-scale third and fourth years belong to the club */
const optionOf=p=>p.c&&(p.c.k==="rk"&&p.dr&&(p.exp===1&&yrsLeft(p)===3||p.exp===2&&yrsLeft(p)===2)||lastOpt(p,"T"));
function declineOption(p){ p.c.s=p.c.s.slice(0,1); p.c.k="v"; delete p.c.o; if(p.team===S.user) news(`We declined the option on ${nameOf(p)}. He'll be a free agent.`,"me",p.id); }
/* ---------- looking back ---------- */
function buildRecap(){ const t=me(); S.recap={y:S.year,w:t.w,l:t.l,net:net(t),made:t.made,seed:t.seed,out:t.out,ch:S.champ===t.id,aw:(S.awards[0]&&S.awards[0].y===S.year?S.awards[0].list:[]).filter(a=>P(a.id)&&P(a.id).team===t.id)}; }
function tapeWasThere(){ for(const x of S.tape){ if(x.done||S.year-x.y<2) continue; const p=P(x.p); if(!p||p.ret){x.done=1;continue;} const good=x.est-x.cons>=5&&p.ovr>=79, bad=x.cons-x.est>=5&&x.ov<=20&&p.ovr<70&&S.year-x.y>=3; if(good){ x.done=1; const ours=p.team===S.user&&x.by===S.user; news(ours?`The tape was there. We had ${nameOf(p)} ${Math.round(x.est-x.cons)} points above the league in ${x.y}, took him ${ordinal(x.ov)}, and here he is.`:`The tape was there. Our ${x.y} board had ${nameOf(p)} ${Math.round(x.est-x.cons)} points higher than the league did${x.note?` — the note says "${x.note}"`:""}. ${T(x.by)?T(x.by).city:"Somebody else"} took him ${ordinal(x.ov)}.`,ours?"win":"bad",p.id); } else if(bad){ x.done=1; news(`The tape was there. We were ${Math.round(x.cons-x.est)} points lower than the league on ${nameOf(p)} in ${x.y}. ${T(x.by)?T(x.by).city:"Someone"} took him ${ordinal(x.ov)}.`,"win",p.id); } } S.tape=S.tape.filter(x=>!x.done&&S.year-x.y<6); }
/* ---------- the coach's voice ----------
   How much the room still listens. It grows when a team beats its talent, wears down when it
   doesn't, and after three or four years it wears down anyway. */
const voice=t=>{ const h=t.staff.HC; return h?(h.vo===undefined?h.vo=68:h.vo):50; };
const voiceAdj=t=>{ const v=voice(t); return v<48?-(48-v)*.017:v>78?.12:0; };
const voiceWord=v=>v>=76?"has their full attention":v>=56?"still has the room":v>=42?"is losing a few of them":"has lost the room";
function voiceTick(t){ const h=t.staff.HC; if(!h||t.w+t.l<6) return; const exp=clamp(.5+(t.s0||0)*.032,.22,.78), top=std(t).slice().sort((a,b)=>b.ovr-a.ovr).slice(0,8), m=avg(top.map(p=>p.mor)); h.vo=clamp(voice(t)+(winPct(t)-exp)*4+(m-62)*.02+(h.room-70)*.012-Math.max(0,(h.ten||0)-2)*.16+gauss(0,.7),4,98); }
const hcScore=h=>h.off*.4+h.def*.4+h.room*.12+h.dev*.08;
const hcAsk=(t,h)=>({sal:r2(clamp(3.2+(hcScore(h)-60)*.33,3,18)*cs()*(1+clamp(winPct(t)-.5,-.1,.25)*.8)),yrs:hcScore(h)>=78?4:3});
function asHead(c){ const h=Object.assign({},c,{role:"HC",yrs:3,ten:0,vo:72,tn:c.tn||[r1(gauss(0,1.5)),r3_(gauss(0,.03)),r3_(gauss(0,.018)),r3_(gauss(0,.009)),r1(gauss(0,.45)),r1(gauss(0,1.1))]}); h.sal=r2(Math.max(4.5,c.sal*2.6)); if(h.off>h.def+8)h.def=c99(h.def+3); else if(h.def>h.off+8)h.off=c99(h.off+3); return h; }
/* clubs with an opening look at the best assistants around, including yours */
function fillBench(t){ const pool=[]; for(const x of S.teams) for(const r of ["OC","DC"]) if(x.id!==t.id&&x.staff[r]){ const c=x.staff[r], v=(r==="OC"?c.off:c.def)*.6+c.room*.4; if(v>=73) pool.push([[x,r,c],Math.pow(v-70,1.6)*(1+Math.max(0,winPct(x)-.5)*2.2)*(x.id===S.user?.8:1)]); }
  if(pool.length&&chance(.5)){ const [x,r,c]=wpick(pool); x.staff[r]=x.id===S.user?null:makeCoach(r); if(x.id===S.user) news(`${t.city} hire ${c.name} away to be their head coach. We need ${r==="OC"?"an offensive":"a defensive"} coordinator.`,"bad"); return asHead(c); }
  const i=S.market?S.market.findIndex(c=>c.role==="HC"):-1; return i>=0&&chance(.6)?S.market.splice(i,1)[0]:makeCoach("HC",gauss(70,7)); }
/* ---------- what the owner expects ----------
   A number, said out loud before the season. Success moves it up. */
const PO=t=>S.champ===t.id?6:t.made?(t.out||1):0;
function setBar(){ const o=S.owner,t=me(),last=t.hist[0]?t.hist[0].w:null, s=41+strength(t)*2.5; if(o.m==="build") o.by=(o.by||0)+1; else o.by=0; if(o.by>3){ o.m="playoffs";o.by=0; news("Ownership is done waiting on the rebuild. They want to be relevant now.","bad"); }
  const base={winnow:51,playoffs:42,frugal:40,build:21+6*(o.by||1)}[o.m]; o.bar=Math.round(clamp(base*.42+s*.38+(last===null?base:last)*.2,o.m==="build"?16:o.m==="winnow"?43:33,60)); o.mid=0; news(`Ownership's number this year is ${o.bar} wins.`,"me"); }
function barScore(t,o){ const w=t.w-(o.bar||41), r=PO(t); return w*(w>0?.75:1.15)+(o.m==="winnow"?[-9,-5,2,9,16,0,44][r]:o.m==="playoffs"?[-8,6,10,15,20,0,48][r]:o.m==="frugal"?[-5,7,10,14,18,0,44][r]+(luxuryTax(t)>0?-16:4):[-2,8,12,16,20,0,46][r]+clamp((std(t).filter(p=>p.age<=24&&p.ovr>=74).length-2)*4,-8,8)); }
function midReview(){ const o=S.owner,t=me(); if(o.fired||o.mid||!o.bar) return; o.mid=1; const pace=Math.round(winPct(t)*82),g=pace-o.bar; if(g<=-9){ const d=Math.round(clamp((-g-5)*.45,2,9)*(1.35-OWN[t.id][3]/160)); o.pat=Math.max(4,o.pat-d); news(`Halfway through, we're on pace for ${pace} wins. Ownership expected ${o.bar}.`,"bad"); if(o.pat<34&&!S.ask) raiseAsk("ultimatum",{}); } else if(g>=8){ o.pat=Math.min(100,o.pat+3); news(`Ownership likes what it sees: on pace for ${pace}, against ${o.bar} expected.`,"win"); } }
/* ---------- things that land on your desk ----------
   Each starts for a reason, each has a price either way, and saying nothing is an answer too. */
const bump=(p,x)=>{ p.mor=clamp(p.mor+x,5,95); }, allMor=x=>roster(me()).forEach(p=>bump(p,x)), pat=x=>{ S.owner.pat=clamp(S.owner.pat+x,1,100); }, say=x=>{ const h=me().staff.HC; if(h) h.vo=clamp(voice(me())+x,4,98); };
const mpgOf=p=>p.st&&p.st.gp?p.st.min/p.st.gp:0;
const promise=(k,p,days)=>{ (S.prom=S.prom||[]).push({k,p:p.id,by:S.day+days,d:S.day,y:S.year}); };
const ASK={
  minutes:{w:3,find:()=>{ const p=std(me()).filter(p=>p.ovr>=71&&!p.inj&&!me().start.includes(p.id)&&((me().min||{})[p.id]||0)<17&&p.mor<64).sort((a,b)=>b.ovr-a.ovr)[0]; return p&&{p:p.id}; },t:q=>`${nameOf(P(q.p))} is at your door. He's playing ${((me().min||{})[q.p]||0)} minutes and thinks he should be playing more.`,
    o:[["Promise him 20 a night","He'll hold you to it for a month",q=>{ const p=P(q.p); promise("min",p,30); bump(p,9); return `${p.l} leaves happy. Now find him the minutes.`; }],["Tell him to earn it","Depends on the man",q=>{ const p=P(q.p); if(p.wrk>=68&&chance(.65)){ bump(p,3);p.mo=(p.mo||0)+.4; return `${p.l} took it the right way. He's first in the gym.`; } bump(p,-7); return `${p.l} didn't like hearing it.`; }],["Tell him you'll look for a trade","He'll wait, for now",q=>{ const p=P(q.p); p.wants=1; bump(p,5); return `${p.l} appreciates the honesty. The league will hear about it.`; }]]},
  help:{w:3,find:()=>{ const p=std(me()).filter(p=>p.ovr>=84&&p.mor<74).sort((a,b)=>b.ovr-a.ovr)[0]; return p&&S.day<DEADLINE_DAY-25&&{p:p.id}; },t:q=>`${nameOf(P(q.p))} wants to know if you're serious. He's asking for help before the deadline.`,
    o:[["Promise him a move","Bring in a 76 or better by the deadline",q=>{ const p=P(q.p); promise("help",p,DEADLINE_DAY-S.day); bump(p,9); return `${p.l} is in. The clock is running.`; }],["Tell him this is the group","He may not like it",q=>{ const p=P(q.p); bump(p,winPct(me())>=.55?-2:-8); return winPct(me())>=.55?`${p.l} shrugged. Winning helps.`:`${p.l} didn't say much. That's the worrying part.`; }]]},
  early:{w:3,find:()=>{ const p=roster(me()).filter(p=>p.inj>=4&&p.inj<=18&&p.ovr>=74).sort((a,b)=>b.ovr-a.ovr)[0]; return p&&{p:p.id}; },t:q=>`${nameOf(P(q.p))} says he can go. The trainers want another ${plural(Math.max(1,Math.round(P(q.p).inj)),"day")}.`,
    o:[["Let him play","About one in four of these goes wrong",q=>{ const p=P(q.p); if(!p.inj) return `${p.l} was cleared anyway.`; if(chance(.26)){ p.inj=ri(24,55); bump(p,-4); return `He lasted a quarter. ${p.l} is out ${injTime(p.inj)}.`; } p.inj=0;p.injD=""; bump(p,4); return `${p.l} is back, and moving fine.`; }],["Listen to the trainers","He'll sulk a little",q=>{ bump(P(q.p),-2); return `${P(q.p).l} will wait.`; }]]},
  clash:{w:2.4,find:()=>{ const h=me().staff.HC; const p=std(me()).filter(p=>p.ovr>=80&&p.mor<66).sort((a,b)=>a.mor-b.mor)[0]; return h&&p&&(voice(me())<72)&&{p:p.id}; },t:q=>`${me().staff.HC?me().staff.HC.name:"The coach"} and ${nameOf(P(q.p))} had it out in front of the team. Both of them called you.`,
    o:[["Back the coach","The room listens. The star remembers",q=>{ say(12); bump(P(q.p),-11); return "The coach has your word, and everybody knows it."; }],["Back the player","He's happy. The coach isn't in charge",q=>{ say(-14); bump(P(q.p),10); return `${P(q.p).l} won that one. The coach knows who runs the place.`; }],["Put them in a room together","It works or it doesn't",q=>{ if(chance(.55)){ say(5); bump(P(q.p),6); return "An hour with the door shut. They came out laughing."; } say(-6); bump(P(q.p),-6); return "Neither one budged. Now they're both annoyed with you."; }]]},
  gym:{w:1.6,find:()=>roster(me()).filter(p=>p.age<=23).length>=3&&{},t:()=>"The development staff wants to add morning sessions for the young players. The trainers aren't thrilled.",
    o:[["Do it","They improve. Somebody may get hurt",()=>{ let h=null; roster(me()).filter(p=>p.age<=23&&!p.inj).forEach(p=>{ p.mo=(p.mo||0)+.45; bump(p,-1); if(chance(.05)&&!h){ p.inj=ri(8,20);p.injD="sore knee";h=p; } }); return h?`Good work all round, but ${h.l} came up limping.`:"Good work all round, and nobody hurt."; }],["Give them the mornings off","Fresher legs, better mood",()=>{ allMor(2); return "They noticed. The building's a little lighter."; }]]},
  sponsor:{w:1.4,find:()=>({m:r2(rf(5,9)*cs())}),t:q=>`A sponsor will pay ${fmtM(q.m)} for a week of appearances in the middle of the season.`,
    o:[["Take the money","The players do the work",q=>{ me().cash=r2(me().cash+q.m); allMor(-3); pat(1); return `${fmtM(q.m)} in the bank, and a tired team.`; }],["Turn it down","The players will hear you did",()=>{ allMor(1.5); return "Word got around the locker room."; }]]},
  meddle:{w:1.8,find:()=>{ const p=S.fa.map(P).filter(p=>p&&!p.ret&&p.real&&p.age>=31&&p.ovr>=64&&p.ovr<=75).sort((a,b)=>b.awards.length-a.awards.length||b.ovr-a.ovr)[0]; return p&&{p:p.id}; },t:q=>`${OWN[S.user][0]} ran into ${nameOf(P(q.p))} at dinner and would like him on the team. He's ${P(q.p).age}, and a ${P(q.p).ovr}.`,
    o:[["Sign him","A minimum deal and a roster spot",q=>{ const p=P(q.p),t=me(); if(p.team>=0) return "Somebody else got to him first. The owner blames the traffic."; if(std(t).length>=ROSTER_MAX){ pat(-2); return "There's no roster spot, and you had to say so."; } join(p,t,mkContract(minSalary(p),1,"m")); pat(5); return `${p.l} is here. Ownership is delighted.`; }],["Explain why not","It costs you something upstairs",()=>{ pat(-4); return "A short call. Not a warm one."; }]]},
  leak:{w:1.8,find:()=>{ const p=std(me()).filter(p=>p.ovr>=75&&!p.wants&&tradesOpen()).sort(()=>rnd()-.5)[0]; return p&&{p:p.id}; },t:q=>`A reporter has it that ${nameOf(P(q.p))} is available. He's asking you if it's true.`,
    o:[["Tell him he's staying","Trade him within two months and they all hear about it",q=>{ promise("stay",P(q.p),60); bump(P(q.p),6); return `${P(q.p).l} believes you.`; }],["Tell him it's a business","He'll respect it more than he'll like it",q=>{ bump(P(q.p),-5); return `${P(q.p).l} nodded and left.`; }]]},
  stance:{w:0,find:()=>null,t:()=>`The deadline is three weeks off and we're ${rec(me())}. Ownership wants to know the plan.`,
    o:[["We're going for it","They'll expect more wins",()=>{ S.owner.bar+=3; pat(4); allMor(2); return "They like the sound of it. The number just went up."; }],["We're selling","They'll expect fewer, and enjoy it less",()=>{ S.owner.bar=Math.max(16,S.owner.bar-7); pat(S.owner.m==="build"?0:-6); std(me()).filter(p=>p.ovr>=78).forEach(p=>bump(p,-4)); return "Understood, if not enjoyed."; }],["We like our group","Nothing changes",()=>"Fine. Same number as before."]]},
  ultimatum:{w:0,find:()=>null,t:()=>`${OWN[S.user][0]} came by without calling ahead. Things need to change, and soon.`,
    o:[["Fire the coach","Buys real time",()=>{ const t=me(),h=t.staff.HC; if(!h) return "There's no coach to fire."; const b=r2(h.sal*Math.max(0,h.yrs-.5)*.5); t.cash=r2(t.cash-b); const c=["OC","DC"].map(r=>t.staff[r]).filter(Boolean).sort((a,b)=>b.room-a.room)[0]; t.staff.HC=c?asHead(c):makeCoach("HC",62); if(c) t.staff[c.role]=null; t.os=t.staff.HC.os;t.ds=t.staff.HC.ds; pat(12); return `${h.name} is out. ${t.staff.HC.name} takes over.`; }],["Ask for the season","Miss the number and it's worse",()=>{ S.owner.dare=1; pat(4); return "You have until April."; }],["Offer to cut payroll","Saves face, adds a rule",()=>{ S.owner.m="frugal"; pat(8); return "The brief is now to run it lean."; }]]},
  captain:{w:0,find:()=>{ const L=std(me()).filter(p=>p.age>=24&&p.ovr>=70).sort((a,b)=>(b.ovr*.5+b.chr*.5+(b.tenure||0)*2)-(a.ovr*.5+a.chr*.5+(a.tenure||0)*2)).slice(0,3); return L.length>=2&&{l:L.map(p=>p.id)}; },t:()=>"The coach wants a captain named before the season gets going, and he'd like it to come from you.",
    o:q=>q.l.map(id=>[nameOf(P(id)),`${P(id).ovr}, ${P(id).age}${knownTraits(P(id)).includes("leader")?", others follow him":""}`,()=>{ const p=P(id); S.cap_=id; bump(p,9); if(hasTrait(p,"leader")){ say(6); allMor(2); return `${p.l} it is. You could feel the room settle.`; } if(hasTrait(p,"diva")||hasTrait(p,"alone")||hasTrait(p,"sulks")){ allMor(-2.5); say(-4); return `${p.l} it is. A few people looked at the floor.`; } q.l.filter(x=>x!==id).forEach(x=>bump(P(x),-3)); return `${p.l} it is.`; }])},
  raid:{w:0,find:()=>null,t:q=>{ const c=me().staff[q.r]; return `${T(q.t).city} want to hire ${c?c.name:"him"}, our ${ROLES[q.r].toLowerCase()}. He'd rather stay, for more money.`; },
    o:[["Match it","Forty percent more, for three years",q=>{ const c=me().staff[q.r]; if(!c) return "He's already gone."; c.sal=r2(c.sal*1.4);c.yrs=3; if(chance(.12)){ me().staff[q.r]=null; return `He thanked you and left anyway.`; } return `${c.name} is staying.`; }],["Let him go","You'll need a replacement",q=>{ const c=me().staff[q.r]; me().staff[q.r]=null; return c?`${c.name} is off to ${T(q.t).city}.`:""; }]]}};
const askOpts=q=>typeof ASK[q.k].o==="function"?ASK[q.k].o(q):ASK[q.k].o;
const askOK=q=>ASK[q.k]&&(!q.p||P(q.p)&&!P(q.p).ret&&(q.k==="meddle"||P(q.p).team===S.user))&&(!q.l||q.l.every(i=>P(i)&&P(i).team===S.user));
function raiseAsk(k,q){ S.ask=Object.assign({k,d:S.day,y:S.year,ph:S.phase},q); S.askLast=S.day; news(ASK[k].t(S.ask),"me",S.ask.p); }
function answerAsk(i,quiet){ const q=S.ask; S.ask=null; if(!q||!askOK(q)) return null; const m=askOpts(q)[i][2](q); if(m) news((quiet?"You let it ride. ":"")+m,"me",q.p); return m; }
function askTick(){ const u=me(); if(S.owner.fired) return; if(S.ask){ if(!askOK(S.ask)) S.ask=null; else if(S.day-S.ask.d>20) answerAsk(askOpts(S.ask).length-1,1); return; }
  if(S.day===7){ const q=ASK.captain.find(); if(q) return raiseAsk("captain",q); } if(S.day===DEADLINE_DAY-21&&Math.abs(winPct(u)-.5)<.16) return raiseAsk("stance",{});
  if(S.day<14||S.day-(S.askLast||0)<14&&S.askLast<=S.day||!chance(.34)) return; const c=[]; for(const k in ASK) if(ASK[k].w&&k!==S.askPrev&&!(["gym","sponsor","meddle","leak"].includes(k)&&S.askY&&S.askY[k]===S.year)){ const q=ASK[k].find(); if(q) c.push([[k,q],ASK[k].w]); } if(!c.length) return; const [k,q]=wpick(c); S.askPrev=k; (S.askY=S.askY||{})[k]=S.year; raiseAsk(k,q); }
function promTick(){ if(!S.prom||!S.prom.length) return; S.prom=S.prom.filter(x=>{ const p=P(x.p); if(!p||p.ret||x.y!==S.year) return false; const mine=p.team===S.user;
  if(x.k==="stay"){ if(!mine){ allMor(-4); say(-3); news(`You told ${p.l} he was staying. The rest of them noticed.`,"bad"); return false; } return S.day<x.by; }
  if(!mine) return false; if(x.k==="help"&&S.trades.some(z=>z.y===S.year&&z.d>=x.d&&z.big>=76&&(z.a===S.user||z.b===S.user))){ bump(p,8); news(`${nameOf(p)} got the help he asked for.`,"win",p.id); return false; } if(S.day<x.by) return true;
  if(x.k==="min"){ const ok=((me().min||{})[p.id]||0)>=17||p.inj>0; bump(p,ok?5:-15); news(ok?`${nameOf(p)} got his minutes. You kept your word.`:`You promised ${nameOf(p)} minutes, and he hasn't had them.`,ok?"win":"bad",p.id); return false; }
  if(x.k==="help"){ bump(p,-16); news(`The deadline came and went. ${nameOf(p)} remembers what you told him.`,"bad",p.id); return false; } return false; }); }
