// ========================================
// GLOBAL GAME STATE
// All mutable game state lives here so it's easy to find and modify.
// ========================================

// ── Player ──
let P = {
  go: null,          // THREE.Group reference
  hp: 200, mhp: 200,
  mana: 80, mmana: 80,
  lv: 1, exp: 0, reqExp: 100,
  atk: 15, def: 5, spd: 7,
  skills: [], cds: [], skillSlots: [0, 1, 2],
  map: 'town',
  str: 5, dex: 5, int: 5, hpStat: 5,
  statPts: 0,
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
const MAX_MOBS = 8;

// ── Boss & slot tracking ──
let bossAlive = false;
let bossTimer = 0;
let _slotState = [];  // track which slots have active mobs
let _slotCooldowns = []; // respawn cooldown per slot: { timer: 0, max: 0 }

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
let _hpPotHeal = 0; // heal amount of current HP potion
let _mpPotMana = 0; // mana amount of current MP potion
const stash = Array(28).fill(null);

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

// ── Debuffs on player ──
P.debuffs = [];

// ── Autobot ──
let botActive = false;

// ── NPC menu back-navigation ──
let _lastNPC = null;

// ── Damage log throttle ──
let _dmgDoneTotal = 0;
let _dmgTakenTotal = 0;
let _dmgLogTimer = 0;
