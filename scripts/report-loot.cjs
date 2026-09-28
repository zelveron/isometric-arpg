// Run after the encounter tests, which obtain this data from the live game rules.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),rows=JSON.parse(fs.readFileSync(path.join(root,'test-results/loot-audit.json')));
const tiers={c:'Common',r:'Rare',e:'Epic',l:'Legendary',u:'Unique'},items=new Map();
let out='# Monster loot audit — v'+require('../package.json').version+'\n\n';
out+='Generated from the live loot-table regression test. All rates are per credited kill; rarity rates include the chance that no equipment drops. One gear item per successful roll. Scrolls roll independently (8% ordinary enemies, 25% bosses). Gear gets an 80% class preference when suitable candidates exist; boss signature items have an additional 50% selection preference. Individual items in a tier are therefore not equally likely.\n\n';
out+='Golden and Albino variants multiply equipment chance by 1.5, capped at 55%, and award +1 gear. Boss gear is +1 below level 20, +2 at levels 20–44, and +3 at 45+. Only the Chaos Titan and level 60+ Oathbreaker can roll Unique equipment (12% per boss chest). Ordinary monsters never roll Unique, including those at level 70. Existing Unique gear is preserved and can still be resold.\n\n';
out+='Crownscar Bowl camp variants use 2× HP, 1.5× attack, 3× XP/coins and a 60% equipment chance. Their dedicated regional pool has 50% selection weight, versus 16% for outer camps; both are conditional on an equipment roll and eligible item levels. The ordinary rarity pool can also contain regional gear. The in-game Guide lists the separate bowl variants and exact combined selection paths.\n\n';
out+='Warfront values below use its default level band; on entry its monsters and boss scale to the player’s level, capped at 70. Inspect the in-game Guide for the currently loaded battlefield.\n\n';
for(const map of [...new Set(rows.map(r=>r.map))]){
 out+='## '+map+'\n\n| Monster | Level | Equipment | Rarity rates per kill | Eligible item IDs |\n|---|---:|---:|---|---|\n';
 for(const r of rows.filter(x=>x.map===map)){
  const rates=r.table.map(t=>tiers[t.tier]+' '+(100*t.chance*r.profile.gearChance).toFixed(2)+'%').join('; ');
  const ids=r.table.map(t=>tiers[t.tier]+': '+t.items.map(it=>{items.set(it.id,it);return it.id;}).join(', ')).join('<br>');
  out+='| '+(r.boss?'**BOSS '+r.name+'**':r.name)+' | '+r.level+' | '+(r.profile.gearChance*100).toFixed(1)+'% | '+rates+' | '+ids+' |\n';
 }
 const boss=rows.find(r=>r.map===map&&r.boss);if(boss)out+='\nBoss cooldown after defeat: **'+boss.cooldown/60+' minutes**, persisted across map changes, save/import and reload. First sighting: '+(map==='forest'?3:5)+' minutes after first entering the region.\n\n';
}
out+='## Item ID reference\n\n| ID | Item | Required level | Restricted region |\n|---:|---|---:|---|\n';
for(const it of [...items.values()].sort((a,b)=>a.id-b.id))out+='| '+it.id+' | '+it.name+' | '+it.level+' | '+(it.region||'—')+' |\n';
fs.writeFileSync(path.join(root,'MONSTER_LOOT_TABLES.md'),out);
console.log('Documented '+rows.length+' monster/boss tables and '+items.size+' eligible items.');
