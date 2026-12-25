/* Long careers with an average, hands-off GM. How often is he fired, how busy is he, does the league hold together? node test/career.js [years] [teams...] */
const fs=require('fs');const src=['00data','01core','02people','03sim','04league','05office','06draft'].map(f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8')).join('\n');
new Function('process',src+`let S;const Y=+(process.argv[2]||10),TM=(process.argv[3]||'23,10,2,29,17').split(',').map(Number);const R={yrs:0,fired:0,firedAt:[],asks:{},raid:0,left:0,aiFire:0,vo:[],uv:[],opt:0,optIn:0,sw:0,pr:0,buy:0,d:[],pat:[],best:[],bad:0,tr:0,sal:[]};
const _n=news;news=function(m,k,id){_n(m,k,id);if(/ fire /.test(m))R.aiFire++;if(/hire .* away to be/.test(m))R.left++;if(/turns down his .* option/.test(m))R.opt++;if(/buy out/.test(m))R.buy++;if(/ send /.test(m)&&/swap/.test(m))R.sw++;if(/ send /.test(m)&&/protected/.test(m))R.pr++;};
const _r=raiseAsk;raiseAsk=function(k,q){R.asks[k]=(R.asks[k]||0)+1;_r(k,q);};
for(const u of TM){newLeague(u,{seed:u+11});S.auto=1;const log=[];for(let y=0;y<Y;y++){
 while(S.sched.some(g=>!g.done)){simDay();if(S.ask&&S.day-S.ask.d>=3)answerAsk(Math.floor(rnd()*askOpts(S.ask).length));}
 R.uv.push(voice(me()));for(const t of S.teams)if(t.id!==S.user)R.vo.push(voice(t));R.tr+=S.trades.filter(x=>x.y===S.year).length;const w=S.teams.map(t=>t.w);R.best.push(Math.max(...w));
 startPlayin();let g=0;while(S.phase==="playoffs"&&g++<200)playoffNight();const h=S.owner.hist[0];R.yrs++;if(h){R.d.push(h.d);R.pat.push(h.pat);log.push(me().w+'/'+h.bar+(h.d>=0?'+':'')+h.d+'='+h.pat);}
 if(S.owner.fired){R.fired++;R.firedAt.push(S.gm.yrs);log.push('FIRED');takeJob(S.jobs[0]);}
 if(S.ask)answerAsk(0);const hc=me().staff.HC;if(hc&&hc.up){const a=hcAsk(me(),hc);hc.sal=a.sal;hc.yrs=a.yrs;delete hc.up;}for(const r of ['OC','DC','PD','SD'])if(!me().staff[r]){const i=S.market.findIndex(c=>c.role===r);me().staff[r]=i>=0?S.market.splice(i,1)[0]:makeCoach(r);}
 startDraft();let k=0;while(S.pick<S.order.length&&k++<70){const s=onClock();if(!s)break;if(s.t===S.user){draftMan(s,S.prospects.map(P).sort((a,b)=>boardGrade(b)-boardGrade(a))[0]);S.pick++;}toUser();}
 openScramble();let z=0;while(S.scr&&z++<20)scrambleSign(S.scr.pool[0]);if(S.scr)closeScramble();while(S.faDay<=13){faNight();while(S.match.length)answerSheet(0,true);}endFA();aiFill(me(),1);while(rosterProblem()){waive(std(me()).sort((a,b)=>a.ovr-b.ovr)[0]);}startSeason();
 for(const t of S.teams){for(const p of std(t))if(!p.c||!p.c.s.length||p.c.s.some(x=>!(x>0)))R.bad++;if(t.dead.some(x=>isNaN(x)))R.bad++;if(!t.staff.HC)R.bad++;for(const q of [S.year,S.year+1])for(const r of [1,2]){}}
 const ids={};for(const t of S.teams)for(const k of t.picks){const x=k.y+'-'+k.r+'-'+k.o;if(ids[x])R.bad++;ids[x]=1;}}
console.log(T(u).abbr,log.join(' '));}
const q=a=>{a=a.slice().sort((x,y)=>x-y);return [.1,.5,.9].map(f=>Math.round(a[Math.floor(f*(a.length-1))])).join('/');};
console.log('seasons',R.yrs,'fired',R.fired,'after',R.firedAt.join(','),'| patience change',q(R.d),'| decisions a year',(sum(Object.values(R.asks))/R.yrs).toFixed(1),JSON.stringify(R.asks));
console.log('AI coach firings/yr',(R.aiFire/R.yrs).toFixed(1),'our staff hired away/yr',(R.left/R.yrs).toFixed(2),'voice league',q(R.vo),'ours',q(R.uv),'| opt-outs/yr',(R.opt/R.yrs).toFixed(1),'AI buyouts/yr',(R.buy/R.yrs).toFixed(1),'| trades/yr',(R.tr/R.yrs).toFixed(0),'with swap',(R.sw/R.yrs).toFixed(1),'with protection',(R.pr/R.yrs).toFixed(1));
console.log('best record',avg(R.best).toFixed(1),'70+',R.best.filter(x=>x>=70).length+'/'+R.best.length,'| broken contracts, picks or benches',R.bad);`)(process);
