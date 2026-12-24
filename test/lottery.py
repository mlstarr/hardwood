"""The lottery through the real screens: hidden until opened, then a trade window, then the draft."""
import os,sys
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));shots=len(sys.argv)>1
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1.5);er=[];g.on('pageerror',lambda e:er.append(str(e)));g.goto('file://'+ROOT+'/index.html');g.wait_for_timeout(300)
    def snap(n):
        g.wait_for_timeout(150)
        if shots:g.screenshot(path=f'/tmp/l{n}.png')
    def tap(a):g.click(f'[data-act={a}]');g.wait_for_timeout(120)
    print(g.evaluate("""()=>{newLeague(28,{seed:4});V.slot=0;while(S.sched.some(g=>!g.done))simDay();startPlayin();let n=0;while(S.phase==='playoffs'&&n++<200)playoffNight();S.owner.fired=0;S.moment=null;go('home');render();return [S.phase,S.order.length]}"""))
    assert g.query_selector('[data-act=draftgo]') is None,'draft offered before the lottery'
    g.evaluate("()=>{go('draft');render(false);scrollTo(0,0)}");snap(1)
    for i in range(12):tap('lotnext')
    assert g.evaluate("()=>S.order.length")==0,'order leaked';snap(2)
    g.evaluate("()=>{unpack(pack());render()}")
    while g.query_selector('[data-act=lotnext]'):tap('lotnext')
    g.wait_for_timeout(200);snap(3);r=g.evaluate("()=>[lotteryDone(),S.order.length,S.pre.off.length,/NaN|undefined/.test(document.body.innerText)]");print(r);assert r[0] and r[1]==60 and not r[3]
    g.evaluate("()=>{unpack(pack());render()}");assert g.evaluate("()=>preOffers().length")==r[2],'offers lost on reload'
    g.evaluate("()=>ACT.uplist()");snap(4);g.evaluate("()=>closeSheet()");tap('preask');g.wait_for_timeout(100);print(g.evaluate("()=>{ACT.trask();return document.querySelector('.ph+.pb .callout').textContent}"))
    g.evaluate("()=>{go('draft');render(false)}")
    if r[2]:
        print(g.evaluate("()=>{const o=preOffers()[0];ACT.precou(0);const x=document.querySelector('.ph+.pb .callout').textContent;go('draft');render(false);ACT.pretake(0);return [x,S.order.find(s=>s.ov===o.ov).t===o.t,o.give.every(a=>me().picks.includes(a.k))]}"))
    tap('draftgo');g.wait_for_timeout(400);print(g.evaluate("()=>[S.phase,S.pick]"),er);assert not er and g.evaluate("()=>S.phase")=='draft';print('PASS');b.close()
