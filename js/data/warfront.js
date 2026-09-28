// 400 x 400: 6.25 times the former battlefield area.
MAPS.warfront={
  "name": "Sundered March — Faction War",
  "size": 400,
  "spawn": [
    -140,
    0.05,
    0
  ],
  "sky": 6716811,
  "gnd": 4872008,
  "fogN": 28,
  "fogF": 115,
  "npcs": [
    {
      "n": "Marshal Elowen",
      "p": [
        -142,
        0,
        -8
      ],
      "c": 14992506,
      "t": "national",
      "d": "Trade National Points for veteran equipment."
    },
    {
      "n": "Frontier Apothecary",
      "p": [
        -135,
        0,
        7
      ],
      "c": 9096858,
      "t": "potion",
      "d": "Restock before returning to battle."
    }
  ],
  "portals": [
    {
      "n": "Return to Town",
      "p": [
        -145,
        0,
        10
      ],
      "dests": [
        "town"
      ]
    }
  ],
  "mobs": [
    {
      "n": "Marchland Direhound",
      "shape": "beast",
      "diff": 1,
      "spd": 4.4,
      "c": 6387076,
      "dc": 0.3,
      "element": "none"
    },
    {
      "n": "Ironhide Basilisk",
      "shape": "beast_large",
      "diff": 2,
      "spd": 3.2,
      "c": 7900507,
      "dc": 0.3,
      "element": "poison"
    },
    {
      "n": "Battlefield Revenant",
      "shape": "humanoid",
      "diff": 3,
      "spd": 3.5,
      "c": 7846844,
      "dc": 0.3,
      "element": "ice"
    },
    {
      "n": "Siege Colossus",
      "shape": "golem",
      "diff": 4,
      "spd": 2.2,
      "c": 9402214,
      "dc": 0.3,
      "element": "none"
    },
    {
      "n": "Crownscar Ravager",
      "shape": "beast_large",
      "diff": 5,
      "spd": 4,
      "c": 10180677,
      "dc": 0.3,
      "element": "fire"
    },
    {
      "n": "Relicbound Sentinel",
      "shape": "golem",
      "diff": 6,
      "spd": 2.7,
      "c": 6716837,
      "dc": 0.3,
      "element": "lightning"
    },
    {
      "n": "Duskroot Stalker",
      "shape": "beast",
      "diff": 2,
      "spd": 4.6,
      "c": 5008743,
      "dc": 0.3,
      "element": "poison"
    },
    {
      "n": "Ashwing Harrier",
      "shape": "bird",
      "diff": 3,
      "spd": 4.2,
      "c": 12162928,
      "dc": 0.3,
      "element": "fire"
    }
  ],
  "slots": [
    {
      "p": [
        -172,
        0,
        -75
      ],
      "mobs": [
        "Marchland Direhound",
        "Duskroot Stalker"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Outer March"
    },
    {
      "p": [
        -177,
        0,
        0
      ],
      "mobs": [
        "Ironhide Basilisk",
        "Ashwing Harrier"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Outer March"
    },
    {
      "p": [
        -172,
        0,
        75
      ],
      "mobs": [
        "Battlefield Revenant",
        "Siege Colossus"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Outer March"
    },
    {
      "p": [
        -135,
        0,
        -118
      ],
      "mobs": [
        "Marchland Direhound",
        "Duskroot Stalker"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Outer March"
    },
    {
      "p": [
        -135,
        0,
        118
      ],
      "mobs": [
        "Ironhide Basilisk",
        "Ashwing Harrier"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Outer March"
    },
    {
      "p": [
        -95,
        0,
        -155
      ],
      "mobs": [
        "Battlefield Revenant",
        "Siege Colossus"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        -95,
        0,
        155
      ],
      "mobs": [
        "Marchland Direhound",
        "Duskroot Stalker"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        -82,
        0,
        -75
      ],
      "mobs": [
        "Ironhide Basilisk",
        "Ashwing Harrier"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        -82,
        0,
        75
      ],
      "mobs": [
        "Battlefield Revenant",
        "Siege Colossus"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        -52,
        0,
        -120
      ],
      "mobs": [
        "Marchland Direhound",
        "Duskroot Stalker"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        -52,
        0,
        120
      ],
      "mobs": [
        "Ironhide Basilisk",
        "Ashwing Harrier"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        -30,
        0,
        -175
      ],
      "mobs": [
        "Battlefield Revenant",
        "Siege Colossus"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        -30,
        0,
        175
      ],
      "mobs": [
        "Marchland Direhound",
        "Duskroot Stalker"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        -66,
        0,
        0
      ],
      "mobs": [
        "Ironhide Basilisk",
        "Ashwing Harrier"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        172,
        0,
        -75
      ],
      "mobs": [
        "Marchland Direhound",
        "Duskroot Stalker"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Outer March"
    },
    {
      "p": [
        177,
        0,
        0
      ],
      "mobs": [
        "Ironhide Basilisk",
        "Ashwing Harrier"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Outer March"
    },
    {
      "p": [
        172,
        0,
        75
      ],
      "mobs": [
        "Battlefield Revenant",
        "Siege Colossus"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Outer March"
    },
    {
      "p": [
        135,
        0,
        -118
      ],
      "mobs": [
        "Marchland Direhound",
        "Duskroot Stalker"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Outer March"
    },
    {
      "p": [
        135,
        0,
        118
      ],
      "mobs": [
        "Ironhide Basilisk",
        "Ashwing Harrier"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Outer March"
    },
    {
      "p": [
        95,
        0,
        -155
      ],
      "mobs": [
        "Battlefield Revenant",
        "Siege Colossus"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        95,
        0,
        155
      ],
      "mobs": [
        "Marchland Direhound",
        "Duskroot Stalker"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        82,
        0,
        -75
      ],
      "mobs": [
        "Ironhide Basilisk",
        "Ashwing Harrier"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        82,
        0,
        75
      ],
      "mobs": [
        "Battlefield Revenant",
        "Siege Colossus"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        52,
        0,
        -120
      ],
      "mobs": [
        "Marchland Direhound",
        "Duskroot Stalker"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        52,
        0,
        120
      ],
      "mobs": [
        "Ironhide Basilisk",
        "Ashwing Harrier"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        30,
        0,
        -175
      ],
      "mobs": [
        "Battlefield Revenant",
        "Siege Colossus"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        30,
        0,
        175
      ],
      "mobs": [
        "Marchland Direhound",
        "Duskroot Stalker"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        66,
        0,
        0
      ],
      "mobs": [
        "Ironhide Basilisk",
        "Ashwing Harrier"
      ],
      "count": 2,
      "rad": 7,
      "zone": "Raider Reach"
    },
    {
      "p": [
        -14,
        0,
        -14
      ],
      "mobs": [
        "Crownscar Ravager",
        "Relicbound Sentinel"
      ],
      "count": 3,
      "rad": 7,
      "bowl": true,
      "zone": "Crownscar Bowl"
    },
    {
      "p": [
        14,
        0,
        -14
      ],
      "mobs": [
        "Crownscar Ravager",
        "Relicbound Sentinel"
      ],
      "count": 3,
      "rad": 7,
      "bowl": true,
      "zone": "Crownscar Bowl"
    },
    {
      "p": [
        -14,
        0,
        14
      ],
      "mobs": [
        "Crownscar Ravager",
        "Relicbound Sentinel"
      ],
      "count": 3,
      "rad": 7,
      "bowl": true,
      "zone": "Crownscar Bowl"
    },
    {
      "p": [
        14,
        0,
        14
      ],
      "mobs": [
        "Crownscar Ravager",
        "Relicbound Sentinel"
      ],
      "count": 3,
      "rad": 7,
      "bowl": true,
      "zone": "Crownscar Bowl"
    }
  ],
  "boss": {
    "n": "The Oathbreaker",
    "shape": "humanoid",
    "diff": 6,
    "spd": 3,
    "c": 8691370,
    "dc": 1,
    "interval": 1500,
    "uniqueLoot": true,
    "drops": [
      46,
      60,
      61,
      73,
      86,
      87,
      118,
      119,
      120,
      121,
      122,
      123
    ]
  }
};
MAPS.town.portals[0].dests.push('warfront');
ITEMS.push(...[
  {
    "id": 140,
    "n": "Marchguard Greatblade",
    "t": "weapon",
    "cls": "warrior",
    "icon": "⚔️",
    "tier": "r",
    "atk": 62,
    "hpB": 15,
    "reqLv": 20,
    "cost": 900,
    "region": "warfront",
    "desc": "Sundered March monster drop."
  },
  {
    "id": 141,
    "n": "Marchguard Fang",
    "t": "weapon",
    "cls": "assassin",
    "icon": "🗡️",
    "tier": "r",
    "atk": 55,
    "hpB": 15,
    "reqLv": 20,
    "cost": 900,
    "region": "warfront",
    "desc": "Sundered March monster drop."
  },
  {
    "id": 142,
    "n": "Marchguard Warbow",
    "t": "weapon",
    "cls": "archer",
    "icon": "🏹",
    "tier": "r",
    "atk": 62,
    "hpB": 15,
    "reqLv": 20,
    "cost": 900,
    "region": "warfront",
    "desc": "Sundered March monster drop."
  },
  {
    "id": 143,
    "n": "Marchguard Runestaff",
    "t": "weapon",
    "cls": "mage",
    "icon": "🔮",
    "tier": "r",
    "atk": 64,
    "hpB": 15,
    "reqLv": 20,
    "cost": 900,
    "region": "warfront",
    "desc": "Sundered March monster drop."
  },
  {
    "id": 144,
    "n": "Marchguard Scepter",
    "t": "weapon",
    "cls": "priest",
    "icon": "✨",
    "tier": "r",
    "atk": 49,
    "hpB": 15,
    "reqLv": 20,
    "cost": 900,
    "region": "warfront",
    "desc": "Sundered March monster drop."
  },
  {
    "id": 145,
    "n": "Marchguard Signet",
    "t": "ring",
    "cls": "all",
    "icon": "💍",
    "tier": "r",
    "atk": 5,
    "hpB": 30,
    "reqLv": 20,
    "cost": 900,
    "region": "warfront",
    "def": 6
  },
  {
    "id": 146,
    "n": "Crownscar Greatblade",
    "t": "weapon",
    "cls": "warrior",
    "icon": "⚔️",
    "tier": "e",
    "atk": 102,
    "hpB": 30,
    "reqLv": 35,
    "cost": 2200,
    "region": "warfront",
    "desc": "Sundered March monster drop."
  },
  {
    "id": 147,
    "n": "Crownscar Fang",
    "t": "weapon",
    "cls": "assassin",
    "icon": "🗡️",
    "tier": "e",
    "atk": 90,
    "hpB": 30,
    "reqLv": 35,
    "cost": 2200,
    "region": "warfront",
    "desc": "Sundered March monster drop."
  },
  {
    "id": 148,
    "n": "Crownscar Warbow",
    "t": "weapon",
    "cls": "archer",
    "icon": "🏹",
    "tier": "e",
    "atk": 102,
    "hpB": 30,
    "reqLv": 35,
    "cost": 2200,
    "region": "warfront",
    "desc": "Sundered March monster drop."
  },
  {
    "id": 149,
    "n": "Crownscar Runestaff",
    "t": "weapon",
    "cls": "mage",
    "icon": "🔮",
    "tier": "e",
    "atk": 105,
    "hpB": 30,
    "reqLv": 35,
    "cost": 2200,
    "region": "warfront",
    "desc": "Sundered March monster drop."
  },
  {
    "id": 150,
    "n": "Crownscar Scepter",
    "t": "weapon",
    "cls": "priest",
    "icon": "✨",
    "tier": "e",
    "atk": 81,
    "hpB": 30,
    "reqLv": 35,
    "cost": 2200,
    "region": "warfront",
    "desc": "Sundered March monster drop."
  },
  {
    "id": 151,
    "n": "Crownscar Signet",
    "t": "ring",
    "cls": "all",
    "icon": "💍",
    "tier": "e",
    "atk": 12,
    "hpB": 65,
    "reqLv": 35,
    "cost": 2200,
    "region": "warfront",
    "def": 14
  },
  {
    "id": 152,
    "n": "Sundered Greatblade",
    "t": "weapon",
    "cls": "warrior",
    "icon": "⚔️",
    "tier": "l",
    "atk": 158,
    "hpB": 45,
    "reqLv": 55,
    "cost": 5100,
    "region": "warfront",
    "desc": "Sundered March monster drop."
  },
  {
    "id": 153,
    "n": "Sundered Fang",
    "t": "weapon",
    "cls": "assassin",
    "icon": "🗡️",
    "tier": "l",
    "atk": 139,
    "hpB": 45,
    "reqLv": 55,
    "cost": 5100,
    "region": "warfront",
    "desc": "Sundered March monster drop."
  },
  {
    "id": 154,
    "n": "Sundered Warbow",
    "t": "weapon",
    "cls": "archer",
    "icon": "🏹",
    "tier": "l",
    "atk": 158,
    "hpB": 45,
    "reqLv": 55,
    "cost": 5100,
    "region": "warfront",
    "desc": "Sundered March monster drop."
  },
  {
    "id": 155,
    "n": "Sundered Runestaff",
    "t": "weapon",
    "cls": "mage",
    "icon": "🔮",
    "tier": "l",
    "atk": 163,
    "hpB": 45,
    "reqLv": 55,
    "cost": 5100,
    "region": "warfront",
    "desc": "Sundered March monster drop."
  },
  {
    "id": 156,
    "n": "Sundered Scepter",
    "t": "weapon",
    "cls": "priest",
    "icon": "✨",
    "tier": "l",
    "atk": 125,
    "hpB": 45,
    "reqLv": 55,
    "cost": 5100,
    "region": "warfront",
    "desc": "Sundered March monster drop."
  },
  {
    "id": 157,
    "n": "Sundered Signet",
    "t": "ring",
    "cls": "all",
    "icon": "💍",
    "tier": "l",
    "atk": 19,
    "hpB": 100,
    "reqLv": 55,
    "cost": 5100,
    "region": "warfront",
    "def": 22
  }
]);
// National Exchange consumable: deliberately excluded from loot and gear shops.
ITEMS.push({id:158,n:"Trina's Piece",t:'upgrade_booster',cls:'all',icon:'✦',tier:'e',reqLv:20,cost:0,region:'warfront',npOnly:true,
  desc:'Optional Runesmith booster: adds 30 percentage points to a Blessed Scroll upgrade, up to 100%. One piece is consumed per attempt. Buy for 2,500 National Points.'});

// Mirrored hunting routes between the towns and the bowl; towns remain safe.
for(const s of MAPS.warfront.slots){s.count=s.bowl?6:4;s.rad=s.bowl?10:8;s.respawn=s.bowl?25:18;}
for(const side of [-1,1])for(const [i,p] of [[105,-38],[105,38],[42,-65],[42,65]].entries()){
  MAPS.warfront.slots.push({p:[side*p[0],0,p[1]],mobs:i<2?['Marchland Direhound','Ironhide Basilisk']:['Battlefield Revenant','Duskroot Stalker'],count:4,rad:8,respawn:18,zone:'Raider Reach'});
}
