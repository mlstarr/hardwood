"""Career tables, comps and prospect comps on a phone screen; an old save upgraded in place. python3 test/careers_ui.py [shots]"""
import os,sys
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));shots=len(sys.argv)>1;n=[0]
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1.5);er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto('file://'+ROOT+'/index.html');g.wait_for_timeout(300);J=g.evaluate
    def snap(sel=None):
        n[0]+=1
        if sel:J("t=>{const e=[...document.querySelectorAll('.sheet h2')].find(x=>x.innerText.includes(t));if(e)e.scrollIntoView();}",sel)
        g.wait_for_timeout(150);t=J("()=>(document.body.innerText.match(/.{20}(NaN|undefined|Infinity).{20}/)||[''])[0]");assert not t,t
        assert J("()=>document.documentElement.scrollWidth<=innerWidth+1"),'page wider than the phone'
        if shots:g.screenshot(path=f'/tmp/k{n[0]}.png')
    J("()=>{newLeague(23,{seed:4});V.slot=0;for(let i=0;i<60;i++)simDay();S.moment=null;S.ask=null;go('team');render()}")
    bk=J("()=>std(me()).find(p=>p.l==='Booker').id");J(f"()=>playerSheet({bk})");snap('Career')
    for m in ('Totals','Vs. league'):g.click(f'.sheet >> text="{m}"');snap('Career')
    snap('Who he plays like');g.click('.sheet tr[data-act=comp]');snap();g.click('.sheet >> text=Back to')
    ids=J("()=>{const L=S.prospects.map(P).sort((a,b)=>a.dr.rank-b.dr.rank);me().pts=60;for(const a of ['tape','game','int'])doScout(L[0].id,a,me().scouts[0].id);return [L[0].id,L[1].id]}")
    for i in ids:J(f"()=>playerSheet({i})");snap()
    print('bad cards',J("""()=>{let bad=0;for(const p of Object.values(S.players)){if(!p.a)continue;playerSheet(p.id);if(/NaN|undefined|Infinity/.test(document.querySelector('.sheet').innerText))bad++;}closeSheet();return bad}"""))
    # an old league: flat invented men get shape, nobody's overall moves
    print('old save',J("""()=>{const inv=Object.values(S.players).filter(p=>!(p.real&&p.real.length)&&!(p.dr&&p.dr.real)&&p.a),o=inv.map(p=>[p.id,p.ovr]),sd=p=>{const m=avg(SKILLS.map(k=>p.a[k]));return Math.sqrt(avg(SKILLS.map(k=>(p.a[k]-m)**2)))};const a=avg(inv.map(sd));delete S.v5;unpack(pack());const mv=o.filter(([i,v])=>Math.abs(P(i).ovr-v)>1).length;const c=avg(o.map(([i])=>sd(P(i))));const once=JSON.stringify(o.map(([i])=>P(i).a));unpack(pack());return {spread:[a.toFixed(1),c.toFixed(1)],overallsMoved:mv,runsOnce:once===JSON.stringify(o.map(([i])=>P(i).a))}}"""))
    J("()=>{let g=0;while(S.sched.some(x=>!x.done)){simDay();S.moment=null;S.ask=null;}startPlayin();while(S.phase==='playoffs'&&g++<200)playoffNight();if(S.owner.fired)takeJob(S.jobs[0]);S.ask=null;setLottery();drawLottery();startDraft();let k=0;S.auto=1;while(S.pick<S.order.length&&k++<70){const s=onClock();if(!s)break;if(s.t===S.user){draftMan(s,S.prospects.map(P).sort((a,b)=>boardGrade(b)-boardGrade(a))[0]);S.pick++;}toUser();}}")
    r=J("()=>Object.values(S.players).find(p=>p.dr&&p.dr.y===S.year&&p.dr.cmp&&p.dr.p<6).id");J(f"()=>playerSheet({r})");snap('Who he plays like')
    print('ERRS',len(er),er[:3]);b.close()
