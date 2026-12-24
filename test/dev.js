const fs=require('fs');const src=['00data','01core','02people','03sim','04league','05office','06draft'].map(f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8')).join('\n');
new Function(src+`
let S;const by={},pkk={},pa=[],rk={};const bin=o=>[1,3,5,10,14,20,30,45,60].find(x=>o<=x);
for(let L=0;L<24;L++){newLeague(L%30,{seed:100+L});for(const id in S.players){const p=S.players[id];if(p.pro===false||p.ret||p.ovr<64||p.team<0)continue;const o0=p.ovr;p.st=Object.assign(newLine(),{gp:70,min:lerpT(p.ovr,[60,70,80,90],[500,1200,2100,2450])});progress(p,T(p.team));const a=clamp(p.age,19,38);(by[a]=by[a]||[]).push(p.ovr-o0);}
 S.prospects.map(P).sort((a,b)=>a.dr.rank-b.dr.rank).slice(0,60).forEach((p,i)=>{const t=T(i%30);(rk[bin(i+1)]=rk[bin(i+1)]||[]).push(p.ovr);p.pro=undefined;const r=[],cur=[];while(p.age<32){p.st=Object.assign(newLine(),{gp:70,min:lerpT(p.ovr,[60,70,80,90],[500,1200,2100,2450])});p.age++;progress(p,t);r.push(p.ovr);if(p.age<=30)cur.push([p.ovr,p.age]);}const mx=cur.slice().sort((x,y)=>y[0]-x[0])[0];if(mx[0]>=80)pa.push(mx[1]);const b=bin(i+1);(pkk[b]=pkk[b]||[]).push(avg(r.sort((x,y)=>y-x).slice(0,3)));});}
const sd=a=>Math.sqrt(avg(a.map(v=>(v-avg(a))**2))),q=(a,f)=>a.slice().sort((x,y)=>x-y)[Math.floor(f*(a.length-1))];
console.log('GAME by age: '+Object.keys(by).map(a=>a+':'+avg(by[a]).toFixed(1)+'±'+sd(by[a]).toFixed(1)).join('  '));
console.log("peak age",avg(pa).toFixed(1),"rookie ovr",Object.keys(rk).map(b=>b+":"+avg(rk[b]).toFixed(0)).join(" "));
for(const b in pkk){const a=pkk[b];console.log('GAME pick<='+b,'n',a.length,'mean',avg(a).toFixed(1),'p10',q(a,.1).toFixed(0),'p50',q(a,.5).toFixed(0),'p90',q(a,.9).toFixed(0),'85+',(a.filter(x=>x>=85).length/a.length).toFixed(2),'78+',(a.filter(x=>x>=78).length/a.length).toFixed(2));}
`)();
