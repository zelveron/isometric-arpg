const fs=require('node:fs'),path=require('node:path');
module.exports=async function({test,assert}) {
 await test('PvP experiment: class and gear matrix',async p=>{
  const rows=await p.evaluate(()=>{
   const rows=[],tiers=['c','r','e','l','u'];
   function measure(a){const dps=a.atk*(isRangedActor(a)?.85:1)*a.atkSpeed/.85*(1+a.critChance*(a.critMult-1));const mitigation=armorMultiplier(a.def)*(1+(a.dmgTaken||0))*(1-(a.gearGuard||0));return {dps,ehp:a.mhp/mitigation,power:Math.sqrt(dps*a.mhp/mitigation)};}
   for(const level of [20,30,40,50,60,70])for(const cls of Object.keys(CLASSES))for(const [tier,rank] of [['r',3],['e',7],['l',8],['u',10]]){
    selectedClass=cls;PCLS=CLASSES[cls];P.map='town';P.lv=level;P.buffs=[];P.str=PCLS.str;P.dex=PCLS.dex;P.int=PCLS.int;P.hpStat=PCLS.hpStat+(level-1)*2;P[PCLS.statScale]+=(level-1)*3;
    for(const slot of Object.keys(equip)){const item=ITEMS.filter(it=>isAuctionGear(it)&&canEquip(P,it,slot)&&tiers.indexOf(it.tier)<=tiers.indexOf(tier)).sort((x,y)=>gearValue(P,y,slot)-gearValue(P,x,slot))[0];equip[slot]=item?{...item,upg:isAccessory(item)?Math.min(5,Math.floor(rank/2)):rank}:null;}
    recalc();P.hp=P.mhp;P.mana=P.mmana;const hero=measure(P);
    if(typeof resetWarBalance==='function')resetWarBalance();
    for(const enemyClass of ['warrior','priest','archer','mage']){
     const ai=typeof warCombatProfile==='function'?warCombatProfile(enemyClass):buildWarLoadout(enemyClass,level),enemy=measure(ai);
     const heroBasic=incomingDamage(ai,P.atk*(isRangedActor(P)?.85:1)*WAR_DAMAGE,'none'),orcBasic=incomingDamage(P,ai.atk*(isRangedActor(ai)?.85:1)*WAR_DAMAGE,'none');
     rows.push({level,cls,tier,rank,enemyClass,heroAtk:Math.round(P.atk),heroHP:P.mhp,aiAtk:Math.round(ai.atk),aiHP:ai.mhp,aiDefense:Math.round(ai.def),heroBasic,orcBasic,heroDPS:hero.dps,aiDPS:enemy.dps,heroEHP:hero.ehp,aiEHP:enemy.ehp,powerRatio:hero.power/enemy.power,dpsRatio:hero.dps/enemy.dps,ehpRatio:hero.ehp/enemy.ehp,heroTTK:enemy.ehp/(hero.dps*WAR_DAMAGE),aiTTK:hero.ehp/(enemy.dps*WAR_DAMAGE)});
    }
   }return rows;
  });
  const summary={cases:rows.length,powerRatio:{min:Math.min(...rows.map(r=>r.powerRatio)),max:Math.max(...rows.map(r=>r.powerRatio))},heroTTK:{min:Math.min(...rows.map(r=>r.heroTTK)),max:Math.max(...rows.map(r=>r.heroTTK))},aiStronger:rows.filter(r=>r.powerRatio<1).length,minimumHit:Math.min(...rows.map(r=>r.heroBasic))};
  const phase=process.env.PVP_AUDIT_PHASE||'after';fs.writeFileSync(path.join(__dirname,'../test-results/pvp-balance-'+phase+'.json'),JSON.stringify({summary,rows},null,2));
  assert(rows.every(r=>Number.isFinite(r.powerRatio)&&r.heroBasic>0));
  if(phase!=='before')for(const row of rows){assert(row.powerRatio>=1.5&&row.powerRatio<=2,JSON.stringify(row));assert(row.dpsRatio>=1.5&&row.dpsRatio<=2,JSON.stringify(row));assert(row.ehpRatio>=1.5&&row.ehpRatio<=2,JSON.stringify(row));}
  return summary;
 });
};
