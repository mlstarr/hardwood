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
  const o=S.owner,t=me(); if(o.fired) return; let d=clamp(Math.round(MAND[o.m].f(t)),-34,40); if(o.grace>0){ d=Math.round(d*.5)+5;o.grace--; } if(t.short){ d-=8;t.short=0; } const ow=OWN[t.id], tb=luxuryTax(t); if(d<0) d=Math.round(d*(1.4-ow[3]/125)); if(tb>0&&S.champ!==t.id){ const x=Math.round(clamp((55-ow[2])/6,-3,9)*Math.min(1,tb/25)); if(x>0&&o.m!=="frugal"){ d-=x; news(`${ow[0]} didn't enjoy the ${fmtM(tb)} tax bill.`,"bad"); } }
  o.pat=clamp(o.pat+d,0,100); o.hist.unshift({y:S.year,w:t.w,l:t.l,d,pat:o.pat,m:o.m}); if(o.hist.length>15)o.hist.length=15; S.gm.yrs++;S.gm.w+=t.w;S.gm.l+=t.l;if(t.made)S.gm.po++;if(S.champ===t.id)S.gm.rings++;
  news(`Ownership is ${patWord(o.pat)} after ${rec(t)}. ${d>=0?"+":""}${d} on your standing.`,d>=0?"win":"bad");
  if(o.pat<=0){ o.fired=1; S.gm.fired.push({t:t.id,y:S.year}); raiseMoment("loss","Relieved of your duties",`${t.city} ${t.name}`,`${S.year} was one season too many. Clear your desk — somebody will call.`); }
  else if(chance(.3)||S.champ===t.id){ const s=strength(t),n=S.champ===t.id||s>4?"winnow":s>-.5?(luxuryTax(t)>40?"frugal":"playoffs"):o.pat<40?"playoffs":"build"; if(n!==o.m){ o.m=n; news(`New brief from upstairs: ${MAND[n].n.toLowerCase()}.`,"me"); } }
}
function makeOffers(){ S.jobs=[]; if(S.owner.fired||S.gm.yrs>=2&&winPct(me())>=.6&&chance(.35)){ const c=S.teams.filter(t=>t.id!==S.user&&winPct(t)<(S.owner.fired?.5:.45)); shuffle(c); S.jobs=c.slice(0,S.owner.fired?4:2).map(t=>t.id); } }
function takeJob(id){ const old=me(); old.manual=0; S.user=id; S.owner={m:TEAMS[id][8],pat:62,grace:2+(OWN[id][3]>=80?1:0),hist:[],fired:0}; S.jobs=[]; const t=me(); t.pts=t.pts||scoutBudget(t)*3; S.inbox=[];S.offers={};S.match=[]; S.scoutId=t.scouts[0]&&t.scouts[0].id; for(const pid of S.prospects) S.scout[pid]=blankFile(); news(`You take over the ${t.city} ${t.name}.`,"me"); if(S.owner.m==="build"&&strength(t)>1) S.owner.m="playoffs"; }
/* ---------- coaches ---------- */
function stockMarket(){ S.market=(S.market||[]).slice(0,4); for(const r of ["HC","HC","HC","OC","OC","DC","DC","PD","PD","PD","SD","SD"]) S.market.push(Object.assign(makeCoach(r,gauss(67,9)),{fog:ri(3,9)})); { const L=S.market.filter(c=>c.role==="PD").slice(-3), k=shuffle(Object.keys(PDS)); L.forEach((c,i)=>c.sp=k[i]); } S.scoutM=[0,1,2,3,4].map(makeScout); }
function coachCarousel(){
  for(const t of S.teams){ const wp=winPct(t),hc=t.staff.HC; if(!hc) continue; const exp=clamp(.5+(t.s0||0)*.032,.25,.75), over=wp-exp; for(const k of ["off","def","dev","room"]) hc[k]=c99(hc[k]+over*6-(hc[k]-72)*.07+gauss(0,1.4)); hc.yrs--;
    if(t.id===S.user) continue; if((over<-.10&&chance(.45))||(over<-.05&&hc.yrs<=0&&chance(.5))){ news(`${t.city} fire ${hc.name} after ${rec(t)}.`,"lg"); if(hc.off+hc.def>=145){ hc.yrs=3;hc.fog=2; (S.market=S.market||[]).unshift(hc); } const inn=S.market&&S.market.findIndex(c=>c.role==="HC"&&c!==hc); let n; if(inn>=0&&chance(.6)) n=S.market.splice(inn,1)[0]; else n=makeCoach("HC",gauss(70,7)); n.yrs=4; t.staff.HC=n;t.os=n.os;t.ds=n.ds; news(`${t.city} hire ${n.name}.`,"lg"); }
    else if(hc.yrs<=0) hc.yrs=ri(2,4); for(const r of ["OC","DC","PD","SD"]) if(chance(.12)) t.staff[r]=makeCoach(r); }
  stockMarket();
}
/* ---------- signing, waiving, keeping the roster legal ---------- */
function join(p,t,c,tw){ S.fa=S.fa.filter(x=>x!==p.id); p.pro=undefined; if(p.team>=0) T(p.team).roster=T(p.team).roster.filter(x=>x!==p.id); const same=p.bird===t.id; p.team=t.id;p.tw=tw?1:0;p.c=c;p.tenure=same?p.tenure||0:0;p.birdY=same?p.birdY||0:0;p.bird=t.id;p.signed=S.day;p.rfa=0;p.wants=0;p.mor=clamp(Math.max(p.mor,60)+4,20,95); if(!t.roster.includes(p.id))t.roster.push(p.id); if(t.id===S.user)p.us=1; if(!p.st)p.st=S.phase==="regular"?newLine():null; }
function waive(p,quiet){ const t=T(p.team); if(p.c&&!p.tw){ const s=p.c.s; for(let i=0;i<s.length;i++) t.dead[i]=r2((t.dead[i]||0)+s[i]*(S.phase==="camp"&&p.c.k==="x"?0:1)); } t.roster=t.roster.filter(x=>x!==p.id); p.lastTeam=t.id; p.lastSal=sal(p); p.team=-1;p.c=null;p.tw=0;p.bird=-1;p.birdY=0;p.gl=0; if(!S.fa.includes(p.id))S.fa.push(p.id); if(!quiet&&t.id===S.user) news(`Waived ${nameOf(p)}.`,"me",p.id); }
function buyouts(){ for(const t of S.teams){ if(t.id===S.user||t.mode!=="rebuild") continue; const p=std(t).find(p=>p.age>=31&&yrsLeft(p)===1&&p.ovr>=69&&p.ovr<=80); if(p&&chance(.35)){ waive(p,1); p.buy=1; news(`${t.city} buy out ${nameOf(p)}. He'll pick a contender.`,"lg",p.id); } } }
function modeOf(t){ const s=strength(t), wp=t.w+t.l>25?winPct(t):.5+s*.03, v=wp*.6+(.5+s*.03)*.4, ages=std(t).slice().sort((a,b)=>b.ovr-a.ovr).slice(0,6), a=avg(ages.map(p=>p.age)); return v>=.56?"contend":v<=.41?"rebuild":a>=29.5&&v<.47?"rebuild":"middle"; }
function needs(t){ const r=std(t).slice().sort((a,b)=>b.ovr-a.ovr).slice(0,9); return [1,2,3,4,5].map(p=>{ const f=r.filter(q=>q.pos===p).concat(r.filter(q=>q.pos2===p&&q.pos!==p).map(q=>({ovr:q.ovr-3}))).map(q=>q.ovr).sort((a,b)=>b-a); return {pos:p,v:clamp((81-(f[0]||58))*1.6+(73-(f[1]||56))*1.2,0,70)}; }).sort((a,b)=>b.v-a.v); }
const needAt=(t,p)=>{const n=needs(t);return Math.max((n.find(x=>x.pos===p.pos)||{v:0}).v,(n.find(x=>x.pos===p.pos2)||{v:0}).v*.7);};
/* ---------- what people are worth in a trade ---------- */
const curveV=o=>o<=63?0:Math.pow(o-63,2.3)*.95*(o>80?1+(o-80)*.045:1);
const AGEV=[[24,1.12],[27,1.06],[29,.95],[30,.86],[31,.75],[32,.64],[33,.53],[34,.43],[36,.29],[38,.18],[41,.08]];
function tradeValue(p,e){ // with no second opinion this is the public price
  const now=curveV(p.ovr)*lerpT(p.age,AGEV.map(x=>x[0]),AGEV.map(x=>x[1])); const est=e===undefined?pub(p):e; const fut=p.age<=26?curveV(est)*lerpT(p.age,[19,21,23,25,26],[.60,.60,.55,.45,.35]):0; let v=Math.max(now,now*.45+fut*.85);
  if(p.c&&!p.tw){ const y=yrsLeft(p),mk=marketSalary(p); let s=0; for(let i=0;i<Math.min(y,5);i++){ const drift=p.age+i>=33?Math.pow(.84,i):p.age+i<=25?1.06:1; s+=(mk*Math.pow(1.05,i)*drift-p.c.s[i])*Math.pow(.86,i); } v+=clamp(s/cs()*(s>0?3.9:7.6),-1400,480); }
  // nobody gives up on a first-rounder in a year or two: he keeps some of the price paid for him
  const yo=p.dr&&p.dr.p&&p.dr.p<=30?S.year-p.dr.y:9; if(yo<=3&&p.age<=24&&!p.tw) v=Math.max(v,SLOTV[p.dr.p-1]*[1.05,.85,.58,.3][Math.max(0,yo)]*clamp(1+(est-Math.max(76-p.dr.p*.25,68))*.045,.35,1.4));
  if(p.inj>60) v*=v>0?.75:1; if(p.a.dur<55) v*=.9; return Math.round(v);
}
const SLOTV=[1500,1180,980,850,740,660,590,530,480,440,405,375,350,325,300,280,262,246,232,218,206,195,185,176,168,160,153,146,140,135];
const holdsPick=(t,y,r,o)=>t.picks.find(k=>k.y===y&&k.r===r&&k.o===o);
function pickValue(pk){
  if(pk.void) return 0; const o=T(pk.o), out=pk.y-S.year+(S.phase==="fa"||S.phase==="camp"?1:0); const live=S.order&&S.order.find(x=>x.o===pk.o&&x.r===pk.r&&!x.pid&&pk.y===S.year); let v;
  if(live) v=live.r===1?SLOTV[live.ov-1]:lerpT(live.ov,[31,60],[95,22]);
  else { const rk=S.teams.map(t=>[t.id,strength(t)+net(t)*(t.w>15?.6:0)]).sort((a,b)=>a[1]-b[1]).findIndex(x=>x[0]===o.id), w=clamp(1-out*.24,.12,1), s=rk*w+14.5*(1-w); v=pk.r===1?SLOTV[clamp(Math.round(s),0,29)]*(s<9?.86:1)+out*4:lerpT(s,[0,29],[70,22]); if(pk.r===1&&pk.prot) v*=clamp(1-pk.prot*.018,.55,1); v*=Math.pow(.955,Math.max(0,out)); }
  return Math.round(v);
}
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
const aval=(a,t)=>{ if(a.p!==undefined) return privValue(P(a.p),t||me()).v; const m=t?t.mode:"middle"; return pickValue(a.k)*(m==="rebuild"?1.14:m==="contend"?.9:1); };
const pickName2=k=>`${k.y} ${k.r===1?"first":"second"}${k.prot?` (top-${k.prot} protected)`:""}`;
const assetName=(a,h)=>a.p!==undefined?nameOf(P(a.p)):`${a.k.o!==h?T(a.k.o).abbr+" ":""}${pickName2(a.k)}`;
/* salary matching, aprons, roster spots, the Stepien rule */
function tradeLegal(A,B,ga,gb){
  if(!tradesOpen()) return "Trades are closed right now."; if(!ga.length&&!gb.length) return "Nothing on the table."; const ps=g=>g.filter(a=>a.p!==undefined).map(a=>P(a.p));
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
  const g=sum(gets.map(a=>aval(a,t))),r=sum(gives.map(a=>aval(a,t))), ps=x=>x.filter(a=>a.p!==undefined).map(a=>P(a.p)), pg_=ps(gets), pv=ps(gives);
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
const sameA=(a,b)=>a.p!==undefined?a.p===b.p:!!b.k&&a.k===b.k;
const offerOf=(t,want,give)=>({t:t.id,a:want.slice(),b:give.slice(),d:S.day,ph:S.phase,y:S.year});
const ownsA=(t,x)=>x.p!==undefined?!!P(x.p)&&P(x.p).team===t.id:t.picks.includes(x.k);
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
  const mv=(F,G,g)=>{ for(const a of g){ if(a.p!==undefined){ const p=P(a.p); F.roster=F.roster.filter(x=>x!==p.id); G.roster.push(p.id); p.team=G.id; p.wants=0;p.gl=0;p.tenure=0;p.bird=G.id; p.mor=clamp(p.mor+(p.mor<45?18:0),5,95); if(G.id===S.user)p.us=1; } else { const i=F.picks.indexOf(a.k); if(i>=0){ F.picks.splice(i,1); G.picks.push(a.k); } S.order.forEach(s=>{ if(!s.pid&&a.k.y===S.year&&s.o===a.k.o&&s.r===a.k.r)s.t=G.id; }); } } };
  mv(A,B,ga);mv(B,A,gb); for(const t of [A,B]){ if(t.id!==S.user) trimAI(t); t.manual=0; autoRotation(t,1); t.mode=modeOf(t); }
  const mine=A.id===S.user||B.id===S.user; news(mine?`Trade with ${(A.id===S.user?B:A).city}: ${A.id===S.user?ta:tb} out, ${A.id===S.user?tb:ta} in.`:`${A.city} send ${ta} to ${B.city} for ${tb}.`,mine?"me":"lg",(ga.concat(gb).find(a=>a.p!==undefined)||{}).p); S.trades.unshift({y:S.year,d:S.day,p:S.phase,a:A.id,b:B.id,ta,tb}); if(S.trades.length>60)S.trades.length=60;
}
function trimAI(t){ const max=S.phase==="regular"||S.phase==="playoffs"?ROSTER_MAX:CAMP_MAX; while(std(t).length>max){ const w=std(t).slice().sort((a,b)=>(tradeValue(a)+sal(a)*6)-(tradeValue(b)+sal(b)*6))[0]; waive(w,1); } while(twos(t).length>TWOWAY_MAX) waive(twos(t).sort((a,b)=>readOf(t,a).est-readOf(t,b).est)[0],1); }
/* put together a package: matching salary first, then sweeten it until the other side says yes */
function buildOffer(buyer,seller,want,opt){
  opt=opt||{}; const wp=want.filter(a=>a.p!==undefined).map(a=>P(a.p)), wv=Math.max(...wp.map(tradeValue),0); const keep=std(buyer).slice().sort((a,b)=>b.ovr-a.ovr).slice(0,buyer.mode==="contend"?3:2).map(p=>p.id);
  const cand=std(buyer).filter(p=>(!keep.includes(p.id)||wp.some(w=>w.ovr>p.ovr+3))&&!(p.signed&&S.phase==="regular"&&S.day-p.signed<45&&p.c.y===S.year)&&tradeValue(p)<wv*1.05+60).sort((a,b)=>tradeValue(a)-tradeValue(b)); const combos=[[]];
  const c=cand.slice(0,11); for(let i=0;i<c.length;i++){ combos.push([c[i]]); for(let j=i+1;j<c.length;j++){ combos.push([c[i],c[j]]); if(wp.length&&sum(wp.map(sal))>25) for(let k=j+1;k<c.length;k++) combos.push([c[i],c[j],c[k]]); } }
  const pk=buyer.picks.filter(k=>!k.void&&k.y<=S.year+5&&!(S.phase==="fa"&&k.y<S.year)).map(k=>({k})).sort((a,b)=>pickValue(b.k)-pickValue(a.k)); let best=null;
  shuffle(combos).sort((a,b)=>a.length-b.length); let tries=0; for(const co of combos){ if(tries>45) break; const ps=co.map(p=>({p:p.id})); if(tradeLegal(buyer,seller,ps,want)) continue; tries++; const give=ps.slice(); let v=verdict(seller,give,want,buyer); for(const a of pk){ if(v.ok||give.length>ps.length+(opt.maxPicks||4)) break; if(pickValue(a.k)>-v.gap*1.9+70) continue; give.push(a); v=verdict(seller,give,want,buyer); } if(!v.ok) continue; if(tradeLegal(buyer,seller,give,want)) continue;
    const hag=seller.id===S.user?.2:1, cost=sum(give.map(a=>aval(a,buyer))), gain=sum(want.map(a=>{ const v=aval(a,buyer); if(a.p===undefined) return v; const b=tradeValue(P(a.p)); return v>b?b+(v-b)*hag:v; })); const s=gain-cost; if(!best||s>best.s) best={give,s,cost,gain}; }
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
const canExtend=p=>p.team===S.user&&p.c&&!p.tw&&yrsLeft(p)===1&&!["playoffs"].includes(S.phase)&&S.phase!=="fa"&&!(p.c.k==="rk"&&p.exp<3);
function offerExt(p,first,yrs){ const a=extAsk(p); if(p.mor<34) return "He won't sign anything here right now."; if(a.want>a.first*1.12) return `The most you can extend him for is ${fmtM(a.first)}, and he can get more in July. He'll wait.`; if(first<a.first*.985) return `Not close enough. His people want ${fmtM(a.first)} to start.`; if(yrs<Math.min(a.yrs,3)-1&&p.age<33) return "He wants more years than that."; if(yrs>a.yrs) return `He'll go ${a.yrs} at most.`; for(let i=0;i<yrs;i++)p.c.s.push(r2(first*(1+.08*i))); p.c.k="v"; p.mor=Math.min(99,p.mor+9); news(`${nameOf(p)} extends: ${plural(yrs,"year")}, ${fmtM(sum(p.c.s.slice(1)))}.`,"win",p.id); return null; }
/* ---------- free agency ---------- */
const askOf=p=>{ const d=S.phase==="fa"?S.faDay:20; let m=marketSalary(p); if(S.phase!=="fa") m=p.ovr>=76?m*.42:minSalary(p); else m*=lerpT(d,[1,4,8,13],[1.0,.92,.70,.42]); return r2(clamp(m,minSalary(p),maxSalary(p))); };
function offerScore(p,t,first,yrs){ const mk=Math.max(.5,marketSalary(p)); const role=clamp((p.ovr-(std(t).filter(q=>q.id!==p.id&&(q.pos===p.pos||q.pos2===p.pos)).map(q=>q.ovr).sort((a,b)=>b-a)[0]||60))*.6,-8,8); const age=p.age>=31?1.5:p.age<=25?.55:1; const ys=yearsWanted(p); return first/mk*62+clamp(yrs-ys,-3,1)*4+clamp(strength(t),-6,5)*.65*age+(t.market-1)*13+role+(t.id===p.bird?4.5+(p.mor-60)*.12:0)+(t.staff.HC?(t.staff.HC.room-66)*.08:0)+(effLvl(t,"train")-2)*1.2+gauss(0,1.6); }
function aiBid(t,p){ // what this club would really pay, and with what
  const d=S.faDay; if(std(t).length>=(p.ovr>=74?CAMP_MAX+2:p.ovr>=69?17:d<9?13:15)) return null; const own=p.bird===t.id&&!p.renounced; const need=needAt(t,p), mk=askOf(p); const fitAge=t.mode==="rebuild"?(p.age>=30?.72:1):t.mode==="contend"?(p.age<=22?.92:1.03):1; let f=mk*(.88+need*.0042+(own?.07:0))*fitAge*rf(.95,1.08); f=clamp(f,minSalary(p),maxSalary(p)); const yrs=clamp(yearsWanted(p)+(chance(.25)?-1:0),1,own?5:4);
  let tool=signTool(t,p,f); if(!tool){ for(const x of [MLE_X,ROOM_X,TMLE_X]){ const v=r2(x*S.cap); if(v>=mk*.72&&signTool(t,p,v)){ f=v;tool=signTool(t,p,v);break; } } } if(!tool&&p.ovr<72&&signTool(t,p,minSalary(p))&&mk<=minSalary(p)*1.8){ f=minSalary(p);tool="minimum"; } if(!tool) return null;
  const lim=(t.mode==="contend"?(own?apron2():apron1()*.99)*(1+(OWN[t.id][2]-55)*.0011):t.mode==="middle"?taxLine()*(own?1.02:.97)*(1+(OWN[t.id][2]-55)*.0007):S.cap*(own?1.08:1.02))+(own&&p.ovr>=85?S.cap*.12:0); const wall=ownerWall(t);
  if(tool!=="minimum"&&payroll(t)+f>wall*(own&&p.ovr>=90?1.08:1)) return null; if(payroll(t)+f>lim&&tool!=="minimum"&&!(own&&p.ovr>=80&&S.faDay>=5)) return null; return {f:r2(f),yrs:tool==="minimum"?1:yrs,tool}; }
function inkFA(p,t,o){ const c=mkContract(o.f,o.yrs,o.tool==="minimum"&&o.yrs===1?"m":"v",o.tool==="Bird rights"?.08:.05); if(/mid-level|room/.test(o.tool)) t.mle=1; join(p,t,c); p.offer=0; const big=p.ovr>=76||t.id===S.user||p.lastTeam===S.user; if(big) news(`${nameOf(p)} ${p.lastTeam===t.id?"stays in":"signs with"} ${t.city}: ${plural(o.yrs,"year")}, ${fmtM(sum(c.s))}.`,t.id===S.user?"win":p.lastTeam===S.user?"bad":"lg",p.id); }
function faNight(){ // one day of the market
  S.teams.forEach(t=>{ if(t.id!==S.user) t.mode=modeOf(t); }); const d=S.faDay; const list=S.fa.map(P).filter(p=>p&&!p.ret).sort((a,b)=>b.ovr-a.ovr); let signed=0;
  for(const p of list){ const u=S.offers[p.id]; const rk=p.ovr; const pr=rk>=84?.55:rk>=76?.45:rk>=70?.34:.22; if(!u&&rk<62) continue; if(!chance(clamp(pr+(d-1)*.06+(u?.1:0),0,1))) continue;
    const bids=[]; for(const t of S.teams){ if(t.id===S.user) continue; if(p.ovr<70&&!chance(.3)) continue; const b=aiBid(t,p); if(b) bids.push([t,b,offerScore(p,t,b.f,b.yrs)]); }
    if(u){ const t=me(); const tool=signTool(t,p,u.f); if(tool&&std(t).length<CAMP_MAX) bids.push([t,Object.assign({},u,{tool}),offerScore(p,t,u.f,u.yrs)+1.2]); else { delete S.offers[p.id]; news(`We no longer have a way to make good on the offer to ${nameOf(p)}.`,"bad",p.id); } }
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
  if(S.day>70) for(const p of std(t)) if(yrsLeft(p)===1&&p.ovr>=79&&p.age<=31&&p.mor>=58&&chance(.018)&&t.mode!=="rebuild"&&sum(std(t).map(q=>q.c.s[1]||0))+marketSalary(p)<apron1()){ const f=r2(Math.min(marketSalary(p),p.c.k==="rk"?99:Math.max(sal(p)*1.4,S.cap*.12))); if(f>=marketSalary(p)*.9){ const y=p.c.k==="rk"?5:yearsWanted(p); for(let i=0;i<y;i++)p.c.s.push(r2(f*(1+.08*i))); p.c.k="v"; news(`${nameOf(p)} extends in ${t.city}.`,"lg",p.id); } } }
/* rookie-scale third and fourth years belong to the club */
const optionOf=p=>p.c&&p.c.k==="rk"&&p.dr&&(p.exp===1&&yrsLeft(p)===3||p.exp===2&&yrsLeft(p)===2);
function declineOption(p){ p.c.s=p.c.s.slice(0,1); p.c.k="v"; if(p.team===S.user) news(`We declined the option on ${nameOf(p)}. He'll be a free agent.`,"me",p.id); }
/* ---------- looking back ---------- */
function buildRecap(){ const t=me(); S.recap={y:S.year,w:t.w,l:t.l,net:net(t),made:t.made,seed:t.seed,out:t.out,ch:S.champ===t.id,aw:(S.awards[0]&&S.awards[0].y===S.year?S.awards[0].list:[]).filter(a=>P(a.id)&&P(a.id).team===t.id)}; }
function tapeWasThere(){ for(const x of S.tape){ if(x.done||S.year-x.y<2) continue; const p=P(x.p); if(!p||p.ret){x.done=1;continue;} const good=x.est-x.cons>=5&&p.ovr>=79, bad=x.cons-x.est>=5&&x.ov<=20&&p.ovr<70&&S.year-x.y>=3; if(good){ x.done=1; const ours=p.team===S.user&&x.by===S.user; news(ours?`The tape was there. We had ${nameOf(p)} ${Math.round(x.est-x.cons)} points above the league in ${x.y}, took him ${ordinal(x.ov)}, and here he is.`:`The tape was there. Our ${x.y} board had ${nameOf(p)} ${Math.round(x.est-x.cons)} points higher than the league did${x.note?` — the note says "${x.note}"`:""}. ${T(x.by)?T(x.by).city:"Somebody else"} took him ${ordinal(x.ov)}.`,ours?"win":"bad",p.id); } else if(bad){ x.done=1; news(`The tape was there. We were ${Math.round(x.cons-x.est)} points lower than the league on ${nameOf(p)} in ${x.y}. ${T(x.by)?T(x.by).city:"Someone"} took him ${ordinal(x.ov)}.`,"win",p.id); } } S.tape=S.tape.filter(x=>!x.done&&S.year-x.y<6); }
