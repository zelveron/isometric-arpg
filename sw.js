// Complete atomic cache: a running release always uses one matching set of files.
const CACHE_NAME='arpg-moonfen-v50';
const FILES=[
  "./",
  "./index.html",
  "./update.html",
  "./game-ui.css",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./js/lib/three.min.js",
  "./js/data/classes.js",
  "./js/data/items.js",
  "./js/data/maps.js",
  "./js/data/warfront.js",
  "./js/data/itemization.js",
  "./js/data/quests.js",
  "./js/state.js",
  "./js/systems/rules.js",
  "./js/systems/hud.js",
  "./js/visuals/item-icons.js",
  "./js/systems/inventory.js",
  "./js/systems/auction.js",
  "./js/systems/skills.js",
  "./js/systems/combat.js",
  "./js/systems/actions.js",
  "./js/systems/skill-mechanics.js",
  "./js/systems/progression.js",
  "./js/systems/companions.js",
  "./js/systems/economy.js",
  "./js/systems/expeditions.js",
  "./js/systems/warfront.js",
  "./js/visuals/environment.js",
  "./js/visuals/effects.js",
  "./js/visuals/characters.js",
  "./js/visuals/monsters.js",
  "./js/systems/animations.js",
  "./js/systems/player.js",
  "./js/systems/world.js",
  "./js/systems/interface.js",
  "./js/systems/save-transfer.js",
  "./js/main.js"
];
// Pages redirects /index.html to / and /update.html to /update. A followed
// redirect cannot be returned to Safari's manual-redirect navigation request.
async function cleanResponse(response,copyBody=false) {
  if(!response.redirected&&!copyBody)return response;
  const headers=new Headers(response.headers);
  headers.delete('content-encoding');headers.delete('content-length');
  return new Response(await response.arrayBuffer(),{status:response.status,statusText:response.statusText,headers});
}
async function installRelease() {
  const cache=await caches.open(CACHE_NAME);
  // Fetch everything before writing, so a failed download never becomes active.
  const entries=await Promise.all(FILES.map(async file=>{
    const response=await fetch(new Request(new URL(file,self.location),{cache:'reload'}));
    if(!response.ok||response.type==='opaque')throw Error('Offline download failed: '+file);
    // Drain each download immediately; retaining unread response streams while
    // awaiting all files can exhaust the browser's per-origin connections.
    return [file,await cleanResponse(response,true)];
  }));
  await Promise.all(entries.map(([file,response])=>cache.put(file,response)));
  await cache.put('./update',await cache.match('./update.html'));
  // Repair the old cache as well. Existing installed shortcuts can recover
  // while this release waits; no saves or running game assets are replaced.
  for(const name of await caches.keys()) {
    if(name===CACHE_NAME||!name.startsWith('arpg-'))continue;
    const previous=await caches.open(name);
    for(const request of await previous.keys()) {
      const response=await previous.match(request);
      if(response&&response.redirected)await previous.put(request,await cleanResponse(response));
    }
  }
}
self.addEventListener('install',event=>event.waitUntil(installRelease()));
self.addEventListener('message',event=>{if(event.data&&event.data.type==='ACTIVATE_RELEASE')event.waitUntil(self.skipWaiting());});
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('arpg-')&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME),url=new URL(event.request.url);
    const base=new URL('./',self.location).pathname;
    // Home Screen icons installed before v0.6.1 keep their old launch URL.
    const path=url.pathname===base||url.pathname===base+'index.html'?'./':
      url.pathname===base+'update'||url.pathname===base+'update.html'?'./update.html':null;
    const hit=await cache.match(path||event.request);
    return hit?cleanResponse(hit):fetch(event.request);
  })());
});
