const fs=require('fs');const src=['00data','01core','02people','03sim'].map(f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8')).join('\n');
new Function('process',src+`
globalThis.S={nextId:1,players:{},teams:[],cap:164.961,year:2027,names:{},user:-1,phase:"regular",day:20,fa:[],plan:'balanced'};var news=()=>{},effLvl=()=>2;
S.teams=TEAMS.map((x,i)=>({id:i,city:x[0],name:x[1],abbr:x[2],conf:x[3],div:x[4],roster:[],dead:[0],w:0,l:0,staff:{HC:realCoach(i)}}));S.teams.forEach(t=>{t.os='motion';t.ds='drop';});
for(const r of REAL){const p=loadReal(r);S.players[p.id]=p;p.inj=0;p.mor=70;if(p.team>=0)T(p.team).roster.push(p.id);}
const pos=+process.argv[2],N=3600,tm=[1,8,13,15,19,21,22,26,27,4].map(T);const vic=tm.map(t=>{autoRotation(t,1);return t.start.map(P).sort((a,b)=>Math.abs(a.pos-pos)-Math.abs(b.pos-pos))[0];});
const run=()=>{RNG=mulberry32(5);let d=0;for(let k=0;k<N;k++){const i=k%tm.length;let o=(k*7+3)%30;if(o===tm[i].id)o=(o+1)%30;const g=k%2?runGame(tm[i].id,o):runGame(o,tm[i].id);d+=k%2?g.hs-g.as:g.as-g.hs;}return d/N;};
const b=run();const out=[];for(const k of ['fin','mid','thr','ftr','hnd','pas','iq','orb','drb','per','rim','stl']){const s=vic.map(p=>p.a[k]),o0=avg(vic.map(p=>rawOVR(p.pos,p.a)));vic.forEach(p=>{p.a[k]=Math.min(99,p.a[k]+20);p._so=-1;});const dd=avg(vic.map((p,i)=>p.a[k]-s[i]));const o1=avg(vic.map(p=>rawOVR(p.pos,p.a)));const n=run();out.push([k,(n-b)/dd*10,(o1-o0)/dd*10]);vic.forEach((p,i)=>{p.a[k]=s[i];p._so=-1;});}
console.log(POS[pos]+' per +10: '+out.map(([k,n,o])=>k+' net '+n.toFixed(2)+' ovr '+o.toFixed(1)).join(' | '));
`)(process);
