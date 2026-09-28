// One power budget for the entire catalogue, including regional equipment.
// Stored IDs never change; saved copies are rebuilt from this catalogue on load.
const EQUIPMENT_TYPES=['weapon','shield','armor','gauntlet','helmet','pauldron','gloves','boots','ring','earring','pendant','belt','acc'];
const ACCESSORY_TYPES=['ring','earring','pendant','belt','acc'];
const EQUIPMENT_RANK_SCALE=[1,1.08,1.17,1.28,1.42,1.60,1.85,2.40,3.20,4.40,6.00];
const ACCESSORY_RANK_SCALE=[1,1.45,2.10,3.05,4.40,6.40];
const ACCESSORY_ODDS=[1,1,1,.95,.90];
function isAccessory(it){return !!it&&ACCESSORY_TYPES.includes(it.t);}
function itemMaxUpgrade(it){return isAccessory(it)?5:10;}
function itemRank(it){return Math.floor(Math.max(0,Math.min(itemMaxUpgrade(it),Number.isFinite(it?.upg)?it.upg:0)));}
function accessoryCombineCost(it){return 50*Math.pow(2,itemRank(it));}
function accessoryCombineChance(it){return ACCESSORY_ODDS[itemRank(it)]||0;}
function accessoryIngredients(it,bag){
  if(!isAccessory(it)||it.locked||itemRank(it)>=5)return [];
  return [...new Set(bag.filter(other=>other&&other!==it&&!other.locked&&!other._listed&&other.id===it.id&&itemRank(other)===itemRank(it)))].slice(0,2);
}
function itemTraitScale(it){return 1+(isAccessory(it)?[0,.12,.25,.45,.70,1][itemRank(it)]:[0,.02,.04,.06,.08,.10,.15,.30,.50,.75,1][itemRank(it)]);}

(function expandAndBalanceCatalogue(){
  let id=159;
  const add=(n,t,cls,tier,reqLv,extra={})=>{const it={id:id++,n,t,cls,tier,reqLv,cost:({c:80,r:400,e:1100,l:3800,u:8500})[tier],icon:({weapon:'⚔️',armor:'🛡️',helmet:'👑',gloves:'🧤',boots:'👢',pauldron:'🦺',ring:'💍',earring:'💎',pendant:'📿',belt:'⛓️'})[t],...extra};ITEMS.push(it);return it;};
  add('Nightglass Fang','weapon','assassin','l',48,{enchant:'poison',proc:'grievous',desc:'A precision dagger forged for single-target ambushes.'});
  add('Dawnsong Scepter','weapon','priest','u',68,{enchant:'glacier',proc:'divineward',desc:'The last choir of the heavens answers its bearer.'});
  add('Windwarden Vest','armor','archer','l',46);
  add('Sanctuary Vestments','armor','priest','l',46);
  add('Runeguard Bulwark','shield','warrior','e',30,{icon:'🛡️'});
  add('Worldbreaker Aegis','shield','warrior','u',65,{icon:'🛡️',enchant:'lightning',proc:'aegis'});
  const families={warrior:'Worldbreaker',assassin:'Night Sovereign',archer:'Tempest Ranger',mage:'Astral Sovereign',priest:'Dawn Seraph'};
  for(const [cls,name] of Object.entries(families)){
    const pieces=[];
    for(const [type,suffix] of [['armor','Raiment'],['helmet','Crown'],['gloves','Grips'],['boots','Treads'],['pauldron','Mantle']]){
      pieces.push(add(name+' '+suffix,type,cls,'u',65,{desc:'A relic of the '+name+'. Recovered only from apex bosses.'}).id);
    }
    ITEM_SETS['relic_'+cls]={name:name,icon:'✦',clr:0xff6655,items:pieces,minPieces:3,bonus:{atk:100,def:120,hpB:900}};
  }
  for(const [type,name] of [['earring','Earring'],['belt','Belt'],['pendant','Pendant'],['ring','Signet']]){
    for(const tier of ['c','r','e','l','u'])if(!ITEMS.some(it=>it.t===type&&it.tier===tier&&!it.region))
      add(({c:'Wayfarer',r:'Silverguard',e:'Runebound',l:'Sovereign',u:'Eternal'})[tier]+' '+name,type,'all',tier,({c:1,r:8,e:25,l:45,u:65})[tier]);
  }
  // Fill legendary armor slots that previously had no class-neutral progression.
  if(!ITEMS.some(it=>it.t==='pauldron'&&it.tier==='e'))add('Runebound Mantle','pauldron','all','e',28);
  // Explicit ID ranges keep new build alternatives stable across saved games.
  // These are peer choices at each rarity's entry level, not a new rarity tier.
  const tiers=['c','r','e','l','u'],prefix=['Wayfarer','Silver','Runebound','Sovereign','Eternal'];
  const classes=['warrior','assassin','archer','mage','priest'],weaponNames=['Blade','Fang','Bow','Staff','Scepter'];
  tiers.forEach((tier,ti)=>{
    classes.forEach((cls,ci)=>['power','tempo','focus'].forEach((style,si)=>{
      const names={power:'Ravager',tempo:'Windrunner',focus:({warrior:'Sentinel',assassin:'Nightstalker',archer:'Farshot',mage:'Spellweaver',priest:'Lifebinder'})[cls]};
      ITEMS.push({id:1000+ti*100+ci*10+si,n:prefix[ti]+' '+names[style]+' '+weaponNames[ci],t:'weapon',cls,tier,reqLv:[1,5,15,35,60][ti],cost:[80,400,1100,3800,8500][ti],icon:({warrior:'⚔️',assassin:'🗡️',archer:'🏹',mage:'🪄',priest:'✨'})[cls],buildStyle:style,enchant:style==='power'?'flame':style==='tempo'?'lightning':cls==='assassin'?'poison':'glacier'});
    }));
    ['armor','helmet','pauldron','gloves','boots'].forEach((type,pi)=>['bastion','skirmisher','channeler'].forEach((style,si)=>{
      const existing=ITEMS.filter(i=>!i.buildStyle&&!i.region&&i.t===type&&i.tier===tier),level=Math.min(...existing.map(i=>i.reqLv||[1,5,15,35,60][ti]));
      ITEMS.push({id:2000+ti*100+pi*10+si,n:prefix[ti]+' '+({bastion:'Bastion',skirmisher:'Skirmisher',channeler:'Channeler'})[style]+' '+({armor:'Vestments',helmet:'Crown',pauldron:'Mantle',gloves:'Grips',boots:'Treads'})[type],t:type,cls:'all',tier,reqLv:Number.isFinite(level)?level:[1,5,15,45,65][ti],cost:[80,400,1100,3800,8500][ti],icon:'🛡️',buildStyle:style});
    }));
  });
  for(const it of ITEMS){
    if(!EQUIPMENT_TYPES.includes(it.t))continue;
    // Preserve build identities without penalties or attack-speed stacking
    // reversing the rarity ladder in real character damage/survivability.
    if(it.id===105){it.dmgTakenB=.08;it.desc='15% higher weapon attack; take 8% more damage.';}
    if(it.id===106){it.atkSpdB=.18;it.desc='+18% attack speed per dagger, with slightly lower base attack.';}
    if(it.id===109){it.atkSpdB=-.08;it.desc='12% higher weapon attack; 8% slower attacks.';}
    if(it.id===110){it.dmgTakenB=.05;it.desc='An offensive pendant; take 5% more damage.';}
    if(it.id===111){it.atkSpdB=-.08;it.desc='40% higher shield defense; 8% slower attacks.';}
    const tier=['c','r','e','l','u'].indexOf(it.tier),mult=TIERS[it.tier].mult;
    if(!it.reqLv)it.reqLv=[1,5,15,35,60][tier];
    const min=[1,5,15,35,60][tier],max=[5,24,40,55,70][tier];
    const progress=Math.max(0,Math.min(1,(it.reqLv-min)/(max-min))),levelFactor=1+progress*.25;
    it.powerBudget=[1,4,10,24,55][tier]*levelFactor;
    const cls=it.cls,primary=({warrior:'strB',assassin:'dexB',archer:'dexB',mage:'intB',priest:'intB'})[cls];
    const accessory=isAccessory(it),body=['armor','gauntlet'].includes(it.t);
    const weight=({weapon:1,armor:1,gauntlet:1,shield:1.05,helmet:.45,pauldron:.4,gloves:.3,boots:.35,ring:.3,acc:.3,earring:.25,pendant:.4,belt:.4})[it.t];
    // Rarity budgets are disjoint, even when comparing low-level and high-level items.
    const put=(key,value)=>it[key]=Math.round(value*levelFactor*10)/10/mult;
    for(const key of ['atk','def','hpB','mana','strB','dexB','intB','spdB'])delete it[key];
    if(it.t==='weapon'){
      let style=it.id===105?1.15:it.id===106?.94:it.id===109?1.12:1;
      put('atk',[14,52,120,280,610][tier]*({warrior:1,assassin:.72,archer:1.05,mage:1.05,priest:.82})[cls]*style);
    }else{
      put('def',(accessory?[3,8,20,45,95][tier]*weight/.3:[6,20,46,190,400][tier]*weight)*(it.id===111?1.4:1));
      put('hpB',accessory?[12,35,85,190,400][tier]*weight/.3:[22,65,155,340,690][tier]*weight);
      if(accessory||it.t==='gloves'||it.t==='pauldron')put('atk',accessory?[2,7,18,48,105][tier]*weight/.3:[2,6,13,30,65][tier]*weight);
    }
    const attribute=accessory?[1,3,7,16,32][tier]*weight/.3:[1,3,6,13,24][tier]*weight;
    if(primary)put(primary,attribute);else for(const key of ['strB','dexB','intB'])put(key,attribute);
    if(cls==='mage'||cls==='priest'||accessory)put('mana',[8,24,55,120,250][tier]*weight/(accessory?.3:1));
    // Resistances and percentage traits intentionally use gentler rank scaling.
    for(const key of ['fireRes','iceRes','lightningRes','poisonRes'])delete it[key];
    if(tier>=2&&it.t!=='weapon'){
      const resist=tier===2?2:tier===3?4:7;
      for(const key of ['fireRes','iceRes','lightningRes','poisonRes'])it[key]=resist*(body||it.t==='shield'?1:.5);
    }
    if(tier>=3){
      const unique=tier===4;
      it.traitName=unique?'Relic blessing':'Legendary blessing';it.traits={};
      if(body){
        it.traitName=({warrior:'Colossus Heart',assassin:'Shadow Predator',archer:'Hawk Sovereign',mage:'Astral Reservoir',priest:'Seraphic Grace'})[cls]||'Adaptive Sovereignty';
        it.classTraits={warrior:{healthPctB:unique?.12:.07,guardB:unique?.05:.03},assassin:{critB:unique?.05:.03,critDamageB:unique?.25:.12},archer:{atkSpdB:unique?.10:.06,rangeB:unique?2:1},mage:{manaPctB:unique?.20:.12,skillPowerB:unique?.12:.07},priest:{healPowerB:unique?.22:.12,manaPctB:unique?.15:.08}};
      }else if(it.t==='weapon'){
        it.traits=cls==='priest'?{healPowerB:unique?.16:.08}:cls==='mage'?{skillPowerB:unique?.10:.05}:cls==='assassin'?{critDamageB:unique?.20:.10}:cls==='archer'?{critB:unique?.05:.025}:{healthPctB:unique?.08:.04};
      }else if(it.t==='shield'||it.t==='pauldron')it.traits={guardB:unique?.035:.02};
      else if(it.t==='boots')it.traits={spdB:unique?.55:.30};
      else if(it.t==='gloves')it.traits={critB:unique?.025:.015};
      else if(it.t==='helmet')it.traits={manaPctB:unique?.10:.05,healthPctB:unique?.05:.025};
      else it.traits={healthPctB:unique?.025:.015,manaPctB:unique?.025:.015};
    }
    if(it.tier==='u'&&it.id>=159)for(const map of Object.values(MAPS))if(map.boss?.uniqueLoot)map.boss.drops.push(it.id);
  }
  for(const it of ITEMS)if(it.buildStyle)applyItemBuild(it);
})();

function applyItemBuild(it){
  const tier=['c','r','e','l','u'].indexOf(it.tier),strength=[.35,.55,.8,1,1.2][tier];
  const weight=({weapon:1,armor:1,helmet:.45,pauldron:.4,gloves:.3,boots:.35})[it.t];
  const primary=({warrior:'strB',assassin:'dexB',archer:'dexB',mage:'intB',priest:'intB'})[it.cls];
  const scale=(key,factor)=>{if(it[key])it[key]*=factor;};
  const attributes=factor=>['strB','dexB','intB'].forEach(k=>scale(k,factor));
  const trait=(key,value)=>{it.traits=it.traits||{};it.traits[key]=(it.traits[key]||0)+value;};
  const classTrait=(cls,key,value)=>{it.classTraits=it.classTraits||{};it.classTraits[cls]={...it.classTraits[cls],[key]:(it.classTraits[cls]?.[key]||0)+value};};
  if(it.buildStyle==='power'){
    scale('atk',1.16);scale(primary,.65);it.atkSpdB=-.08*strength;
    it.buildLabel='Heavy strikes';it.desc='Higher weapon attack for burst skills; fewer attributes and slower basic attacks.';
  }else if(it.buildStyle==='tempo'){
    scale('atk',.80);scale(primary,1.8);it.atkSpdB=(it.cls==='assassin'?.13:.18)*strength;
    it.buildLabel='Fast attacks';it.desc='Lower weapon attack, more primary attributes and faster basic attacks. Attack speed does not shorten skill cooldowns.';
  }else if(it.buildStyle==='focus'){
    scale('atk',it.cls==='priest'?.74:it.cls==='mage'?.78:.88);scale(primary,2.3);
    if(it.cls==='warrior'){trait('healthPctB',.08*strength);trait('guardB',.025*strength);it.buildLabel='Guardian';it.desc='Trade weapon damage for maximum health and damage reduction.';}
    if(it.cls==='assassin'){trait('critB',.03*strength);trait('critDamageB',.12*strength);it.buildLabel='Critical ambush';it.desc='Lower direct attack, more DEX and stronger critical strikes.';}
    if(it.cls==='archer'){it.rangeB=2;trait('critB',.04*strength);it.buildLabel='Precision range';it.desc='Trade raw attack for DEX, critical chance and two metres of reach.';}
    if(it.cls==='mage'){scale('mana',1.8);trait('skillPowerB',.12*strength);it.buildLabel='Spell focus';it.desc='Lower basic attack, stronger damage skills, more INT and a larger mana pool.';}
    if(it.cls==='priest'){scale('mana',1.8);trait('healPowerB',.22*strength);it.buildLabel='Healing focus';it.desc='Trade direct damage for stronger healing, more INT and a larger mana pool.';}
  }else if(it.buildStyle==='bastion'){
    scale('def',1.28);scale('hpB',1.30);scale('atk',.65);scale('mana',.75);attributes(.55);
    trait('guardB',.012*strength*weight);it.buildLabel='Survival armor';it.desc='More armor, health and damage reduction; fewer offensive attributes.';
  }else if(it.buildStyle==='skirmisher'){
    scale('def',.72);scale('hpB',.75);scale('atk',1.15);attributes(1.75);
    trait('atkSpdB',.055*strength*weight);it.buildLabel='Offensive armor';it.desc='Less armor and health; more attributes and faster attacks.';
  }else{
    scale('def',.82);scale('hpB',.9);attributes(1.15);
    it.mana=(it.mana||[8,24,55,120,250][tier]*weight/TIERS[it.tier].mult)*1.75;
    for(const cls of ['mage','priest'])classTrait(cls,cls==='mage'?'skillPowerB':'healPowerB',(cls==='mage'?.07:.11)*strength*weight);
    for(const cls of ['warrior','assassin','archer'])classTrait(cls,'critB',.035*strength*weight);
    it.buildLabel='Focus armor';it.desc='Less armor; stronger spells for mages, healing for priests, or critical chance for martial classes.';
  }
  // All build passives are visible, including Common/Rare alternatives.
  it.traitName=it.traitName||it.buildLabel;
}

const ITEM_TRAIT_LABELS={healthPctB:'Max HP',manaPctB:'Max mana',guardB:'Damage reduction',critB:'Critical chance',critDamageB:'Critical damage',skillPowerB:'Damage skill power',healPowerB:'Healing power',atkSpdB:'Attack speed',rangeB:'Attack range',spdB:'Movement speed'};
function itemTraits(it,cls){const base={...it?.traits},scale=itemTraitScale(it);for(const [key,value] of Object.entries(it?.classTraits?.[cls]||{}))base[key]=(base[key]||0)+value;return Object.fromEntries(Object.entries(base).map(([k,v])=>[k,v*scale]));}
function itemTraitDescription(it,cls){
  return Object.entries(itemTraits(it,cls)).map(([key,value])=>'+'+(key==='spdB'||key==='rangeB'?value.toFixed(1):Math.round(value*100)+'%')+' '+ITEM_TRAIT_LABELS[key]).join(' · ');
}
