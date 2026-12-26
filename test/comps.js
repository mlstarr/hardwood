/* Do the comparisons make sense, and do prospect ones give anything away? node test/comps.js */
const fs=require('fs');const dir=__dirname+'/../src';const src=['00data','01core','02people','03sim','04league','05office','06draft'].map(f=>fs.readFileSync(dir+'/'+f+'.js','utf8')).join('\n');
new Function('process',src+`let S;newLeague(23,{seed:9});S.auto=1;const sd=a=>{const m=avg(a);return Math.sqrt(avg(a.map(x=>(x-m)**2)));},cor=(a,b)=>{const m=avg(a),n=avg(b);return avg(a.map((x,i)=>(x-m)*(b[i]-n)))/sd(a)/sd(b);};let bad=0;
const show=p=>{const c=careerComps(p,10);if(!c)return console.log(nameOf(p),'none');console.log((nameOf(p)+' '+p.age).padEnd(26),c.top.slice(0,5).map(x=>x.h.name+" '"+String(x.at.y).slice(2)+' '+x.sc).join(', '),JSON.stringify(c.out));};
const names=['Booker','Wembanyama','Jokić','Curry','Gilgeous-Alexander','Thompson','Flagg','Dončić','Antetokounmpo','Brunson','Gobert','Green','Maluach','Gillespie'];
console.log('-- opening day, real seasons');for(const n of names){const p=inLeague().filter(p=>p.l===n).sort((a,b)=>b.ovr-a.ovr)[0];if(p)show(p);}
for(let i=0;i<110;i++){simDay();S.moment=null;S.ask=null;}
console.log('-- midseason');for(const n of names.slice(0,7)){const p=inLeague().filter(p=>p.l===n).sort((a,b)=>b.ovr-a.ovr)[0];if(p)show(p);}
const t0=Date.now(),L=inLeague().filter(p=>p.st&&p.st.min>700),sc=[];for(const p of L.slice(0,150)){const c=careerComps(p,10);if(c)sc.push(c.top[0].sc);}console.log('ms per card',((Date.now()-t0)/150).toFixed(1),'best match range',Math.min(...sc),avg(sc).toFixed(0),Math.max(...sc));
/* leak test: change everything hidden, comps must not move */
const ids=S.prospects.slice();S.prospects.slice(0,40).forEach((id,i)=>{if(i%2)for(const a of ['tape','game','int','work']){me().pts=99;doScout(id,a,me().scouts[0].id);}});
const see=id=>JSON.stringify(compNote(id));const b4=ids.map(see);const keep=ids.map(id=>JSON.stringify(P(id)));const views=ids.map(id=>JSON.stringify(scoutView(id)));
ids.forEach(id=>{const p=P(id);for(const k of SKILLS)p.a[k]=25+Math.floor(rnd()*70);p.pot=50+Math.floor(rnd()*49);p.ovr=55;p.arch='x';p.dr.kind='gem';p.dev=4;});
ids.forEach((id,i)=>{if(S.scout[id].k>=18)return;if(see(id)!==b4[i])bad++;});
const v2=scoutView;ids.forEach((id,i)=>{const c=prospectComps(JSON.parse(views[i]),_cv.v);if(JSON.stringify([c.hi,c.mid,c.lo].map(h=>h?h.name:''))!==b4[i])bad++;});ids.forEach((id,i)=>S.players[id]=JSON.parse(keep[i]));
console.log('hidden ratings changed, comps moved:',bad);
/* beyond the grade already on the card, does the comp know anything? */
const R=ids.map(id=>{const c=compsFor(id),v=scoutView(id),p=P(id);return{pk:c.mid.pk,est:v.est,tg:p.dr.tg,cx:p.dr.cons};});const res=(y,x)=>{const m=avg(x),n=avg(y),b=avg(x.map((a,i)=>(a-m)*(y[i]-n)))/avg(x.map(a=>(a-m)**2));return y.map((a,i)=>a-n-b*(x[i]-m));};
console.log('comp quality vs shown grade r',cor(R.map(r=>r.pk),R.map(r=>r.est)).toFixed(2),'| vs truth once the shown grade is taken out r',cor(res(R.map(r=>r.pk),R.map(r=>r.est)),res(R.map(r=>r.tg),R.map(r=>r.est))).toFixed(2));
const cnt={};ids.slice(0,60).forEach(id=>compNote(id).forEach(n=>cnt[n]=(cnt[n]||0)+1));console.log('distinct names in 60 prospects',Object.keys(cnt).length,'most repeated',Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,5).join(' | '));
S.prospects.map(P).sort((a,b)=>a.dr.rank-b.dr.rank).slice(0,16).forEach(p=>{const v=scoutView(p.id);console.log(String(p.dr.rank).padStart(2),(nameOf(p)+' '+['','PG','SG','SF','PF','C'][p.pos]+' '+p.ht).padEnd(30),v.own?'ours':'talk',v.est+'±'+v.band,(v.stat||[]).join('/').padEnd(14),compNote(p.id).join(' | '));});
if(bad)process.exitCode=1;console.log(bad?'FAIL':'PASS');`)(process);
