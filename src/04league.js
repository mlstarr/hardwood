/* ============================================================
   Module 4: the league year — schedule, results, the Cup,
   the play-in, the playoffs, honours, and getting older
   ============================================================ */
const DEADLINE_DAY=112, ALLSTAR_DAY=118, CUP_DAY=55, WEEKDAYS=7;
function news(txt,kind,pid){ S.news.unshift({y:S.year,d:S.day,p:S.phase,txt,k:kind||"lg",pid:pid==null?undefined:pid}); if(S.news.length>260) S.news.length=260; }
function raiseMoment(kind,kicker,title,body){ S.moment={kind,kicker,title,body}; }
/* 82 games: four against the division and six others in the conference,
   three against the other four, two across the way */
function buildSchedule(){
  const g=[]; const div=d=>S.teams.filter(t=>t.div===d).map(t=>t.id); const off=S.year%5;
  for(let c=0;c<2;c++){ const ds=[0,1,2].map(x=>div(c*3+x));
    for(const d of ds) for(let i=0;i<5;i++) for(let j=i+1;j<5;j++){ g.push([d[i],d[j]],[d[i],d[j]],[d[j],d[i]],[d[j],d[i]]); }
    for(const [x,y] of [[0,1],[0,2],[1,2]]) for(let i=0;i<5;i++) for(let j=0;j<5;j++){ const A=ds[x][i],B=ds[y][j],k=(j-i+off+5)%5;
      g.push([A,B],[B,A]); if(k<3) g.push([A,B],[B,A]); else g.push(k===3?[A,B]:[B,A]); } }
  for(const a of S.teams.filter(t=>t.conf===0)) for(const b of S.teams.filter(t=>t.conf===1)) g.push([a.id,b.id],[b.id,a.id]);
  const left=shuffle(g.slice()), last=Array(30).fill(-9), prev=Array(30).fill(-9), cnt=Array(30).fill(0), out=[]; let d=0;
  while(left.length&&d<230){ d++; if(d>=ALLSTAR_DAY&&d<ALLSTAR_DAY+6) continue; if(d===CUP_DAY||d===CUP_DAY+1||d===CUP_DAY+3) continue;
    const cap=ri(5,11), used=new Set(); const urg=i=>cnt[i];
    const ord=left.map((x,i)=>[urg(x[0])+urg(x[1])+rnd()*3,i]).sort((a,b)=>a[0]-b[0]); const take=[];
    for(const [,i] of ord){ if(take.length>=cap) break; const [h,a]=left[i]; if(used.has(h)||used.has(a)) continue;
      const ok=t=>last[t]<d-1||(prev[t]<d-2&&chance(.11)); if(!ok(h)||!ok(a)) continue; take.push(i);used.add(h);used.add(a); }
    for(const i of take){ const [h,a]=left[i]; const f=(t)=>last[t]===d-1?1:0; out.push({d,h,a,bh:f(h),ba:f(a)}); prev[h]=last[h];prev[a]=last[a];last[h]=last[a]=d;cnt[h]++;cnt[a]++; }
    for(const i of take.sort((x,y)=>y-x)) left.splice(i,1); }
  S.sched=out; S.lastDay=d;
  // Cup groups: six groups of five, seeded off last year; first meeting counts
  const seeds=[0,1].map(c=>S.teams.filter(t=>t.conf===c).sort((a,b)=>(b.lastPct||.5)-(a.lastPct||.5)));
  S.cup={groups:[],done:false,ko:[],champ:null}; for(const s of seeds){ const G=[[],[],[]]; for(let p=0;p<5;p++) shuffle([0,1,2]).forEach((x,i)=>G[x].push(s[p*3+i].id)); S.cup.groups.push(...G); }
  for(const G of S.cup.groups) for(let i=0;i<5;i++) for(let j=i+1;j<5;j++){ const m=out.find(x=>x.d<CUP_DAY-3&&((x.h===G[i]&&x.a===G[j])||(x.h===G[j]&&x.a===G[i]))); if(m) m.cup=1; }
}
const nextGame=()=>S.sched.find(g=>!g.done&&(g.h===S.user||g.a===S.user));
/* ---------- putting a result in the book ---------- */
function applyResult(g,r,post){
  g.done=1;g.hs=r.hs;g.as=r.as;if(r.ot)g.ot=r.ot; const H=T(g.h),A=T(g.a);
  for(const s of [r.h,r.a]) for(const m of s.men){ if(m.L.min<=0) continue; const p=m.p; const k=post?"pst":"st"; if(!p[k]) p[k]=newLine(); const L=p[k]; for(const q of SK) L[q]+=m.L[q];
    if(!post&&p.st.t!==s.t.id){ p.st.t=s.t.id; }
    p.hi=Math.max(p.hi||0,m.L.pts);
    injuryRoll(m,s.t); }
  if(!post) for(const t of [H,A]) for(const id of t.roster){ const p=P(id); if(p.inj>0) p.mi=(p.mi||0)+1; }
  if(!post){ const hw=r.hs>r.as; (hw?H:A).w++; (hw?A:H).l++; H.pf+=r.hs;H.pa+=r.as;A.pf+=r.as;A.pa+=r.hs; const W=hw?H:A,L=hw?A:H;
    W.strk=W.strk>0?W.strk+1:1;L.strk=L.strk<0?L.strk-1:-1; if(H.conf===A.conf){W.cw++;L.cl++;} if(H.div===A.div){W.dw++;L.dl++;}
    W.l10=(W.l10||[]).concat(1).slice(-10);L.l10=(L.l10||[]).concat(0).slice(-10); (hw?H:A)[hw?"hw":"aw"]++; (hw?A:H)[hw?"al":"hl"]++;
    if(g.cup){ W.cupW=(W.cupW||0)+1; W.cupD=(W.cupD||0)+Math.abs(r.hs-r.as); L.cupD=(L.cupD||0)-Math.abs(r.hs-r.as); } }
  if(g.h===S.user||g.a===S.user){ const gb={id:S.nextGB++,y:S.year,d:S.day,post:post||0,h:g.h,a:g.a,hs:r.hs,as:r.as,q:r.q,ot:r.ot,bh:boxOf(r.h),ba:boxOf(r.a),feed:r.feed?r.feed.slice(-14):undefined}; S.books.unshift(gb); if(S.books.length>90) S.books.length=90; g.gb=gb.id;
    const us=g.h===S.user; S.digest={us:us?r.hs:r.as,them:us?r.as:r.hs,opp:us?g.a:g.h,home:us,gb:gb.id,top:topLine(us?r.h:r.a),d:S.day}; }
  for(const s of [r.h,r.a]) for(const m of s.men) if(m.L.pts>=55||m.L.pts>=45&&s.t.id===S.user) news(`${nameOf(m.p)} drops ${m.L.pts} on ${T(s===r.h?g.a:g.h).name}.`,s.t.id===S.user?"me":"lg",m.p.id);
}
function topLine(s){ const m=s.men.slice().sort((a,b)=>(b.L.pts+b.L.ast*1.4+(b.L.orb+b.L.drb)*1.1)-(a.L.pts+a.L.ast*1.4+(a.L.orb+a.L.drb)*1.1))[0]; return {id:m.id,t:`${m.p.l} ${m.L.pts}/${m.L.orb+m.L.drb}/${m.L.ast}`}; }
function healDay(n){ for(const id in S.players){ const p=S.players[id]; if(p.inj>0){ p.inj-=n||1; if(p.inj<=0){ p.inj=0;p.injD=""; if(p.team===S.user) news(`${nameOf(p)} is cleared to play.`,"me",p.id); } } } }
/* one day of the calendar */
function simDay(live){ // returns true if the user's game was reserved for the bench
  S.day++; healDay(1); let mine=null;
  for(const g of S.sched){ if(g.done) continue; if(g.d>S.day) break; if(live&&(g.h===S.user||g.a===S.user)){ mine=g; continue; } applyResult(g,runGame(g.h,g.a,{b2bH:g.bh,b2bA:g.ba})); }
  if(S.day%7===0) weekTick();
  if(S.day===CUP_DAY) runCup(); if(S.day===ALLSTAR_DAY) allStar(); if(S.day===DEADLINE_DAY) news("The trade deadline has passed. What you have is what you have — plus the buyout market.","lg");
  return mine;
}
const tradesOpen=()=>!(S.lot&&S.lot.y===S.year&&S.lot.show)&&S.phase!=="playoffs"&&S.phase!=="playin"&&!(S.phase==="regular"&&S.day>=DEADLINE_DAY);
const weekNo=()=>Math.floor(S.day/7)+1;
/* ---------- standings ---------- */
function sortT(a){ return a.slice().sort((x,y)=>winPct(y)-winPct(x)||(y.cw/(y.cw+y.cl||1))-(x.cw/(x.cw+x.cl||1))||(y.pf-y.pa)-(x.pf-x.pa)); }
const confT=c=>sortT(S.teams.filter(t=>t.conf===c));
const net=t=>t.w+t.l?(t.pf-t.pa)/(t.w+t.l):0;
function power(){ return S.teams.map(t=>({t,v:net(t)*(t.w+t.l)/(t.w+t.l+12)+strength(t)*(12/(t.w+t.l+12))+sum((t.l10||[]).map(x=>x-.5))*.3})).sort((a,b)=>b.v-a.v); }
function strength(t){ const o=roster(t).filter(p=>!p.tw&&p.inj<40).map(p=>p.ovr).sort((a,b)=>b-a); const w=[.19,.165,.145,.13,.115,.085,.07,.055,.045]; let s=0;w.forEach((x,i)=>s+=x*(o[i]||55)); return (s-78.5)*1.05; }
/* ---------- the Cup ---------- */
function runCup(){
  const q=[[],[]]; for(let c=0;c<2;c++){ const wins=S.cup.groups.slice(c*3,c*3+3).map(G=>G.map(T).sort((a,b)=>(b.cupW||0)-(a.cupW||0)||(b.cupD||0)-(a.cupD||0))); const w=wins.map(x=>x[0]); const wc=wins.map(x=>x[1]).sort((a,b)=>(b.cupW||0)-(a.cupW||0)||(b.cupD||0)-(a.cupD||0))[0]; q[c]=w.sort((a,b)=>(b.cupW||0)-(a.cupW||0)||(b.cupD||0)-(a.cupD||0)).concat(wc); }
  const play=(a,b,r)=>{ const g=runGame(a.id,b.id); const w=g.hs>g.as?a:b; S.cup.ko.push({r,a:a.id,b:b.id,as:g.hs,bs:g.as,w:w.id}); return w; };
  const f=[0,1].map(c=>{ const s=q[c]; return play(play(s[0],s[3],"Quarterfinal"),play(s[1],s[2],"Quarterfinal"),"Semifinal"); }); const w=play(f[0],f[1],"Final"); S.cup.done=true;S.cup.champ=w.id;
  news(`${w.city} win the Cup in Las Vegas, over ${T(w===f[0]?f[1].id:f[0].id).city}.`,"lg");
  const mine=S.cup.ko.some(k=>k.a===S.user||k.b===S.user); if(mine){ S.owner.pat=clamp(S.owner.pat+(w.id===S.user?7:2),0,100); if(w.id===S.user){ me().cash+=6; for(const p of roster(w))p.mor=Math.min(99,p.mor+8); raiseMoment("win","The Cup",`${w.name} win it`,"A banner in December. The room is flying, and the owner noticed."); } }
}
/* ---------- the week ---------- */
function weekTick(){ if(S.day%28===0) monthTick();
  const u=me();
  for(const t of S.teams){ updateMorale(t); if(t.id!==S.user) aiWeek(t); if(chance(.3)) for(const p of roster(t)) if(p.st&&p.st.gp>12) noticeSyn(p,t); }
  for(const t of S.teams) for(const p of roster(t)) p.kn=Math.min(400,(p.kn||0)+7*(p.gl?.4:p.inj>0?.4:1)*clamp(.8+((t.staff.PD?t.staff.PD.dev:50)-60)/120,.6,1.25)); for(const t of S.teams){ phaseTick(t); voiceTick(t); } promTick(); askTick(); if(S.day===84) midReview(); proScouts(u); tellCoach(u); gymTalk(u);
  if(S.prospects.length){ u.pts=Math.min(u.pts+scoutBudget(u),scoutBudget(u)*7); if(u.auto) autoScout(); }
  for(const t of S.teams) for(const p of roster(t)) if(p.gl||t.id!==S.user&&p.age<=23&&p.exp<=2&&!p.inj&&!(t.min&&t.min[p.id])) p.glW=(p.glW||0)+1;
  if(tradesOpen()){ if(chance(S.day>70?.62:.34)) aiApproach(); const tries=S.day>100?6:S.day>85?4:S.day>55?2:1; for(let i=0;i<tries;i++) if(chance(.6)) aiSwap(); }
  if(S.inbox) S.inbox=S.inbox.filter(o=>S.day-o.d<=21&&o.y===S.year);
  if(S.day===126||S.day===133) buyouts();
  demands(); headline();
}
function headline(){ const s=S.teams.filter(t=>Math.abs(t.strk||0)>=8); if(s.length&&chance(.5)){ const t=pick(s); news(t.strk>0?`${t.city} have won ${t.strk} straight.`:`${t.city} have dropped ${-t.strk} in a row.`,"lg"); }
  const lead=leaders("pts",1)[0]; if(lead&&S.day%28===0) news(`${nameOf(lead)} leads the league at ${(lead.st.pts/lead.st.gp).toFixed(1)} a night.`,"lg",lead.id); }
/* a man who has had enough says so */
function demands(){ for(const p of std(me())) if(p.ovr>=79&&p.mor<33&&!p.wants&&yrsLeft(p)>=1&&chance(.12)){ p.wants=1; news(`${nameOf(p)}'s camp has asked for a trade.`,"bad",p.id); raiseMoment("loss","The agent called",nameOf(p),"He wants out. Win, play him more, or find him a new home — but it won't fix itself."); } else if(p.wants&&p.mor>=56){ p.wants=0; news(`${nameOf(p)} has walked back his trade request.`,"me",p.id); } }
/* ---------- numbers ---------- */
const pg=(p,k,s)=>{ s=s||p.st; return s&&s.gp?(k==="reb"?s.orb+s.drb:s[k])/s.gp:0; };
const ts=s=>s.fga+.44*s.fta>0?s.pts/2/(s.fga+.44*s.fta):0;
const inLeague=()=>S.teams.flatMap(t=>roster(t));
function leaders(k,n){ const g=Math.max(1,...S.teams.map(t=>t.w+t.l)); const q=p=>p.st&&p.st.gp>=g*.55; const val={fgp:p=>p.st.fga>=g*6?p.st.fgm/p.st.fga:0,tpp:p=>p.st.tpa>=g*2.5?p.st.tpm/p.st.tpa:0,ftp:p=>p.st.fta>=g*1.8?p.st.ftm/p.st.fta:0,ts:p=>p.st.fga>=g*8?ts(p.st):0,gs:p=>value(p)}[k]||(p=>pg(p,k)); return inLeague().filter(q).sort((a,b)=>val(b)-val(a)).slice(0,n||10); }
/* season value: box production above a rotation man, scaled by minutes and winning */
function value(p,s){ s=s||p.st; if(!s||!s.gp||s.min<60) return 0; const m=s.min; const x=(s.pts*.92+s.ast*1.05+s.stl*2.1+s.blk*1.9+s.orb*1.0+s.drb*.42-s.tov*1.35-(s.fga-s.fgm)*.92-(s.fta-s.ftm)*.42)/m*36; return (x-11.3+clamp(s.pm/m*36,-9,9)*.30)*m/1000; }
/* ---------- honours ---------- */
const roy=p=>pg(p,"pts")+pg(p,"reb")*.8+pg(p,"ast")*1.1+value(p)*2;
function giveAwards(){
  const g=82, all=inLeague().filter(p=>p.st&&p.st.gp>=45), y=S.year, L=[]; const won=(p,t)=>{ p.awards.push({y,t}); L.push({t,id:p.id,n:nameOf(p),tm:T(p.team).abbr,s:`${pg(p,"pts").toFixed(1)}/${pg(p,"reb").toFixed(1)}/${pg(p,"ast").toFixed(1)}`}); if(p.team===S.user) S.gm.honours.push({y,t,n:nameOf(p)}); };
  const elig=all.filter(p=>p.st.gp>=62&&p.st.min/p.st.gp>=20), mv=elig.map(p=>[p,value(p)*(.72+.56*winPct(T(p.team)))]).sort((a,b)=>b[1]-a[1]); if(!mv.length) return;
  won(mv[0][0],"MVP"); const def=p=>{ const m=p.st.min; return ((p.st.stl*2+p.st.blk*2+p.st.drb*.3)/m*36*.6+(Math.max(p.a.per,p.a.rim)+p.a.iq*.3-78)*.20-net(T(p.team))*-.18)*Math.min(1.1,m/2100); }; const dv=elig.slice().sort((a,b)=>def(b)-def(a)); won(dv[0],"Defensive Player of the Year");
  const rk=all.filter(p=>p.exp===0).sort((a,b)=>roy(b)-roy(a)); if(rk[0]) won(rk[0],"Rookie of the Year");
  const six=all.filter(p=>p.st.gs<p.st.gp*.4).sort((a,b)=>value(b)+pg(b,"pts")*.12-value(a)-pg(a,"pts")*.12); if(six[0]) won(six[0],"Sixth Man of the Year");
  const mi=all.filter(p=>p.exp>=2&&p.exp<=8&&p.o0!==undefined).sort((a,b)=>(b.ovr-b.o0)*1.2+pg(b,"pts")-(b.lastPts||pg(b,"pts"))-((a.ovr-a.o0)*1.2+pg(a,"pts")-(a.lastPts||pg(a,"pts")))); if(mi[0]) won(mi[0],"Most Improved Player");
  ["First","Second","Third"].forEach((n,i)=>mv.slice(i*5,i*5+5).forEach(([p])=>{ p.awards.push({y,t:`All-NBA ${n} Team`}); L.push({t:`All-NBA ${n}`,id:p.id,n:nameOf(p),tm:T(p.team).abbr}); if(p.team===S.user) S.gm.honours.push({y,t:`All-NBA ${n}`,n:nameOf(p)}); }));
  dv.slice(0,5).forEach(p=>{ p.awards.push({y,t:"All-Defensive Team"}); L.push({t:"All-Defensive",id:p.id,n:nameOf(p),tm:T(p.team).abbr}); });
  rk.slice(0,5).forEach(p=>p.awards.push({y,t:"All-Rookie Team"}));
  S.awards.unshift({y,list:L}); news(`${nameOf(mv[0][0])} is your Most Valuable Player.`,"lg",mv[0][0].id); if(mv[0][0].team===S.user) raiseMoment("win","Most Valuable Player",nameOf(mv[0][0]),"The best player in the world works in your building.");
  recordSeason();
}
function allStar(){ S.allstar=[0,1].map(c=>{ const a=inLeague().filter(p=>T(p.team).conf===c&&p.st&&p.st.gp>=25).sort((x,y)=>value(y)+pg(y,"pts")*.10-value(x)-pg(x,"pts")*.10).slice(0,12); a.forEach(p=>p.awards.push({y:S.year,t:"All-Star"})); return a.map(p=>p.id); });
  const m=S.allstar.flat().map(P).filter(p=>p.team===S.user); if(m.length) news(`${m.map(nameOf).join(" and ")} ${m.length>1?"are All-Stars":"is an All-Star"}.`,"me",m[0].id); else news("The All-Star rosters are out. Nobody from here made it.","me"); }
/* ---------- records and the hall ---------- */
const RECS=[["pts","Points"],["reb","Rebounds"],["ast","Assists"],["stl","Steals"],["blk","Blocks"],["tpm","Threes made"]];
// single-season per-game marks that already stand in the real book
const REALREC={pts:["Wilt Chamberlain",50.4,1962],reb:["Wilt Chamberlain",27.2,1961],ast:["John Stockton",14.5,1990],stl:["Alvin Robertson",3.67,1986],blk:["Mark Eaton",5.56,1985],tpm:["Stephen Curry",5.3,2021]};
function recordSeason(){ for(const [k,n] of RECS){ const b=leaders(k,1)[0]; if(!b||b.st.gp<58) continue; const v=pg(b,k), c=S.recs[k]; if(!c||v>c.v){ S.recs[k]={v,n:nameOf(b),id:b.id,y:S.year,tm:T(b.team).abbr}; } if(v>REALREC[k][1]&&!S.broke[k]){ S.broke[k]=1; news(`${nameOf(b)} breaks ${REALREC[k][0]}'s record: ${v.toFixed(1)} ${n.toLowerCase()} a game.`,"lg",b.id); if(b.team===S.user) raiseMoment("win","History",nameOf(b),`${v.toFixed(1)} ${n.toLowerCase()} a game. Nobody has ever done that.`); } } }
function careerOf(p){ const o=newLine(); for(const L of p.log) SK.forEach((k,i)=>o[k]+=L.s[i]||0); for(const h of (p.real||[])) if(h[0]<2027){ o.gp+=h[2];o.pts+=h[2]*h[4];o.drb+=h[2]*h[5];o.ast+=h[2]*h[6]; } return o; }
function hallCheck(p){ const a=k=>p.awards.filter(x=>k.test(x.t)).length; const sc=a(/^MVP/)*24+a(/Finals MVP/)*14+a(/All-NBA First/)*9+a(/All-NBA Second/)*6+a(/All-NBA Third/)*4+a(/Defensive Player/)*8+a(/All-Star/)*3.2+a(/Champion/)*2.5+(p.exp>=12&&(p.peak||0)>=88?22:0); if(sc>=34){ S.hall.unshift({n:nameOf(p),id:p.id,y:S.year,sc:Math.round(sc),pos:p.pos,peak:p.peak,us:!!p.us}); news(`${nameOf(p)} is headed to the Hall of Fame.`,"lg",p.id); } }
/* ---------- the postseason ---------- */
const HCA=[1,1,0,0,1,0,1];
function startPlayin(){
  giveAwards(); S.phase="playoffs"; S.po={round:0,series:[],playin:[],seeds:[[],[]]};
  for(let c=0;c<2;c++){ const s=confT(c).slice(0,10); s.forEach((t,i)=>t.seed=i+1); const G=(h,a,n)=>{ const r=runGame(h.id,a.id), g={h:h.id,a:a.id}; applyResult(g,r,1); const w=r.hs>r.as?h:a; S.po.playin.push({c,n,h:h.id,a:a.id,hs:r.hs,as:r.as,w:w.id}); return [w,w===h?a:h]; };
    const [w7,l7]=G(s[6],s[7],"7 v 8"), [w9,l9]=G(s[8],s[9],"9 v 10"), [w8,l8]=G(l7,w9,"for the 8 seed"); w7.seed=7;w8.seed=8; w7.made=w8.made=1; l7.p78=1; s[8].pi=1;s[9].pi=1; s.slice(0,6).forEach(t=>t.made=1);
    S.po.seeds[c]=s.slice(0,6).concat(w7,w8).map(t=>t.id); s.slice(6).forEach(t=>t.inPI=1); }
  setRound(1);
}
const RNAME=["","First round","Conference semifinals","Conference finals","The Finals"];
function setRound(r){ const po=S.po; po.round=r; const mk=(a,b,c)=>{ const [h,l]=better(a,b); po.series.push({r,c,h:h.id,l:l.id,w:[0,0],g:[],done:0}); }; const better=(a,b)=>r===4?(winPct(a)>=winPct(b)?[a,b]:[b,a]):(a.seed<b.seed?[a,b]:[b,a]);
  if(r===1) for(let c=0;c<2;c++){ const s=po.seeds[c].map(T); for(const [i,j] of [[0,7],[3,4],[2,5],[1,6]]) mk(s[i],s[j],c); }
  else { const pv=po.series.filter(s=>s.r===r-1); if(r<4) for(let c=0;c<2;c++){ const w=pv.filter(s=>s.c===c).map(s=>T(s.win)); for(let i=0;i<w.length;i+=2) mk(w[i],w[i+1],c); } else mk(T(pv[0].win),T(pv[1].win),2); } }
const mySeries=()=>S.po&&S.po.series.find(s=>s.r===S.po.round&&!s.done&&(s.h===S.user||s.l===S.user));
function seriesGame(s,res){ const n=s.g.length, hh=HCA[n]; const h=hh?s.h:s.l,a=hh?s.l:s.h; const r=res||runGame(h,a,{}); const g={h,a}; applyResult(g,r,1); const w=r.hs>r.as?h:a; s.w[w===s.h?0:1]++; s.g.push({h,a,hs:r.hs,as:r.as,gb:g.gb,ot:r.ot});
  if(Math.max(...s.w)===4){ s.done=1; s.win=s.w[0]===4?s.h:s.l; s.lose=s.w[0]===4?s.l:s.h; T(s.lose).out=s.r; const W=T(s.win),L=T(s.lose); if(s.h===S.user||s.l===S.user){ news(s.win===S.user?`Through. We take ${L.name} in ${s.g.length}.`:`It ends here. ${W.city} beat us in ${s.g.length}.`,s.win===S.user?"win":"bad"); } else news(`${W.city} beat ${L.city} in ${s.g.length}.`,"lg"); } }
/* one playoff night: every live series plays a game */
function playoffNight(live){ S.day+=2; healDay(2); let mine=null; const open=S.po.series.filter(s=>s.r===S.po.round&&!s.done); for(const s of open){ if(live&&(s.h===S.user||s.l===S.user)){ mine=s; continue; } seriesGame(s); } if(!mine) closeRound(); return mine; }
function closeRound(){ const po=S.po; if(po.series.some(s=>s.r===po.round&&!s.done)) return; if(po.round<4) setRound(po.round+1); else crown(); }
function crown(){ const f=S.po.series.find(s=>s.r===4), t=T(f.win); S.champ=t.id; t.titles=(t.titles||0)+1; T(f.lose).out=4; for(const p of roster(t)) p.awards.push({y:S.year,t:"Champion"});
  const m=roster(t).filter(p=>p.pst).sort((a,b)=>value(b,b.pst)-value(a,a.pst))[0]; if(m){ m.awards.push({y:S.year,t:"Finals MVP"}); if(S.awards[0]) S.awards[0].list.push({t:"Finals MVP",id:m.id,n:nameOf(m),tm:t.abbr}); }
  S.champs.unshift({y:S.year,t:t.id,over:f.lose,g:f.g.length,mvp:m?nameOf(m):"",rec:rec(t)}); news(`${t.city} are champions.${m?` ${nameOf(m)} is Finals MVP.`:""}`,"lg",m&&m.id);
  if(t.id===S.user) raiseMoment("win",`${S.year} champions`,`${t.city} ${t.name}`,"Sixteen wins. Nobody can take it back."); endSeason(); }
/* ---------- the end of it ---------- */
function endSeason(){
  S.phase="review"; for(const t of S.teams){ for(const p of roster(t)) if(p.us===undefined&&t.id===S.user) p.us=1; books(t); t.hist.unshift({y:S.year,w:t.w,l:t.l,made:t.made||0,seed:t.seed||0,out:t.out||0,ch:S.champ===t.id?1:0}); if(t.hist.length>25)t.hist.length=25; }
  ownerReview(); buildRecap(); coachCarousel(); S.order=[]; S.pre=null; setLottery(); tapeWasThere(); combine(); makeOffers();
  me().pts+=scoutBudget(me())*5;
}
/* 3-2-1: thirty-seven balls among sixteen clubs. The three worst records get two each
   and can't fall past twelfth. Nobody picks first two years running. */
/* the league can strip a club of a first; then it has no slot, no ball and nothing to sell */
const stripped=t=>t.picks.some(k=>k.void&&k.r===1&&k.y===S.year&&k.o===t.id);
function lotteryPool(){ const non=sortT(S.teams.filter(t=>!t.made&&!t.inPI)).reverse(), L=[]; non.forEach((t,i)=>L.push({t:t.id,b:i<3?2:3,rel:i<3})); S.teams.filter(t=>t.inPI&&t.pi).forEach(t=>L.push({t:t.id,b:2})); S.teams.filter(t=>t.p78).forEach(t=>{ L.push({t:t.id,b:1}); }); return L.slice(0,16).filter(x=>!stripped(T(x.t))); }
function drawBalls(lot,no1){ const N=lot.length, order=[]; let pool=lot.slice();
  for(let pk=1;pk<=N;pk++){ const must=pool.filter(x=>x.rel); let x; if(must.length&&12-pk+1<=must.length&&pk<=12) x=pick(must); else { let c=pool; if(pk===1&&no1!=null) c=c.filter(q=>q.t!==no1); if(!c.length) c=pool; x=wpick(c.map(q=>[q,q.b])); } order.push(x.t); pool=pool.filter(q=>q!==x); } return order; }
/* everybody's chances, by drawing it a couple of thousand times */
function setLottery(){ const lot=lotteryPool(), n=2000, c={}; lot.forEach((x,i)=>c[x.t]={t:x.t,b:x.b,bad:i+1,one:0,four:0}); for(let i=0;i<n;i++) drawBalls(lot,S.lastFirst).forEach((t,j)=>{ if(!j)c[t].one++; if(j<4)c[t].four++; }); S.lotP={y:S.year,lot,odds:lot.map(x=>({...c[x.t],one:c[x.t].one/n,four:c[x.t].four/n}))}; }
const lotteryDone=()=>!!(S.lot&&S.lot.y===S.year&&!S.lot.show);
/* the draw. Nothing is known, and no pick changes price, until the last envelope is open */
function drawLottery(){ if(S.lot&&S.lot.y===S.year) return; if(!S.lotP||S.lotP.y!==S.year) setLottery(); const lot=S.lotP.lot; S.lot={y:S.year,balls:lot.map(x=>[x.t,x.b]),order:drawBalls(lot,S.lastFirst),show:lot.length}; }
function finishLottery(){ if(lotteryDone()) return; drawLottery(); const order=S.lot.order; S.lot.show=0;
  const rest=sortT(S.teams.filter(t=>!order.includes(t.id))).reverse().map(t=>t.id), r1=order.concat(rest); S.lot.order=r1; S.lastFirst=r1[0]; buildOrder(r1,order.slice().reverse().concat(rest));
  news(`${T(r1[0]).city} win the lottery.`,"lg"); if(order.includes(S.user)){ const p=order.indexOf(S.user)+1; news(`The ping-pong balls put our own slot ${ordinal(p)}.`,"me"); } preDraft(); }
/* pick obligations settle once the order is known */
function buildOrder(r1,r2nd){
  const y=S.year, own={}; for(const t of S.teams) for(const pk of t.picks) if(pk.y===y&&!pk.void) own[pk.r+"-"+pk.o]={h:t.id,pk};
  const slot=i=>r1.indexOf(i)+1; for(const k in own){ const {pk}=own[k]; if(pk.r===1&&pk.prot&&slot(pk.o)<=pk.prot){ const H=own[k].h0=own[k].h, B0=pk.back!==undefined?pk.back:pk.o; own[k].h=B0; if(pk.gm&&H!==B0){ const nx=T(B0).picks.find(q=>q.y===y+1&&q.r===1&&q.o===pk.o&&!q.void&&!q.prot&&!swapLock(q)), sc=T(B0).picks.filter(q=>q.r===2&&q.y>y&&!q.void).sort((a,b)=>a.y-b.y)[0], ow=!pk.rolled&&nx||sc; if(ow){ T(B0).picks.splice(T(B0).picks.indexOf(ow),1); T(H).picks.push(ow); if(ow===nx&&!pk.rolled){ ow.prot=pk.prot;ow.back=B0;ow.gm=1;ow.rolled=1; } if(H===S.user||B0===S.user) news(`Instead, ${T(H).city} get ${T(B0).city}'s ${pickName2(ow)}.`,"me"); } } news(`${T(pk.o).city}'s first lands ${ordinal(slot(pk.o))}, inside its top-${pk.prot} protection. ${T(own[k].h).city} keep it.`,own[k].h===S.user||pk.o===S.user?"me":"lg"); } }
  for(const s of S.swaps.filter(s=>s.y===y)){ const A=own["1-"+s.a],B=own["1-"+s.b]; if(!A||!B||A.h!==s.a||B.h!==s.b) continue; if(slot(s.b)<slot(s.a)&&!(s.p&&slot(s.b)<=s.p)){ A.h=s.b;B.h=s.a; news(`${T(s.a).city} swap firsts with ${T(s.b).city} and move up to ${ordinal(slot(s.b))}.`,s.a===S.user||s.b===S.user?"me":"lg"); } }
  for(const k in own){ const w=own[k], F=S.teams.find(t=>t.picks.includes(w.pk)); if(F&&F.id!==w.h){ F.picks.splice(F.picks.indexOf(w.pk),1); T(w.h).picks.push(w.pk); } if(!w.pk.void){ delete w.pk.prot;delete w.pk.back;delete w.pk.gm;delete w.pk.rolled; } } S.swaps=S.swaps.filter(s=>s.y>y);
  S.order=[]; let ov=0; [r1,r2nd].forEach((r,i)=>r.forEach(o=>{ const w=own[(i+1)+"-"+o]; if(!w) return; ov++; S.order.push({r:i+1,ov,o,t:w.h,pid:null}); })); S.pick=0;
}
/* ---------- getting older ---------- */
/* Fitted to every NBA season since 1996-97 on the same rating scale: real men gain
   about three points a year at 19 and 20, level off by 24, and slide from 28 on. */
const AGE=[[19,2.2],[20,2.0],[21,1.5],[22,1.0],[23,.6],[24,.4],[25,.2],[26,0],[27,-.15],[28,-.4],[29,-.7],[30,-1.2],[31,-1.35],[32,-1.7],[33,-1.9],[34,-2.1],[35,-2.4],[36,-2.6],[38,-3.1],[40,-4],[44,-6.5]];
/* how the record says skills move: young men learn to finish, pass, get to the line and
   keep the ball. Shot-blocking and offensive rebounding arrive with the man. Trips to
   the line go first; the jumper lasts. */
const OLD={drw:1.8,ath:1.7,spd:1.6,per:1.15,stl:1.15,fin:.95,rim:.9,hnd:.9,pas:.8,orb:.9,drb:.75,str:.5,mid:.6,thr:.35,ftr:.2,iq:.1}, YOUNG={fin:1.4,drw:1.3,pas:1.3,hnd:1.3,iq:1.6,ftr:.9,mid:1,thr:.85,per:1.1,str:1,drb:.8,stl:.35,rim:.45,orb:.2,ath:.2,spd:.15};
/* share of a season he lost: hurt counts in full, sitting healthy counts half, the G League counts as playing */
function missed(p){ const gp=((p.st&&p.st.gp)||0)+((p.pst&&p.pst.gp)||0)*.5, gl=(p.glW||0)*3.4, hurt=Math.min(82,p.mi||0); return clamp((hurt+Math.max(0,82-hurt-gp-gl)*.5)/82,0,1); }
/* ---------- the year between summers ----------
   About a third of a year's growth, or decline, arrives a little at a time while the games are on.
   What came early is taken off the summer, so a year adds up to the same as it always did. */
const MOYR=6, MOSH=.35, MOSD=.55;
function yearAhead(p,t){ // what the next summer would be expected to bring, luck aside
  const a=p.age+1, b=lerpT(a,AGE.map(x=>x[0]),AGE.map(x=>x[1])); let d=b; if(a<=26) d=b*.35+(p.pot-p.ovr)*lerpT(a,[19,22,25,26],[.24,.27,.23,.17])*[.75,.92,1.05,1.2,1.4][p.dev]; else if(d<0) d*=clamp(1-p.ager*.28,.4,1.7);
  if(a<=25&&t) d+=(((t.staff.PD?t.staff.PD.dev:45)*.6+(t.staff.HC?t.staff.HC.dev:45)*.4)-68)*.030+.28*(effLvl(t,"train")-2); if(hasTrait(p,"gymrat")) d+=.6; if(a>=24&&p.ovr>=79) d-=lerpT(p.ovr,[79,85,90],[.3,1,1.15]); return clamp(d,-5,6); }
function nudge(p,s){ // one point, in a few places you can see
  const W=p.age>=29&&s<0?OLD:YOUNG, from=rawOVR(p.pos,p.a), o=p.ovr, got={}, mn=avg(SKILLS.map(k=>p.a[k])); for(let i=0;i<24&&(rawOVR(p.pos,p.a)-from)*s<.95;i++){ const c=SKILLS.filter(k=>s>0?p.a[k]<97:p.a[k]>30); if(!c.length) break; const k=chance(.55)&&Object.keys(got).length?wpick(Object.entries(got)):wpick(c.map(k=>[k,(W[k]===undefined?1:W[k])*(OVRW[p.pos].w[k]||.02)*(s>0?clamp(1+(p.a[k]-mn)*LEAN,.35,1.8):1)])); p.a[k]=c99(p.a[k]+s); got[k]=(got[k]||0)+1; }
  p.ovr=computeOVR(p.pos,p.a); if(p.pot<p.ovr) p.pot=p.ovr; if(p.pub<p.ovr) p.pub=p.ovr; p._pk=null; return {o,k:Object.keys(got).sort((a,b)=>got[b]-got[a])}; }
function monthTick(){ const up=[],dn=[]; // the scale is held through the season the way camp holds it each fall
  const [bm]=bandMeans(), hx=[68,79,87,95], hy=S.anch?bm.map((x,i)=>clamp((S.anch[i]-x)*.4,-.6,.6)).reverse():[0,0,0,0]; for(const t of S.teams) for(const p of roster(t)){ if(p.inj>10) continue; const g=t.w+t.l||1, mpg=p.gl?22:((p.st&&p.st.min)||0)/g, e=yearAhead(p,t)*MOSH/MOYR; p.ie=(p.ie||0)+e;
    p.mo=(p.mo||0)+e+gauss(0,MOSD)+(p.age<=24?clamp((mpg-16)/16,-1,.8)*.09:0)+lerpT(p.ovr,hx,hy); if(Math.abs(p.mo)<1) continue; const s=Math.sign(p.mo); p.mo-=s; const r=nudge(p,s); if(t.id===S.user&&p.ovr!==r.o) (s>0?up:dn).push(`${p.l} ${r.o} to ${p.ovr} (${r.k.slice(0,2).map(k=>ATTRNAME[k].toLowerCase()).join(", ")})`); }
  if(up.length) news(`Coming along this month: ${up.join("; ")}.`,"win"); if(dn.length) news(`Slipping this month: ${dn.join("; ")}.`,"bad"); }
function progress(p,t){
  const b=lerpT(p.age,AGE.map(x=>x[0]),AGE.map(x=>x[1])); let d=b;
  if(p.age<=26){ const room=p.pot-p.ovr; d=b*.35+room*lerpT(p.age,[19,22,25,26],[.24,.27,.23,.17])*[.75,.92,1.05,1.2,1.4][p.dev]; } else if(d<0) d*=clamp(1-p.ager*.28,.4,1.7);
  // Games are the lesson. From the record: a season mostly lost costs a young man about five
  // points against his healthy peers, and veterans about three. Minutes per game add nothing on
  // top once you know how good he already is, and neither does career mileage once you know his age.
  const rook=!(p.st&&p.st.gp)&&(p.exp||0)<=0&&p.dr&&p.dr.y===S.year-1; const ms=rook?.2:missed(p); const lost=(p.age<=24?3:2.2)*(ms-.2)+(p.age<=24?4.5:p.age<=29?5:2)*Math.max(0,ms-.5); d-=lost>0?lost*(liveDev(p,"heal")?.4:liveDev(p,"slow")?1.4:1):lost; let coach=0;
  if(p.age<=25&&t){ coach=(((t.staff.PD?t.staff.PD.dev:45)*.6+(t.staff.HC?t.staff.HC.dev:45)*.4)-68)*.030+.28*(effLvl(t,"train")-2); d+=coach; const r=roster(t); if(r.some(q=>q!==p&&hasTrait(q,"mentor")&&Math.abs(q.pos-p.pos)<=1)) d+=.35; if(r.some(q=>q!==p&&hasTrait(q,"coldshoulder")&&Math.abs(q.pos-p.pos)<=1)) d-=.4; }
  if(hasTrait(p,"gymrat")) d+=.6; if(hasTrait(p,"coasts")) d-=.4; d+=(p.wrk-66)*.012+gauss(0,p.age<=24?2.12:1.75); if(p.st&&p.st.min>1000) d+=clamp((value(p)/(p.st.min/1000)-(p.ovr-76)*.38)*.10,-.6,.8);
  // the top is hard to hold: since 1998 stars have slipped sooner and faster than everybody else
  if(p.age>=24&&p.ovr>=79) d-=lerpT(p.ovr,[79,85,90],[.3,1,1.15])*(p.age>=29?1.15:1);
  d=clamp(devPre(p,d,ms,coach)-(p.ie||0)+(p.mo||0),-9,10); if(rook) d=clamp(d<0?-d*.35:d*.8,0,6); /* he hasn't played yet: a first summer is work, not a verdict */ p.ie=0;p.mo=0; p.o0=p.ovr; const bf={ovr:p.ovr,thr:p.a.thr,iq:p.a.iq}; const a0=p.uz===undefined?Object.assign({},p.a):null; bf.a=a0; p.lastPts=pg(p,"pts"); shiftOVR(p,d,d<0&&p.age>=29?OLD:YOUNG); if(hasTrait(p,"film")) p.a.iq=c99(p.a.iq+2); devPost(p,bf,ms,d,t);
  p.a.sta=c99(p.a.sta+(p.age<=23?2:p.age>=32?-2:0)+gauss(0,1)); p.a.dur=c99(p.a.dur+(p.age>=31?-.6:0)+clamp((.16-(p.mi||0)/82)*15,-9,2.2)+gauss(0,1.5)); // men who miss games miss more games
  p.peak=Math.max(p.peak||0,p.ovr);
  // the ceiling moves too: buildings, minutes and men change it
  let c=gauss(-.9,2.5)+(d>=4?1.6:d<=-1.5&&p.age<=24?-1.8:0)+(t?((t.staff.PD?t.staff.PD.dev:50)-66)/22+(effLvl(t,"train")-2)*.25:-.8)+(p.mor-66)/45+(ms<.25?.4:ms>.5?-1.2:-.2); if(p.age>=27) c=-1; p.pot=c99(clamp(p.pot+c,p.ovr,p.age>=28?p.ovr+1:99)); p.pub=clamp(pub(p)+(p.pot-pub(p))*.28+(d-b)*.35+gauss(0,1.1),p.ovr,99); { const u=useOf(p),z=p.uz===undefined?useOf({ovr:p.o0,a:bf.a||p.a}):p.uz; p.ten.u=clamp(p.ten.u+(u-z)+(u-p.ten.u)*.04,9,37); p.uz=u; }
}
function retire(p){ if(p.age<33) return p.team<0&&p.age>=29&&p.ovr<62&&chance(.35); const x=(p.age-34)*.09+(70-p.ovr)*.035+(p.team<0?.35:0); return chance(clamp(x,.01,.97)); }
/* July 1: contracts tick over, men age a year */
function rollYear(){
  for(const id in S.players){ const p=S.players[id]; if(p.pro===false||p.ret) continue;
    if(p.st&&p.st.gp){ p.log.unshift({y:S.year,t:p.team>=0?T(p.team).abbr:p.st.t!==undefined?T(p.st.t).abbr:"FA",o:p.ovr,s:SK.map(k=>Math.round(p.st[k]||0))}); if(p.log.length>22)p.log.length=22; }
    p.lastSt=p.st&&p.st.gp?p.st:null; }
  S.year++; S.cap=r2(S.cap*capGrowth());
  for(const t of S.teams){ t.dead.shift(); t.mle=0; t.taxYears=t.paidTax?(t.taxYears||0)+1:Math.max(0,(t.taxYears||0)-1); t.lastPct=winPct(t); }
  for(const id in S.players){ const p=S.players[id]; if(p.ret||p.pro===false) continue; p.exp+=p.team>=0||p.st&&p.st.gp?1:0; p.age++; p.tenure=(p.tenure||0)+1; p.renounced=0;p.signed=0;p.noBack=undefined;p.wants=p.wants&&yrsLeft(p)>1?1:0;
    if(p.team>=0&&p.c){ p.lastSal=sal(p); p.c.s.shift(); if(!p.c.s.length){ const rk=p.c.k==="rk"; p.bird=p.team; p.birdY=(p.birdY||0)+1; p.rfa=(rk||p.exp<=3)?1:0; p.lastTeam=p.team; const t=T(p.team); t.roster=t.roster.filter(x=>x!==p.id); p.team=-1; p.c=null; p.tenure=0; S.fa.push(p.id); } else p.birdY=(p.birdY||0)+1; }
    else if(p.team>=0&&p.tw){ p.lastSal=minSalary(p); p.bird=p.team;p.birdY=1;p.rfa=1;p.lastTeam=p.team; const t=T(p.team); t.roster=t.roster.filter(x=>x!==p.id);p.team=-1;p.tw=0;S.fa.push(p.id); } }
}
/* The scale everything is judged against. Talent is relative: if the whole league
   drifts, the ruler moves back, so an 85 means the same thing in year twenty. */
const BANDS=[[0,12],[12,50],[50,150],[150,430]];
function bandMeans(){ const o=Object.values(S.players).filter(p=>!p.ret&&p.pro!==false&&(p.team>=0||p.ovr>=66)).sort((a,b)=>b.ovr-a.ovr); return [BANDS.map(([a,b])=>avg(o.slice(a,b).map(p=>p.ovr))),o]; }
function anchor(){ const [m,o]=bandMeans(); if(!S.anch){ return; } const mid=[95,87,79,68], off=m.map((x,i)=>clamp((S.anch[i]-x)*.75,-3.5,3.5)); for(const p of o){ const d=lerpT(p.ovr,mid.slice().reverse(),off.slice().reverse()); if(d<0&&(p.exp||0)<=0) continue; if(Math.abs(d)>=.4){ shiftOVR(p,d); p.pot=c99(Math.max(p.ovr,p.pot+d*.8)); } } }
/* training camp: everyone finds out what the summer did */
const lineOf=a=>{const o={};SK.forEach((k,i)=>o[k]=a[i]||0);return o;};
function campProgress(){
  const up=[],dn=[]; for(const id in S.players){ const p=S.players[id]; if(p.ret||p.pro===false) continue; const t=p.team>=0?T(p.team):null; progress(p,t); p.gl=0;p.glW=0;p.mi=0; p.inj=Math.max(0,p.inj-150); if(!p.inj)p.injD=""; p.st=null;p.pst=null;p.hi=0; }
  anchor();
  for(const id of me().roster){ const p=P(id); if(p.o0===undefined) continue; const d=p.ovr-p.o0; if(d>=3)up.push([p.id,p.o0,p.ovr]); if(d<=-3)dn.push([p.id,p.o0,p.ovr]); }
  S.camp={y:S.year,up:up.sort((a,b)=>b[2]-b[1]-a[2]+a[1]),dn:dn.sort((a,b)=>a[2]-a[1]-b[2]+b[1])};
  for(const id in S.players){ const p=S.players[id]; if(p.ret||p.pro===false) continue; if(retire(p)&&!(p.team===S.user&&p.ovr>=80)){ p.ret=S.year; if(p.team>=0){ const t=T(p.team); t.roster=t.roster.filter(x=>x!==p.id); if(p.ovr>=74||p.team===S.user||p.awards.length>4) news(`${nameOf(p)} is calling it a career.`,p.team===S.user?"me":"lg",p.id); p.lastTeam=p.team; } p.team=-1;p.c=null; S.fa=S.fa.filter(x=>x!==p.id); hallCheck(p); } }
  // keep the book small: nobody needs the file on a man who never stuck
  for(const id in S.players){ const p=S.players[id]; if(p.ret&&(p.awards.length===0&&!p.us&&S.year-p.ret>1||p.awards.length<3&&S.year-p.ret>4)||p.team<0&&!p.ret&&p.pro!==false&&!p.us&&p.ovr<64&&p.age>=24||p.team<0&&!p.ret&&p.pro!==false&&!S.fa.includes(p.id)) delete S.players[id]; }
  S.fa=S.fa.filter(id=>S.players[id]);
}
