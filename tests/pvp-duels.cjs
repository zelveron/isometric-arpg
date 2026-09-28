const fs=require('node:fs'),path=require('node:path');
module.exports=async function({test,assert}) {
 await test('PvP experiment: resolved duels with skills, potions and priest healing',async p=>{
  const rows=await p.evaluate(()=>{
   const rows=[],tiers=['c','r','e','l','u'];P.lv=20;recalc();teleport('warfront');mapObs.trees=[];partyMembers=[];companions.forEach(c=>{c.map='town';c.alive=false;});
   for(const [level,tier,rank] of [[20,'r',3],[40,'e',7],[70,'l',8]])for(const cls of Object.keys(CLASSES))for(const enemyClass of ['warrior','priest','archer','mage']){
    for(const m of mobs)disposeObject(m.go);mobs=[];for(const shot of projectiles)disposeObject(shot.go);projectiles=[];_scheduledActions=[];warRespawns=[];
    selectedClass=cls;PCLS=CLASSES[cls];P.lv=level;P.str=PCLS.str;P.dex=PCLS.dex;P.int=PCLS.int;P.hpStat=PCLS.hpStat+(level-1)*2;P[PCLS.statScale]+=(level-1)*3;
    P.buffs=[];P.debuffs=[];P.dead=false;P._casting=null;P._channel=null;P._frozen=P._stunned=false;P._stealthUntil=0;P._actionLock=P._basicCD=P._potionCD=0;P.cooldowns={};P._warRecovery=[];P._warHealBurst=null;P._combatUntil=gameTime+90;
    for(const slot of Object.keys(equip)){const item=ITEMS.filter(it=>isAuctionGear(it)&&canEquip(P,it,slot)&&tiers.indexOf(it.tier)<=tiers.indexOf(tier)).sort((x,y)=>gearValue(P,y,slot)-gearValue(P,x,slot))[0];equip[slot]=item?{...item,upg:isAccessory(item)?Math.min(5,Math.floor(rank/2)):rank}:null;}
    recalc();P.hp=P.mhp;P.mana=P.mmana;P.go.position.set(0,.05,0);potionBag={29:5,30:5};syncPotionCounts(P);
    const m=spawnWarOrc(['warrior','priest','archer','mage'].indexOf(enemyClass));m.go.position.set(0,.05,4);m.respawnProtection=0;targetMob=m;
    const skills=PCLS.skills.filter(s=>s.lvlReq<=level&&!s.revive).sort((a,b)=>(b.dmgMult||0)-(a.dmgMult||0));let time=0,casts=0;
    for(;time<90&&actorAlive(P)&&actorAlive(m);time+=.1){
     gameTime+=.1;tickActorState(P,.1);tickMobStatuses(m,.1);if(!actorAlive(m))break;tickScheduledActions();tickWarOrc(m,.1,[P]);tickProjectiles(.1);
     if(!actorAlive(P)||!actorAlive(m))break;
     if(P.hp/P.mhp<.4)useActorPotion(P,'hp');if(P.mana/P.mmana<.15)useActorPotion(P,'mp');
     const heal=P.hp/P.mhp<.55?skills.find(s=>s.dmgMult<0&&skillReady(P,s,P)):null;
     const attack=skills.find(s=>s.dmgMult>0&&(!s.selfArea||combatDistance(P,m)<=s.range)&&skillReady(P,s,m));
     if(heal?actorCastSkill(P,heal,P):attack&&actorCastSkill(P,attack,m))casts++;
     if(!P._casting&&!P._channel&&combatDistance(P,m)>basicRange(P))moveActor(P,m.go.position,.1,P.spd);
     actorBasicAttack(P,m);
    }
    rows.push({level,cls,enemyClass,tier,rank,winner:!m.alive?'hero':P.dead?'orc':'timeout',seconds:Math.round(time*10)/10,heroHealthPct:Math.round(P.hp/P.mhp*100),enemyHealthPct:Math.round(m.hp/m.mhp*100),casts,orcPotionsUsed:5-m.potions});
   }return rows;
  });
  const summary={duels:rows.length,heroWins:rows.filter(r=>r.winner==='hero').length,orcWins:rows.filter(r=>r.winner==='orc').length,timeouts:rows.filter(r=>r.winner==='timeout').length,meanSeconds:rows.reduce((n,r)=>n+r.seconds,0)/rows.length,maxSeconds:Math.max(...rows.map(r=>r.seconds))};
  fs.writeFileSync(path.join(__dirname,'../test-results/pvp-resolved-duels.json'),JSON.stringify({summary,rows},null,2));
  assert.equal(summary.timeouts,0,JSON.stringify(rows.filter(r=>r.winner!=='hero')));assert.equal(summary.heroWins,rows.length,JSON.stringify(rows.filter(r=>r.winner!=='hero')));return summary;
 });
};
