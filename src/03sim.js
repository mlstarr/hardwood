/* ============================================================
   Module 3: the game — every possession is five men against five.
   The box score is what happened, not a number divided up afterwards.
   ============================================================ */
const SK=["gp","gs","min","fgm","fga","tpm","tpa","ftm","fta","orb","drb","ast","stl","blk","tov","pf","pts","pm","dd","td"];
const newLine=()=>{const o={};for(const k of SK)o[k]=0;return o;};
const PLANS={balanced:{n:"Play it straight",d:"No emphasis either way."},pace:{n:"Push the pace",d:"More possessions. Good if you're deeper, rough on tired legs."},
  slow:{n:"Grind it out",d:"Fewer possessions. Closer games, for better or worse."},stopper:{n:"Hound their star",d:"Your best defender lives with their top scorer. Everyone else gets more room."},
  paint:{n:"Pack the paint",d:"Take away the rim, live with their threes."},rest:{n:"Rest the starters",d:"Save legs and dodge injuries. You will probably lose."}};
const healthy=p=>p&&p.inj<=0&&!p.rs;
/* second night of a back-to-back: somebody who carries the load often sits, older and fragile men more */
function restMen(t,b2b){ if(!b2b||S.phase!=="regular"||t.id===S.user&&t.manual) return []; const r=[], up=roster(t).filter(p=>healthy(p)&&!p.gl); if(up.length<10) return r; for(const p of up){ const m=(t.min&&t.min[p.id])||0; if(m<26||r.length>=2) continue; if(chance(clamp(.10+(p.age>=32?.22:0)+(p.a.dur<65?.16:0)+(p.ovr>=85?.06:0)-(p.a.dur>=90?.05:0),.03,.5))){ p.rs=1; r.push(p); } } return r; }
/* ---------- the rotation: who plays, and for how long ---------- */
const canFill=(p,s)=>posCosts(p)[s];
function bestFive(ps,t){ // five slots, minimum misfit, maximum quality — small greedy search
  const pool=ps.slice(0,9); let best=null,bv=-1e9; const cur=[];
  (function go(s,used,v){ if(s>5){ if(v>bv){bv=v;best=cur.slice();} return; }
    for(let i=0;i<pool.length;i++){ if(used&(1<<i)) continue; const p=pool[i]; const c=canFill(p,s); if(c>9) continue; cur[s-1]=p; go(s+1,used|(1<<i),v+trust(p,t)-c); } })(1,0,0);
  return best||pool.slice(0,5);
}
/* what a coach goes by: the rating, the job a man already holds, and a losing team's young players */
function trust(p,t){ const key=p.ovr+t.id*100+(t.mode||"")+Math.round((p.kn||0)/20)+S.year+(t.id===S.user&&S.owner?S.owner.m:""); if(p._tk===key&&p._tv!==undefined) return p._tv; let v=p.ovr; const h=S.year===2027&&p.real&&p.real[0]&&p.real[0][0]===2027?p.real[0]:null, rp=rope(p,t);
  if(h&&h[2]>=6) v+=clamp((h[3]-lerpT(p.ovr,[56,62,68,74,80,88],[6,12,19,26.5,31.5,35]))*.72,-8,9)+rp*.35; else v+=rp;
  p._tk=key;p._tv=v;p._rp=rp; return v; }
function autoRotation(t,force){
  const ps=roster(t).filter(p=>healthy(p)&&!(p.tw&&S.phase==="playoffs")&&!p.gl).sort((a,b)=>trust(b,t)-trust(a,t));
  if(t.id===S.user&&!force&&t.manual){ // a hand-built rotation is respected until somebody gets hurt
    const ok=Object.keys(t.min).filter(id=>t.min[id]>0).every(id=>ps.some(p=>p.id===+id)); if(ok&&t.start.every(id=>ps.some(p=>p.id===id))) return;
  }
  const tn=(t.staff&&t.staff.HC&&t.staff.HC.tn)||[]; const five=bestFive(ps,t), st=five.map(p=>p.id), rest=ps.filter(p=>!st.includes(p.id)); t.start=st; t.min={};
  const depth=S.phase==="playoffs"?((tn[4]||0)>=.45?9:8):(tn[4]||0)>=.7?11:(tn[4]||0)<=-.45?9:10; const rot=five.concat(rest).slice(0,depth);
  if(rot.length>5&&!rot.slice(5).some(p=>p.pos>=4)){ const b=rest.find(p=>p.pos>=4); if(b&&!rot.includes(b)) rot[rot.length-1]=b; }
  const base=S.phase==="playoffs"?[38,37,36,34,32,25,21,17]:[33.8,32.4,30.8,29.3,27.8,23.5,20.5,17.5,14,10.5,8.5].map((x,i)=>x+(i<5?1:-.8)*(tn[5]||0)*.9);
  const ord=five.slice().sort((a,b)=>trust(b,t)-trust(a,t)).concat(rot.slice(5)); const mean=avg(ord.map(p=>trust(p,t)));
  let w=ord.map((p,i)=>clamp(base[i]+(trust(p,t)-mean)*.10+(i<5?(p.a.sta-86)*.10:0)-(p.age>=36?3:0),6,S.phase==="playoffs"?42:35.8));
  for(let it=0;it<5;it++){ const f=240/sum(w); w=w.map((x,i)=>clamp(x*f,5,S.phase==="playoffs"?42:36.2)); }
  ord.forEach((p,i)=>t.min[p.id]=Math.round(w[i]));
  let d=240-sum(Object.values(t.min)),i=5; while(d&&i<200){ const id=ord[i%ord.length].id; t.min[id]+=Math.sign(d); d-=Math.sign(d); i++; }
}
/* Skills mean what they mean against this league. As the mix of players changes over the years, the
   average is held where it started, so shooting and rebounding don't creep. */
const skillMeans=()=>{ const o={}, L=inLeague().filter(p=>!p.tw).sort((a,b)=>b.ovr-a.ovr).slice(0,330).map(p=>[p,Math.max(4,(p.ovr-60)*1.2)]), W=sum(L.map(x=>x[1])); for(const k of SKILLS) o[k]=sum(L.map(([p,w])=>p.a[k]*w))/W; return o; };
function holdEra(){ const m=skillMeans(); if(!S.lm0) S.lm0=m; S.dr={}; for(const k of SKILLS) S.dr[k]=clamp(Math.round((m[k]-S.lm0[k])*100)/100,-8,8); }
/* ---------- one man on one night ---------- */
function nightOf(p,t,ctx){
  const fit=schemeFit(p,t); let adj=clamp((p.mor-66)/60,-.6,.5)+(fit-50)/22+gauss(0,1.7)+(hasTrait(p,"motor")?.8:0)+(hasTrait(p,"coasts")?(yrsLeft(p)<=1?1.8:-1):0);
  adj+=ctx.home?.55:-.55; if(ctx.b2b) adj-=1.5+(p.age>=33?1.3:0);
  const bench=!t.start.includes(p.id), po=S.phase==="playoffs"||S.phase==="playin"; if(p.traits&&p.traits.length) adj+=(po?hasTrait(p,"spring")?1.8:hasTrait(p,"shrinks")?-1.8:0:0)+(bench?hasTrait(p,"sixth")?1.3:hasTrait(p,"sulks")?-1.5:0:0)+(hasTrait(p,"road")?(ctx.home?.2:-1.4):0)+(hasTrait(p,"shape")?(!po&&S.day<55?-1.4:-.3):0);
  adj+=voiceAdj(t);
  adj+=(p.tw?-.3:0)+(ctx.late&&p.a.dur<60?-.6:0);
  const oc=(ctx.off-68)*.055, dc=(ctx.def-68)*.055; const e={};
  const dr=S.dr||{}; for(const k of SKILLS) e[k]=p.a[k]+adj-(dr[k]||0); for(const k of ["fin","mid","thr","pas","hnd"]) e[k]+=oc; for(const k of ["per","rim","drb","stl"]) e[k]+=dc;
  if(p.tp&&PH[p.tp.k]) for(const k of ["mid","thr"]) e[k]+=p.tp.k==="hot"?2.4:-2.4;
  if(hasTrait(p,"heat")) for(const k of ["fin","mid","thr"]) e[k]-=1.3; if(hasTrait(p,"watcher")){ e.per-=2.4;e.rim-=1.2;e.iq-=1; }
  const sy=synOf(p);
  return {p,id:p.id,e,pos:p.pos,pos2:p.pos2,u:p.ten.u,r3:p.ten.r3,rr:p.ten.rr,pf:p.ten.pf,sy,min:0,tgt:t.min[p.id]||0,start:t.start.includes(p.id),L:newLine(),out:false,
    clutch:(hasTrait(p,"clutch")?2.6:hasTrait(p,"fragile")?-2.6:0)+(hasB(p,"late")?1:0),cover:hasB(p,"cover")};
}
function together(t,f,mins){ const c=t.cm||(t.cm={}); for(let i=0;i<5;i++)for(let j=i+1;j<5;j++){ const k=pk(f[i].id,f[j].id); c[k]=(c[k]||0)+mins; } }
function five(side,seg,segs,close){
  let av=side.men.filter(m=>!m.out); if(av.length<5) av=av.concat(side.men.filter(m=>m.out).slice(0,5-av.length)); // the rule: the last man to foul out stays on if(seg===0||seg===Math.floor(segs/2)){ const s=av.filter(m=>m.start); if(s.length===5) return s; }
  const left=segs-seg, per=48/segs; const sc=m=>{ const need=(m.tgt-m.min)/(left*per); return need+(close?(m.p.ovr-70)*.05+(m.tgt>20?1:0):0)+(m.L.pf>=5&&left>3?-1.5:0)+(m.L.pf>=4&&left>segs*.4?-.7:0)+(m.force||0)+rnd()*.12; };
  const o=av.map(m=>[sc(m),m]).sort((a,b)=>b[0]-a[0]).slice(0,8); if(o.length<=5) return o.map(x=>x[1]);
  // whoever is due to play, in the five that fits together best
  let bst=null,bv=-1e9; const n=o.length; for(let i=0;i<n-4;i++)for(let j=i+1;j<n-3;j++)for(let k=j+1;k<n-2;k++)for(let l=k+1;l<n-1;l++)for(let q=l+1;q<n;q++){ const g=[o[i],o[j],o[k],o[l],o[q]]; const raw=g[0][0]+g[1][0]+g[2][0]+g[3][0]+g[4][0]; if(raw<bv) continue; const f=g.map(x=>x[1]), v=raw-lineUp(f.map(m=>m.p)).c*.085; if(v>bv){bv=v;bst=f;} }
  return bst;
}
/* what five men add up to */
const UEXP=1.5;
function unit(f,side){
  const e=k=>f.map(m=>m.e[k]); const top=(a,n)=>avg(a.slice().sort((x,y)=>y-x).slice(0,n));
  const has=(k)=>f.filter(m=>m.sy.includes(k)).length;
  const space=avg(f.map(m=>clamp((m.e.thr-52)*(.35+m.r3*1.15),-14,38)))+has("gravity")*2.0+has("stretch")*1.2+f.filter(m=>hasB(m.p,"deep")).length*.7+f.filter(m=>hasB(m.p,"cs")).length*.4+(f.some(m=>hasB(m.p,"lob"))?.6:0);
  const pass=.5*top(e("pas"),1)+.3*top(e("pas"),2)+.2*avg(e("pas"))+has("pnr")*1.2+has("connector")*1.4+(avg(e("iq"))-68)*.08;
  const IQ=avg(e("iq"))-68, SP=avg(e("spd"))-65, LP=avg(e("ath"))-64;
  const rimD=.33*top(e("rim"),1)+.29*top(e("rim"),2)+.38*avg(e("rim"))+2.8+has("anchor")*2+IQ*.07+LP*.04;
  const perD=avg(e("per"))+has("stopper")*1.0+IQ*.09;
  const ps=f.map(m=>m.p), lu=lineUp(ps); f.forEach((m,i)=>{m.sl=lu.s[i]||m.pos;m.oop=lu.x[i]||0;}); const usum=sum(f.map(m=>m.u)), chem=chemOf(side.t,ps).v-Math.min(1.6,Math.max(0,lu.c-1.5)*.10);
  for(const m of f) m.tired=Math.max(0,m.min-m.p.a.sta*.295); // legs: a man past his limit shoots flat and guards worse
  const tv=sum(f.map(m=>m.u*(m.p.ten.tv||12.8)))/usum;
  return {f,chem,IQ,SP,tv,space,pass,rimD,perD,stl:avg(e("stl")),orb:.8*avg(e("orb"))+.2*top(e("orb"),2)+1.6+LP*.04+has("garbage")*1.3,drb:.82*avg(e("drb"))+.18*top(e("drb"),2)+1.3+(avg(e("str"))-66)*.09+LP*.05,hnd:.6*top(e("hnd"),2)+.4*avg(e("hnd")),usum,
    uw:f.map(m=>[m,Math.pow(m.u,UEXP)*(m.force>0?1.05:1)]),pw:f.map(m=>[m,Math.pow(Math.max(5,m.e.pas-32),2.15)]),ow:f.map(m=>[m,Math.pow(Math.max(4,m.e.orb-30),1.65)]),
    dw:f.map(m=>[m,Math.pow(Math.max(4,m.e.drb-24),1.45)]),sw:f.map(m=>[m,Math.pow(Math.max(4,m.e.stl-35),1.7)]),bw:f.map(m=>[m,Math.pow(Math.max(3,m.e.rim*.88+m.e.ath*.12-42),2.7)]),fw:f.map(m=>[m,m.pf])};
}
/* who guards whom */
function matchups(o,d,plan){
  const D=d.f.slice(), out=new Map(), O=o.f.slice().sort((a,b)=>b.u-a.u);
  if(plan==="stopper"||d.f.some(m=>m.sy.includes("stopper")||m.cover)){ const star=O.find(m=>m.sl<=4)||O[0]; const s=D.filter(m=>m.sl<=4).sort((a,b)=>b.e.per+(b.cover?9:0)-a.e.per-(a.cover?9:0))[0]; if(s&&star){ out.set(star,s); D.splice(D.indexOf(s),1); O.splice(O.indexOf(star),1); } }
  const byPos=(a,b)=>a.sl-b.sl; O.sort(byPos);D.sort(byPos); O.forEach((m,i)=>out.set(m,D[i])); return out;
}
const BASE={tov:.1610,rim:.629,mid:.399,thr:.322,orb:.248,sf2:.158,sf3:.020,nsf:.082};
const RIM_AST=.67,MID_AST=.42,THR_AST=.89;
/* The whole game as a generator. It only ever stops to ask a question when
   somebody is on the bench to answer it. */
function* playGame(hid,aid,opt){
  opt=opt||{}; const H=T(hid),A=T(aid);
  const mk=(t,home,b2b)=>{ const sat=restMen(t,b2b); autoRotation(t); const plan=t.id===S.user?(S.plan||"balanced"):"balanced"; let mins=t.min;
    if(plan==="rest"){ const o=roster(t).filter(healthy).sort((a,b)=>a.ovr-b.ovr); mins={}; o.slice(0,9).forEach((p,i)=>mins[p.id]=i<5?28:25); }
    const ctx={home,b2b,off:coachMean(t,"off"),def:coachMean(t,"def"),late:S.day>110};
    const men=roster(t).filter(p=>healthy(p)&&!p.gl&&!(p.tw&&S.phase==="playoffs")).map(p=>{const m=nightOf(p,t,ctx);m.tgt=mins[p.id]||0;if(plan==="rest")m.start=false;return m;});
    for(const p of sat){ p.rs=0; if(t.id===S.user&&p.ovr>=80) news(`${nameOf(p)} sat out the second night of a back-to-back.`,"me",p.id); }
    return {t,home,men,plan,pts:0,q:[],tac:{rim:0,thr:0,to:0,def:0},poss:0}; };
  const h=mk(H,true,opt.b2bH), a=mk(A,false,opt.b2bA), us=H.id===S.user?h:A.id===S.user?a:null, live=!!(opt.live&&us), feed=opt.live?[]:null;
  if(h.men.length<5||a.men.length<5){ return {hs:h.men.length>=5?20:0,as:a.men.length>=5?20:0,h,a,ot:0,q:[[0],[0]]}; }
  const TN=s=>(s.t.staff.HC&&s.t.staff.HC.tn)||[0,0,0,0,0,0];
  const paceT=s=>(s.plan==="pace"?4.2:s.plan==="slow"?-4.2:0)+(TN(s)[0]||0)*.9+(s.t.os!==(s.t.staff.HC||{}).os?(s.t.os==="push"?2.2:s.t.os==="inside"?-1.3:0):0)+(avg(s.men.slice(0,8).map(m=>m.p.a.spd))-66)*.06;
  const pace=clamp(98.6+paceT(h)+paceT(a)+gauss(0,2.2),86,112), secs=2880/(pace*2);
  const SEGS=16; let ot=0, offFirst=chance(.5)?h:a, budget=opt.budget||5, askedHalf=false, askedFoul=false;
  const say=(q,clock,txt)=>{ if(feed) feed.push({q,c:clock,txt,s:[a.pts,h.pts]}); };
  function* period(len,q,segN,segT){
    let clock=len, seg=0, segLen=len/segN, next=len, off=(q%2?offFirst:(offFirst===h?a:h)), ho,ao,mu,um;
    const h0=h.pts,a0=a.pts;
    while(clock>0){
      if(clock<=next){ const sg=(q<=4?(q-1)*segN:SEGS-2)+seg, close=q>=4&&clock<=300&&Math.abs(h.pts-a.pts)<=12;
        const hf=five(h,Math.min(sg,SEGS-1),SEGS,close),af=five(a,Math.min(sg,SEGS-1),SEGS,close);
        ho=unit(hf,h);ao=unit(af,a);mu=matchups(ho,ao,a.plan);um=matchups(ao,ho,h.plan);
        const mins=segLen/60; for(const m of hf){m.min+=mins;m.L.min+=mins;} for(const m of af){m.min+=mins;m.L.min+=mins;} together(H,hf,mins);together(A,af,mins); seg++; next=len-seg*segLen; }
      const def=off===h?a:h, O=off===h?ho:ao, D=off===h?ao:ho, M=off===h?mu:um; let tick=clamp(gauss(secs,4.2),4,24);
      const diff=off.pts-def.pts, late=q>=4&&clock<=150; let force=null, three=null, foul=false;
      if(late&&Math.abs(diff)<=9){ if(diff<0) tick*=.62; else if(clock>24) tick=Math.min(24,tick*1.35);
        // the last possessions belong to somebody
        if(live&&budget>0&&us===off&&clock<=35&&diff<=0&&diff>=-3){ budget--; const c=O.f.slice().sort((x,y)=>(y.u+y.e.mid*.12+y.clutch)-(x.u+x.e.mid*.12+x.clutch)).slice(0,3);
          const r=yield {kind:"shot",q,clock,us,them:def,diff,men:c}; if(r&&r.man!==undefined) force=c.find(m=>m.id===r.man)||null; if(r&&r.three) three=true; tick=Math.min(tick,Math.max(3,clock-2)); }
        else if(live&&budget>0&&us===def&&clock<=22&&diff===-3){ budget--; const r=yield {kind:"foul3",q,clock,us,them:off}; foul=!!(r&&r.foul); }
        else if(us!==off&&diff===-3&&clock<=6) foul=chance(.5);
        if(diff>0&&clock<32&&clock>0&&diff<=8) foul=foul||diff>=1; }
      clock-=Math.min(tick,foul?rf(3,6):tick); off.poss++;
      const sc=(n)=>{ off.pts+=n; for(const m of O.f)m.L.pm+=n; for(const m of D.f)m.L.pm-=n; };
      const cl=q>=4&&clock<=300&&Math.abs(diff)<=8;
      const fts=(m,n)=>{ let last=false; for(let i=0;i<n;i++){ m.L.fta++; last=chance(clamp(.793+(m.p.a.ftr-((S.dr&&S.dr.ftr)||0)-77)*.0061+(cl?m.clutch*.006:0),.35,.96)); if(last){m.L.ftm++;m.L.pts++;sc(1);} } return last; };
      const pfoul=()=>{ const f=wpick(D.fw); f.L.pf++; if(f.L.pf>=6&&!f.out){ f.out=true; say(q,clock,`${f.p.l} fouls out.`); next=clock; } return f; };
      const board=()=>{ const po=clamp(BASE.orb+((O.orb-68)*.0060-(D.drb-68)*.0045)+(def.t.ds==="zone"?.005:0)+(off.t.os==="inside"?.010:0)+(TN(off)[2]||0)*.55,.12,.44); if(chance(po)){ if(chance(.91)) wpick(O.ow).L.orb++; return true; } if(chance(.85)) wpick(D.dw).L.drb++; return false; /* the rest go out of bounds and belong to nobody */ };
      let again=true, guard=0;
      while(again&&guard++<6){ again=false;
        if(foul){ const m=wpick(O.uw); pfoul(); if(!fts(m,2)&&board()) again=false; break; }
        const pt=clamp(BASE.tov+(O.tv-12.8)*.0065-(O.hnd-68)*.0022-O.IQ*.0005+(D.stl-66)*.0016+(def.t.ds==="blitz"?.007:0)-(off.tac.to)*.012+(TN(def)[3]||0)*.3,.07,.22);
        if(guard===1&&chance(pt)){ const m=wpick(O.uw.map(([x,w])=>[x,w*(1.45-(x.e.hnd-66)*.012)])); m.L.tov++; if(chance(.60+(D.stl-66)*.003-.03)){ wpick(D.sw).L.stl++; } break; }
        if(chance(BASE.nsf)){ pfoul(); if(chance(.24)){ const m=wpick(O.uw); if(!fts(m,2)&&board()) again=true; continue; } }
        const m=force||wpick(guard>1?O.ow:O.uw); const g=M.get(m)||D.f[0]; const us_=m.u*100/O.usum; // carrying more than his share costs him
        const load=clamp((us_-m.u)*.0040*clamp(1-(m.e.hnd-66)*.012,.6,1.35),-.022,.05)+m.tired*.0045, crea=(O.pass-70)*.0018+clamp(18.5-m.u,-3,8)*.0066, /* men who shoot less get the open ones */ sp=(O.space-6)*.0016, ty=rnd(); const cb=cl?m.clutch*.006:0;
        let r3=m.r3*1.06+.015+(off.tac.thr)*.06+(TN(off)[1]||0)*.25+(off.t.os==="fiveout"?.03:off.t.os==="inside"?-.03:0)+(def.plan==="paint"?.05:0), rr=m.rr+(off.tac.rim)*.06+(off.t.os==="push"?.02:0)+(def.plan==="paint"?-.05:0)-(D.rimD-73)*.0018+clamp(m.e.spd-g.e.spd,-25,25)*.0009;
        if(three){r3=.95;rr=.02;} if(guard>1){ rr=Math.max(rr,.62); r3*=.35; } if(late&&diff<=-3&&clock<30) r3=Math.max(r3,.7);
        const zone=ty<r3?3:ty<r3+rr*(1-Math.max(0,r3-m.r3))?1:2;
        const ch=(O.chem-D.chem)*.0085, con=(g.e.per-g.oop*1.1-(g.tired||0)*.7-66), bump=clamp(m.e.str-g.e.str,-30,30), smart=(m.e.iq-68)*.0004, run=clamp(O.SP-D.SP,-20,20), quick=clamp(m.e.spd-g.e.spd,-30,30), tacD=def.tac.def*.007+(def.plan==="stopper"&&M.get(m)&&m===[...M.keys()][0]?.018:0)-(def.plan==="stopper"&&m!==[...M.keys()][0]?.006:0);
        let pm,sf;
        if(zone===1){ pm=BASE.rim+(m.e.fin-68)*.0085+(m.e.ath-64)*.0010+quick*.0010+run*.0010+bump*.0004+smart-(D.rimD-73)*.0056-con*.0018+sp+crea-load+(def.t.ds==="drop"?-.012:def.t.ds==="switch"?.006:0)+(def.plan==="paint"?-.028:0); sf=BASE.sf2*1.55; }
        else if(zone===2){ pm=BASE.mid+(m.e.mid-68)*.0062+bump*.0003+smart-con*.0027+crea*.6-load+cb+(def.t.ds==="drop"?.012:0); sf=BASE.sf2*.55; }
        else { pm=BASE.thr+(m.e.thr-68)*.0044+smart*.9-(D.perD-67)*.0017-con*.0015+crea*.9+sp*.25-load*.8+cb*.7+(def.t.ds==="zone"?.006:def.t.ds==="switch"?-.006:0)+(def.plan==="paint"?.012:0); sf=BASE.sf3; }
        // leads get protected and deficits get attacked: the reason real games tighten
        pm+=ch+(TN(def)[2]||0)*.21+(TN(def)[3]||0)*.08; /* crashing the glass gives up the break, gambling gives up the lane */ pm-=tacD+clamp(diff,-30,30)*.0024; sf*=clamp(1+(m.e.drw-66)*.021+bump*.003,.45,1.9)*clamp(1-D.IQ*.006,.85,1.15)*clamp(g.pf/4.5,.7,1.4)*(def.t.ds==="blitz"?1.05:1); pm=clamp(pm,.12,.9);
        const pts=zone===3?3:2; if(guard===1&&feed&&cl) m._cl=1;
        if(chance(sf)){ pfoul(); if(chance(pm*(zone===1?.52:.26))){ m.L.fgm++;m.L.fga++;if(zone===3){m.L.tpm++;m.L.tpa++;} m.L.pts+=pts; sc(pts); fts(m,1); if(cl)say(q,clock,`${m.p.l} scores through contact.`);} else { const n=zone===3?3:2; if(!fts(m,n)&&board()) again=true; if(cl) say(q,clock,`${m.p.l} to the line.`); } force=null; three=null; continue; }
        m.L.fga++; if(zone===3) m.L.tpa++;
        if(chance(pm)){ m.L.fgm++; if(zone===3)m.L.tpm++; m.L.pts+=pts; sc(pts);
          const pa=(zone===1?RIM_AST:zone===2?MID_AST:THR_AST)*clamp(1+(O.pass-70)*.006,.75,1.25)*clamp(1.12-(m.e.hnd-66)*.0075,.62,1.2)*(guard>1?.35:1); let by=null;
          if(chance(pa)){ by=wpick(O.pw.filter(x=>x[0]!==m)); by.L.ast++; } if(cl) say(q,clock,`${m.p.l} hits ${zone===3?"a three":zone===2?"a jumper":"at the rim"}${by?`, ${by.p.l} with the assist`:""}.`); }
        else { const bp=zone===3?.010:clamp((zone===1?.262:.122)*(1+(D.rimD-73)*.022),.03,.42); let bl=null; if(chance(bp)){ bl=wpick(D.bw); bl.L.blk++; } if(cl) say(q,clock,bl?`${bl.p.l} blocks ${m.p.l}.`:`${m.p.l} misses ${zone===3?"from three":"inside the arc"}.`); if(board()) again=true; }
        force=null; three=null;
      }
      off=def;
    }
    h.q.push(h.pts-h0);a.q.push(a.pts-a0);
  }
  for(let q=1;q<=4;q++){
    yield* period(720,q,4);
    if(live&&q===2&&!askedHalf){ askedHalf=true; const r=yield {kind:"half",us,them:us===h?a:h}; if(r&&r.tac){ for(const k in r.tac) us.tac[k]=(us.tac[k]||0)+r.tac[k]; } }
    if(live&&q===3&&!askedFoul){ const m=us.men.filter(x=>x.L.pf>=4&&!x.out&&x.tgt>=26).sort((x,y)=>y.p.ovr-x.p.ovr)[0]; if(m){ askedFoul=true; const r=yield {kind:"trouble",us,them:us===h?a:h,m}; m.force=r&&r.sit?-1.2:2.2; } }
    if(q===4){ while(h.pts===a.pts&&ot<6){ ot++; yield* period(300,4+ot,2); } }
  }
  if(h.pts===a.pts) h.pts++;
  for(const s of [h,a]) for(const m of s.men) if(m.L.min>0){ const L=m.L;L.gp=1;L.gs=m.start?1:0;L.min=Math.round(L.min);const d=[L.pts,L.orb+L.drb,L.ast,L.stl,L.blk].filter(x=>x>=10).length;L.dd=d>=2?1:0;L.td=d>=3?1:0; }
  return {hs:h.pts,as:a.pts,h,a,ot,q:[a.q,h.q],feed};
}
/* plays it out and answers its own questions */
function runGame(hid,aid,opt){ const g=playGame(hid,aid,opt); let r=g.next(); while(!r.done) r=g.next(null); return r.value; }
const boxOf=s=>s.men.filter(m=>m.L.min>0).sort((a,b)=>(b.L.gs-a.L.gs)||b.L.min-a.L.min).map(m=>[m.id].concat(SK.slice(2,18).map(k=>m.L[k])).concat([m.L.gs]));
/* ---------- injuries ---------- */
const INJ=[["ankle sprain",3,12,30],["knee soreness",2,8,22],["hamstring strain",6,18,16],["back spasms",2,9,12],["calf strain",5,14,10],["groin strain",4,12,8],["concussion",3,8,6],["finger fracture",10,24,5],["shoulder strain",6,20,6],["foot stress reaction",20,45,3],["torn meniscus",28,60,2],["torn ACL",85,120,.7],["torn Achilles",95,130,.45]];
function injuryRoll(m,t){ // units: days
  const p=m.p, risk=.031*(m.L.min/26)*clamp(1+(74-p.a.dur)*.030,.3,2.4)*(p.age>=33?1.25:1)*clamp(1-.085*(effLvl(t,"med")-2),.55,1.12)*(t.id===S.user&&S.plan==="rest"?.8:1);
  if(!chance(risk)) return; const x=wpick(INJ.map(i=>[i,i[3]])); let d=ri(x[1],x[2])*(hasTrait(p,"glass")?1.25:1)*(liveDev(p,"slow")?1.25:liveDev(p,"heal")?.8:1); d=Math.round(d*2.1/(1+.07*(effLvl(t,"med")-2)));
  p.inj=d;p.injD=x[0]; if(x[1]>=85){ shiftOVR(p,-ri(1,4),{ath:2.2,fin:1.2}); p.a.dur=c99(p.a.dur-ri(3,8)); }
  if(t.id===S.user) news(`${nameOf(p)} is out ${injTime(d)} with a ${x[0]}.`,"bad",p.id); else if(p.ovr>=86&&d>20) news(`${t.name} lose ${nameOf(p)} for ${injTime(d)} (${x[0]}).`,"lg",p.id);
}
const injTime=d=>d>=300?"for the season":d>=14?`about ${Math.round(d/7)} weeks`:plural(Math.max(1,Math.round(d)),"day");
