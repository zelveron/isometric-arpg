// ========================================
// SKILL TREE SYSTEM
// openSkillTree:  show the skill tree popup with all 6 class skills
// equipSkill:     equip a selected skill into one of the 3 active slots
// updateSkillButtons: refresh the 3 skill buttons on screen
// ========================================

var _pendingSkillId = -1;  // skill selected, waiting for slot choice

function openSkillTree() {
  var grid = document.getElementById('skill-grid');
  var slotSelect = document.getElementById('skill-slot-select');
  var popup = document.getElementById('skill-tree-popup');

  if (!grid || !PCLS) return;

  grid.innerHTML = '';
  _pendingSkillId = -1;
  slotSelect.style.display = 'none';

  // Render all skills in the tree (including the Lv.50 ultimate)
  for (var i = 0; i < PCLS.skills.length; i++) {
    var sk = PCLS.skills[i];
    var unlocked = P.lv >= sk.lvlReq;
    var equipped = P.skillSlots.indexOf(sk.id) >= 0;

    var card = document.createElement('div');
    card.className = 'skill-card';
    if (!unlocked) card.className += ' locked';
    if (equipped) card.className += ' equipped';
    if (sk.ultimate) card.style.borderColor = '#ffcc00';

    var slotLabel = '';
    if (sk.ultimate) {
      slotLabel = unlocked ? ' ⭐ Auto' : '';
    } else if (equipped) {
      var slotIdx = P.skillSlots.indexOf(sk.id);
      slotLabel = ' [Slot ' + (slotIdx + 1) + ']';
    }

    card.innerHTML =
      '<div class="sk-icon">' + sk.icon + '</div>' +
      '<div class="sk-name">' + sk.name + slotLabel + '</div>' +
      '<div class="sk-lvl">' + (sk.ultimate ? (unlocked ? '⭐ ULTIMATE' : '🔒 ULTIMATE — Lv.' + sk.lvlReq) : (unlocked ? '⚡ Lv.' + sk.lvlReq : '🔒 Lv.' + sk.lvlReq)) + '</div>' +
      '<div class="sk-desc">' + sk.desc + '</div>' +
      '<div class="sk-stats">' +
        (sk.dmgMult ? (sk.dmgMult > 0 ? '⚔️' + sk.dmgMult.toFixed(1) + 'x ATK ' : (sk.dmgMult < 0 ? '💚' + Math.abs(sk.dmgMult).toFixed(1) + 'x ATK ' : '')) : '') +
        'CD:' + sk.cd + 's 💧' + sk.mana +
      '</div>';

    // Ultimates auto-unlock on their own button — no slot equipping needed
    if (unlocked && !sk.ultimate) {
      card.onclick = (function(skillId) {
        return function() {
          _pendingSkillId = skillId;
          slotSelect.style.display = 'flex';
          // Highlight selected card
          var cards = grid.querySelectorAll('.skill-card');
          for (var c = 0; c < cards.length; c++) cards[c].style.borderColor = '#444';
          this.style.borderColor = '#f0c040';
        };
      })(sk.id);
    }

    grid.appendChild(card);
  }

  // Slot selection buttons
  for (var j = 0; j < 3; j++) {
    var btn = document.getElementById('slot-btn-' + j);
    if (!btn) continue;
    var currentSkill = PCLS.skills.find(function(s) { return s.id === P.skillSlots[j]; });
    btn.textContent = 'Slot ' + (j + 1) + (currentSkill ? ': ' + currentSkill.icon : '');
    btn.onclick = (function(slotIdx) {
      return function() { equipSkill(slotIdx); };
    })(j);
  }

  popup.style.display = 'block';
}

function equipSkill(slotIdx) {
  if (_pendingSkillId < 0) return;

  // Check level requirement
  var sk = PCLS.skills.find(function(s) { return s.id === _pendingSkillId; });
  if (!sk || P.lv < sk.lvlReq) return;

  // If skill is already in another slot, swap
  var oldSlot = P.skillSlots.indexOf(_pendingSkillId);
  if (oldSlot >= 0 && oldSlot !== slotIdx) {
    P.skillSlots[oldSlot] = P.skillSlots[slotIdx];
  }

  P.skillSlots[slotIdx] = _pendingSkillId;
  rebuildSkills();
  updateSkillButtons();
  addLog('Equipped ' + sk.icon + ' ' + sk.name + ' to Slot ' + (slotIdx + 1));

  // Refresh the tree
  openSkillTree();
  autoSave();
}

function updateSkillButtons() {
  for (var i = 0; i < 3; i++) {
    var el = document.getElementById('sk' + i);
    if (!el) continue;
    if (!P.skills[i]) { el.innerHTML = ''; continue; }
    var cd = P.cds[i] || 0;
    if (cd > 0) {
      // Show radial cooldown sweep + seconds remaining
      el.innerHTML = P.skills[i].icon +
        '<div class="cd-sweep" style="display:block"></div>' +
        '<div class="cd-overlay" style="display:flex">' + Math.ceil(cd) + '</div>';
    } else {
      el.innerHTML = P.skills[i].icon +
        '<div class="cd-sweep" style="display:none"></div>' +
        '<div class="cd-overlay" style="display:none"></div>';
    }
  }
}

// Close button
document.addEventListener('DOMContentLoaded', function() {
  var closeBtn = document.getElementById('skill-tree-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', function() {
      document.getElementById('skill-tree-popup').style.display = 'none';
    });
  }
});

// Also set up immediately since DOMContentLoaded may have already fired
setTimeout(function() {
  var closeBtn = document.getElementById('skill-tree-close');
  if (closeBtn) {
    closeBtn.onclick = function() {
      document.getElementById('skill-tree-popup').style.display = 'none';
    };
  }
}, 100);
