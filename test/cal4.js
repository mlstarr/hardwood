// simulated offence/defence per 100, pace, depth and minutes vs. the real 2026-27 numbers through Dec 22, with real availability
const fs=require('fs');const src=['00data','01core','02people','03sim'].map(f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8')).join('\n');
const RE=JSON.parse(fs.readFileSync(__dirname+'/../data/real.json'));
new Function('RE','fs','process',src+`
globalThis.S={nextId:1,players:{},teams:[],cap:164.961,year:2027,names:{},user:-1,phase:"regular",day:20,fa:[]};var news=()=>{},effLvl=()=>2,voiceAdj=()=>0;RNG=mulberry32(+(process.argv[2]||7));
S.teams=TEAMS.map((x,i)=>({id:i,abbr:x[2],roster:[],dead:[0],w:0,l:0,pf:0,pa:0,ps:0,g:0,dep:0,staff:{HC:realCoach(i),OC:makeCoach("OC"),DC:makeCoach("DC")}}));S.teams.forEach(t=>{t.os=t.staff.HC.os;t.ds=t.staff.HC.ds;t.staff.OC.off=68;t.staff.DC.def=68;});
const key=p=>(p.f+' '+p.l).normalize('NFD').replace(/đ/g,'d').toLowerCase().replace(/[^a-z ]/g,'').replace(/ (jr|sr|ii|iii|iv)$/,'').replace(/ /g,'');
const id=[];for(const r of REAL){const p=loadReal(r);S.players[p.id]=p;id.push(p.id);if(p.team>=0)T(p.team).roster.push(p.id);p.st=newLine();const q=RE.p[key(p)];p.av=q?Math.min(1,q[0]/29):.15;p.rm=q?q[1]:0;p.mor=70;}
for(let i=0;i<PAIRS.length;i+=3){const p=P(id[PAIRS[i]]);const t=T(p.team);t.cm=t.cm||{};t.cm[pk(id[PAIRS[i]],id[PAIRS[i+1]])]=PAIRS[i+2]*10;}
const N=+(process.argv[3]||3);const cm0=S.teams.map(t=>JSON.stringify(t.cm||{}));
for(let k=0;k<N;k++)for(let i=0;i<30;i++)for(let j=0;j<30;j++)if(i!==j){for(const t of [T(i),T(j)]){let up=0;for(const q of roster(t)){q.inj=rnd()<q.av?0:1;if(!q.inj)up++;} if(up<10)for(const q of roster(t).filter(q=>q.inj).sort((a,b)=>b.av-a.av).slice(0,10-up))q.inj=0;t.cm=JSON.parse(cm0[t.id]);}
 const g=runGame(i,j);for(const [s,o,t] of [[g.h,g.a,T(i)],[g.a,g.h,T(j)]]){t.pf+=s.pts;t.pa+=o.pts;t.ps+=(s.poss+o.poss)/2;t.g++;t.od=(t.od||0)+o.men.reduce((a,m)=>a+m.L.drb,0);for(const m of s.men)if(m.L.min>0){for(const q of SK){m.p.st[q]+=m.L[q];(t.b=t.b||{})[q]=(t.b[q]||0)+m.L[q];}if(m.L.min>=10)t.dep++;}}}
const c=(a,b)=>{const ma=avg(a),mb=avg(b);return sum(a.map((v,i)=>(v-ma)*(b[i]-mb)))/Math.sqrt(sum(a.map(v=>(v-ma)**2))*sum(b.map(v=>(v-mb)**2)));};
const o=S.teams.map(t=>t.pf/t.ps*100),d=S.teams.map(t=>t.pa/t.ps*100),mo=avg(o),R=k=>S.teams.map(t=>RE.t[t.abbr][k]);
const sd=a=>Math.sqrt(avg(a.map(v=>(v-avg(a))**2)));
console.log('league ortg',mo.toFixed(1),'pace',avg(S.teams.map(t=>t.ps/t.g)).toFixed(1));
console.log('OFF r',c(o,R(0)).toFixed(3),'sd',sd(o).toFixed(1),'real',sd(R(0)).toFixed(1),'| DEF r',c(d,R(1)).toFixed(3),'sd',sd(d).toFixed(1),'real',sd(R(1)).toFixed(1),'| NET r',c(o.map((v,i)=>v-d[i]),R(0).map((v,i)=>v-R(1)[i])).toFixed(3),'| pace r',c(S.teams.map(t=>t.ps/t.g),R(2)).toFixed(3),'| depth r',c(S.teams.map(t=>t.dep/t.g),R(3)).toFixed(3),avg(S.teams.map(t=>t.dep/t.g)).toFixed(1),avg(R(3)).toFixed(1));
const ps=Object.values(S.players).filter(p=>p.team>=0&&p.st.gp>15&&(RE.p[key(p)]||[0])[0]>=12);console.log('minutes r',c(ps.map(p=>p.st.min/p.st.gp),ps.map(p=>p.rm)).toFixed(3),'mean miss',avg(ps.map(p=>Math.abs(p.st.min/p.st.gp-p.rm))).toFixed(1));
console.log('off by most:',ps.map(p=>[p.l,Math.round(p.st.min/p.st.gp),p.rm,p.ovr,T(p.team).abbr]).sort((a,b)=>Math.abs(b[1]-b[2])-Math.abs(a[1]-a[2])).slice(0,18).map(x=>x.join(' ')).join('; '));
if(process.argv[4])console.log(S.teams.map((t,i)=>t.abbr+' o '+(o[i]-mo).toFixed(1)+'/'+R(0)[i]+' d '+(d[i]-avg(d)).toFixed(1)+'/'+R(1)[i]).join('\\n'));

const F=JSON.parse(fs.readFileSync('/tmp/realf.json'));const sf=S.teams.map(t=>{const b=t.b;return {fg3p:b.tpm/b.tpa,fg2p:(b.fgm-b.tpm)/(b.fga-b.tpa),r3:b.tpa/b.fga,tv:b.tov/t.ps,orb:b.orb/(b.orb+t.od),ft:b.fta/b.fga};});
for(const k of ['fg2p','fg3p','r3','tv','orb','ft'])console.log(k,'r',c(sf.map(x=>x[k]),S.teams.map(t=>F[t.abbr][k])).toFixed(2),'sd sim',sd(sf.map(x=>x[k])).toFixed(4),'real',sd(S.teams.map(t=>F[t.abbr][k])).toFixed(4));
0&&fs.writeFileSync('/tmp/cal.json',JSON.stringify(S.teams.map((t,i)=>[t.abbr,o[i]-mo,d[i]-avg(d),R(0)[i],R(1)[i]])));
`)(RE,fs,process);
