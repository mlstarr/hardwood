/* ============================================================
   Module 2: people — players, traits, coaches, scouts
   ============================================================ */
const r1=x=>Math.round(x*10)/10, r3_=x=>Math.round(x*1000)/1000;
const BODY=[0,[75,1.5,193,9],[77,1.5,205,10],[79.5,1.4,218,11],[81,1.3,232,13],[83.5,1.5,248,16]];
/* skill shapes. Every generated player starts as one of these, then gets roughed up. */
const ARCH={
 1:[["Floor general",{pas:14,hnd:10,iq:9,thr:1,fin:-3,ath:-4,rim:-16,orb:-14,drb:-10,str:-10,mid:2,ftr:5,per:0,stl:2,drw:-3},[19,.38,.24]],
    ["Scoring guard",{hnd:10,mid:9,thr:8,fin:3,ftr:7,drw:4,pas:3,iq:1,per:-6,rim:-16,orb:-14,drb:-10,str:-10,stl:-1,ath:1},[26,.41,.24]],
    ["Pest",{per:14,stl:14,ath:7,hnd:4,pas:4,iq:2,thr:-5,mid:-6,ftr:-4,fin:-1,rim:-10,orb:-8,drb:-5,str:-5,drw:-5},[15,.42,.32]]],
 2:[["Shooter",{thr:16,ftr:10,mid:6,iq:2,hnd:-2,pas:-3,fin:-5,drw:-6,per:-3,rim:-13,orb:-11,drb:-6,str:-6,stl:-2,ath:-4},[18,.62,.14]],
    ["Shot creator",{hnd:8,mid:10,thr:5,fin:4,drw:6,ftr:5,pas:2,iq:0,per:-4,rim:-12,orb:-10,drb:-6,str:-6,stl:0,ath:3},[26,.38,.24]],
    ["Two-way guard",{per:12,stl:7,thr:5,iq:4,ath:4,hnd:0,pas:0,mid:-3,fin:0,ftr:0,drw:-4,rim:-6,orb:-7,drb:-3,str:-3},[16,.48,.26]]],
 3:[["3-and-D wing",{thr:9,per:12,iq:4,stl:4,ath:2,ftr:1,fin:0,mid:-4,hnd:-7,pas:-7,drw:-6,rim:0,orb:-3,drb:1,str:0},[14,.58,.24]],
    ["Slasher",{fin:11,ath:12,drw:8,hnd:3,mid:0,thr:-7,ftr:-3,pas:-1,iq:-2,per:3,rim:0,orb:1,drb:2,stl:2,str:2},[21,.24,.42]],
    ["Point forward",{pas:9,hnd:6,iq:8,fin:3,mid:2,thr:0,ftr:0,drw:2,per:1,rim:-1,orb:0,drb:5,stl:1,ath:-1,str:1},[21,.32,.30]]],
 4:[["Stretch four",{thr:11,ftr:5,mid:4,iq:3,drb:4,fin:-1,rim:-2,orb:-3,per:-3,hnd:-5,pas:-3,drw:-4,stl:-4,ath:-4,str:1},[18,.52,.18]],
    ["Switchable big",{per:9,rim:7,ath:8,drb:6,orb:4,fin:5,stl:3,iq:2,thr:-6,mid:-7,ftr:-5,hnd:-5,pas:-3,drw:0,str:2},[15,.28,.40]],
    ["Bruiser",{fin:9,orb:9,drb:8,str:12,drw:8,mid:1,thr:-10,ftr:-4,hnd:-5,pas:-3,iq:0,per:-5,rim:3,stl:-4,ath:0},[20,.14,.42]]],
 5:[["Rim protector",{rim:17,drb:9,orb:7,fin:7,ath:4,str:5,iq:1,per:0,thr:-24,mid:-14,ftr:-12,hnd:-16,pas:-8,drw:0,stl:-6},[13,.03,.66]],
    ["Stretch five",{thr:6,mid:5,ftr:4,rim:5,drb:5,fin:2,iq:3,orb:-1,per:-4,hnd:-9,pas:-1,drw:-3,stl:-6,ath:-5,str:4},[19,.42,.22]],
    ["Hub",{pas:9,iq:9,fin:7,mid:6,drb:8,orb:5,str:8,drw:3,thr:-6,ftr:-1,hnd:-5,rim:1,per:-4,stl:-3,ath:-7},[21,.14,.36]],
    ["Lob threat",{fin:12,ath:13,orb:11,rim:9,drb:6,str:2,drw:3,iq:-4,thr:-26,mid:-16,ftr:-14,hnd:-16,pas:-12,per:-1,stl:-4},[13,.01,.78]]]};
for(const q in ARCH) for(const x of ARCH[q]) if(x[1].spd===undefined) x[1].spd=Math.round((x[1].ath||0)*.55+(x[1].per||0)*.15+[0,9,6,2,-4,-12][q]);
const TRAITS={
  motor:{name:"High motor",good:1,hidden:0,blurb:"Plays through the horn. Gets more out of himself than the measurables say."},
  gymrat:{name:"Gym rat",good:1,hidden:1,blurb:"First in the building. Develops faster than his age suggests."},
  film:{name:"Film junkie",good:1,hidden:1,blurb:"Sees the rotation before it happens. His feel climbs every year."},
  leader:{name:"Quiet leader",good:1,hidden:0,blurb:"The room follows him. Lifts everyone around him."},
  mentor:{name:"Mentor",good:1,hidden:0,blurb:"Takes the young guys under his wing. They develop faster with him around."},
  clutch:{name:"Clutch",good:1,hidden:1,blurb:"Bigger in the last five minutes than the first forty-three."},
  iron:{name:"Durable",good:1,hidden:1,blurb:"Plays eighty games and complains about the two he missed."},
  glass:{name:"Injury prone",good:0,hidden:1,blurb:"Something is always tight."},
  diva:{name:"Needs the ball",good:0,hidden:1,blurb:"Wants shots and wants to be paid. Sours quickly when either stops."},
  coasts:{name:"Coasts",good:0,hidden:1,blurb:"Peaks the year before a contract and disappears the year after."},
  coldshoulder:{name:"Cold shoulder",good:0,hidden:1,blurb:"Doesn't share reads. Young players around him develop slower."},
  fragile:{name:"Rattles",good:0,hidden:1,blurb:"Loses the thread when the game gets tight."},
  spring:{name:"Built for the playoffs",good:1,hidden:1,blurb:"Finds another level when the games count double."},
  shrinks:{name:"Shrinks in the playoffs",good:0,hidden:1,blurb:"The regular season flatters him."},
  sixth:{name:"Sixth man",good:1,hidden:1,blurb:"Better off the bench than most men are as starters. Doesn't mind it."},
  sulks:{name:"Sulks on the bench",good:0,hidden:1,blurb:"Start him or expect less of him."},
  heat:{name:"Heat check",good:0,hidden:1,blurb:"Two makes and the next one goes up from anywhere."},
  watcher:{name:"Loses his man",good:0,hidden:1,blurb:"Falls asleep off the ball. Defends worse than his tools."},
  road:{name:"Road shy",good:0,hidden:1,blurb:"A different player away from home."},
  shape:{name:"Arrives out of shape",good:0,hidden:1,blurb:"Needs until Christmas to find his legs, and tires first."},
  alone:{name:"Keeps to himself",good:0,hidden:1,blurb:"Lineups take longer to click with him in them."},
  reach:{name:"Reaches",good:0,hidden:0,blurb:"Fouls when he's beaten, and sometimes when he isn't."},
  careless:{name:"Careless with it",good:0,hidden:0,blurb:"Throws it away more than a man in his role should."}};
/* the first thing anybody notices, before they can put a name to it */
const TH={gymrat:["Lights on late","Security keeps asking who's still in the gym."],film:["Sits up front","Stops the tape and tells the coach what's coming."],clutch:["Wants the last one","Calls for the ball when the scrimmage is tied."],iron:["Never on the table","The trainers hardly know him."],glass:["Lots of tape","Spends a lot of time with the trainers for a man who isn't hurt."],diva:["Counting touches","He knew his shot total before the stat sheet came out."],coasts:["Picks his days","You can tell which practices he thinks matter."],coldshoulder:["Short with the kids","Waved off a rookie who asked him something."],fragile:["Quiet late","Went looking for a teammate when the scrimmage got close."],
  spring:["Different in big games","Every story about him is from a game that mattered."],shrinks:["Quiet in big games","His worst film is all from the biggest nights."],sixth:["Easy about his role","Didn't blink when he was put with the second unit."],sulks:["Checked the lineup","Saw he was with the second unit and stopped talking."],heat:["Fell in love with it","Made two in a row and took the next four."],watcher:["Ball watching","Lost his man twice in ten minutes of film."],road:["Better at home","The splits are hard to ignore."],shape:["Hands on his knees","First one bent over in conditioning."],alone:["Headphones on","Eats alone. Leaves alone."]};
const TX=[["clutch","fragile"],["iron","glass"],["spring","shrinks"],["sixth","sulks"],["leader","alone"],["mentor","coldshoulder"],["motor","coasts"]];
function rollTraits(p){
  p.traits=[]; const n=chance(.12)?3:chance(.30)?2:chance(.66)?1:0;
  for(let i=0;i<n;i++){ const g=chance(.5)?1:0, c=Object.keys(TRAITS).filter(k=>TRAITS[k].good===g&&!p.traits.includes(k)&&!(k==="mentor"&&p.age<27)&&!TX.some(x=>x.includes(k)&&x.some(q=>p.traits.includes(q)))); if(!c.length) continue; const k=pick(c); p.traits.push(k); if(k==="heat")p.ten.u=clamp(p.ten.u+1.5,9,36); if(k==="reach")p.ten.pf=clamp(p.ten.pf+1.1,2,8.5); if(k==="careless")p.ten.tv=clamp(p.ten.tv+1.8,7,22); }
}
const hasTrait=(p,k)=>!!(p&&(p.traits&&p.traits.includes(k)||p.tp&&p.tp.k===k));
const knownTraits=p=>(p.traits||[]).filter(k=>!TRAITS[k].hidden||(p.seen||[]).includes(k)||(p.team===S.user&&(p.tenure||0)>=2));
function revealTrait(p,k){ if(!hasTrait(p,k)) return false; p.seen=p.seen||[]; if(p.seen.includes(k)) return false; p.seen.push(k); return true; }
/* a hint first, most of the time; the name comes later */
function seeTrait(p,k){ if(!hasTrait(p,k)||(p.seen||[]).includes(k)) return null; p.hn=p.hn||[]; if(TH[k]&&!p.hn.includes(k)&&chance(.62)){ p.hn.push(k); return TH[k][1]; } revealTrait(p,k); return `${TRAITS[k].name}. ${TRAITS[k].blurb}`; }
function pickName(){
  for(let i=0;i<8;i++){ const f=pick(FIRST),l=pick(LAST); if(!S.names[f+l]){ S.names[f+l]=1; return [f,l]; } }
  return [pick(FIRST),pick(LAST)];
}
/* how far apart one man's skills are, set from the real league. Shooting and point-of-attack defense vary most, body and glass least. */
const SHARP=1.12, WOB={thr:9.5,per:9.5,mid:8.5,iq:7.5,stl:8.5,ftr:7.5,drw:7.5};
/* how much of the offense a man with these skills runs. Fitted to the real league: scoring and handle raise it, and so does being good. */
const useOf=p=>clamp(19.4+(p.ovr-75)*.19+Math.max(0,p.ovr-82)*.2+((p.a.fin+p.a.mid+p.a.drw)/3-65)*.206+(p.a.hnd-65)*.183-(p.a.per-65)*.065-(p.a.pas-65)*.058,9,37);
function makePlayer(pos,target,age,o){
  o=o||{}; const ar=o.arch||pick(ARCH[pos]); const [hm,hs,wm,ws]=BODY[pos]; const a={};
  for(const k of SKILLS) a[k]=clamp(62+ar[1][k]*SHARP+gauss(0,WOB[k]||6.5),25,99);
  a.sta=c99(gauss(74,8)); a.dur=c99(gauss(76,11));
  const [f,l]=o.name||pickName(), ht=o.ht||Math.round(gauss(hm,hs));
  const dh=clamp(ht-hm,-4,4); for(const [k,w] of [["rim",1.8],["drb",1],["orb",.8],["fin",.7],["per",pos<=3?.8:-.3],["spd",-1.5],["hnd",-1.1]]) a[k]=clamp(a[k]+dh*w,25,99); // size shows up in what he can do
  const p={id:S.nextId++,f,l,pos,pos2:pos===1?2:pos===5?4:chance(.5)?pos-1:pos+1,age,ht,wt:o.wt||Math.round(gauss(wm,ws)),ws:Math.round((ht+gauss(4.4,1.7))*4)/4,
    a,ovr:0,pot:0,exp:o.exp!==undefined?o.exp:Math.max(0,age-21),team:-1,tw:0,c:null,inj:0,injD:"",mor:ri(62,80),st:null,log:[],awards:[],tenure:0,
    ten:{u:clamp(gauss(ar[2][0],2.5),10,33),r3:clamp(ar[2][1]+gauss(0,.06),0,.85),rr:clamp(ar[2][2]+gauss(0,.05),.05,.85),pf:clamp(gauss(pos>=4?5.2:4.1,.8),2,8),tv:clamp(12.8-(a.iq-62)*.06-(a.hnd-66)*.03+gauss(0,1.5),7,20)},arch:ar[0],school:o.school||pick(SCHOOLS)[0],dr:null,
    wrk:c99(gauss(65,15)),chr:c99(gauss(68,15)),dev:chance(.02)?4:chance(.07)?3:chance(.22)?2:chance(.62)?1:0,ager:gauss(0,1)};
  p.ovr=computeOVR(pos,a); shiftOVR(p,target-p.ovr);
  p.ten.u=clamp(useOf(p)+gauss(0,2.6),9,36); p.ten.r3=clamp(p.ten.r3+(p.a.thr-62-ar[1].thr*SHARP)*.006,0,.85);
  p.pot=c99(Math.max(p.ovr,o.pot!==undefined?o.pot:p.ovr+Math.max(0,gauss(age<=22?8:age<=25?4:1,3))));
  setPos2(p); rollTraits(p); return p;
}
/* real men: skills come from the data; what they become is rolled fresh in every league */
const plainName=x=>x.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[.']/g,"").replace(/-/g," ").replace(/ (jr|sr|ii|iii|iv)$/,"").trim();
function setRealOpt(p){ const o=OPTS[plainName(p.f+" "+p.l)]; if(o&&p.c.k!=="rk"&&p.c.s.length===(+o.slice(1))-27+2) p.c.o=o[0]; }
function loadReal(r){
  const [f,l,t,tw,pp,b,ht,wt,ws,ex,dy,dk,co,a,td,c,h,inj,as,bd,shr]=r;
  const ag=b&&b!=="nan"?Math.floor((Date.UTC(2026,11,23)-Date.parse(b))/31557600000):25;
  const at={};ATTRS.forEach((k,i)=>at[k]=a[i]);
  const p={id:S.nextId++,f,l,pos:pp[0],pos2:pp[1]||(pp[0]===5?4:pp[0]===1?2:pp[0]),age:ag,ht,wt,ws:ws||null,a:at,ovr:0,pot:0,exp:ex,team:t,tw,c:null,inj:inj||0,injD:inj?"out for the season":"",mor:ri(64,80),st:null,log:[],awards:as?[{y:2026,t:"All-Star"}]:[],tenure:1,
    ten:{u:td[0],r3:td[1],rr:td[2],pf:td[3],tv:td[4]},school:co,dr:dy?{y:dy,p:dk}:null,real:h,wrk:c99(gauss(70,9)),chr:c99(gauss(72,8)),dev:chance(.05)?3:chance(.3)?2:1,ager:gauss(0,1),traits:[]};
  p.ovr=computeOVR(p.pos,at);
  if(c) p.c={s:c.slice(),k:dk&&dk<=30&&dy>=2023&&c.length<=5-(2027-dy)?"rk":c[0]<=2.5&&c.length===1?"m":"v",y:2026};
  p.bird=t; p.birdY=dy>=2024?ex+1:3;
  // only what the record shows: availability, minutes, play-by-play, award ballots. Nothing negative about character is ever guessed.
  p.bd=(bd||[]).filter(k=>BADGE[k]);
  if(bd) for(const k of ["clutch","leader"]) if(bd.includes(k)) p.traits.push(k);
  if(at.dur<=56&&ex>=3) p.traits.push("glass"); else if(at.dur>=92&&ex>=2&&at.sta>=80) p.traits.push("iron");
  if(at.orb>=78&&at.ath>=74||at.per>=86||bd&&(bd.includes("hustle")||bd.includes("chg"))) p.traits.push("motor");
  if(ex>=11&&p.ovr>=66) p.traits.push("mentor");
  p.seen=p.traits.slice();
  // Room to grow, from the record: age is most of it, then draft slot. Free-throw touch, active
  // hands and offensive rebounding predict a little more. Dunks and blocks predict nothing.
  const base=lerpT(ag,[19,20,21,22,23,24,25,26,27],[7,6.3,4.6,3.3,2.3,1.6,1,.6,.2]), ped=dk?clamp((22-dk)/20,-1,1)*.9:-1;
  const sig=((at.ftr-74)/14+(at.stl-66)/11+(at.orb-66)/11)*.45;
  const exp0=Math.max(0,base+(ag<=25?ped+sig:0)-(p.ovr-74)*.06), sup=gauss(0,ag<=22?3.8:ag<=25?2.6:.9); p.pot=c99(p.ovr+Math.max(0,exp0+sup)); p.pub=clamp(p.ovr+exp0+sup*.25+gauss(0,.8),p.ovr,99); p.kn=t>=0?clamp(ex*45+40,40,240)*(tw?.7:1):0; if(p.c&&!p.tw) setRealOpt(p);
  rollDev(p,1); // rolled fresh every league: what happens next, never a claim about the man
  if(ag>=33&&p.ovr>=80&&!hasDev(p,"ages")){ p.dv=p.dv.filter(d=>DT[d.k].gp!=="age"); giveDev(p,"ages",2); }
  if(t>=0&&(p.kn||0)>=70) for(const d of p.dv) if(!d.s&&chance(.22)) d.s=1;
  if(shr&&sum(shr)>=60) p.sh=shr; setPos2(p); p.arch=archOf(p); return p;
}
function archOf(p){
  const mean=avg(SKILLS.map(k=>p.a[k])); let best=null,bv=-1e9;
  for(const ar of ARCH[p.pos]){ let s=0,n=0; for(const k of SKILLS){ s+=(p.a[k]-mean)*ar[1][k]; n+=ar[1][k]*ar[1][k]; } s/=Math.sqrt(n); if(s>bv){bv=s;best=ar[0];} }
  return best;
}
/* ---------- positions ----------
   Everybody has a home. What it costs him to play anywhere else depends on size, length and
   skills, and for real players on how much of his time he actually spends there. The cost is in
   rating points: 0-1 is a second home, 2-3 fine for a while, 5 a stretch, 8+ don't. */
const LEN=[0,76.3,78,80.2,82.2,84.6];
function posCost(p,s){
  if(s===p.pos) return 0; const a=p.a, up=s>p.pos, L=p.ht+((p.ws||p.ht+4.5)-p.ht-4.5)*.45+(p.wt-215)*.02, gap=L-LEN[s];
  let c=.6+Math.max(0,-gap-.6)*(s===5?1.7:s===4?1.25:.95)+Math.max(0,gap-3.2)*(s<=2?.75:.35);
  const need=(v,m,w)=>{c+=Math.max(0,m-v)*w;};
  if(s===1){ need((a.hnd+a.pas)/2,75,.32); need(a.spd,60,.08); } if(s===2){ need(a.hnd,58,.13); need(a.spd,56,.08); need(Math.max(a.thr,a.mid),60,.09); need(a.per,50,.07); }
  if(s===3){ need(a.per,58,.09); need(Math.max(a.thr,a.fin),62,.10); need(a.ath,50,.06); if(p.pos===5) c+=2; }
  if(s===4){ need((a.drb+a.str)/2,62,.13); } if(s===5){ need((a.rim+a.drb+a.str)/3,72,.22); }
  c+=Math.max(0,Math.abs(s-p.pos)-1)*(up?1.6:1.3);
  if(p.sh){ const h=p.sh[s-1]; if(h>=20) c=Math.min(c*.3,.8); else if(h>=8) c=Math.min(c*.55,2.2); else if(h>=3) c*=.8; else c=Math.max(c+.6,1.8); }
  return Math.round(clamp(c,.3,14)*10)/10;
}
function posCosts(p){ if(p._pk===p.ovr+p.pos*100&&p._pc) return p._pc; p._pk=p.ovr+p.pos*100; p._pc=[0,1,2,3,4,5].map(s=>s?posCost(p,s):0); return p._pc; }
function setPos2(p){ p._pk=null; const c=posCosts(p); let b=0; for(let s=1;s<=5;s++) if(s!==p.pos&&(!b||c[s]<c[b])) b=s; p.pos2=b; }
const posAlso=p=>[1,2,3,4,5].filter(s=>s!==p.pos).map(s=>[s,posCosts(p)[s]]).filter(x=>x[1]<=4.2).sort((a,b)=>a[1]-b[1]);
const posStr=p=>[p.pos].concat(posAlso(p).filter(x=>x[1]<=2.2).map(x=>x[0])).sort((a,b)=>a-b).map(s=>POS[s]).join("/");
/* the cheapest way to line five men up */
const _SL=new Map();
function lineUp(ps){ // returns {c:total cost, s:[slot of each man], x:[his cost]}
  let key=""; for(const p of ps) key+=p.id+":"+p.ovr+"|"; const hit=_SL.get(key); if(hit) return hit;
  const C=ps.map(posCosts), D=new Array(32).fill(1e9), W=new Array(32).fill(0); D[0]=0;
  const bits=[0,1,1,2,1,2,2,3,1,2,2,3,2,3,3,4,1,2,2,3,2,3,3,4,2,3,3,4,3,4,4,5];
  for(let m=0;m<31;m++){ const i=bits[m]; if(D[m]>=1e9||i>=ps.length) continue; for(let s=0;s<5;s++) if(!(m>>s&1)){ const v=D[m]+C[i][s+1]+C[i][s+1]*C[i][s+1]*.04; if(v<D[m|1<<s]){D[m|1<<s]=v;W[m|1<<s]=s;} } }
  let m=31; const s=[0,0,0,0,0]; if(ps.length===5) for(let i=4;i>=0;i--){ s[i]=W[m]+1; m&=~(1<<W[m]); } const o={s,x:s.map((q,i)=>ps[i]?C[i][q]:0)}; o.c=sum(o.x); if(_SL.size>60000) _SL.clear(); _SL.set(key,o); return o;
}
/* ---------- staff ---------- */
const ROLES={HC:"Head coach",OC:"Offensive coordinator",DC:"Defensive coordinator",PD:"Player development",SD:"Scouting director"};
const OSCH={motion:{n:"Motion",d:"Cutting, passing, everybody touches it.",k:["pas","iq","fin"]},fiveout:{n:"Five-out",d:"Spacing first. Threes from every spot on the floor.",k:["thr","ftr","iq"]},
  helio:{n:"Heliocentric",d:"One star runs everything and the rest space for him.",k:["hnd","mid","thr"]},inside:{n:"Inside-out",d:"Paint touches, free throws, second chances.",k:["fin","orb","drw","str"]},
  push:{n:"Push the pace",d:"Run off every miss. Legs win.",k:["spd","ath","fin"]}};
const DSCH={drop:{n:"Drop",d:"The big stays home and guards the rim.",k:["rim","drb","str"]},switch:{n:"Switch everything",d:"Same size, no gaps. Needs men who guard up and down.",k:["per","spd","str"]},
  blitz:{n:"Blitz and recover",d:"Pressure the ball, gamble on hands and legs.",k:["stl","spd","per"]},zone:{n:"Zone looks",d:"Brains over legs. Hides weak defenders, leaks rebounds.",k:["iq","rim","stl"]}};
/* what a development coach is best at. It tilts the odds on traits of that kind. It never decides them. */
const PDS={shoot:{n:"shooting",b:"Best with shooters.",k:["shot","noshot","second"],w:"the shooting coach"},guard:{n:"defense",b:"Best with defenders.",k:["guard"],t:["watcher","reach"],w:"the defensive coach"},body:{n:"bodies",b:"Best at building bodies and keeping them.",k:["frame","legs","ages","slow"],w:"the strength program"},mind:{n:"decision-making",b:"Best at teaching the game.",k:["sees","habits","stuck","quick"],t:["heat","careless"],w:"the film sessions"}};
const pdSpec=t=>t&&t.staff&&t.staff.PD&&PDS[t.staff.PD.sp]||null;
const pdFits=(t,sp)=>roster(t).filter(p=>(p.dv||[]).some(d=>d.s&&!d.st&&PDS[sp].k.includes(d.k))||PDS[sp].t&&knownTraits(p).some(k=>PDS[sp].t.includes(k))).map(p=>p.l);
const makeCoach=(role,q)=>{ const c=makeCoach0(role,q); if(role==="PD") c.sp=pick(Object.keys(PDS)); return c; };
function makeCoach0(role,q){
  const [f,l]=pickName(), b=q||gauss(66,8);
  return {name:f+" "+l,role,off:c99(gauss(b+(role==="OC"?6:0),6)),def:c99(gauss(b+(role==="DC"?6:0),6)),dev:c99(gauss(b+(role==="PD"?8:0),7)),room:c99(gauss(b,9)),eye:c99(gauss(b+(role==="SD"?6:-4),8)),
    os:pick(Object.keys(OSCH)),ds:pick(Object.keys(DSCH)),tn:role==="HC"?[r1(gauss(0,1.5)),r3_(gauss(0,.03)),r3_(gauss(0,.018)),r3_(gauss(0,.009)),r1(gauss(0,.45)),r1(gauss(0,1.1))]:undefined,age:ri(37,64),sal:r2({HC:7,OC:1.6,DC:1.6,PD:1.1,SD:1.3}[role]*(.5+b/110)),yrs:ri(2,4)};
}
function realCoach(i){ const c=COACHES[i]; return {name:c[0],role:"HC",off:c[1],def:c[2],dev:c[3],room:c[4],eye:60,os:c[5],ds:c[6],age:ri(42,62),sal:r2(3+(c[1]+c[2]-120)/7),yrs:ri(2,4),tn:(TEND[i]||[]).slice()}; }
function makeScout(){ const [f,l]=pickName(); return {id:S.nextId++,name:f+" "+l,acc:c99(gauss(64,11)),eye:c99(gauss(64,13)),region:chance(.75)?pick(REGIONS):null,spec:chance(.35)?pick([[1,2],[3,4],[5]]):null,
  bias:{ath:gauss(0,1),school:gauss(0,.9),prod:gauss(0,1),flat:gauss(0,.8)},sal:.35}; }
const coachMean=(t,k)=>{const h=t.staff.HC,o=t.staff.OC,d=t.staff.DC;const v=x=>x?x[k]:48;return k==="off"?v(h)*.6+v(o)*.4:k==="def"?v(h)*.6+v(d)*.4:v(h);};
/* ---------- fit, mood ---------- */
function schemeFit(p,t){
  t=t||T(p.team); if(!t||!t.staff) return 50; const m=avg(SKILLS.map(k=>p.a[k]));
  const f=k=>avg(k.map(x=>p.a[x]))-m; const o=OSCH[t.os],d=DSCH[t.ds];
  return clamp(50+f(o.k)*1.5+f(d.k)*1.1,5,97);
}
const fitWord=f=>f>=70?"ideal":f>=56?"good":f>=42?"workable":f>=28?"awkward":"poor";
const moodWord=m=>m>=86?"thrilled":m>=72?"happy":m>=56?"content":m>=40?"restless":m>=25?"unhappy":"wants out";
function updateMorale(t){
  const lead=roster(t).filter(p=>hasTrait(p,"leader")).length, room=t.staff.HC?t.staff.HC.room:50;
  const rank=std(t).slice().sort((a,b)=>b.ovr-a.ovr).map(p=>p.id);
  for(const p of roster(t)){
    const want=[34,33,31,29,27,23,20,17,13,8,4,0,0,0,0][rank.indexOf(p.id)]||0, got=(t.min&&t.min[p.id])||0;
    const mins=clamp((got-want)*.9,-15,7), mk=marketSalary(p), paid=clamp((sal(p)-mk)/Math.max(4,mk)*12,p.c&&p.c.k==="rk"?-4:-12,7);
    const tgt=clamp(66+mins+paid+(winPct(t)-.5)*30+(room-62)/6+lead*1.2+(hasTrait(p,"diva")?-6:0)+(hasTrait(p,"sulks")&&!t.start.includes(p.id)?-7:0)+(hasTrait(p,"sixth")&&!t.start.includes(p.id)?4:0),5,99);
    p.mor=clamp(Math.round(p.mor+(tgt-p.mor)*.12+gauss(0,.8)),5,99);
  }
}
/* ---------- what people believe ----------
   p.pot is the truth and nobody in the league can see it. p.pub is the shared opinion.
   Each club has its own read: practice teaches a team about its own men day by day, pro
   scouting teaches it something about everybody else's, and every department is wrong
   in its own way. */
const hsh=(a,b,c)=>{ let x=Math.imul(a+11,73856093)^Math.imul(b+7,19349663)^Math.imul(c+3,83492791); x^=x>>>13; x=Math.imul(x,1274126177); x^=x>>>16; return (x>>>0)/4294967296; };
const hgs=(a,b,c)=>(hsh(a,b,c)+hsh(a+101,b,c)+hsh(a,b+211,c)+hsh(a,b,c+307)-2)*1.75; // a steady near-normal number for a pair
const pub=p=>p.pub===undefined?(p.pub=clamp(p.pot+hgs(p.id,1,9)*(p.age<=22?4:p.age<=25?2.6:1),p.ovr,99)):Math.max(p.pub,p.ovr);
const knows=p=>1-Math.exp(-(p.kn||0)/75); // days in our gym, weighted
function proEye(t){ return clamp(.16+((t.staff.SD?t.staff.SD.eye:50)-50)/130+(effLvl(t,"scout")-2)*.05,.08,.55); }
function readOf(t,p){ // {est, k}: this club's belief about where he tops out, and how sure it is
  if(p.age>=28) return {est:p.ovr,k:1}; const P0=pub(p), eye=(t.staff.PD?t.staff.PD.dev:50)*.5+(t.staff.HC?t.staff.HC.eye||60:50)*.5; let k,sd;
  if(p.team===t.id){ k=knows(p); sd=clamp(4.2-k*2.2-(eye-55)*.035,.8,4.6); }
  else if(t.id===S.user){ const r=S.vet&&S.vet[p.id]; k=r?Math.pow(r.k/100,.62):0; return {est:clamp((p.pot+(r?r.e:0)*2.2)*k+P0*(1-k),p.ovr,99),k}; }
  else { k=proEye(t); sd=4.6; }
  return {est:clamp((p.pot+hgs(t.id,p.id,S.gm?S.gm.start:1)*sd)*k+P0*(1-k),p.ovr,99),k};
}
/* extra rope for a young man: how far we think he can go, how far away he is, and who is asking.
   Below what everybody expected and the rope gets shorter. */
function rope(p,t){
  if(p.age>25||p.pot===undefined||!t.staff) return 0; const r=readOf(t,p), up=r.est-p.ovr, vs=r.est-pub(p); let v=clamp((up-2.5)*.42,0,5.5)*lerpT(p.age,[19,21,23,25],[1,.95,.6,.25]);
  if(r.est>=86) v*=1.4; else if(r.est<74) v*=.5; v+=clamp(vs*.55*(.3+r.k),-3.5,2.5)*(p.age<=23?1:.5); const own=OWN[t.id], md=t.id===S.user?(S.owner?S.owner.m:"playoffs"):t.mode==="rebuild"?"build":t.mode==="contend"?"winnow":"playoffs";
  return clamp(v*({build:1.25,frugal:1,playoffs:.65,winnow:.35}[md])*(own?.8+own[3]/300:1),-3.5,8);
}
/* ---------- badges ----------
   Skill badges are read live off the ratings, so a man earns and loses them.
   The second group is what a rating can't show: how he gets his points, whom he guards,
   how he finishes games. For real players those come from 2025-26 matchup data and this
   season's play-by-play; the young ones who follow can grow into them. */
const SB=[["per",87,"Lockdown","Smothers the man in front of him."],["rim",88,"Rim protector","Shooters see him before they see the rim."],["thr",84,"Sniper","Leave him and it's three points."],["pas",86,"Playmaker","Finds the shot nobody else saw."],
  ["fin",86,"Finisher","Converts at the rim through bodies."],["mid",87,"Midrange killer","Gets to his spot whenever he likes."],["hnd",88,"Handle","Nobody takes it from him."],["drw",87,"Foul magnet","Lives at the line."],["ftr",92,"Automatic","Free throws are free points."],
  ["stl",89,"Ball hawk","Every loose pass is his."],["orb",88,"Second chances","Keeps possessions alive."],["drb",87,"Glass cleaner","One shot and it's over."],["ath",89,"Explosive","Plays above everybody else."],["spd",90,"Speed to burn","Beats people down the floor and off the bounce."],["str",89,"Bulldozer","Moves people."],["iq",89,"Reads the floor","A step ahead of the play."]];
const BADGE={cover:{n:"Takes the toughest cover",k:"per",m:60,d:"Guards the other team's best scorer night after night."},lob:{n:"Lob threat",k:"fin",m:62,d:"Finishes above the rim. The defense can't leave him."},cut:{n:"Cutter",k:"fin",m:62,d:"Scores off the ball."},
  cs:{n:"Catch and shoot",k:"thr",m:66,d:"Feet set, ball in, ball gone."},pu:{n:"Pull-up shooter",k:"thr",m:66,d:"Makes threes off the dribble."},deep:{n:"Deep range",k:"thr",m:66,d:"Has to be picked up well beyond the arc."},
  chg:{n:"Takes charges",k:"iq",m:50,d:"Gives up his body for a stop."},late:{n:"Closes games",k:"iq",m:55,d:"Has produced late in close games this season."},edge:{n:"Plays with an edge",k:"iq",m:0,d:"Referees know him well. Among the league's leaders in technicals."},long:{n:"Long arms",k:"per",m:0,d:"Wingspan well beyond his height."}};
function badgesOf(p){
  const o=[]; for(const [k,m,n,d] of SB) if(p.a[k]>=m) o.push({n,d,g:p.a[k]>=m+7||p.a[k]>=97,v:p.a[k]-m+4}); o.sort((a,b)=>b.v-a.v);
  const e=(p.bd||[]).filter(k=>BADGE[k]&&p.a[BADGE[k].k]>=BADGE[k].m).map(k=>({n:BADGE[k].n,d:BADGE[k].d,e:1}));
  return o.slice(0,6).concat(e);
}
const hasB=(p,k)=>!!(p.bd&&p.bd.includes(k)&&p.a[BADGE[k].k]>=BADGE[k].m);
/* young men grow into a style */
function growBadge(p){ if(p.age>27||p.ovr<68||!chance(.16)) return; p.bd=p.bd||[]; if(p.bd.length>=4) return; const c=[p.pos<=4&&p.a.per>=82&&"cover",p.pos>=4&&p.a.fin>=80&&p.a.ath>=80&&"lob",p.a.thr>=80&&p.a.hnd>=78&&"pu",p.a.thr>=80&&p.a.hnd<78&&"cs",p.a.thr>=86&&"deep",p.a.fin>=80&&p.a.hnd<66&&"cut",p.a.iq>=84&&"late"].filter(k=>k&&!p.bd.includes(k)); if(!c.length) return; const k=pick(c); p.bd.push(k); if(p.team===S.user) news(`${nameOf(p)} has added something: ${BADGE[k].n.toLowerCase()}.`,"me",p.id); }
/* ---------- chemistry ----------
   Two halves. How long these five have actually played together, and whether their
   jobs fit. Worth a point or two a night either way, never more. */
const pk=(a,b)=>a<b?a+"-"+b:b+"-"+a;
const fam=(t,a,b)=>1-Math.exp(-((t.cm&&t.cm[pk(a,b)])||0)/450);
function roleFit(ps){ // ps: five players
  const n=(f)=>ps.filter(f).length, out=[]; let v=0; const ad=(x,s)=>{v+=x;out.push([x,s]);};
  const make=n(p=>p.a.pas>=74&&p.a.hnd>=72), shoot=n(p=>p.a.thr>=68), rim=n(p=>p.a.rim>=80), stop=n(p=>p.pos<=4&&p.a.per>=80), use=n(p=>p.ten.u>=25), roll=n(p=>p.pos>=4&&(hasB(p,"lob")||p.a.fin>=80&&p.a.ath>=76)), big=n(p=>p.pos>=4);
  if(!make) ad(-.30,"Nobody to run the offense"); else if(make>=2) ad(.14,"Two men who can run the offense");
  if(shoot>=4) ad(.22,"Four shooters on the floor"); else if(shoot<=1) ad(-.28,"The floor is cramped");
  if(rim) ad(.14,"Somebody behind the play at the rim"); else ad(-.16,"No one protecting the rim");
  if(stop) ad(.12,"A stopper for their best scorer"); else ad(-.08,"No stopper on the wing");
  if(use>=3) ad(-.20,"Three men who all need the ball"); else if(!use) ad(-.10,"No clear first option");
  if(roll&&make) ad(.12,"A passer and a finisher made for each other");
  const lu=lineUp(ps); if(ps.length===5&&lu.c>=6) ad(-clamp(lu.c*.022,.12,.4),`${ps[lu.x.indexOf(Math.max(...lu.x))].l} is playing out of position`); else if(ps.length===5&&ps.filter(p=>posAlso(p).filter(x=>x[1]<=2.2).length>=2).length>=3) ad(.10,"Interchangeable. They can switch everything");
  if(big>=3) ad(-.14,"Too much size, not enough speed"); else if(!big) ad(-.16,"Too small up front");
  return {v:clamp(v,-1,1),out};
}
function chemOf(t,ps){ let f=0,c=0,best=null,bv=-1; for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){ const x=fam(t,ps[i].id,ps[j].id); f+=x;c++; const m=(t.cm&&t.cm[pk(ps[i].id,ps[j].id)])||0; if(m>bv){bv=m;best=[ps[i],ps[j],m];} } f/=Math.max(1,c); const r=roleFit(ps); const al=ps.filter(p=>hasTrait(p,"alone")).length; return {fam:f,fit:r.v,out:r.out,best,v:clamp((f-.5)*.8+r.v*.8-al*.12,-1,1)}; }
const chemWord=v=>v>=.5?"clicking":v>=.2?"in sync":v>=-.1?"finding it":v>=-.4?"out of step":"strangers";
function seedChem(t){ t.cm=t.cm||{}; }
function fadeChem(t){ const keep=new Set(t.roster), o={}; for(const k in t.cm||{}){ const [a,b]=k.split("-").map(Number), v=Math.round(t.cm[k]*.62); if(keep.has(a)&&keep.has(b)&&v>=15) o[k]=v; } t.cm=o; }
const TNW=c=>{ const x=c&&c.tn; if(!x||!x.length) return []; const o=[]; if(x[0]>=1.6)o.push("plays fast"); else if(x[0]<=-1.6)o.push("slows it down"); if(x[1]>=.03)o.push("lives on threes"); else if(x[1]<=-.03)o.push("hunts twos"); if(x[2]>=.013)o.push("crashes the offensive glass"); else if(x[2]<=-.013)o.push("gets back instead of crashing the glass"); if(x[3]>=.008)o.push("gambles for steals"); else if(x[3]<=-.008)o.push("plays it safe on defense"); if(x[4]>=.45)o.push("goes deep into the bench"); else if(x[4]<=-.45)o.push("keeps a short rotation"); if(x[5]>=1.1)o.push("leans on his starters"); else if(x[5]<=-1.1)o.push("spreads the minutes"); return o; };
const coachLine=c=>{ const w=TNW(c); if(!w.length) return "No strong habits either way."; const s=w.length>1?w.slice(0,-1).join(", ")+" and "+w[w.length-1]:w[0]; return s[0].toUpperCase()+s.slice(1)+"."; };
/* ---------- synergies: shapes the headline number misses ---------- */
const SYN={
  pnr:{pos:[1,2,3],req:["hnd","pas","mid"],sum:20,name:"Pick-and-roll engine",hint:"Every coverage is wrong against him. Give him a screen and get out of the way.",e:"pass"},
  gravity:{pos:[1,2,3,4],req:["thr","ftr"],sum:20,name:"Gravity",hint:"Defenses guard him at the logo. Everyone else gets a cleaner look.",e:"space"},
  stretch:{pos:[4,5],req:["thr","rim"],sum:12,name:"Unicorn big",hint:"He pulls their center out of the paint and then blocks it at the other end.",e:"space"},
  roller:{pos:[4,5],req:["fin","ath","orb"],sum:22,name:"Vertical spacer",hint:"Weak-side help can't leave him. The lob is always there.",e:"rim"},
  stopper:{pos:[1,2,3,4],req:["per","ath","stl"],sum:22,name:"Point-of-attack stopper",hint:"Put him on their best guy and forget about it.",e:"stop"},
  anchor:{pos:[4,5],req:["rim","iq","drb"],sum:22,name:"Defensive anchor",hint:"He's talking the whole possession. Half his stops never show up in the box.",e:"def"},
  connector:{pos:[2,3,4],req:["iq","pas","per"],sum:20,name:"Connector",hint:"The ball never sticks when he's out there. We just win his minutes.",e:"pass"},
  garbage:{pos:[3,4,5],req:["orb","str"],sum:18,name:"Garbage man",hint:"Extra possessions every single night, and nobody draws up a play for him.",e:"glass"},
  foulbait:{pos:[1,2,3,4,5],req:["drw","ftr","hnd"],sum:26,name:"Lives at the line",hint:"He gets their big in foul trouble by the second quarter.",e:"rim"}};
function synOf(p){
  if(p._so===p.ovr&&p._sy) return p._sy; const m=avg(SKILLS.map(k=>p.a[k])); const out=[];
  for(const k in SYN){ const s=SYN[k]; if(!s.pos.includes(p.pos)) continue; const e=s.req.map(a=>p.a[a]-m*.55-30); if(e.every(v=>v>=2)&&sum(e)>=s.sum*.95) out.push(k); }
  p._so=p.ovr;p._sy=out.slice(0,3); return p._sy;
}
const knownSyn=p=>synOf(p).filter(k=>(p.synSeen||[]).includes(k));
function noticeSyn(p,t){
  for(const k of synOf(p)){ p.synSeen=p.synSeen||[]; if(p.synSeen.includes(k)) continue;
    if(chance(clamp(.05+((t.staff.HC?t.staff.HC.eye:50)-50)/500,.03,.14))){ p.synSeen.push(k); if(t.id===S.user) news(`The staff on ${POS[p.pos]} ${p.l}: ${SYN[k].hint}`,"me",p.id); } }
}
/* ---------- development traits ----------
   How a man grows, on top of how far he can go. Nobody is born with the label showing: the
   gym or a scout notices something first, and it firms up, fades, or turns out to be nothing.
   Even a confirmed one is a tendency. ok=0 means it never pays off, and nobody can tell.
   s: 0 unseen, 1 a hint, 2 confirmed. st: "hit" or "miss" once it has played out. fk: a false alarm. */
const DT={
  late:{n:"Late bloomer",g:1,gp:"when",w:13,a:[19,25],to:28,ok:.58,act:["work","int","med"],h:["Still room","Something in practice says he isn't finished. Hard to put a finger on it."],b:"Slow start. If it comes, it comes from about 23 on.",hit:"It came. He got there later than the others.",miss:"The leap everybody waited for never came."},
  quick:{n:"Quick study",g:1,gp:"when",w:8,a:[19,21],to:22,ok:.78,act:["int","tape"],h:["Picks things up","Shown something once, he had it by the next drill."],b:"Learns the league faster than most in his first years.",hit:"He was ready early.",miss:"The league moved faster than he did."},
  early:{n:"Early peak",g:-1,gp:"when",w:9,a:[19,22],to:25,ok:.68,act:["med","game","tape"],h:["Grown man already","He may be beating people with a body they haven't got yet."],b:"Good now. There may not be much more coming.",hit:"He leveled off, as the staff feared.",miss:"He kept climbing. The worry was wrong."},
  shot:{n:"Shot is coming",g:1,gp:"shot",w:10,a:[19,25],to:27,ok:.66,act:["work","tape"],h:["Clean stroke","The makes aren't there yet. The form is."],b:"Outside shooting should climb for a few years.",hit:"The shot arrived.",miss:"The form was fine. The shot never fell."},
  noshot:{n:"Shot won't travel",g:-1,gp:"shot",w:8,a:[19,24],to:27,ok:.7,act:["work","tape"],h:["Hitch in the release","Something catches at the top of his shot when he's rushed."],b:"The jumper tends to stay where it is.",hit:"The jumper never came around.",miss:"He rebuilt the shot. It's going in now."},
  frame:{n:"Growing into his body",g:1,gp:"body",w:8,a:[19,22],to:25,ok:.76,big:1,act:["med","game"],h:["Not done growing","Shoulders say there's another fifteen pounds coming."],b:"Strength, rebounding and rim work should rise as he fills out.",hit:"He filled out.",miss:"The weight never stuck."},
  sees:{n:"Seeing the floor",g:1,gp:"mind",w:7,a:[19,25],to:27,ok:.68,act:["tape","int"],h:["A pass early","Made a read in a scrimmage that surprised the bench."],b:"Passing, handle and awareness should keep coming.",hit:"He runs an offense now.",miss:"The reads never sped up."},
  guard:{n:"Learning to guard",g:1,gp:"def",w:7,a:[19,25],to:27,ok:.68,act:["game","work"],h:["Asks for the matchup","He's started asking for the toughest man in practice."],b:"His defense should climb for a few years.",hit:"He became a defender.",miss:"The effort was there. The stops weren't."},
  floor:{n:"Learns by playing",g:0,gp:"env",w:8,a:[19,24],to:26,act:["int","game"],h:["Better in games","Practice never tells you much about him. Games do."],b:"Grows faster with real minutes and slips without them."},
  swing:{n:"Boom or bust",g:0,gp:"env",w:7,a:[19,23],to:26,act:["tape","game"],h:["Two different players","Best man in the gym Monday. Couldn't find him Tuesday."],b:"His summers swing further than most, in both directions."},
  tuned:{n:"Tunes out coaches",g:-1,gp:"env",w:6,a:[19,25],to:28,fic:1,act:["int"],h:["Nods a lot","He agrees with everything the coaches say, then does what he did before."],b:"Good teaching doesn't help him the way it helps others.",miss:"He finally started listening."},
  habits:{n:"Bad habits",g:-1,gp:"mind",w:6,a:[19,25],to:28,fic:1,act:["tape","game"],h:["Same mistake twice","The staff has shown him the same clip three weeks running."],b:"His feel for the game isn't growing with the rest of him.",miss:"He cleaned it up."},
  stuck:{n:"Set in his ways",g:-1,gp:"when",w:5,a:[22,26],to:29,fic:1,act:["int","work"],h:["Same workout","His summer program hasn't changed since college."],b:"Improves more slowly than he should.",miss:"He changed the way he works."},
  heal:{n:"Comes back the same",g:1,gp:"heal",w:5,a:[19,33],to:40,act:["med"],h:["Heals fast","The trainers had him down for longer than that."],b:"Lost seasons cost him less than they cost other men."},
  slow:{n:"Slow to come back",g:-1,gp:"heal",w:5,a:[19,33],to:40,fic:1,act:["med"],h:["Careful on it","The trainers noticed him guarding an old injury."],b:"Injuries run longer and take more out of him."},
  ages:{n:"Ages well",g:1,gp:"age",w:7,a:[27,36],to:40,ok:.75,act:["med","work"],h:["Takes care of himself","Same weight he played at as a rookie."],b:"Should hold his level longer than most.",hit:"Still going when the others had stopped.",miss:"Time caught him after all."},
  second:{n:"Second act",g:1,gp:"age",w:5,a:[28,35],to:38,ok:.72,act:["work","tape"],h:["Working on something","Staying late on spot-up threes. That was never his game."],b:"Trades legs for craft: the shot and the reads improve as the speed goes.",hit:"He found a second way to play.",miss:"The new game never took."},
  legs:{n:"Losing his legs",g:-1,gp:"age",w:6,a:[27,33],to:38,ok:.7,act:["med","game"],h:["Half a step","Testing was down a touch this fall. Could be nothing."],b:"The decline may start early, and in the legs first.",hit:"The legs went early.",miss:"The legs held up. False alarm."}};
const DVG=[["thr",1.8],["mid",.9],["ftr",.7]], FRG=[["str",2.2],["drb",1.1],["rim",1.1],["fin",.8],["orb",.6]], SEG=[["pas",1.7],["hnd",1.1],["iq",1.1]], GDG=[["per",1.8],["stl",.7],["iq",.4]];
const DKEY={shot:"thr",noshot:"thr",frame:"str",sees:"pas",guard:"per"};
function rollDev(p,real){
  p.dv=[]; const ag=Math.floor(p.age); let n=ag<=24?(chance(.18)?2:chance(.52)?1:0):ag<=27?(chance(.38)?1:0):(chance(.34)?1:0); const used=new Set();
  while(n-->0){ const c=Object.keys(DT).filter(k=>{ const d=DT[k]; return ag>=d.a[0]-(d.a[0]===19?2:0)&&ag<=d.a[1]&&!used.has(d.gp)&&!(real&&d.fic)&&!(d.big&&p.pos<3)&&!(k==="shot"&&p.a.thr>=80)&&!(k==="noshot"&&p.a.thr>=70)&&!(k==="early"&&p.ovr>=88)&&!(k==="legs"&&hasDev(p,"ages")); }); if(!c.length) return;
    const k=wpick(c.map(k=>[k,DT[k].w])); used.add(DT[k].gp); giveDev(p,k); }
}
function giveDev(p,k,s){ const d=DT[k], o={k,s:s||0,ok:d.ok===undefined||chance(d.ok)?1:0,y:0}; if(DKEY[k]) o.v=p.a[DKEY[k]]; p.dv=p.dv||[]; p.dv.push(o);
  // a real late bloomer is better in the end than anybody's grade says, and an early peak is worse
  if(p.age<=25){ if(k==="late"&&o.ok) p.pot=c99(p.pot+3.5); if(k==="early"&&o.ok) p.pot=c99(Math.max(p.ovr,p.pot-3)); } return o; }
const devOf=(p,k)=>(p.dv||[]).find(d=>d.k===k&&!d.fk);
const hasDev=(p,k)=>!!devOf(p,k), liveDev=(p,k)=>{ const d=devOf(p,k); return d&&!d.st?d:null; };
/* somebody is watching: the gym, a scout on the road, a workout. Returns what they came back with. */
function seeDev(p,pw0,act,eye,spec){ let pw=pw0;
  if(p.dv===undefined) return null; const fit=d=>!act||DT[d.k].act.includes(act);
  for(const d of p.dv){ if(d.st||d.s>=2||!fit(d)||p.age<DT[d.k].a[0]-3) continue; pw=pw0*(spec&&spec.k.includes(d.k)?1.6:1);
    if(d.s===0){ if(chance(pw)){ if(!act&&chance(.12)||act&&chance(.08)){ d.s=2; return {d,t:`${DT[d.k].n}. ${DT[d.k].b}`,v:DT[d.k].g,full:1}; } d.s=1; return {d,t:DT[d.k].h[1],v:DT[d.k].g,h:1}; } }
    else if(chance(pw*(act?.45:.34))){ if(d.fk){ d.st="fade"; return {d,t:`${DT[d.k].h[0]}? The staff has looked again and there's nothing to it.`,v:0,fade:1}; } d.s=2; return {d,t:`${DT[d.k].n}. ${DT[d.k].b}`,v:DT[d.k].g,full:1}; } }
  // and sometimes people see things
  if(p.age<=26&&!p.dv.some(d=>d.fk||d.s===1)&&chance(pw*clamp(.42-(eye||60)*.0035,.08,.26))){ const c=["late","quick","early","shot","noshot","sees","guard"].filter(k=>!hasDev(p,k)&&p.age<=DT[k].a[1]&&!(k==="shot"&&p.a.thr>=80)&&!(k==="noshot"&&p.a.thr>=70)&&(!act||DT[k].act.includes(act))); if(c.length){ const d={k:pick(c),s:1,ok:0,y:0,fk:1}; p.dv.push(d); return {d,t:DT[d.k].h[1],v:DT[d.k].g,h:1}; } }
  return null;
}
/* what it does to his summer. Called before the year's change is applied. */
function devPre(p,d,ms,coach){
  let x; const mp=(p.st&&p.st.min)||0, a=p.age;
  if(x=liveDev(p,"late")){ if(a<=22) d-=1; else if(x.ok&&a<=28) d+=1.7*(ms<.35?1:.4); }
  if(x=liveDev(p,"quick")) d+=x.ok?1.3:0;
  if(x=liveDev(p,"early")){ if(a<=21) d+=.8; else if(x.ok&&d>0) d=d*.45-.3; }
  if(liveDev(p,"swing")&&a<=26) d+=gauss(0,2.6);
  if(liveDev(p,"floor")&&a<=26) d+=clamp((mp+(p.glW||0)*45-1150)/650,-1.3,1.1);
  if(liveDev(p,"tuned")) d-=Math.max(0,coach)+.25;
  if(liveDev(p,"stuck")&&d>0) d*=.55;
  if((x=liveDev(p,"ages"))&&a>=29&&d<0) d*=x.ok?.5:a<33?.7:1.15;
  if((x=liveDev(p,"legs"))&&a>=28) d-=x.ok?.9:0;
  return d;
}
function devPost(p,before,ms,d,t){
  if(!p.dv||!p.dv.length) return; const a=p.age, bump=(G,k)=>{ for(const [q,v] of G) p.a[q]=c99(p.a[q]+v*k); }; let ch=0, x;
  const eyes=t&&t.staff.PD?t.staff.PD.dev:50, sp=pdSpec(t), q=clamp((eyes-40)/35,.4,1.3);
  if(x=liveDev(p,"shot")){ bump(DVG,x.ok?1:.1); ch=1; }
  if(x=liveDev(p,"noshot")){ if(p.a.thr>before.thr) p.a.thr=x.ok?before.thr+(p.a.thr-before.thr)*.15:p.a.thr; ch=1; }
  if(x=liveDev(p,"frame")){ bump(FRG,x.ok?1:.1); ch=1; }
  if(x=liveDev(p,"sees")){ bump(SEG,x.ok?1:.1); ch=1; }
  if(x=liveDev(p,"guard")){ bump(GDG,x.ok?1:.1); ch=1; }
  if(liveDev(p,"habits")&&p.a.iq>before.iq){ p.a.iq=before.iq; ch=1; }
  if((x=liveDev(p,"second"))&&a>=30){ if(x.ok) bump([["thr",1.3],["iq",1.1],["mid",.8],["pas",.5]],1); ch=1; }
  if((x=liveDev(p,"legs"))&&x.ok&&a>=28) bump([["ath",-1],["spd",-1.1]],1);
  if(ch){ for(const k of SKILLS) p.a[k]=c99(p.a[k]); p.ovr=computeOVR(p.pos,p.a); }
  for(const o of p.dv.slice()){ if(o.st) continue; const D=DT[o.k]; o.y++; let st=null; const mt=sp&&sp.k.includes(o.k);
    if(mt&&!o.fk){ o.cy=(o.cy||0)+1; if(D.ok&&(D.g>0?!o.ok:o.ok)&&chance((D.g>0?.10:.055)*q)){ o.ok=D.g>0?1:0; o.hp=1; } } else o.cy=0;
    if(o.fk){ if(o.y>=1&&chance(.5)||a>D.to){ o.st="fade"; tellDev(p,o,"fade"); } continue; }
    // a lost season can take it away for good, and great teaching sometimes finds it
    if(D.g>0&&D.ok&&o.ok&&ms>.5&&chance(.28)) o.ok=0; else if(D.g>0&&D.ok&&!o.ok&&eyes>=82&&chance(.08)) o.ok=1;
    if(o.k==="late"){ if(a>=23) o.c=(o.c||0)+(p.ovr-before.ovr); if((o.c||0)>=6) st="hit"; else if(a>=28||!o.ok&&a>=25&&chance(.25)) st="miss"; }
    else if(o.k==="quick"){ if(a>=22) st=o.ok?"hit":"miss"; }
    else if(o.k==="early"){ if(a>=24) st=o.ok?"hit":"miss"; }
    else if(o.k==="noshot"){ if(!o.ok&&a>=22&&chance(.38)){ st="miss"; p.a.thr=c99(p.a.thr+ri(3,7)); p.a.ftr=c99(p.a.ftr+2); p.ovr=computeOVR(p.pos,p.a); } else if(a>=27) st=p.a.thr-o.v<5?"hit":"miss"; }
    else if(DKEY[o.k]){ const g=p.a[DKEY[o.k]]-o.v; if(g>=(o.ok?7:11)) st="hit"; else if(a>=D.to||!o.ok&&o.y>=2&&chance(.32)) st=g>=(o.ok?5:9)?"hit":"miss"; }
    else if(o.k==="ages"){ if(a>=36&&o.ok) st="hit"; else if(!o.ok&&a>=33) st="miss"; }
    else if(o.k==="second"){ if(a>=33) st=o.ok?"hit":"miss"; }
    else if(o.k==="legs"){ if(a>=32) st=o.ok?"hit":"miss"; }
    else if(["tuned","habits","stuck"].includes(o.k)){ if(chance(.09+(mt?.06*q:0)+(p.wrk-66)*.002+(t&&roster(t).some(q=>q!==p&&hasTrait(q,"mentor"))?.06:0))) st="miss"; }
    else if(a>D.to) st="gone";
    if(st){ const was=o.s; o.st=st; if(st==="gone") continue; if(o.hp||["habits","stuck"].includes(o.k)&&mt&&st==="miss") o.why=sp?sp.w:""; if(st==="hit"||was>0) o.s=2; if(was>0||p.team===S.user) tellDev(p,o,st); }
    else if(p.team===S.user&&o.s<2&&(o.k==="late"&&a>=23&&p.ovr-before.ovr>=3||DKEY[o.k]&&D.g>0&&o.ok&&o.y>=1)&&chance(.4)){ o.s=2; tellDev(p,o,"full"); }
  }
  // nothing is settled: a confirmed read can go back to being a question, and come back
  for(const o of p.dv){ if(o.s!==2||o.st||!DT[o.k].ok) continue; const was=o.q; if(o.q) o.q=chance(o.ok?.3:.7)?1:0; else if(chance(o.ok?.14:.4)) o.q=1; if(!!was!==!!o.q&&p.team===S.user) news(o.q?`The staff isn't so sure about ${nameOf(p)} anymore. "${DT[o.k].n}" is back to being a question.`:`The staff is back to believing it about ${nameOf(p)}: ${DT[o.k].n.toLowerCase()}.`,"me",p.id); }
  if(p.pot<p.ovr) p.pot=p.ovr;
  if((x=liveDev(p,"late"))&&x.ok&&a>=22&&a<=27) p.pot=c99(p.pot+1.4); if((x=liveDev(p,"early"))&&x.ok&&a>=22) p.pot=c99(Math.max(p.ovr,p.pot-1.6));
}
function tellDev(p,o,how){ if(p.team!==S.user&&!(how==="hit"&&p.ovr>=80)) return; const D=DT[o.k], me_=p.team===S.user, N=nameOf(p);
  const why=me_&&o.why&&o.cy&&(D.g>0?how==="hit":how==="miss")?`${["","One summer","Two summers","Three summers"][o.cy]||"Years"} with ${o.why} made the difference. `:"";
  const m=how==="hit"?`${N}: ${why}${D.hit}`:how==="miss"?`${N}: ${why}${D.miss}`:how==="fade"?`${N}: "${D.h[0].toLowerCase()}" turned out to be nothing.`:how==="full"?`${N} is what the staff suspected: ${D.n.toLowerCase()}. ${D.b}`:`From practice on ${N}: ${D.h[1]}`;
  if(m) news(m,me_?(how==="fade"||how==="hint"?"me":(D.g>=0)===(how!=="miss")?"win":"bad"):"lg",p.id); }
/* our own gym, once a week */
function gymTalk(t){ let said=0; const e=t.staff.PD?t.staff.PD.dev:50; for(const p of shuffle(roster(t).slice())){ if((p.kn||0)<35||said) continue; const r=seeDev(p,.05*clamp(e/66,.6,1.4)*(p.inj>0?.4:1),null,e,pdSpec(t)); if(r){ said=1; tellDev(p,r.d,r.full?"full":r.fade?"fade":"hint"); continue; } if(chance(.03)){ const k=(p.traits||[]).find(k=>TRAITS[k].hidden&&!(p.seen||[]).includes(k)); if(k){ const x=seeTrait(p,k); if(x){ said=1; news(`From practice on ${nameOf(p)}: ${x}`,"me",p.id); } } } } }
/* what the file shows */
function devCard(p){ const o=[]; if(p.tp&&p.pro!==false&&(p.team===S.user||S.vet&&S.vet[p.id]&&S.vet[p.id].k>=45)){ const X=phOf(p.tp.k); o.push({c:X.good?"tell":"warn",n:X.name,t:(PHW[p.tp.k]||X.blurb)+" It could pass or it could stick.",ph:1}); } for(const d of p.dv||[]){ const D=DT[d.k]; if(!d.s||d.st==="fade"||d.st==="gone") continue; if(d.st) o.push({c:"",n:D.n,t:d.st==="hit"?D.hit:D.miss,past:1}); else if(d.s===2) o.push({c:d.q?"hintn":D.g>0?"tell":D.g<0?"warn":"",n:D.n,t:d.q?D.b+" The staff has started to wonder.":D.b,q:d.q}); else o.push({c:"hintn",n:D.h[0]+"?",t:D.h[1],hint:1}); }
  for(const k of p.hn||[]) if(!knownTraits(p).includes(k)&&TH[k]) o.push({c:"hintn",n:TH[k][0]+"?",t:TH[k][1],hint:1}); return o; }
/* ---------- phases ----------
   Something he's going through. It counts while it lasts, it starts for a reason, and what happens
   around him decides whether it sticks, passes, or turns an old trait around. */
const PH={hot:{name:"Seeing it well",good:1,blurb:"Everything is going in right now."},slump:{name:"In a slump",good:0,blurb:"The shot has left him for the moment."}};
const PHW={sulks:"Unhappy about his role.",alone:"Has gone quiet around the team.",coasts:"The new contract may have taken an edge off.",heat:"Has fallen in love with his own shot.",watcher:"Losing his man on a losing team.",film:"A veteran has him watching tape.",gymrat:"A veteran has him in early.",motor:"Winning has him running harder.",sixth:"Taking to the bench role.",leader:"Younger teammates have started listening to him."};
const phOf=k=>PH[k]||TRAITS[k];
function phaseCand(p,t){ const o=[], st=t.start.includes(p.id), got=(t.min&&t.min[p.id])||0, r=roster(t), men=r.some(q=>q!==p&&(q.traits||[]).includes("mentor")), lead=r.some(q=>q!==p&&(q.traits||[]).includes("leader")), wp=t.w+t.l>15?winPct(t):.5;
  if(!p.real){ if(!st&&p.mor<50) o.push(["sulks",3]); if(p.mor<42) o.push(["alone",1.2]); if(p.c&&p.c.y===S.year&&p.c.s.length>=3&&p.c.k==="v") o.push(["coasts",1]); if(p.ten.u>=24) o.push(["heat",1]); if(st&&p.age<=24&&wp<.4) o.push(["watcher",1.2]); }
  if(men&&p.age<=25) o.push(["film",1],["gymrat",1]); if(lead&&wp>.58) o.push(["motor",1.2]); if(!st&&got>=17&&p.mor>=60) o.push(["sixth",1.2]); if(p.mor>=74&&p.age>=27&&(p.tenure||0)>=2) o.push(["leader",.6]);
  if(got>=18) o.push(["hot",1],["slump",1]);
  return o.filter(([k])=>PH[k]||!(p.traits||[]).includes(k)&&!TX.some(x=>x.includes(k)&&x.some(q=>(p.traits||[]).includes(q)))); }
function phaseTick(t){ const mine=t.id===S.user, tell=(p,m,g)=>{ if(mine) news(m,g>0?"win":g<0?"bad":"me",p.id); };
  for(const p of roster(t)){ if(!p.traits) p.traits=[];
    if(p.tp){ const k=p.tp.k,X=phOf(k); if(p.inj>0||--p.tp.w>0) continue; const still=phaseCand(p,t).some(c=>c[0]===k); p.tp=null;
      if(PH[k]){ if(chance(.18)){ p.a.thr=c99(p.a.thr+(X.good?2:-2)); p.ovr=computeOVR(p.pos,p.a); if(p.pot<p.ovr)p.pot=p.ovr; tell(p,X.good?`${nameOf(p)} has cooled off, but some of the shooting looks real.`:`${nameOf(p)} is out of his slump, though the shot isn't quite what it was.`,X.good?1:-1); } else tell(p,X.good?`${nameOf(p)} has cooled off.`:`${nameOf(p)} has shot his way out of it.`,0); }
      else if(chance(still?.42:.08)){ p.traits.push(k); if(mine) revealTrait(p,k); tell(p,`It has stuck with ${nameOf(p)}: ${X.name.toLowerCase()}. ${X.blurb}`,X.good?1:-1); }
      else tell(p,`${nameOf(p)}: ${X.name.toLowerCase()}? It passed.`,0); continue; }
    if(p.inj>0) continue;
    if(chance(.013)){ const c=phaseCand(p,t); if(c.length){ const k=wpick(c); p.tp={k,w:PH[k]?ri(3,7):ri(9,20)}; tell(p,`${nameOf(p)}: ${PHW[k]||phOf(k).blurb} It may pass.`,0); } continue; }
    // the ones he already has can turn, too
    if(!p.real&&p.traits.length&&chance(.009)){ const sp=pdSpec(t), hp=sp&&sp.t&&p.traits.find(k=>sp.t.includes(k)&&chance(.6)), good=hp||p.mor>=68&&(p.tenure||0)>=1, bad=!hp&&p.mor<38; if(!good&&!bad) continue; const c=p.traits.filter(k=>TRAITS[k].good===(good?0:1)&&!["glass","iron","mentor"].includes(k)); if(!c.length) continue; const k=hp||pick(c); p.traits=p.traits.filter(x=>x!==k); if(k==="heat")p.ten.u=clamp(p.ten.u-1.5,9,36); if(k==="reach")p.ten.pf=clamp(p.ten.pf-1.1,2,8.5); if(k==="careless")p.ten.tv=clamp(p.ten.tv-1.8,7,22); if((p.seen||[]).includes(k)||(p.hn||[]).includes(k)||!TRAITS[k].hidden) tell(p,good?`${hp?`The work with ${sp.w} paid off. `:""}${nameOf(p)} has grown out of it: no more "${TRAITS[k].name.toLowerCase()}".`:`${nameOf(p)} has lost something: "${TRAITS[k].name.toLowerCase()}" doesn't fit him anymore.`,good?1:-1); p.seen=(p.seen||[]).filter(x=>x!==k); p.hn=(p.hn||[]).filter(x=>x!==k); } } }
