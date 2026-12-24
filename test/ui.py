import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys,time
from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    try: b=p.chromium.launch()
    except Exception as e:
        import glob; ex=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')+glob.glob('/root/.cache/ms-playwright/chromium*/chrome-linux*/*'); print(ex[:3]); b=p.chromium.launch(executable_path=ex[0])
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2); g=c.new_page()
    g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None); g.on('pageerror',lambda e:errs.append(str(e)))
    g.goto('file://'+ROOT+'/index.html'); g.wait_for_timeout(500)
    n=[0]
    def shot(name,full=False): g.screenshot(path=f'/tmp/shots/{name}.png',full_page=full)
    def act(a,x=None,y=None,i=0):
        s=f'[data-act="{a}"]'+(f'[data-x="{x}"]' if x is not None else '')+(f'[data-y="{y}"]' if y is not None else ''); g.locator(s).nth(i).click(timeout=8000); idle()
    def idle():
        g.wait_for_timeout(60); g.wait_for_function('()=>!document.getElementById("busy")',timeout=90000); g.wait_for_timeout(40)
        w=g.evaluate('document.documentElement.scrollWidth'); 
        if w>391: errs.append(f'overflow {w} on '+g.evaluate('V.scr+"/"+V.team+"/"+V.lg+"/"+V.off'))
        t=g.evaluate('document.body.innerText'); 
        for bad in ('undefined','NaN','[object'):
            if bad in t: errs.append(f'{bad} on '+g.evaluate('V.scr+"/"+V.team+"/"+V.lg+"/"+V.off')+' :: '+t[max(0,t.index(bad)-60):t.index(bad)+30].replace('\n',' '))
    import os; os.makedirs('/tmp/shots',exist_ok=True)
    shot('menu'); act('new','0'); act('clubs'); shot('clubs'); act('choose','23'); shot('hub',True)
    act('hint','tour')
    act('nav','team'); shot('team',True)
    for k in ['rot','money','sched','picks']: act('teamtab',k); shot('team_'+k)
    act('teamtab','roster'); act('player',i=0); shot('player'); g.locator('.sheet').evaluate('e=>e.scrollTop=700'); shot('player2'); act('close')
    act('nav','league'); shot('league'); 
    for k in ['power','po','trades','hist']: act('lgtab',k)
    act('nav','scout'); shot('scout'); act('player',i=0); act('scoutdo',None,'tape'); act('scoutdo',None,'game'); act('scoutdo',None,'int'); shot('prospect'); act('close'); act('sweep') if False else None
    act('nav','office'); shot('office')
    for k in ['build','staff','books','owner','save']: act('offtab',k); shot('off_'+k)
    act('nav','trade'); shot('trade0'); act('trwith','17'); act('trp',i=0); shot('trade1'); act('trgive'); shot('trade2'); act('nav','hub')
    act('coach'); 
    k=0
    while g.evaluate('!!LIVE') and k<9:
        shot(f'live{k}'); g.locator('[data-act="ans"]').first.click(); g.wait_for_timeout(100); k+=1
    shot('box'); act('close'); shot('hub2'); act('sim','week'); act('nav','stats'); shot('stats')
    g.locator('#srch').fill('wemb'); g.wait_for_timeout(200); shot('search'); 
    act('nav','hub')
    for tgt in ('deadline','end','end','end','end','end'):
        while g.locator('[data-act="moment"]').count(): act('moment')
        if g.locator(f'[data-act="sim"][data-x="{tgt}"]').count(): act('sim',tgt)
    while g.locator('[data-act="moment"]').count(): act('moment')
    shot('hub3',True); act('postseason'); shot('playoffs'); act('nav','league'); act('lgtab','po'); shot('po'); act('nav','hub'); 
    for _ in range(4):
        if g.locator('[data-act="po"][data-x="all"]').count(): act('po','all')
        elif g.locator('[data-act="po"][data-x="round"]').count(): act('po','round')
        while g.locator('[data-act="moment"]').count(): act('moment')
    shot('review',True); act('nav','draft'); shot('lottery'); act('lotnext'); act('lotall'); shot('predraft',True); act('nav','hub'); act('draftgo'); shot('draft'); k=0
    while g.evaluate('S.phase==="draft"&&!!onClock()') and k<9: act('autopick'); k+=1
    act('scramble'); shot('scramble'); act('call',i=0); act('scrdone'); shot('fa',True); act('sign',i=0) if g.locator('[data-act="sign"]').count() else act('player',i=0); shot('sign')
    act('dealgo') if g.locator('[data-act="dealgo"]').count() else act('close'); 
    act('faday'); act('faday'); act('nav','hub'); act('faend'); shot('camp',True); 
    for _ in range(8):
        if g.evaluate('S.phase')!='camp': break
        r=g.evaluate('(()=>{while(std(me()).length>15)waive(std(me()).sort((a,b)=>a.ovr-b.ovr)[0]);V.scr="hub";render();return rosterProblem()})()'); act('tip')
    act('nav','hub'); shot('y2'); g.wait_for_timeout(1500); g.reload(); g.wait_for_timeout(700); shot('menu2'); act('load','0'); print(g.evaluate('S.year+" "+S.phase+" "+rec(me())'),g.evaluate('S.inbox.length'))
    print('ERRS',len(errs)); [print(' -',e[:260]) for e in dict.fromkeys(errs)]
    b.close()
