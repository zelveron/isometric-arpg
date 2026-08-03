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
  statPts: 0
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

// ── Inventory & Economy ──
const inv = Array(28).fill(null);
const equip = { weapon: null, shield: null, armor: null, helmet: null, gloves: null, boots: null, acc: null };
let gold = 100;
let bankGold = 0;
let hpPotions = 0;
let mpPotions = 0;
