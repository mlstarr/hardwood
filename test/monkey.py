import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import random,sys
from playwright.sync_api import sync_playwright
seed=int(sys.argv[1]);random.seed(seed);errs=[];acts={}
CHK='''()=>{const e=[];if(!S)return e;for(const t of S.teams){if(new Set(t.roster).size!==t.roster.length)e.push("dup "+t.abbr);for(const id of t.roster){const p=P(id);if(!p)e.push("ghost "+t.abbr);else{if(p.team!==t.id)e.push("team mismatch "+p.l);if(!p.tw&&(!p.c||!p.c.s.length))e.push("no contract "+p.l+" "+S.phase);if(isNaN(p.ovr)||isNaN(sal(p)))e.push("nan "+p.l);}}}
const n={};for(const t of S.teams)for(const k of t.picks){const q=k.y+"-"+k.r+"-"+k.o;if(n[q])e.push("dup pick "+q);n[q]=1;}for(const id of S.fa)if(!P(id)||P(id).team>=0)e.push("fa bad");const x=document.body.innerText;for(const b of ["undefined","NaN","[object","snag"])if(x.includes(b))e.push(b+" @"+V.scr+"/"+V.off+"/"+V.team+" :: "+x.substr(Math.max(0,x.indexOf(b)-50),80).replace(/\\n/g," "));if(document.documentElement.scrollWidth>391)e.push("overflow "+V.scr+"/"+V.lg+"/"+V.team);return e;}'''
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':844}); cur=['']
    g.on('console',lambda m:errs.append(cur[0]+' :: '+m.text) if m.type=='error' else None); g.on('pageerror',lambda e:errs.append(cur[0]+' :: '+str(e)))
    g.goto('file://'+ROOT+'/index.html'); g.wait_for_timeout(400)
    g.evaluate(f"V.slot=0;newLeague({seed%30},{{seed:{seed},mode:{'true' if seed%3==0 else 'false'}?'random':'real',diff:'hard'}});render()")
    for i in range(int(sys.argv[2])):
        g.wait_for_function('()=>!document.getElementById("busy")',timeout=120000)
        L=g.evaluate('''()=>{const m=document.querySelector("#modal .sheet,#modal .takeover");const r=m||document;return [...r.querySelectorAll("[data-act]")].map((e,i)=>[e.dataset.act,e.disabled||e.classList.contains("veil")])}''')
        W=[(j,a) for j,(a,d) in enumerate(L) if not d and a not in('menu','import','export','delslot','delyes','load','new','veil')]
        if not W: g.evaluate('closeSheet();render()'); continue
        wt=[1/(1+acts.get(a,0))**.75*({'tip':30,'faday':6,'faend':3,'draftgo':20,'postseason':30,'po':8,'sim':4,'scrdone':5,'scramble':20,'player':.3,'close':.6,'waiveyes':.2}.get(a,1)) for j,a in W]
        j,a=random.choices(W,wt)[0]; acts[a]=acts.get(a,0)+1; cur[0]=f"{i} {a} {g.evaluate('S.phase')}"
        g.evaluate('''j=>{const m=document.querySelector("#modal .sheet,#modal .takeover");const e=(m||document).querySelectorAll("[data-act]")[j];if(e)fire(e)}''',j); g.wait_for_timeout(25)
        if i%4==0:
            g.wait_for_function('()=>!document.getElementById("busy")',timeout=120000)
            for e in g.evaluate(CHK): errs.append(cur[0]+' :: '+e)
    print(seed,'year',g.evaluate('S.year+" "+S.phase'),'acts',len(acts),'trades',g.evaluate('S.trades.filter(t=>t.a===S.user||t.b===S.user).length'),'errs',len(errs)); [print('  -',e[:230]) for e in list(dict.fromkeys(errs))[:14]]
    if seed==1: print(sorted(acts.items(),key=lambda x:x[1])[:70])
    b.close()
