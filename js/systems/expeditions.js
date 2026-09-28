// Ambient parties never change the player's explicit recruitment list.
var _expeditionClock=0, _populationClock=0;
function expeditionMembers(c) {
  if(!c||!c.expedition||partyMembers.includes(companions.indexOf(c)))return [c].filter(Boolean);
  return companions.filter(a=>a.expedition===c.expedition&&a.map===c.map&&!partyMembers.includes(companions.indexOf(a)));
}
function expeditionFormation(c,leader) {
  var index=Math.max(0,expeditionMembers(c).indexOf(c)),angle=index*2.1+leader.go.rotation.y;
  return leader.go.position.clone().add(new THREE.Vector3(Math.sin(angle)*3,0,Math.cos(angle)*3));
}
function ensureHuntingPopulation(map) {
  if(!MAPS[map]?.mobs||map==='abyss')return;
  var local=()=>companions.filter(c=>c.map===map&&!partyMembers.includes(companions.indexOf(c)));
  var count=local().length, desired=map==='warfront'?24:12;
  for(var n=count;n<desired;n++) {
    var candidates=(MAPS[map].slots||[]).filter(s=>s.mobs.some(name=>{var d=MAPS[map].mobs.find(d=>d.n===name);return d&&monsterLevel(d,map)<=P.lv+2;}));
    var slot=candidates[Math.floor(n/4)%Math.max(1,candidates.length)];
    var point=map==='warfront'?new THREE.Vector3(n<12?-24:-90,.05,n<12?(Math.floor(n/4)-1)*18:(n%2?85:-85)):new THREE.Vector3().fromArray(slot?.p||MAPS[map].spawn||[0,.05,-15]);
    point.x+=Math.cos(n*2.4)*4;point.z+=Math.sin(n*2.4)*4;
    point=safeWorldPoint(point,'human',1);
    var c;
    if(companions.length<(map==='warfront'?MAX_COMPANIONS:60))c=spawnCompanion(['warrior','priest','archer','assassin','mage'][n%5],point.toArray(),map);
    else {
      // Reuse an idle traveller at capacity; never move a fighting/recruited actor.
      c=companions.find(a=>a.map!==map&&a.map!=='town'&&(map==='warfront'||a.map!=='warfront')&&a.alive&&!a.target&&(a._combatUntil||0)<=gameTime&&Math.abs(a.lv-P.lv)<=8&&!partyMembers.includes(companions.indexOf(a)));
      if(c){c.map=map;c.go.position.copy(point);c.spawn=point.toArray();c.expedition=null;c.contract=null;c.destination=null;c.huntTime=0;}
    }
    if(!c)break;if(map==='warfront')c._frontierSquad=n;
  }
}
function tickAIParties(dt) {
  _expeditionClock+=(dt||0);_populationClock+=(dt||0);
  if(_populationClock>=20){_populationClock=0;ensureHuntingPopulation(P.map);}
  if(_expeditionClock<2)return;_expeditionClock=0;
  companions.forEach(c=>{
    if(partyMembers.includes(companions.indexOf(c))||c.map==='town'){c.expedition=null;return;}
    if(c.expedition&&expeditionMembers(c).length<2)c.expedition=null;
  });
  for(var c of companions) {
    if(!c.alive||c.expedition||c.map==='town'||c.map==='abyss'||partyMembers.includes(companions.indexOf(c)))continue;
    var peers=companions.filter(a=>a!==c&&a.alive&&!a.expedition&&a.map===c.map&&Math.abs(a.lv-c.lv)<=10&&actorDistance(c,a)<40&&!partyMembers.includes(companions.indexOf(a)));
    peers.sort((a,b)=>(a.cls==='priest'?-20:actorDistance(c,a))-(b.cls==='priest'?-20:actorDistance(c,b)));
    if(!peers.length)continue;
    var id='Expedition '+c.id.replace('adventurer-','');[c].concat(peers.slice(0,3)).forEach(a=>{a.expedition=id;a.contract=null;});
  }
}
