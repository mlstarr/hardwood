/* ============================================================
   THE FRONT OFFICE: HARDWOOD — a pro basketball front-office simulation
   Module 1: core utilities, constants, the league
   ============================================================ */
const APP_VERSION="0.12";
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);
  t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
let RNG=mulberry32(12345);
const rnd=()=>RNG(), ri=(a,b)=>a+Math.floor(RNG()*(b-a+1)), rf=(a,b)=>a+RNG()*(b-a);
const pick=a=>a[Math.floor(RNG()*a.length)], chance=p=>RNG()<p;
function gauss(mu,sd){let u=0,v=0;while(!u)u=RNG();while(!v)v=RNG();return mu+sd*Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
function wpick(pairs){let t=0;for(const p of pairs)t+=p[1];let r=RNG()*t;for(const p of pairs){r-=p[1];if(r<=0)return p[0];}return pairs[pairs.length-1][0];}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(RNG()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const clamp=(v,a,b)=>v<a?a:v>b?b:v, c99=v=>clamp(Math.round(v),25,99);
const sum=a=>a.reduce((x,y)=>x+y,0), avg=a=>a.length?sum(a)/a.length:0;
const lerpT=(x,xs,ys)=>{if(x<=xs[0])return ys[0];for(let i=1;i<xs.length;i++)if(x<=xs[i])return ys[i-1]+(ys[i]-ys[i-1])*(x-xs[i-1])/(xs[i]-xs[i-1]);return ys[ys.length-1];};
/* money is held in millions throughout */
const fmtM=n=>(n<0?"-":"")+"$"+Math.abs(n).toFixed(1)+"M";
const ordinal=n=>{const s=["th","st","nd","rd"],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0]);};
const pct1=n=>(n*100).toFixed(1), p3=n=>isFinite(n)?n.toFixed(3).replace(/^0/,""):"—";
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const plural=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
const seasonName=y=>`${y-1}-${String(y).slice(2)}`;
const htStr=h=>`${Math.floor(h/12)}-${h%12}`;

/* ---------- positions and skills ---------- */
const POS=["","PG","SG","SF","PF","C"];
const POSNAME=["","Point guard","Shooting guard","Small forward","Power forward","Center"];
const ATTRS=["fin","mid","thr","ftr","drw","hnd","pas","iq","orb","drb","per","rim","stl","ath","spd","str","sta","dur"];
const SKILLS=ATTRS.slice(0,16);
const ATTRNAME={fin:"Finishing",mid:"Midrange",thr:"Three-point",ftr:"Free throws",drw:"Draws contact",hnd:"Ball handling",pas:"Passing",
  iq:"Court awareness",orb:"Offensive boards",drb:"Defensive boards",per:"Perimeter defense",rim:"Rim protection",stl:"Active hands",ath:"Leaping and burst",spd:"Speed",str:"Strength",sta:"Stamina",dur:"Durability"};
const ATTRGROUPS=[["Scoring",["fin","mid","thr","ftr","drw"]],["Creation",["hnd","pas","iq"]],["Defense",["per","rim","stl"]],["Glass and body",["orb","drb","spd","ath","str","sta","dur"]]];
/* The headline number is only ever computed from the skills themselves, so
   the two can never drift apart. Five parts broad ability, three parts what
   a man does best: the league pays for spikes. */
const _W={};for(let p=1;p<=5;p++){const o=OVRW[p];_W[p]={w:SKILLS.map(k=>o.w[k]),off:o.off,gain:o.gain,rel:SKILLS.map(k=>o.w[k]>=.025)};}
function rawOVR(pos,a){
  const W=_W[pos]; let s=0; const t=[];
  for(let i=0;i<16;i++){ const v=a[SKILLS[i]]; s+=W.w[i]*v; t.push(W.rel[i]?v:0); }
  t.sort((x,y)=>y-x);
  return W.off+W.gain*(.7*s+.3*(t[0]+t[1]+t[2]+t[3]+t[4])/5);
}
const computeOVR=(pos,a)=>clamp(Math.round(rawOVR(pos,a)),25,99);
const LEAN=.018;
function shiftOVR(p,d,weights){ // move a man's skills until the number moves by d
  const goal=clamp(rawOVR(p.pos,p.a)+d,26,99); const g=_W[p.pos].gain; const mn=avg(SKILLS.map(k=>p.a[k])),lean={}; for(const k of SKILLS) lean[k]=weights&&d>0?clamp(1+(p.a[k]-mn)*LEAN,.35,1.8):1; // men get better at what they're already good at
  for(let it=0;it<8;it++){
    const gap=goal-rawOVR(p.pos,p.a); if(Math.abs(gap)<.35) break;
    for(const k of SKILLS){ const w=(weights&&weights[k]!==undefined?weights[k]:1)*lean[k]; p.a[k]=clamp(p.a[k]+gap/g*w,25,99); }
  }
  for(const k of SKILLS) p.a[k]=c99(p.a[k]);
  p.ovr=computeOVR(p.pos,p.a);
}

/* ---------- the thirty ---------- */
// city, nickname, abbr, conf(0 E,1 W), div, colour, market, arena, mandate, facilities[train,med,scout,analytics,arena]
const TEAMS=[
["Atlanta","Hawks","ATL",0,2,"#C8102E",1.04,"State Farm Arena","playoffs",[3,2,2,2,3]],
["Boston","Celtics","BOS",0,0,"#007A33",1.18,"TD Garden","winnow",[3,3,2,3,2]],
["Brooklyn","Nets","BKN",0,0,"#1D1D1F",1.12,"Barclays Center","build",[3,3,2,3,3]],
["Charlotte","Hornets","CHA",0,2,"#1D1160",.88,"Spectrum Center","build",[2,2,2,2,2]],
["Chicago","Bulls","CHI",0,1,"#CE1141",1.22,"United Center","frugal",[3,2,1,2,3]],
["Cleveland","Cavaliers","CLE",0,1,"#6F263D",.94,"Rocket Arena","winnow",[2,2,2,3,2]],
["Dallas","Mavericks","DAL",1,5,"#00538C",1.14,"American Airlines Center","playoffs",[2,2,2,2,2]],
["Denver","Nuggets","DEN",1,3,"#0E2240",.98,"Ball Arena","winnow",[2,2,2,2,2]],
["Detroit","Pistons","DET",0,1,"#1D42BA",.96,"Little Caesars Arena","playoffs",[3,2,2,2,3]],
["Golden State","Warriors","GSW",1,4,"#1D428A",1.32,"Chase Center","winnow",[3,3,2,3,4]],
["Houston","Rockets","HOU",1,5,"#CE1141",1.12,"Toyota Center","winnow",[3,2,2,3,2]],
["Indiana","Pacers","IND",0,1,"#002D62",.88,"Gainbridge Fieldhouse","playoffs",[2,2,2,2,2]],
["LA","Clippers","LAC",1,4,"#C8102E",1.12,"Intuit Dome","playoffs",[3,3,2,3,4]],
["Los Angeles","Lakers","LAL",1,4,"#552583",1.36,"Crypto.com Arena","winnow",[3,3,2,2,3]],
["Memphis","Grizzlies","MEM",1,5,"#5D76A9",.80,"FedExForum","build",[2,2,3,3,2]],
["Miami","Heat","MIA",0,2,"#98002E",1.10,"Kaseya Center","winnow",[3,3,2,2,3]],
["Milwaukee","Bucks","MIL",0,1,"#00471B",.88,"Fiserv Forum","build",[3,2,2,2,3]],
["Minnesota","Timberwolves","MIN",1,3,"#0C2340",.94,"Target Center","winnow",[2,2,2,2,2]],
["New Orleans","Pelicans","NOP",1,5,"#0C2340",.80,"Smoothie King Center","build",[2,2,2,2,1]],
["New York","Knicks","NYK",0,0,"#006BB6",1.40,"Madison Square Garden","winnow",[2,2,2,2,4]],
["Oklahoma City","Thunder","OKC",1,3,"#007AC1",.84,"Paycom Center","winnow",[3,3,4,4,2]],
["Orlando","Magic","ORL",0,2,"#0077C0",.92,"Kia Center","playoffs",[3,3,2,2,2]],
["Philadelphia","76ers","PHI",0,0,"#006BB6",1.12,"Xfinity Mobile Arena","winnow",[2,2,2,3,2]],
["Phoenix","Suns","PHX",1,4,"#1D1160",1.04,"Mortgage Matchup Center","playoffs",[3,3,1,2,3]],
["Portland","Trail Blazers","POR",1,3,"#E03A3E",.92,"Moda Center","playoffs",[2,2,2,2,1]],
["Sacramento","Kings","SAC",1,4,"#5A2D81",.90,"Golden 1 Center","build",[2,2,2,2,3]],
["San Antonio","Spurs","SAS",1,5,"#5B6770",.92,"Frost Bank Center","winnow",[4,3,3,3,2]],
["Toronto","Raptors","TOR",0,0,"#CE1141",1.14,"Scotiabank Arena","playoffs",[3,2,3,2,3]],
["Utah","Jazz","UTA",1,3,"#002B5C",.86,"Delta Center","build",[2,2,2,2,2]],
["Washington","Wizards","WAS",0,2,"#002B5C",1.02,"Capital One Arena","build",[2,2,3,2,2]]];
const CONFNAME=["East","West"], DIVNAME=["Atlantic","Central","Southeast","Northwest","Pacific","Southwest"];
// name, offense, defense, development, room, schemes
const COACHES=[["Quin Snyder",80,71,74,68,"motion","switch"],["Joe Mazzulla",88,84,74,78,"fiveout","switch"],["Jordi Fernández",68,68,76,74,"fiveout","blitz"],
["Charles Lee",70,71,76,74,"fiveout","drop"],["Tiago Splitter",68,70,74,72,"push","drop"],["Kenny Atkinson",84,72,80,68,"motion","drop"],["Dusty May",70,66,76,72,"fiveout","blitz"],
["David Adelman",80,66,70,74,"helio","blitz"],["J.B. Bickerstaff",73,84,78,80,"inside","switch"],["Steve Kerr",86,78,68,82,"motion","switch"],["Ime Udoka",71,86,75,78,"inside","switch"],
["Rick Carlisle",90,72,76,74,"motion","blitz"],["Tyronn Lue",84,76,66,84,"helio","switch"],["JJ Redick",82,72,72,74,"helio","blitz"],["Tuomas Iisalo",76,68,74,66,"motion","blitz"],
["Erik Spoelstra",84,92,86,90,"push","zone"],["Taylor Jenkins",74,75,80,70,"motion","blitz"],["Chris Finch",80,80,74,76,"inside","drop"],["Jamahl Mosley",64,82,80,80,"inside","switch"],
["Mike Brown",82,77,72,78,"motion","drop"],["Mark Daigneault",86,92,90,86,"helio","blitz"],["Sean Sweeney",68,76,72,70,"inside","blitz"],["Nick Nurse",80,77,72,68,"helio","zone"],
["Jordan Ott",76,72,74,74,"fiveout","blitz"],["Micah Nori",73,71,74,76,"fiveout","drop"],["Mike Woodson",68,66,62,72,"inside","drop"],["Mitch Johnson",80,82,84,80,"motion","drop"],
["Darko Rajaković",72,72,82,78,"motion","blitz"],["Will Hardy",80,68,80,76,"motion","drop"],["Adam Caporn",66,67,76,74,"motion","switch"]];

/* who signs the checks. [name, since, spends 0-100, patience 0-100, what the record shows]
   Spending comes from luxury-tax seasons 2022-23 to 2025-26 and this year's projected bill;
   patience from how long coaches have lasted. Nothing here is a guess at anybody's private views. */
const OWN=[["Tony Ressler",2015,42,58,"Under the tax line four years running."],["Bill Chisholm",2025,62,66,"New in charge. The club paid the tax three straight years, then got under it."],["Joe Tsai",2019,45,30,"Paid the tax in 2022-23 and has stayed under since. Seven coaching changes at the club since 2016."],
["Rick Schnall",2023,38,60,"No tax bills yet. Charles Lee is in his third year."],["Jerry Reinsdorf",1985,18,68,"No tax in the last four seasons, and among the lowest payrolls this year. Changes coaches rarely."],["Dan Gilbert",2005,82,42,"Paid the league's biggest tax bill in 2025-26. Five coaching changes since 2016."],["Patrick Dumont",2023,55,38,"Two tax years in the last four. Moved on from his coach in May 2026."],["Ann Walton Kroenke",2000,72,55,"Tax in three of the last four seasons, and back over the line this year."],["Tom Gores",2011,40,46,"Under the tax line four years running. Third coach in four years when Bickerstaff was hired."],
["Joe Lacob",2010,98,90,"Taxed in every one of the last four seasons, with one of the biggest bills due this year. Steve Kerr has had the job since 2014."],["Tilman Fertitta",2017,54,58,"A small tax bill in 2025-26, right at the line this year."],["Herb Simon",1983,44,82,"Rarely pays the tax, though this year's team is over the line. Rick Carlisle has been there since 2021."],["John Gibson (interim)",0,66,80,"Interim governor. The club paid the tax in three of the last four seasons. Tyronn Lue has been there since 2020."],["Jeanie Buss",2013,70,48,"Taxed in every one of the last four seasons."],
["Robert Pera",2012,28,56,"No tax in the last four seasons, and the lowest payroll in the league this year."],["Micky Arison",1995,66,99,"Two tax years in the last four. One coach since 2008."],["Wes Edens and Jimmy Haslam",2014,64,26,"Three tax years in the last four, then a sharp cut. Five coaching changes since 2016."],["Marc Lore and Alex Rodriguez",2025,72,78,"Taxed two years running and over again this year. Chris Finch has been there since 2021."],["Gayle Benson",2018,22,44,"No tax in the last four seasons."],
["James Dolan",1997,90,34,"Two straight tax years with another large bill due. Six coaching changes since 2016."],["Clay Bennett",2006,58,84,"No tax while the team was being built. The bill arrives this year. Mark Daigneault has been there since 2020."],["Dan DeVos",1991,60,52,"No tax in the last four seasons, but a large bill is due this year."],["Josh Harris and David Blitzer",2011,56,56,"One tax year in the last four, over the line again this year."],["Mat Ishbia",2023,88,24,"Three tax years in a row, among the largest bills ever, and over again this year. The club has made seven coaching changes since 2016."],["Tom Dundon",2026,46,42,"Bought the team in 2026 and hired a new coach that summer."],
["Vivek Ranadivé",2013,34,16,"No tax in the last four seasons. Changed coaches during this season, and five times since 2016."],["Peter J. Holt",1993,48,92,"No tax in the last four seasons. The coaching job has changed hands once since 1996."],["Larry Tanenbaum",1998,46,66,"No tax in the last four seasons, just over the line this year."],["Ryan Smith",2021,38,78,"No tax in the last four seasons. Will Hardy has kept the job through the rebuild."],["Ted Leonsis",2010,34,50,"No tax in the last four seasons. Changed coaches during this season."]];
const ownSpend=x=>x>=80?"spends freely":x>=60?"will pay for a contender":x>=42?"pays when it makes sense":x>=30?"watches the bill":"hates the luxury tax", ownPat=x=>x>=80?"very patient":x>=60?"patient":x>=42?"average patience":x>=28?"short fuse":"very short fuse";
const SCHOOLS=[["Duke",1,"South",30],["Kentucky",1,"South",28],["Kansas",1,"Midwest",20],["North Carolina",1,"South",20],["UConn",1,"East",20],["Arizona",1,"West",19],["Arkansas",1,"South",17],["Houston",1,"South",16],["Michigan",1,"Midwest",17],["UCLA",1,"West",16],
["Alabama",2,"South",15],["Illinois",2,"Midwest",14],["Florida",2,"South",14],["BYU",2,"West",11],["USC",2,"West",13],["Baylor",2,"South",13],["Gonzaga",2,"West",12],["Texas",2,"South",12],["Tennessee",2,"South",11],["Villanova",2,"East",11],["Indiana",2,"Midwest",10],["Michigan State",2,"Midwest",11],["Louisville",2,"South",10],["St. John's",2,"East",9],["Purdue",2,"Midwest",10],["Auburn",2,"South",10],["Texas Tech",2,"South",9],["LSU",2,"South",9],["Ohio State",2,"Midwest",9],["Iowa State",2,"Midwest",8],["Virginia",2,"East",8],["Miami",2,"South",7],["Maryland",2,"East",7],["Marquette",2,"Midwest",8],["Creighton",2,"Midwest",7],["Florida State",2,"South",7],["Georgetown",2,"East",6],["Missouri",3,"Midwest",6],["Rutgers",3,"East",6],["Providence",3,"East",5],["Stanford",3,"West",5],["Oregon",3,"West",6],["Iowa",3,"Midwest",5],["Wisconsin",3,"Midwest",6],["Notre Dame",3,"Midwest",4],["Syracuse",3,"East",5],["San Diego State",3,"West",5],["Memphis",3,"South",5],["Cincinnati",3,"Midwest",4],["Colorado",3,"West",4],["Vanderbilt",3,"South",4],["Oklahoma",3,"South",5],["Georgia",3,"South",4],["Washington",3,"West",5],["Dayton",4,"Midwest",3],["VCU",4,"East",3],["Santa Clara",4,"West",2],["Davidson",4,"South",2],["Belmont",4,"South",2],["Saint Mary's",4,"West",2],["Murray State",4,"South",1],["Weber State",4,"West",1],["Drake",4,"Midwest",2],["UC San Diego",4,"West",1]];
const INTL=[["Real Madrid",2,"World",7],["Barcelona",2,"World",5],["Mega Superbet",2,"World",6],["Paris",2,"World",5],["Baskonia",2,"World",4],["Cedevita Olimpija",3,"World",3],["Ratiopharm Ulm",2,"World",5],["Partizan",3,"World",3],["Melbourne United",3,"World",3],["Nanterre 92",3,"World",3],["Cholet",3,"World",3],["NZ Breakers",3,"World",3]];
const REGIONS=["East","South","Midwest","West","World"];
const regionOf=s=>{const x=SCHOOLS.concat(INTL).find(q=>q[0]===s);return x?x[2]:"World";};
const tierOf=s=>{const x=SCHOOLS.concat(INTL).find(q=>q[0]===s);return x?x[1]:3;};
const FIRST = ("James Michael Robert Marcus DeAndre Tyler Jalen Cameron Devin Xavier Isaiah Trevon Malik Bryce Caleb Jordan Elijah Damon Kenny Terrell Rashad Brandon Justin Aaron Chase Colton Hunter Grayson Emmett Silas Roman Amari Zion Kwame Dontae Jarvis Micah Nico Rowan Beckett Kai Anthony Vincent Dominic Luca Mateo Diego Andre Julius Quincy Preston Garrett Wyatt Bennett Harrison Sterling Maddox Keegan Brock Dawson Ezra Josiah Nehemiah Cordell Tavian Jaquan Demetrius Lamont Reggie Curtis Bernard Otis Franklin Douglas Warren Clyde Roosevelt Solomon Isaac Levi Owen Nolan Finn Declan Rhys Tobias Cyrus Omar Hassan Amir Tariq Yusuf Nikolai Dmitri Sione Tevita Manu Ioane Kalani Makoa Hiroshi Jin Sun").split(" ");
const LAST = ("Whitaker Barlow Ferris Hollis Kincaid Ramsey Vaughn Nash Steele Cross Dunbar Marsh Rowe Pike Calloway Ashford Bellamy Sutcliffe Ingram Rutherford Cardwell Beaumont Alderman Farrow Sinclair Kerrigan Brannon Doyle Sheridan Quinlan Halloran Mulligan Kavanagh Okafor Adeyemi Nwosu Mensah Boateng Diallo Traore Sesay Kamara Bello Achebe Oyelaran Washington Jefferson Freeman Rivers Bright Youngblood Sizemore Ledbetter Hollingsworth Pennington Bordelon Thibodeaux Fontenot Guidry Landry Broussard Reyes Salazar Delgado Escobar Villanueva Montoya Carrasco Zamora Herrera Vasquez Tuiasosopo Fifita Latu Malaefono Tanuvasa Vea Kaufusi Nakamura Watanabe Park Choi Nguyen Tran Pham Petrov Kowalski Novak Andersen Lindqvist Bjornson Haugen Mackenzie Buchanan Fairbanks Winslow Thornbury Ellison Grimes Prescott Halstead Corrigan Vandermeer Delacroix Boudreaux Castellano Mancini Rinaldi Abernathy Stoddard Chandler Beckwith Larkin Purdy Rasmussen Ottinger Falkner Ives Crane Salter Meacham Brodie Ashcroft Kettering Vance").split(" ");
/* ---------- the money, 2026-27 and onward as shares of the cap ---------- */
const CAP_BASE=164.961, TAX_X=1.21500, AP1_X=1.26706, AP2_X=1.34387, FLOOR_X=.9;
const MLE_X=.09120, TMLE_X=.03676, ROOM_X=.05678;
const MIN_X=[.00825,.01328,.01485,.01540,.01594,.01728,.01855,.01988,.02122,.02128,.02346];
const ROSTER_MAX=15, TWOWAY_MAX=3, ROSTER_MIN=14, CAMP_MAX=21;
const SLOT_BASE=[14.75,13.2,11.8,10.7,9.7,8.8,8.0,7.3,6.8,6.4,6.1,5.8,5.5,5.2,5.0,4.7,4.5,4.3,4.1,3.9,3.7,3.6,3.5,3.3,3.2,3.1,3.0,3.0,2.9,2.9];
const cs=()=>S.cap/CAP_BASE, taxLine=()=>S.cap*TAX_X, apron1=()=>S.cap*AP1_X, apron2=()=>S.cap*AP2_X;
const r2=x=>Math.round(x*100)/100;
const minSalary=p=>r2(MIN_X[clamp(p.exp,0,10)]*S.cap);
const minHit=p=>r2(MIN_X[clamp(p.exp,0,2)]*S.cap);
function maxSalary(p){
  const x=p.exp>=10?.35:p.exp>=7?.30:.25;
  const big=(p.awards||[]).filter(a=>a.y>=S.year-3&&/MVP|All-NBA|Defensive Player/.test(a.t)).length;
  return r2(S.cap*(big&&x<.35?x+.05:x));
}
function slotScale(ov){ const b=SLOT_BASE[ov-1]*cs(); return [b,b*1.05,b*1.10,b*1.10*lerpT(ov,[1,15,30],[1.27,1.5,1.8])].map(r2); }
/* what the open market would pay him for next season */
const PAYX=[60,63,66,68,70,72,75,78,81,84,88,92,96], PAYY=[.0095,.013,.021,.032,.046,.064,.092,.132,.182,.238,.300,.345,.36];
function marketSalary(p){
  const up=p.age<=24?clamp((p.pot-p.ovr)*.28,0,3.2):0;
  let v=lerpT(p.ovr+up,PAYX,PAYY)*S.cap;
  v*=p.age<=30?1:p.age<=32?.93:p.age<=34?.82:p.age<=36?.68:.5;
  return r2(clamp(v,minSalary(p),maxSalary(p)));
}
const yearsWanted=p=>p.age>=36?1:p.age>=33?2:p.age>=30?3:p.ovr>=74?4:p.age<=25?3:2;
/* a contract is {s:[this year,...], k:kind}; k: rk rookie scale, v veteran, m minimum, x exhibit */
function mkContract(first,yrs,kind,raise){ const s=[];for(let i=0;i<yrs;i++)s.push(r2(first*(1+(raise===undefined?.05:raise)*i)));return {s,k:kind||"v",y:S.year}; }
const sal=p=>p&&p.c?p.c.s[0]:0;
const yrsLeft=p=>p&&p.c?p.c.s.length:0;
const T=i=>S.teams[i], me=()=>S.teams[S.user], P=i=>S.players[i];
const roster=t=>t.roster.map(P).filter(Boolean);
const std=t=>roster(t).filter(p=>!p.tw), twos=t=>roster(t).filter(p=>p.tw);
function payroll(t){ return sum(std(t).map(p=>p.c&&p.c.k==="m"&&p.c.s.length===1&&p.exp>=2?Math.min(sal(p),minHit(p)):sal(p)))+(t.dead[0]||0); }
function holds(t){ if(S.phase!=="fa") return 0; return sum((S.fa||[]).map(P).filter(p=>p&&p.bird===t.id&&!p.renounced).map(p=>holdOf(p))); }
const holdOf=p=>r2(clamp((p.lastSal||0)*(p.birdY>=3?(p.lastSal>S.cap*.09?1.5:1.9):1.2),minHit(p),maxSalary(p)));
const capRoom=t=>S.cap-payroll(t)-holds(t);
/* which tool, if any, a club could use to sign this man at this first-year number */
function signTool(t,p,first){
  const pr=payroll(t), h=holds(t)-(p.bird===t.id&&!p.renounced&&S.phase==="fa"?holdOf(p):0);
  if(first<=minSalary(p)*1.005) return "minimum";
  if(p.bird===t.id&&!p.renounced){ const lim=p.birdY>=3?maxSalary(p):p.birdY===2?Math.max(p.lastSal*1.75,S.cap*.085):Math.max(p.lastSal*1.2,minSalary(p)*1.2); if(first<=lim+.01) return "Bird rights"; }
  if(pr+h+first<=S.cap+.01) return "cap space";
  if(t.mle) return null;
  if(pr<S.cap*.93&&first<=ROOM_X*S.cap+.01) return "room exception";
  if(pr+first<=apron1()&&first<=MLE_X*S.cap+.01) return "mid-level";
  if(pr+first<=apron2()&&first<=TMLE_X*S.cap+.01) return "taxpayer mid-level";
  return null;
}
function luxuryTax(t){
  const over=payroll(t)-taxLine(); if(over<=0) return 0;
  const step=5.7*cs(); let left=over,i=0,tax=0; const rate=[1,1.25,3.5,4.75];
  while(left>0){ const x=Math.min(left,step); tax+=x*((rate[i]!==undefined?rate[i]:4.75+.5*(i-3))+((t.taxYears||0)>=3?1.5:0)); left-=x;i++; }
  return r2(tax);
}
const winPct=t=>t.w+t.l?t.w/(t.w+t.l):.5;
const rec=t=>`${t.w}-${t.l}`;
const nameOf=p=>`${p.f} ${p.l}`, shortName=p=>p.f?`${p.f[0]}. ${p.l}`:p.l;
