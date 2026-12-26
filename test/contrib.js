// what each rating is worth: +12 to every man on ten test teams, change in point margin per game (common random numbers)
const fs=require('fs');const src=['00data','01core','02people','03sim'].map(f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8')).join('\n');
new Function('process',src+`
globalThis.S={nextId:1,players:{},teams:[],cap:164.961,year:2027,names:{},user:-1,phase:"regular",day:20,fa:[]};var news=()=>{},effLvl=()=>2,voiceAdj=()=>0;
S.teams=TEAMS.map((x,i)=>({id:i,abbr:x[2],roster:[],staff:{HC:realCoach(i)}}));S.teams.forEach(t=>{t.os=t.staff.HC.os;t.ds=t.staff.HC.ds;});
for(const r of REAL){const p=loadReal(r);S.players[p.id]=p;p.inj=0;p.mor=70;p.sup=1;if(p.team>=0)T(p.team).roster.push(p.id);}
const tm=[3,4,11,12,18,21,23,25,28,29].map(T),N=+(process.argv[2]||3000);
const run=()=>{let d=0,poss=0,sq=0;for(let k=0;k<N;k++){RNG=mulberry32(900+k);const i=k%10;let o=(k*7+3)%30;if(o===tm[i].id)o=(o+1)%30;const g=k%2?runGame(tm[i].id,o):runGame(o,tm[i].id);const m=k%2?g.hs-g.as:g.as-g.hs;d+=m;sq+=m*m;}return d/N;};
S.teams.forEach(t=>autoRotation(t,1));const keep=tm.map(t=>[t.start.slice(),{...t.min}]);const _ar=autoRotation;autoRotation=t=>{};together=()=>{};
const b=run();const out=[];const men=tm.flatMap(t=>roster(t));
for(const k of ATTRS){const o=men.map(p=>p.a[k]);let dd=0;men.forEach(p=>{p.a[k]=Math.min(99,p.a[k]+12);p._so=-1;p._pk=null;});dd=avg(men.map((p,i)=>p.a[k]-o[i]));_SL.clear();const n=run();out.push([k,(n-b)/dd*10]);men.forEach((p,i)=>{p.a[k]=o[i];p._so=-1;p._pk=null;});}
console.log('points per game for +10 on the whole team:');console.log(out.sort((a,b)=>b[1]-a[1]).map(([k,v])=>ATTRNAME[k]+' '+v.toFixed(2)).join(' | '));
`)(process);
