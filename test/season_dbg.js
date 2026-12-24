const fs=require('fs');const src=['00data','01core','02people','03sim','04league','05office','06draft'].map(f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8')).join('\n');
new Function('process',src+`
let S;globalThis.gS=()=>S;
const seed=+(process.argv[2]||1),YRS=+(process.argv[3]||3);newLeague(+(process.argv[4]||23),{seed});
const chk=(w)=>{for(const t of S.teams){const set=new Set(t.roster);if(set.size!==t.roster.length)throw Error(w+" dup "+t.abbr);for(const id of t.roster){const p=P(id);if(!p)throw Error(w+" ghost");if(p.team!==t.id)throw Error(w+" wrong team "+p.l+" "+p.team+" "+t.id);if(!p.tw&&(!p.c||!p.c.s.length))throw Error(w+" no contract "+p.l);for(const k of ATTRS)if(!(p.a[k]>=25&&p.a[k]<=99))throw Error(w+" attr "+k+p.a[k]);if(isNaN(p.ovr)||isNaN(p.mor)||isNaN(sal(p)))throw Error("nan "+JSON.stringify([p.ovr,p.mor,p.c,p.tw,p.exp,p.dr]));}}
 for(const id of S.fa){const p=P(id);if(!p||p.team>=0)throw Error(w+" fa bad "+(p&&p.l));}
 const n={};for(const t of S.teams)for(const k of t.picks){const q=k.y+"-"+k.r+"-"+k.o;if(n[q])throw Error(w+" dup pick "+q);n[q]=1;}};
for(let y=0;y<YRS;y++){const t0=Date.now();
 while(S.sched.some(g=>!g.done)){simDay();} chk("reg");
 const w=S.teams.map(t=>t.w).sort((a,b)=>b-a);const bad=S.teams.filter(t=>t.w+t.l!==82).length;
 const all=inLeague();const lead=leaders("pts",3).map(p=>p.l+" "+pg(p,"pts").toFixed(1)),la=leaders("ast",1).map(p=>p.l+" "+pg(p,"ast").toFixed(1)),lr=leaders("reb",1).map(p=>p.l+" "+pg(p,"reb").toFixed(1));const g82=all.filter(p=>p.ovr>=76);const gp=avg(g82.map(p=>p.st.gp));
 startPlayin();let g=0;while(S.phase==="playoffs"&&g++<200)playoffNight();chk("po");
 const mvp=S.awards[0].list.slice(0,5).map(a=>a.t.split(" ").map(x=>x[0]).join("")+":"+a.n+" "+a.s).join(" ");
 const ov=all.map(p=>p.ovr).sort((a,b)=>b-a);
 console.log(S.year,"days",S.lastDay,"bad",bad,"wins",w[0],w[7],w[15],w[22],w[29],"|",lead.join(", "),"|",la[0],"|",lr[0],"| gp",gp.toFixed(0),"\\n  ",mvp,"\\n   champ",T(S.champ).abbr,rec(T(S.champ)),"us",rec(me()),"pat",S.owner.pat,"| ovr mean",avg(ov).toFixed(1),"top",ov.slice(0,8).join(),"n85",ov.filter(x=>x>=85).length,"n75",ov.filter(x=>x>=75).length,"age",avg(all.map(p=>p.age)).toFixed(1),"| pay",Math.min(...S.teams.map(payroll)).toFixed(0),avg(S.teams.map(payroll)).toFixed(0),Math.max(...S.teams.map(payroll)).toFixed(0),"cap",S.cap.toFixed(0),"tax",S.teams.filter(t=>luxuryTax(t)>0).length,"cash",avg(S.teams.map(t=>t.cash)).toFixed(0),"trades",S.trades.filter(t=>t.y===S.year).length,"save",(JSON.stringify(S).length/1e6).toFixed(2)+"MB",Date.now()-t0+"ms");
 if(S.owner.fired)takeJob(S.jobs[0]);
 startDraft();chk("draft");let k=0;while(S.pick<S.order.length&&k++<70){const s=onClock();if(!s)break;if(s.t===S.user){downOffers();upTargets().forEach(x=>upCost(x.ov));draftMan(s,S.prospects.map(P).sort((a,b)=>boardGrade(b)-boardGrade(a))[0]);S.pick++;}toUser();}
 if(y===0)console.log("   draft",S.order.slice(0,8).map(s=>T(s.t).abbr+":"+P(s.pid).l).join(" "),"left",S.prospects.length);
 openScramble();let z=0;while(S.scr&&z++<20)scrambleSign(S.scr.pool[0]);if(S.scr)closeScramble();chk("scr");
 const nf=S.fa.map(P).sort((a,b)=>b.ovr-a.ovr);const top=nf.slice(0,8).map(p=>p.id);
 while(S.faDay<=13){for(const p of S.fa.map(P).filter(p=>p.bird===S.user&&p.ovr>=68).concat(std(me()).length<15?S.fa.map(P).sort((a,b)=>b.ovr-a.ovr).slice(0,6):[])){const f=askOf(p);if(signTool(me(),p,f))S.offers[p.id]={f,yrs:yearsWanted(p)};}faNight();while(S.match.length)answerSheet(0,S.match[0].f<marketSalary(P(S.match[0].p))*1.2);}
 console.log("   FA",nf.length,top.map(i=>P(i)).map(p=>p.l+" "+p.ovr+">"+(p.team>=0?T(p.team).abbr+" "+sal(p).toFixed(0)+"x"+yrsLeft(p):"FA")).join(", "),"| unsigned 72+",S.fa.map(P).filter(p=>p.ovr>=72).length);
 for(const p of S.fa.map(P).filter(p=>p.ovr>=80)){console.log("UNSIGNED",p.l,p.ovr,p.age,"bird",p.bird,p.birdY,"rfa",p.rfa,"ren",p.renounced,"sheet",p.sheet,"ask",askOf(p));const L=[];for(const t of S.teams){const b=t.id===S.user?null:aiBid(t,p);if(b)L.push(t.abbr+b.f+b.tool+" "+offerScore(p,t,b.f,b.yrs).toFixed(0));}console.log(L.join(", ")||"no bids",p.bird>=0?["bird payroll",payroll(T(p.bird)).toFixed(0),"apr2",apron2().toFixed(0),std(T(p.bird)).length]:"");} endFA();chk("camp");aiFill(me(),1);while(rosterProblem()){const w=std(me()).sort((a,b)=>a.ovr-b.ovr)[0];waive(w);}startSeason();chk("start");
}
`)(process);
