// ========================================
// QUESTS — kill, collect, and talk objectives with rewards
// ========================================
const QUESTS = [
  {
    id: 0, n: 'First Blood', npc: 'Merchant',
    desc: 'Kill 5 Goblins in the Dark Forest.',
    obj: { type: 'kill', mob: 'Goblin', count: 5 },
    reward: { gold: 150, exp: 80, item: 28 }, // Blessed Scroll
    prereq: null, map: 'forest'
  },
  {
    id: 1, n: 'Timber!', npc: 'Merchant',
    desc: 'Defeat 3 Treants to clear the path.',
    obj: { type: 'kill', mob: 'Treant', count: 3 },
    reward: { gold: 200, exp: 120, item: 72 }, // Rare helmet
    prereq: 0, map: 'forest'
  },
  {
    id: 2, n: 'Undead Hunter', npc: 'Priestess',
    desc: 'Purge 6 Skeletons in the Dungeon.',
    obj: { type: 'kill', mob: 'Skeleton', count: 6 },
    reward: { gold: 250, exp: 150, item: 75 }, // Epic gloves
    prereq: 1, map: 'dungeon'
  },
  {
    id: 3, n: 'Wraith Slayer', npc: 'Priestess',
    desc: 'Banish 4 Wraiths haunting the crypts.',
    obj: { type: 'kill', mob: 'Wraith', count: 4 },
    reward: { gold: 300, exp: 200, item: 77 }, // Legendary boots
    prereq: 2, map: 'dungeon'
  },
  {
    id: 4, n: 'Fire Fighter', npc: 'Blacksmith',
    desc: 'Kill 5 Fire Imps on Fire Peak.',
    obj: { type: 'kill', mob: 'Fire Imp', count: 5 },
    reward: { gold: 400, exp: 250, item: 48 }, // Unique weapon
    prereq: 3, map: 'volcano'
  },
  {
    id: 5, n: 'Golem Crusher', npc: 'Blacksmith',
    desc: 'Destroy 3 Lava Golems in the volcano.',
    obj: { type: 'kill', mob: 'Lava Golem', count: 3 },
    reward: { gold: 500, exp: 350, item: 60 }, // Unique armor
    prereq: 4, map: 'volcano'
  },
  {
    id: 6, n: 'Dragon Slayer', npc: 'Blacksmith',
    desc: 'Defeat the Inferno Dragon!',
    obj: { type: 'kill', mob: 'Inferno Dragon', count: 1 },
    reward: { gold: 2000, exp: 1500, item: 47 }, // Unique item
    prereq: 5, map: 'volcano'
  }
];

// ── Quest state helpers ──
function acceptQuest(q) {
  quests.active = q.id;
  quests.progress = { count: 0, needed: q.obj.count };
  addLog('📋 Quest accepted: ' + q.n);
}

function questProgress(mobName) {
  if (quests.active === null) return;
  var q = QUESTS.find(function(x) { return x.id === quests.active; });
  if (!q || q.obj.type !== 'kill' || q.obj.mob !== mobName) return;
  if (q.map && P.map !== q.map) return; // Must be on correct map
  quests.progress.count++;
  addLog('📋 ' + quests.progress.count + '/' + quests.progress.needed + ' ' + mobName);
  if (quests.progress.count >= quests.progress.needed) completeQuest(q);
}

function completeQuest(q) {
  quests.completed.push(q.id);
  quests.active = null;
  quests.progress = {};
  gold += q.reward.gold;
  P.exp += q.reward.exp;
  addLog('✅ Quest complete: ' + q.n + '! +' + q.reward.gold + 'g +' + q.reward.exp + 'XP');
  while (P.exp >= P.reqExp) lvUp();
  if (q.reward.item) {
    var it = ITEMS.find(function(x) { return x.id === q.reward.item; });
    if (it) addInv(it);
  }
  updateHUD();
  autoSave();
}

function getActiveQuest() {
  if (quests.active === null) return null;
  return QUESTS.find(function(x) { return x.id === quests.active; });
}
