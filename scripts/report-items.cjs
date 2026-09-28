// Generated from the browser audit so this report uses the real runtime stats.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),audit=JSON.parse(fs.readFileSync(path.join(root,'test-results/item-catalogue.json')));
const tiers={c:'Common',r:'Rare',e:'Epic',l:'Legendary',u:'Unique'};
let text='# Item catalogue — v'+require('../package.json').version+'\n\n';
text+='Audited '+audit.count+' items, including '+audit.gear+' pieces of equipment. Stats below include rarity and upgrade scaling; percentages from blessings are shown separately in the game. All listed values come from the same functions used by the player and AI.\n\n';
text+='Weapons/armor show +0, +7 and +10. Accessories show +0, +3 and +5. STR/DEX/INT are equipment bonuses. These are item contributions, not final character totals. See [ITEMIZATION_CHANGES.md](ITEMIZATION_CHANGES.md) for recipes, odds and passive bonuses.\n\n';
for(const type of [...new Set(audit.catalogue.map(it=>it.type))]){
 text+='## '+type+'\n\n| ID | Item | Rarity / class / level | +0 stats | High rank | Maximum | Blessing / source restriction |\n|---:|---|---|---|---|---|---|\n';
 for(const it of audit.catalogue.filter(it=>it.type===type)){
  const gear=Array.isArray(it.stats),accessory=gear&&it.stats.length===6;
  const stats=gear?it.stats[0].stats:it.stats,high=gear?'+'+(accessory?3:7)+': '+it.stats[accessory?3:7].stats:'—',max=gear?'+'+(it.stats.length-1)+': '+it.stats.at(-1).stats:'—';
  text+='| '+it.id+' | '+it.name+' | '+(tiers[it.tier]||'Consumable')+' / '+it.cls+' / '+it.level+' | '+stats+' | '+high+' | '+max+' | '+[it.trait,it.tier==='u'?'Apex bosses only':it.region].filter(Boolean).join(' · ')+' |\n';
 }
 text+='\n';
}
fs.writeFileSync(path.join(root,'ITEM_CATALOGUE.md'),text);console.log('Documented '+audit.count+' items and '+audit.rows.length+' class/slot/rarity comparisons.');
