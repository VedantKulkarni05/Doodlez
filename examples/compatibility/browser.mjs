import assert from "node:assert/strict";
import {chromium} from "playwright";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve, extname, sep} from "node:path";

const root=resolve("out");
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".txt":"text/plain",".svg":"image/svg+xml"};
const server=createServer(async(req,res)=>{
  try {
    const path=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
    if (path==="/favicon.ico") {res.writeHead(204).end();return;}
    const file=resolve(root,"."+ (path==="/"?"/index.html":path));
    if (!file.startsWith(root+sep)) {res.writeHead(403).end();return;}
    const data=await readFile(file);
    res.writeHead(200,{"Content-Type":mime[extname(file)]??"application/octet-stream"}).end(data);
  } catch {res.writeHead(404).end();}
});
await new Promise((ok,fail)=>{server.once("error",fail);server.listen(0,"127.0.0.1",ok);});
const url="http://127.0.0.1:"+server.address().port;
let browser;
try {
  browser=await chromium.launch({headless:true});
  const desktop=await browser.newContext({viewport:{width:1024,height:900},reducedMotion:"no-preference"});
  const page=await desktop.newPage();
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("console",message=>{if(message.type()==="error") errors.push(message.text());});
  await page.goto(url);
  await page.locator('[data-hydrated="true"]').waitFor();
  const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1,`Expected ${expected}, got ${actual}`);
  const client=page.getByTestId("client-art").locator("svg");
  near((await client.boundingBox()).width,80);
  await page.getByRole("button",{name:"Change sticker size"}).click();
  near((await client.boundingBox()).width,140);
  const responsive=page.getByTestId("responsive").locator("svg");
  assert.equal(await responsive.getAttribute("height"),null);
  assert.equal(await responsive.getAttribute("width"),null);
  const box=await responsive.boundingBox();
  near(box.width,176);near(box.height,121);
  assert.equal(await page.getByRole("img",{name:"Server coffee"}).count(),1);
  assert.equal(await page.getByRole("img",{name:"लांब वर्णन असलेला बाण — Aleksandra Wiśniewska-Kowalczyk"}).count(),1);
  assert.equal(await page.getByTestId("server").locator('svg[aria-hidden="true"][focusable="false"]').count(),2);
  assert.equal(await page.locator("svg[id],svg [id]").count(),0);
  assert.equal(await page.getByTestId("theme").locator("path").first().evaluate(el=>getComputedStyle(el).stroke),"rgb(250, 249, 246)");
  const motion=page.locator('[data-doodlez-effect="pop"]');
  const art=motion.locator(".doodlez-art");
  const anchor=await motion.boundingBox();
  await motion.hover();
  await page.waitForTimeout(300);
  assert.notEqual(await art.evaluate(el=>getComputedStyle(el).transform),"none");
  const hovered=await motion.boundingBox();
  for (const key of ["x","y","width","height"]) near(hovered[key],anchor[key]);
  await page.mouse.move(1,1);
  await page.waitForTimeout(60);
  await motion.hover(); // interrupt the return
  await page.waitForTimeout(300);
  assert.notEqual(await art.evaluate(el=>getComputedStyle(el).transform),"none");
  await page.mouse.move(1,1);
  await page.waitForTimeout(250);
  assert.equal(await art.evaluate(el=>getComputedStyle(el).transform),"none");
  await page.getByRole("button",{name:"Change sticker size"}).focus();
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(()=>document.activeElement.textContent),"After stickers");
  await page.screenshot({path:"desktop.png",fullPage:true});
  assert.deepEqual(errors,[]);
  console.log("PASS hydration, size/aspect ratio, accessibility labels/keyboard, theme, hover and interruption");
  // Narrow viewport and CSS zoom approximation, not native browser zoom.
  const reduced=await browser.newContext({viewport:{width:320,height:900},reducedMotion:"reduce"});
  const narrow=await reduced.newPage();
  narrow.on("pageerror",error=>errors.push(error.message));
  narrow.on("console",message=>{if(message.type()==="error") errors.push(message.text());});
  await narrow.goto(url);
  await narrow.locator('[data-hydrated="true"]').waitFor();
  await narrow.locator('[data-doodlez-effect="pop"]').hover();
  assert.equal(await narrow.locator('[data-doodlez-effect="pop"] .doodlez-art').evaluate(el=>getComputedStyle(el).transform),"none");
  assert.ok(await narrow.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await narrow.screenshot({path:"narrow-reduced.png",fullPage:true});
  await narrow.setViewportSize({width:640,height:900});
  await narrow.evaluate(()=>document.documentElement.style.zoom="2");
  assert.ok(await narrow.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await narrow.screenshot({path:"zoom-200-css.png",fullPage:true});
  const touch=await browser.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true});
  const phone=await touch.newPage();
  phone.on("pageerror",error=>errors.push(error.message));
  phone.on("console",message=>{if(message.type()==="error") errors.push(message.text());});
  await phone.goto(url);
  await phone.locator('[data-doodlez-effect="pop"]').tap();
  assert.equal(await phone.locator('[data-doodlez-effect="pop"] .doodlez-art').evaluate(el=>getComputedStyle(el).transform),"none");
  assert.deepEqual(errors,[]);
  console.log("PASS 320px layout, CSS 200% zoom approximation, reduced motion and touch emulation");
} finally {
  await browser?.close();
  await new Promise(ok=>server.close(ok));
}
