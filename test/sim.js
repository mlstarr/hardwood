const fs=require('fs');const src=['00data','01core','02people','03sim'].map(f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8')).join('\n');
const body=src+`
globalThis.S={nextId:1,players:{},teams:[],cap:164.961,year:2027,names:{},user:0,phase:"regular",day:20,fa:[]};
var news=()=>{},effLvl=()=>2,voiceAdj=()=>0; RNG=mulberry32(+(process.argv[2]||7));
S.teams=TEAMS.map((x,i)=>({id:i,city:x[0],name:x[1],abbr:x[2],conf:x[3],div:x[4],roster:[],dead:DEAD[i]||[0],w:0,l:0,pf:0,pa:0,staff:{HC:realCoach(i),OC:makeCoach("OC"),DC:makeCoach("DC")}}));
S.teams.forEach(t=>{t.os=t.staff.HC.os;t.ds=t.staff.HC.ds;});
for(const r of REAL){const p=loadReal(r);S.players[p.id]=p;p.inj=0;if(p.team>=0)T(p.team).roster.push(p.id);p.st=newLine();}
const t0=Date.now();let n=0;const tot=newLine();let poss=0,ots=0,hw=0;const N=+(process.argv[3]||3);
for(let k=0;k<N;k++)for(let i=0;i<30;i++)for(let j=0;j<30;j++)if(i!==j){const g=runGame(i,j);n++;poss+=g.h.poss+g.a.poss;ots+=g.ot>0;hw+=g.hs>g.as;
 T(i).pf+=g.hs;T(i).pa+=g.as;T(j).pf+=g.as;T(j).pa+=g.hs;g.hs>g.as?(T(i).w++,T(j).l++):(T(j).w++,T(i).l++);
 for(const s of [g.h,g.a])for(const m of s.men)if(m.L.min>0)for(const q of SK){tot[q]+=m.L[q];m.p.st[q]+=m.L[q];}}
const tg=n*2,f=k=>(tot[k]/tg).toFixed(1);
console.log("ms/game",((Date.now()-t0)/n).toFixed(2),"pts",f("pts"),"ortg",(tot.pts/poss*100).toFixed(1),"pace",(poss/tg).toFixed(1),"3PAr",(tot.tpa/tot.fga).toFixed(3),"3P%",(tot.tpm/tot.tpa).toFixed(3),"FG%",(tot.fgm/tot.fga).toFixed(3),"TS",(tot.pts/2/(tot.fga+.44*tot.fta)).toFixed(3),"ORB%",(tot.orb/(tot.orb+tot.drb)).toFixed(3),"TOV%",(tot.tov/(tot.fga+.44*tot.fta+tot.tov)).toFixed(3),"FT/FGA",(tot.ftm/tot.fga).toFixed(3),"FT%",(tot.ftm/tot.fta).toFixed(3),"ast",f("ast"),"stl",f("stl"),"blk",f("blk"),"pf",f("pf"),"fga",f("fga"),"OT",(ots/n).toFixed(3),"home",(hw/n).toFixed(3));
const REALNET={ATL:4.1,BOS:8.5,BKN:-8.6,CHI:-5.7,CHA:-8.6,CLE:.1,DAL:-.1,DEN:-.2,DET:6,GSW:-.7,HOU:9.8,IND:-4.2,LAC:-6.9,LAL:5.8,MEM:8.5,MIA:1.1,MIL:-9.8,MIN:10,NOP:-6.5,NYK:4.7,OKC:2.4,ORL:-2.8,PHI:1.2,PHX:-1.7,POR:7,SAC:-13,SAS:10.7,TOR:1.9,UTA:-7.2,WAS:-6.9};
const st=S.teams.slice().sort((a,b)=>b.w-a.w);console.log(st.map(t=>t.abbr+" "+Math.round(82*t.w/(t.w+t.l))+"("+((t.pf-t.pa)/(t.w+t.l)).toFixed(1)+"/"+REALNET[t.abbr]+")").join(" "));
const x=st.map(t=>(t.pf-t.pa)/(t.w+t.l)),y=st.map(t=>REALNET[t.abbr]);const c=(a,b)=>{const ma=avg(a),mb=avg(b);return sum(a.map((v,i)=>(v-ma)*(b[i]-mb)))/Math.sqrt(sum(a.map(v=>(v-ma)**2))*sum(b.map(v=>(v-mb)**2)));};console.log("team net corr",c(x,y).toFixed(3),"sd",Math.sqrt(avg(x.map(v=>v*v))).toFixed(1));
const ps=Object.values(S.players).filter(p=>p.st.gp>20&&p.real[0]&&p.real[0][2]>=8);const pg=(p,k)=>p.st[k]/p.st.gp;
for(const [k,i,g] of [["pts",4,p=>pg(p,"pts")],["reb",5,p=>pg(p,"orb")+pg(p,"drb")],["ast",6,p=>pg(p,"ast")],["stl",7,p=>pg(p,"stl")],["blk",8,p=>pg(p,"blk")],["min",3,p=>pg(p,"min")]])console.log(k,"corr",c(ps.map(g),ps.map(p=>p.real[0][i])).toFixed(3),"means",avg(ps.map(g)).toFixed(1),avg(ps.map(p=>p.real[0][i])).toFixed(1));
console.log(ps.sort((a,b)=>pg(b,"pts")-pg(a,"pts")).slice(0,22).map(p=>p.l+" "+p.ovr+": "+["min","pts"].map(k=>pg(p,k).toFixed(1)).join("m ")+"/"+(pg(p,"orb")+pg(p,"drb")).toFixed(1)+"/"+pg(p,"ast").toFixed(1)+" "+(p.st.fgm/p.st.fga).toFixed(3)+"  real "+p.real[0].slice(3,7).join("/")+" "+p.real[0][9]).join("\\n"));
// does the headline number mean anything? correlate ovr with per-48 plus-minus
{const mg=[],tp=[];for(let i=0;i<30;i++)for(let j=0;j<30;j++)if(i!==j){const g=runGame(i,j);mg.push(g.hs-g.as);tp.push(g.hs);}const sd=a=>Math.sqrt(avg(a.map(v=>(v-avg(a))**2)));console.log("margin sd",sd(mg).toFixed(1),"pts sd",sd(tp).toFixed(1),"30+",(mg.filter(x=>Math.abs(x)>=30).length/mg.length).toFixed(3),"<=5",(mg.filter(x=>Math.abs(x)<=5).length/mg.length).toFixed(3));}
console.log("ovr vs pm/48",c(ps.map(p=>p.ovr),ps.map(p=>p.st.pm/p.st.min*48)).toFixed(3));
const mx=k=>{const p=ps.slice().sort((a,b)=>pg(b,k)-pg(a,k))[0];return k+" "+p.l+" "+pg(p,k).toFixed(1)};console.log(["pts","ast","orb","drb","stl","blk","tov","tpm","fta"].map(mx).join(" | "));
`;
new Function('process','require',body)(process,require);
