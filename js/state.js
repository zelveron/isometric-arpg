// ========================================
// GLOBAL GAME STATE
// All mutable game state lives here so it's easy to find and modify.
// ========================================

// ── Silence "Ignored attempt to cancel a non-cancelable event" warnings ──
// (Many UI handlers call preventDefault() on touchend, which is not always cancelable.)
(function() {
  var orig = Event.prototype.preventDefault;
  Event.prototype.preventDefault = function() {
    if (this.cancelable) return orig.call(this);
  };
})();

// ── Player ──
let P = {
  go: null,          // THREE.Group reference
  hp: 200, mhp: 200,
  mana: 80, mmana: 80,
  lv: 1, exp: 0, reqExp: 100,
  atk: 15, def: 5, spd: 7,
  skills: [], cds: [], skillSlots: [0, 1, 2, 3, 4],
  ultimateSkill: null, ultimateCd: 0,
  map: 'town',
  str: 5, dex: 5, int: 5, hpStat: 5,
  statPts: 0,
  critChance: 0.05, critMult: 2.0,
  atkSpeed: 1.0, atkRange: 0, dmgTaken: 0, procRate: 1.0,
  dead: false
};

let PCLS = null;        // Current class definition (reference to CLASSES[cls])

// ── World ──
let gameTime = 0;
let targetMob = null;
let mobs = [];
let projectiles = [];
let worldLoot = [];
let mapData = null;
let mapObs = { trees: [], portals: [], npcs: [] };

// ── Boss & slot tracking ──
let bossAlive = false;
let bossTimer = 0;
let bossSchedule = {};
let _slotState = [];  // track which slots have active mobs
let _slotRespawns = []; // per-slot list of independent respawn timers (seconds)

// ── Inventory & Economy ──
const inv = Array(24).fill(null);
const equip = {
  helmet: null, gauntlet: null, pauldron: null, boots: null, gloves: null,
  weapon1: null, weapon2: null,
  ring1: null, ring2: null, earring1: null, earring2: null, pendant: null, belt: null
};
let gold = 100;
let bankGold = 0;
let hpPotions = 0;
let mpPotions = 0;
let _hpPotHeal = 0; // flat heal amount of best owned HP potion
let _mpPotMana = 0; // flat mana amount of best owned MP potion
let _hpPotHealPct = 0; // % of Max HP restored by best owned HP potion
let _mpPotManaPct = 0; // % of Max MP restored by best owned MP potion
const stash = Array(28).fill(null);
let loadouts = [null, null, null]; // 3 saved equipment presets (slot -> item uid)

// Unique instance id for items so loadouts can move real items (no duplication)
let _uidCounter = 0;
function ensureUid(it) {
  if (it && typeof it === 'object') {
    if (!Number.isSafeInteger(it._uid) || it._uid <= 0) it._uid = ++_uidCounter;
    else _uidCounter = Math.max(_uidCounter, it._uid);
  }
  return it;
}

// ── Quests ──
let quests = { active: null, completed: [], progress: {} };

// ── Elemental ──
let elemStats = { fireRes: 0, iceRes: 0, lightningRes: 0 };

// ── Stealth ──
let stealthed = false;
let stealthBonus = false; // next attack gets bonus damage

// ── Death recap ──
let _lastHitBy = '';
let _lastHitDmg = 0;
let _sessionKills = 0;
let _sessionStart = Date.now();

// ── Screen shake (combat feel) ──
let _shake = 0;

// ── Hit-stop (brief freeze on big impacts) ──
let _hitStop = 0;

// ── Combo / kill streak ──
let _combo = 0;
let _comboTimer = 0;

// ── Particle effects (explosions, gibs) ──
let _fx = [];

// ── Daily instance dungeon (Abyssal Crypt) ──
const ABYSS_MIN_LEVEL = 15;
const ABYSS_COOLDOWN_MS = 24 * 3600 * 1000;
let _dailyAbyss = 0; // timestamp (ms) of last entry

// ── Save format version (increment when schema changes) ──
const SAVE_VERSION = 3;

// ── Debuffs on player ──
P.debuffs = [];

// ── Autobot ──
let botActive = false;
let botHPThreshold = 0.5;   // use HP potion below 50%
let botMPThreshold = 0.5;   // use MP potion below 50%
let botCanMove = true;      // can the bot move toward mobs?
let botMoveRadius = 12;     // max distance bot will travel from its anchor
let autoPickup = true;      // auto-pickup loot on walk-over
let _botAnchor = null;      // anchor position (set when bot starts)

// ── NPC menu back-navigation ──
let _lastNPC = null;

// ── Damage log throttle ──
let _dmgDoneTotal = 0;
let _dmgTakenTotal = 0;
let _dmgLogTimer = 0;

// ── Combat log panel (persistent scrollable feed) ──
let combatLog = [];
