"""Run from the repository root with Python Playwright and Chromium."""
import os
import http.server
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

OUT = Path("artifacts")
OUT.mkdir(exist_ok=True)
ERRORS = []
PROFILE = "JSON.parse(localStorage.getItem('tank-arena:v1'))"


class QuietHTTP(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def box(page, selector):
    r = page.locator(selector).bounding_box()
    assert r and r["x"] >= -1 and r["y"] >= -1, (selector, r)
    assert r["x"] + r["width"] <= page.viewport_size["width"] + 1, (selector, r)
    assert r["y"] + r["height"] <= page.viewport_size["height"] + 1, (selector, r)
    return r


def center(page, selector):
    r = box(page, selector)
    return [r["x"]+r["width"]/2, r["y"]+r["height"]/2]


def capture(page, name):
    page.screenshot(path=OUT/(name+".png"))


def open_game(browser, mobile):
    p = browser.new_page(viewport={"width":390,"height":844} if mobile else {"width":1280,"height":720},
                         is_mobile=mobile, has_touch=mobile, device_scale_factor=1)
    p.on("pageerror", lambda e: ERRORS.append(str(e)))
    p.on("response", lambda r: ERRORS.append((r.status,r.url)) if r.status >= 400 else None)
    p.set_default_timeout(25000)
    p.goto(URL)
    p.wait_for_selector("#lobby")
    p.evaluate("document.fonts.ready")
    assert p.evaluate("!!document.querySelector('#world').getContext('webgl2')")
    if mobile:
        p.wait_for_selector("#rotate")
        capture(p,"portrait")
        p.set_viewport_size({"width":844,"height":390})
        p.wait_for_selector("#rotate", state="hidden")
    for s in ("#hull","#gun","#paint","#play","#profile","#ranks","#help","#sound"):
        box(p, s)
    capture(p, "mobile-lobby" if mobile else "desktop-lobby")
    return p


def observe(page):
    # Test-only observation of the input and rules instances. No production debug API.
    page.evaluate("""async () => {
      const {Input}=await import('./input.js')
      const sample=Input.prototype.sample
      Input.prototype.sample=function(m,dt){
        window.round=m
        window.input=this
        return sample.call(this,m,dt)
      }
    }""")


def desktop(browser):
    p = open_game(browser, False)
    p.evaluate("""async () => {
      const {View}=await import('./view.js')
      const show=View.prototype.show
      View.prototype.show=function(dt){window.preview=this;return show.call(this,dt)}
    }""")
    p.click("#bench")
    p.wait_for_function("window.preview?.benchTravel>0")
    # Compare WebGL frames at fixed camera and clock. Only the treads and wheels move.
    diff=p.evaluate("""() => {
      const gl=preview.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
      function pixels(dt){
        preview.show(dt)
        const out=new Uint8Array(w*h*4)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,out)
        return out
      }
      const a=pixels(0),b=pixels(0),c=pixels(.12)
      let still=0,animated=0
      for(let i=0;i<a.length;i+=4){
        if(Math.abs(a[i]-b[i])>8)still++
        if(Math.abs(a[i]-c[i])>8)animated++
      }
      return [still,animated]
    }""")
    assert diff[0]==0 and diff[1]>200, diff
    print('PASS fixed-camera WebGL tread animation',diff,flush=True)
    p.click("#bench")
    p.click("#hull")
    capture(p,"hull-comparison")
    assert p.locator(".compare").count()==3
    p.click('[data-index="2"]')
    p.click("#gun")
    p.click('[data-index="1"]')
    p.click("#paint")
    assert p.locator('[data-index="3"]').is_disabled()
    p.click('[data-index="1"]')
    p.click("#profile")
    p.fill("#nickname", "Пилот <7>")
    p.click("form button")
    p.reload()
    p.wait_for_selector("#lobby")
    state = p.evaluate(PROFILE)
    assert [state[k] for k in ("name","hull","gun","paint")] == ["Пилот <7>",2,1,1]
    assert p.locator("#profile b").inner_text() == "Пилот <7>"
    capture(p,"loadout")
    observe(p)
    p.click("#play")
    p.wait_for_function("window.round !== undefined")
    assert p.evaluate("round.player.hp===210 && round.player.gun===1")
    p.keyboard.press("f")
    assert p.locator("#auto").get_attribute("aria-pressed") == "false"
    p.keyboard.down("w")
    p.wait_for_function("round.player.z<29")
    assert p.evaluate("round.player.left>0 && round.player.right>0")
    p.keyboard.up("w")
    p.keyboard.press("3")
    p.wait_for_function("round.player.active[2]>0")
    original_yaw = p.evaluate("input.yaw")
    p.mouse.move(694,291)
    p.mouse.down()
    p.mouse.move(854,268,steps=3)
    p.wait_for_function("round.player.cooldown>0")
    p.mouse.up()
    assert abs(p.evaluate("input.yaw")-original_yaw)>.2
    p.keyboard.press("Escape")
    p.wait_for_selector("#resume")
    assert p.locator("tbody tr").count()==6
    frozen = p.evaluate("round.time")
    p.wait_for_timeout(250)
    assert p.evaluate("round.time") == frozen
    p.click("#resume")
    p.keyboard.press("f")
    assert p.evaluate(PROFILE+".auto")
    print("PASS desktop WebGL, loadout, persistence, keyboard, mouse, pause",flush=True)
    # Run the same 60 Hz simulation and auto controls between visible frames.
    # No score/XP/timer injection. The normal frame loop handles the event queue.
    p.evaluate("""() => {
      const step=round.step.bind(round)
      round.step=function(dt,controls){
        step(dt,controls)
        for(let i=0;i<45&&!round.finished;i++){
          step(dt,input.sample(round,dt))
          if(round.events.at(-1)?.kind==='spawn'&&round.events.at(-1).t.id===0)
            input.yaw=round.player.yaw
        }
      }
    }""")
    p.wait_for_selector("#restart")
    assert p.locator("tbody tr").count() == 6
    xp = p.evaluate(PROFILE+".xp")
    assert xp == p.evaluate("round.player.kills*100")
    assert p.evaluate(PROFILE+".matches") == 1
    capture(p,"results")
    last_build = p.evaluate("[round.tanks[1].hull,round.tanks[1].gun]")
    p.click("#restart")
    p.wait_for_function("!round.finished && round.time>140 && round.player.kills===0")
    assert p.evaluate("[round.tanks[1].hull,round.tanks[1].gun]") != last_build
    assert p.evaluate("[round.player.hull,round.player.gun]") == [2,1]
    p.click("#pause")
    p.click("#exit")
    p.wait_for_selector("#lobby")
    p.reload()
    p.wait_for_selector("#lobby")
    assert p.evaluate(PROFILE+".xp") == xp
    p.click("#ranks")
    assert str(xp) in p.locator(".progress strong").inner_text()
    p.click("#close")
    p.click("#paint")
    assert p.locator('[data-index="3"]').is_enabled() == (xp >= 200)
    p.click("#close")
    print("PASS results, restart, persisted match XP",xp,flush=True)
    p.close()


def mobile(browser):
    p = open_game(browser, True)
    p.tap("#help")
    p.wait_for_selector("#modalHeading")
    capture(p,"help")
    p.tap("#close")
    p.tap("#gun")
    assert p.locator(".choice.compare").count()==3
    assert p.evaluate("document.querySelector('.panel').scrollHeight<=document.querySelector('.panel').clientHeight+1")
    capture(p,"turrets")
    p.tap('[data-index="1"]')
    assert p.evaluate(PROFILE+".gun") == 1
    p.tap("#gun")
    p.tap('[data-index="0"]')
    observe(p)
    p.tap("#play")
    p.wait_for_function("window.round !== undefined")
    for s in ("#stick","#auto","#fire","#pause","#map",".power:first-child",".power:last-child"):
        box(p, s)
    capture(p,"mobile-arena")
    assert p.locator("#auto").get_attribute("aria-pressed")=="true"
    p.wait_for_function("round.player.focus==='shield' && round.player.cooldown===0")
    p.wait_for_function("round.player.cooldown>0 && document.querySelector('#auto small').textContent==='Цель'")
    p.tap("#auto")
    p.wait_for_function("document.querySelector('#auto small').textContent==='Выкл'")
    assert not p.evaluate(PROFILE+".auto")
    p.wait_for_function("round.player.cooldown===0")
    p.tap("#auto")
    p.wait_for_function("round.player.cooldown>0 && round.player.target!==null")
    p.tap("#auto")
    p.wait_for_function("round.player.cooldown===0 && round.player.focus==='manual'")
    print("PASS touch auto waits for shield, fires, stops and resumes on toggle",flush=True)
    cdp = p.context.new_cdp_session(p)
    def touch(kind, *points):
        cdp.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":[
            {"id":i+1, "x":round(x), "y":round(y)} for i,(x,y) in enumerate(points)
        ]})
    x,y = center(p, "#stick")
    movement=(x,y-41)
    touch("touchStart",(x,y))
    touch("touchMove",movement)
    p.wait_for_function("input.z < -.6")
    touch("touchStart",movement,center(p,".power:nth-child(2)"))
    p.wait_for_function("round.player.active[1]>0 && input.z<-.6 && round.player.z<30.6")
    touch("touchStart",movement,center(p,".power:nth-child(2)"),center(p,"#fire"))
    p.wait_for_function("round.player.cooldown>0 && input.z<-.6")
    capture(p,"joystick")
    touch("touchEnd")
    p.wait_for_function("input.z===0 && input.trigger===null")
    yaw=p.evaluate("input.yaw")
    touch("touchStart",(560,165))
    touch("touchMove",(685,149))
    touch("touchEnd")
    assert abs(p.evaluate("input.yaw")-yaw)>.3
    assert p.evaluate("scrollX===0 && scrollY===0")
    p.set_viewport_size({"width":390,"height":844})
    p.wait_for_selector("#rotate")
    frozen = p.evaluate("round.time")
    p.wait_for_timeout(420)
    assert p.evaluate("round.time") == frozen
    p.set_viewport_size({"width":844,"height":390})
    p.wait_for_function("t=>round.time<t",arg=frozen)
    p.tap("#pause")
    p.tap("#exit")
    for w,h in [(667,375),(852,393),(932,430),(1024,768)]:
        p.set_viewport_size({"width":w,"height":h})
        for s in ("#play","#hull","#gun","#paint","#sound","#profile","#help"):
            box(p,s)
    print("PASS touch garage, joystick + bonus, joystick + fire, camera, portrait freeze, 6 viewport sizes",flush=True)
    p.close()


if __name__=="__main__":
    httpd=http.server.ThreadingHTTPServer(("127.0.0.1",0),QuietHTTP)
    URL="http://127.0.0.1:%s/" % httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever,daemon=True).start()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),
                  args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
        mobile(browser)
        desktop(browser)
        browser.close()
    httpd.shutdown()
    assert not ERRORS, ERRORS
    print("PASS no console exceptions or HTTP errors")
