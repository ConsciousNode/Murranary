import sys, asyncio
from playwright.async_api import async_playwright
async def main():
    f=sys.argv[1]; out=sys.argv[2]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':1280,'height':900}, offline=True)
        pg=await ctx.new_page(); errs=[]; reqs=[]
        pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append('console.'+m.type+': '+m.text) if m.type in('error','warning') else None)
        pg.on('request',lambda r: reqs.append(r.url))
        await pg.goto('file://'+f); await pg.wait_for_timeout(1500)
        print('status:', await pg.inner_text('#status-bar'))
        await pg.screenshot(path=out+'/browser-boot.png')
        await pg.click('text=SafeFall (Falling-Block Game)'); await pg.wait_for_timeout(2500)
        await pg.click('h1')
        for k in ['ArrowLeft','ArrowLeft','KeyX','Space','KeyC','ArrowRight','ArrowRight','Space']:
            await pg.keyboard.down(k); await pg.wait_for_timeout(80); await pg.keyboard.up(k); await pg.wait_for_timeout(250)
        await pg.wait_for_timeout(3000)
        print('status:', await pg.inner_text('#status-bar'), '| ips:', await pg.inner_text('#panel-ips'))
        await pg.screenshot(path=out+'/browser-safefall.png')
        # measure frame time over 5 s
        fps=await pg.evaluate("""() => new Promise(r=>{let n=0,t0=performance.now();function f(){n++; if(performance.now()-t0<5000) requestAnimationFrame(f); else r(n/5);} requestAnimationFrame(f);})""")
        print('page fps while SafeFall runs:', round(fps,1))
        print('errors:', errs); print('non-file requests:', [u for u in reqs if not u.startswith('file:') and not u.startswith('data:')])
        await b.close()
asyncio.run(main())
