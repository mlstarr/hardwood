"""Contracts, protected picks, swaps, coaches and decisions through the real screens."""
import os,sys
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));shots=len(sys.argv)>1;n=[0]
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1.5);er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto('file://'+ROOT+'/index.html');g.wait_for_timeout(300)
    J=g.evaluate
    def snap():
        n[0]+=1;g.wait_for_timeout(160);assert not J("()=>/NaN|undefined/.test(document.body.innerText)"),'bad text on screen %d'%n[0]
        if shots:g.screenshot(path=f'/tmp/d{n[0]}.png')
    J("()=>{newLeague(23,{seed:4});V.slot=0;for(let i=0;i<30;i++)simDay();S.moment=null;S.ask=null;go('team');render()}")
    bk=J("()=>std(me()).find(p=>p.l==='Booker').id");J(f"()=>outSheet({bk})");snap()
    J("()=>{const p=std(me()).filter(p=>sal(p)>6&&yrsLeft(p)>=2&&p.l!=='Booker')[0];window._w=p.id;ACT.buypush(p.id)}");g.wait_for_timeout(60)
    J("()=>outSheet(_w)");g.click('[data-act=buygo][data-y=s]') if g.query_selector('[data-act=buygo][data-y=s]') else g.click('[data-act=buygo]');g.wait_for_timeout(150)
    r=J("()=>[P(_w).team,me().dead,payroll(me())]");print('buyout',r);assert r[0]==-1 and r[1][0]>0
    J(f"()=>ACT.dump({bk})");g.wait_for_timeout(900);snap();print('takers for Booker',J("()=>V.dump.L.length"))
    if J("()=>V.dump.L.length"):
        J("()=>ACT.dumplook(0)");t=J("()=>document.querySelector('.ph+.pb .callout').textContent");print(t);assert 'would do this' in t
    # protections and swaps by tapping
    J("()=>{closeSheet();go('trade');const f=me().picks.find(k=>k.r===1&&k.o===S.user&&freePick(k)&&!k.prot),w=S.teams.find(t=>t.id!==S.user&&[1,2,3,4,5].some(i=>f.y!==S.year+i&&canSwap(me(),t,S.year+i)));window._t=w.id;V.tr={t:w.id,a:[],b:[]};render(false)}")
    y=J("()=>me().picks.find(k=>k.r===1&&k.o===S.user&&freePick(k)&&!k.prot).y");g.click(f'[data-act=trk][data-x="a|{y}-1-23"]');v0=J("()=>dealWith(T(_t),V.tr,me()).eff");g.click(f'[data-act=trprot][data-x="a|{y}-1-23|8"]');v1=J("()=>dealWith(T(_t),V.tr,me()).eff");assert v1<v0,'protection should lower the price'
    sw=[e for e in g.query_selector_all('[data-act=trsw][data-x^="b|"]') if str(y) not in e.get_attribute('data-x')][0];sw.click();g.wait_for_timeout(100);J("()=>scrollTo(0,0)");snap();txt=J("()=>document.querySelector('.panel .pb').innerText");print(txt.split('Propose')[0].replace('\n',' | ')[:260]);assert 'top-8 protected' in txt and 'swap' in txt
    r=J("""()=>{const R=V.tr,k=R.a[0].k,w=T(_t),n=S.swaps.length;doTrade(me(),w,R.a,R.b);unpack(pack());const q=T(_t).picks.find(z=>z.y===k.y&&z.r===1&&z.o===S.user);return [q.prot,q.back,S.swaps.length-n,swapLock(ownFirst(me(),S.swaps[S.swaps.length-1].y)||{r:0}),tradeLegal(me(),T(_t),[{k:ownFirst(me(),S.swaps[S.swaps.length-1].y)}],[])]}""");print('after the trade',r);assert r[0]==8 and r[2]==1
    J("()=>{V.tr={t:null,a:[],b:[]};go('team');ACT.teamtab('picks');}");snap()
    # decisions
    J("()=>{raiseAsk('clash',{p:std(me()).sort((a,b)=>b.ovr-a.ovr)[0].id});go('hub');render(false);scrollTo(0,0)}");snap();g.click('.askopt');g.wait_for_timeout(120);assert J("()=>S.ask")is None;snap()
    bad=J("""()=>{const o=[];for(const k in ASK){for(let i=0;i<3;i++){const u=me(),top=std(u).sort((a,b)=>b.ovr-a.ovr);const q={k,p:['minutes','help','early','clash','leak'].includes(k)?top[1].id:k==='meddle'?S.fa[0]:undefined,l:k==='captain'?top.slice(0,3).map(p=>p.id):undefined,m:5,r:'PD',t:3};if(!u.staff.PD)u.staff.PD=makeCoach('PD');if(q.p===undefined)delete q.p;S.ask=q;q.d=S.day;try{const t=ASK[k].t(q),L=askOpts(q);if(!L[i])continue;const m=L[i][2](q);if(!m||/undefined|NaN/.test(t+m))o.push(k+i+':'+m);}catch(e){o.push(k+i+' '+e.message)}}}S.ask=null;return o}""");print('decision texts',bad);assert not bad
    # coach
    J("()=>{me().staff.HC.up=1;voice(me());me().staff.HC.vo=38;go('office');ACT.offtab('staff');}");snap();J("()=>ACT.hire('HC')");snap();J("()=>{closeSheet();ACT.hcnew()}");g.click('[data-act=hcyes]');g.wait_for_timeout(100);assert J("()=>!me().staff.HC.up")
    J("()=>ACT.offtab('owner')");snap()
    # free agent offer with an option and a falling deal
    J("()=>{while(S.sched.some(g=>!g.done)){simDay();S.moment=null}startPlayin();let i=0;while(S.phase==='playoffs'&&i++<200)playoffNight();S.owner.fired=0;S.ask=null;startDraft();while(S.pick<S.order.length){const s=onClock();if(s.t===S.user){draftMan(s,P(S.prospects[0]));S.pick++}toUser()}openScramble();closeScramble();S.moment=null;go('fa');render(false)}")
    J("()=>{window._f=S.fa.map(P).filter(p=>p.ovr>=74&&p.ovr<82).sort((a,b)=>b.ovr-a.ovr)[0].id;ACT.sign(_f)}");
    if g.query_selector('[data-act=dealy][data-x="3"]'):g.click('[data-act=dealy][data-x="3"]')
    g.click('[data-act=dealsh][data-x="-1"]');g.click('[data-act=dealo][data-x="P"]');snap()
    r=J("()=>{const p=P(_f);inkFA(p,me(),{f:20,yrs:3,tool:'Bird rights',opt:'P',sh:-1});return [p.c.s,p.c.o]}");print('falling deal with his option',r);assert r[0][0]>r[0][2] and r[1]=='P'
    print(er[:3]);assert not er;print('PASS');b.close()
