// Exercise a real waiting service worker over an older installed release.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist/web'),manifest=JSON.parse(fs.readFileSync(path.join(root,'asset-manifest.json')));
const precache=fs.readFileSync(path.join(root,'sw.js'),'utf8').match(/const FILES=(\[[\s\S]*?\]);/)[1];
const legacyWorker=`const CACHE_NAME='arpg-test-previous';const FILES=${precache};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.open(CACHE_NAME).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)));});`;
let old=true;const requests=[];
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;if(!old)requests.push(pathname);
 // Reproduce Cloudflare Pages' canonical HTML redirects, absent in the old test.
 if(pathname==='/index.html'||pathname==='/update.html'){res.writeHead(308,{Location:pathname==='/index.html'?'/':'/update'});return res.end();}
 const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname==='/update'?'/update.html':pathname));
 if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 fs.readFile(file,(error,data)=>{
  if(error){res.writeHead(404);return res.end();}
  let text=data.toString();
  if(old&&pathname==='/sw.js')text=legacyWorker;
  if(old&&(pathname==='/'||pathname==='/index.html'))text=text.replace(/name="arpg-release" content="[^"]+"/,'name="arpg-release" content="previous-test"');
  if(old&&pathname==='/asset-manifest.json')text=JSON.stringify({...manifest,version:'previous-test',revision:'previous-test'});
  res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png'})[path.extname(file)]||'application/octet-stream');
  res.setHeader('Cache-Control','no-store');res.end(/\.(html|js|json)$/.test(file)?text:data);
 });
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const result={checks:[]};
 try {
  const ctx=await browser.newContext({serviceWorkers:'allow'});await ctx.addInitScript(()=>requestAnimationFrame=()=>0);
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();
  const saved=await page.evaluate(()=>{selectedClass='assassin';startGame();$('field-guide').style.display='none';P.exp=57;gold=731;for(let i=0;i<5;i++)toggleParty(i);saveGame(true);return localStorage.arpg_save;});
  assert((await page.locator('#release-info').textContent()).includes('previous-test'));
  assert(await page.evaluate(async()=>{const c=await caches.open('arpg-test-previous');return (await c.match('./index.html')).redirected;}),'Old worker cached a followed redirect');
  result.checks.push('Reproduced the old Home Screen redirect response in the legacy offline cache');
  old=false;const launcher=await ctx.newPage();launcher.on('pageerror',e=>errors.push(e.message));await launcher.goto(url+'update');
  try { await launcher.waitForFunction(()=>!document.getElementById('play').disabled,null,{polling:100}); }
  catch(error) { throw Error(JSON.stringify({errors,requests,workers:await launcher.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return {active:r?.active?.state,waiting:r?.waiting?.state,installing:r?.installing?.state,caches:await caches.keys()};}),body:await launcher.locator('body').innerText(),disabled:await launcher.locator('#play').isDisabled()})); }
  assert((await launcher.locator('#build').textContent()).includes(manifest.version));
  await launcher.waitForFunction(async()=>{const c=await caches.open('arpg-test-previous');return !(await c.match('./index.html')).redirected;},null,{polling:100});
  assert.equal(await page.evaluate(()=>localStorage.arpg_save),saved);result.checks.push('Installing update repairs the legacy cached redirect without touching the save');
  await launcher.locator('#play').click();await launcher.waitForURL(url);await launcher.waitForFunction(()=>document.querySelector('#release-info'),null,{polling:100});
  assert((await launcher.locator('#release-info').textContent()).includes(manifest.version));
  const restored=await launcher.evaluate(()=>{const raw=localStorage.arpg_save;loadSavedGame();return {raw,gold,xp:P.exp,party:partyMembers.length};});
  assert.equal(restored.raw,saved);assert.equal(restored.gold,731);assert.equal(restored.xp,57);assert.equal(restored.party,5);result.checks.push('Launcher activates a waiting release and preserves the existing character and five companions');
  assert((await page.locator('#release-info').textContent()).includes('previous-test'));assert(await page.locator('#release-update').isVisible());result.checks.push('An older open game receives an update notice without an automatic reload');
  await page.close();await launcher.evaluate(()=>saveGame(true));await ctx.setOffline(true);await launcher.reload();
  assert((await launcher.locator('#release-info').textContent()).includes(manifest.version));assert(await launcher.evaluate(()=>loadSavedGame()));result.checks.push('Updated release loads offline with its save intact');
  await launcher.close();const reopened=await ctx.newPage();reopened.on('pageerror',e=>errors.push(e.message));await reopened.goto(url+'index.html');
  assert((await reopened.locator('#release-info').textContent()).includes(manifest.revision.slice(0,8)));assert(await reopened.evaluate(()=>loadSavedGame()));assert.equal(await reopened.evaluate(()=>gold),731);
  await reopened.goto(url+'?from=homescreen');assert((await reopened.locator('#release-info').textContent()).includes(manifest.version));
  assert(await reopened.evaluate(async()=>{for(const name of await caches.keys()){if(!name.startsWith('arpg-'))continue;const c=await caches.open(name);for(const req of await c.keys())if((await c.match(req)).redirected)return false;}return true;}));
  result.checks.push('Closed and reopened offline using both legacy index.html and root launch URLs; no cached redirects remain');
  assert.deepEqual(errors,[]);result.version=manifest.version;result.revision=manifest.revision;console.log(result);
 }finally{
  fs.mkdirSync(path.resolve(__dirname,'../test-results'),{recursive:true});fs.writeFileSync(path.resolve(__dirname,'../test-results/release.json'),JSON.stringify(result,null,2));
  await browser.close();await new Promise(r=>server.close(r));
 }
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
