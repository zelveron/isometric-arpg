// ========================================
// QUESTS — kill, collect, and talk objectives with rewards
// ========================================
const QUESTS = [
  {
    id: 0, n: 'First Blood', npc: 'Quest Master',
    desc: 'Kill 5 Goblins in the Dark Forest.',
    obj: { type: 'kill', mob: 'Goblin', count: 5 },
    reward: { gold: 150, exp: 80, item: 28 }, // Blessed Scroll
    prereq: null, map: 'forest'
  },
  {
    id: 1, n: 'Timber!', npc: 'Quest Master',
    desc: 'Defeat 3 Treants to clear the path.',
    obj: { type: 'kill', mob: 'Treant', count: 3 },
    reward: { gold: 200, exp: 120, item: 72 }, // Lycaon Staff
    prereq: 0, map: 'forest'
  },
  {
    id: 7, n: 'Into the Deep Woods', npc: 'Quest Master',
    desc: 'Scout deep into the Dark Forest at (28, -26).',
    obj: { type: 'reach', map: 'forest', x: 28, z: -26, radius: 6 },
    reward: { gold: 120, exp: 90 },
    prereq: 1, map: 'forest'
  },
  {
    id: 2, n: 'Undead Hunter', npc: 'Quest Master',
    desc: 'Purge 6 Skeletons in the Dungeon.',
    obj: { type: 'kill', mob: 'Skeleton', count: 6 },
    reward: { gold: 250, exp: 150, item: 75 }, // Wooden Mace
    prereq: 1, map: 'dungeon'
  },
  {
    id: 3, n: 'Wraith Slayer', npc: 'Quest Master',
    desc: 'Banish 4 Wraiths haunting the crypts.',
    obj: { type: 'kill', mob: 'Wraith', count: 4 },
    reward: { gold: 300, exp: 200, item: 77 }, // Priest Novice Robe
    prereq: 2, map: 'dungeon'
  },
  {
    id: 4, n: 'Fire Fighter', npc: 'Quest Master',
    desc: 'Kill 5 Fire Imps on Fire Peak.',
    obj: { type: 'kill', mob: 'Fire Imp', count: 5 },
    reward: { gold: 400, exp: 250, item: 48 }, // Blade of the Fallen King
    prereq: 3, map: 'volcano'
  },
  {
    id: 5, n: 'Golem Crusher', npc: 'Quest Master',
    desc: 'Destroy 3 Lava Golems in the volcano.',
    obj: { type: 'kill', mob: 'Lava Golem', count: 3 },
    reward: { gold: 500, exp: 350, item: 60 }, // Dark Vane Dagger
    prereq: 4, map: 'volcano'
  },
  {
    id: 6, n: 'Dragon Slayer', npc: 'Quest Master',
    desc: 'Defeat the Inferno Dragon!',
    obj: { type: 'kill', mob: 'Inferno Dragon', count: 1 },
    reward: { gold: 2000, exp: 1500, item: 47 }, // Gigantic Axe
    prereq: 5, map: 'volcano'
  },

  // ── Ice Cavern (Lv.30+) ──
  {
    id: 8, n: 'Into the Ice', npc: 'Quest Master',
    desc: 'Kill 6 Frost Wolves in the Ice Cavern.',
    obj: { type: 'kill', mob: 'Frost Wolf', count: 6 },
    reward: { gold: 800, exp: 900, item: 17 }, // Mythril Helm
    prereq: 6, map: 'ice_cavern'
  },
  {
    id: 9, n: 'Glacial Purge', npc: 'Quest Master',
    desc: 'Shatter 3 Ice Golems guarding the frozen depths.',
    obj: { type: 'kill', mob: 'Ice Golem', count: 3 },
    reward: { gold: 1000, exp: 1200, item: 90 }, // Mythril Gauntlet
    prereq: 8, map: 'ice_cavern'
  },
  {
    id: 10, n: 'The Frost Wyrm', npc: 'Quest Master',
    desc: 'Slay the Frost Wyrm terrorizing the cavern.',
    obj: { type: 'kill', mob: 'Frost Wyrm', count: 1 },
    reward: { gold: 3000, exp: 3000, item: 27 }, // Diamond Ring
    prereq: 9, map: 'ice_cavern'
  },

  // ── Eslant (Lv.45+) ──
  {
    id: 11, n: 'Into the Desert', npc: 'Quest Master',
    desc: 'Scout the far eastern dunes of Eslant at (60, 60).',
    obj: { type: 'reach', map: 'eslant', x: 60, z: 60, radius: 10 },
    reward: { gold: 1000, exp: 1200 },
    prereq: 10, map: 'eslant'
  },
  {
    id: 12, n: 'Wasteland Reaver Purge', npc: 'Quest Master',
    desc: 'Kill 5 Wasteland Reavers roaming the wastes of Eslant.',
    obj: { type: 'kill', mob: 'Wasteland Reaver', count: 5 },
    reward: { gold: 2000, exp: 3000, item: 113 }, // Eslant Helm
    prereq: 11, map: 'eslant'
  },
  {
    id: 13, n: 'Colossus Hunt', npc: 'Quest Master',
    desc: 'Bring down 2 Stone Colossi.',
    obj: { type: 'kill', mob: 'Stone Colossus', count: 2 },
    reward: { gold: 2500, exp: 4000, item: 117 }, // Eslant Signet
    prereq: 12, map: 'eslant'
  },
  {
    id: 14, n: 'The Eslant Overlord', npc: 'Quest Master',
    desc: 'Defeat the Eslant Overlord and free the desert.',
    obj: { type: 'kill', mob: 'Eslant Overlord', count: 1 },
    reward: { gold: 6000, exp: 8000, item: 118 }, // Chaos Crown
    prereq: 13, map: 'eslant'
  },
  {
    id: 15, n: 'A Word with the Anvil', npc: 'Quest Master',
    desc: 'Speak with the Anvil in Eslant.',
    obj: { type: 'talk', npc: 'Anvil', label: 'Talk to the Anvil' },
    reward: { gold: 600, exp: 1000 },
    prereq: 14, map: 'eslant'
  },
  {
    id: 16, n: 'Relic Hunter', npc: 'Quest Master',
    desc: 'Collect 2 Legendary items from any source.',
    obj: { type: 'collect', match: { tier: 'l' }, count: 2, label: 'Legendary items' },
    reward: { gold: 4000, exp: 5000, item: 116 }, // Eslant War Belt
    prereq: 15
  },

  // ── Chaos Dungeon (Lv.50+) ──
  {
    id: 17, n: 'Into the Chaos', npc: 'Quest Master',
    desc: 'Kill 5 Chaos Imps in the Chaos Dungeon.',
    obj: { type: 'kill', mob: 'Chaos Imp', count: 5 },
    reward: { gold: 6000, exp: 9000, item: 119 }, // Chaos Plate
    prereq: 16, map: 'chaos'
  },
  {
    id: 18, n: 'Void Dragon Slayer', npc: 'Quest Master',
    desc: 'Slay 2 Void Dragons.',
    obj: { type: 'kill', mob: 'Void Dragon', count: 2 },
    reward: { gold: 8000, exp: 12000, item: 122 }, // Chaos Loop
    prereq: 17, map: 'chaos'
  },
  {
    id: 19, n: 'The Chaos Titan', npc: 'Quest Master',
    desc: 'Defeat the Chaos Titan at the heart of the dungeon.',
    obj: { type: 'kill', mob: 'Chaos Titan', count: 1 },
    reward: { gold: 12000, exp: 18000, item: 123 }, // Chaos Pendant
    prereq: 18, map: 'chaos'
  },

  // ── Abyss daily dungeon finale ──
  {
    id: 20, n: 'Abyssal Purge', npc: 'Quest Master',
    desc: 'Purge 4 Crypt Wardens in the Abyssal Crypt.',
    obj: { type: 'kill', mob: 'Crypt Warden', count: 4 },
    reward: { gold: 5000, exp: 6000, item: 111 }, // Bulwark Shell
    prereq: 19, map: 'abyss'
  }
];

// ── Quest state helpers ──
function acceptQuest(q) {
  if(!q || quests.active!==null || quests.completed.includes(q.id))return;
  markSaveDirty();
  quests.active = q.id;
  if (q.obj.type === 'reach') {
    quests.progress = { count: 0, needed: 1, dist: 999 };
  } else {
    quests.progress = { count: 0, needed: q.obj.count };
  }
  addLog('📋 Quest accepted: ' + q.n);
}

function questProgress(mobName) {
  mobName=mobName.replace(/^(Golden|Albino) /,'');
  if (quests.active === null) return;
  var q = QUESTS.find(function(x) { return x.id === quests.active; });
  if (!q || q.obj.type !== 'kill' || q.obj.mob !== mobName) return;
  if (q.map && P.map !== q.map) return; // Must be on correct map
  quests.progress.count++;
  addLog('📋 ' + quests.progress.count + '/' + quests.progress.needed + ' ' + mobName);
  if (quests.progress.count >= quests.progress.needed) completeQuest(q);
}

// ── Collect-type quest: complete when the player collects matching items ──
// `match` is a set of item fields that must all equal the collected item's fields
// (e.g. { tier:'l' } for any Legendary item, or { t:'weapon', tier:'r' } for rare weapons).
function questCollect(it) {
  if (quests.active === null) return;
  var q = QUESTS.find(function(x) { return x.id === quests.active; });
  if (!q || q.obj.type !== 'collect' || !q.obj.match) return;
  for (var k in q.obj.match) {
    if (it[k] !== q.obj.match[k]) return;
  }
  quests.progress.count = (quests.progress.count || 0) + 1;
  var label = q.obj.label || 'items collected';
  addLog('📦 ' + quests.progress.count + '/' + quests.progress.needed + ' ' + label);
  if (quests.progress.count >= quests.progress.needed) completeQuest(q);
}

// ── Talk-type quest: complete when the player talks to the target NPC ──
function questTalk(npcName) {
  if (quests.active === null) return;
  var q = QUESTS.find(function(x) { return x.id === quests.active; });
  if (!q || q.obj.type !== 'talk' || q.obj.npc !== npcName) return;
  if (q.map && P.map !== q.map) return; // Must be on correct map
  completeQuest(q);
}

function completeQuest(q) {
  if(quests.completed.includes(q.id))return;
  quests.completed.push(q.id); quests.active=null; quests.progress={};
  gold+=q.reward.gold; grantXP(P,q.reward.exp);
  guildProgress.contracts++; guildProgress.reputation+=10;
  if(q.reward.item!==undefined) {
    var it=ITEM_BY_ID[q.reward.item];
    if(it)offerQuestReward(q,it);
  }
  addLog('Contract complete: '+q.n+'! +'+q.reward.gold+'g, +'+q.reward.exp+' XP.');
  updateHUD(); markSaveDirty();
}

function getActiveQuest() {
  if (quests.active === null) return null;
  return QUESTS.find(function(x) { return x.id === quests.active; });
}

// ── Reach-type quest: complete when player enters the target radius ──
function checkReachQuest() {
  if (quests.active === null || !P || !P.go) return;
  var q = getActiveQuest();
  if (!q || q.obj.type !== 'reach') return;
  if (q.obj.map && P.map !== q.obj.map) {
    quests.progress.dist = 999;
    return;
  }
  var dx = P.go.position.x - q.obj.x, dz = P.go.position.z - q.obj.z;
  var dist = Math.hypot(dx, dz);
  quests.progress.dist = Math.round(dist);
  if (dist <= q.obj.radius) completeQuest(q);
}

// Regional paths unlock independently, in level order. Quest IDs stay stable for old saves.
QUESTS.find(q=>q.id===8).prereq=3;
QUESTS.find(q=>q.id===4).prereq=10;
QUESTS.find(q=>q.id===11).prereq=6;
QUESTS.find(q=>q.id===20).prereq=2;


QUESTS.push(
 {id:21,n:'Lights in the Reeds',npc:'Quest Master',desc:'Banish 6 Lantern Wisps in Moonfen Sanctuary.',obj:{type:'kill',mob:'Lantern Wisp',count:6},reward:{gold:550,exp:0,item:28},prereq:null,map:'moonfen'},
 {id:22,n:'The Rootbound Watch',npc:'Quest Master',desc:'Defeat 4 Rootbound Guardians to reopen the moonlit paths.',obj:{type:'kill',mob:'Rootbound Guardian',count:4},reward:{gold:700,exp:0,item:135},prereq:21,map:'moonfen'},
 {id:23,n:'Crown of the Fen',npc:'Quest Master',desc:'Defeat Aurelith, the Moon Stag, guardian of the flooded sanctuary.',obj:{type:'kill',mob:'Aurelith, the Moon Stag',count:1},reward:{gold:1400,exp:0,item:130},prereq:22,map:'moonfen'}
);
