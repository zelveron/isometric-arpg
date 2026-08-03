// ========================================
// ANIMATION SYSTEM
// Procedural animations for player & mobs (no rigged models needed).
//
// playAnim(obj, type, opts) — trigger an animation on a THREE.Group
// tickAnims(dt)            — call each frame to advance all animations
//
// Animation types:
//   'idle'    — gentle floating bob (loops forever)
//   'run'     — faster bob + lean in movement direction
//   'attack'  — forward lunge + white flash
//   'cast'    — body glow + upward pulse
//   'hit'     — red flash + knockback
//   'die'     — shrink, fade, fall over
// ========================================

// Store active animations keyed by object id
var _anims = {};

// ── Easing helpers ──
function _easeOut(t) { return 1 - Math.pow(1 - t, 3); }
function _easeInOut(t) { return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; }
function _lerp(a, b, t) { return a + (b - a) * t; }

// ── Trigger an animation ──
function playAnim(obj, type, opts) {
  if (!obj) return;
  opts = opts || {};
  var id = obj.uuid || (obj.id || Math.random());

  // Don't overwrite an active attack/cast with same type on same object
  var existing = _anims[id];
  if (existing && (existing.type === 'attack' || existing.type === 'cast') && existing.type === type && existing.t < existing.dur) {
    return;
  }

  var a = {
    obj: obj,
    type: type,
    t: 0,
    dur: opts.dur || 0.4,
    data: opts,
    origX: obj.position.x,
    origY: obj.position.y,
    origZ: obj.position.z,
    origScale: obj.scale ? obj.scale.clone() : new THREE.Vector3(1, 1, 1),
    origColor: null
  };

  // Store original color if it's a mesh we can flash
  if (type === 'hit' || type === 'attack') {
    obj.traverse(function(child) {
      if (child.material && child.material.color && !a.origColor) {
        a.origColor = child.material.color.clone();
      }
    });
  }

  _anims[id] = a;
}

// ── Tick all animations (call from game loop) ──
function tickAnims(dt) {
  // Player idle/run bob (skip if a scripted animation is active on player)
  if (P.go) {
    var playerHasAnim = _anims[P.go.uuid] && (_anims[P.go.uuid].type === 'attack' || _anims[P.go.uuid].type === 'cast');
    if (!playerHasAnim) {
    var isMoving = false;
    if (window._moving) isMoving = true;
    if (!P.go.userData._lastPos) P.go.userData._lastPos = P.go.position.clone();

    var dx = P.go.position.x - P.go.userData._lastPos.x;
    var dz = P.go.position.z - P.go.userData._lastPos.z;
    var moved = Math.sqrt(dx * dx + dz * dz);

    if (moved > 0.005) {
      // Run animation: bob up/down faster
      P.go.userData._bobTimer = (P.go.userData._bobTimer || 0) + dt * 12;
      P.go.position.y = 0.05 + Math.sin(P.go.userData._bobTimer) * 0.15;
      // Slight lean in movement direction
      var leanAngle = Math.atan2(dx, dz);
      P.go.rotation.z = Math.sin(P.go.userData._bobTimer) * 0.15 * (Math.cos(leanAngle));
      P.go.rotation.x = Math.sin(P.go.userData._bobTimer) * 0.1 * (Math.sin(leanAngle));
      window._moving = true;
    } else {
      // Idle animation: gentle float
      P.go.userData._bobTimer = (P.go.userData._bobTimer || 0) + dt * 3;
      P.go.position.y = 0.05 + Math.sin(P.go.userData._bobTimer) * 0.06;
      P.go.rotation.z += (0 - P.go.rotation.z) * 5 * dt;
      P.go.rotation.x += (0 - P.go.rotation.x) * 5 * dt;
      window._moving = false;
    }
    P.go.userData._lastPos = P.go.position.clone();
    } // end playerHasAnim check
  }

  // Process scripted animations
  var toRemove = [];
  for (var id in _anims) {
    var a = _anims[id];
    a.t += dt;
    var progress = Math.min(1, a.t / a.dur);

    switch (a.type) {
      case 'attack':
        _tickAttack(a, progress);
        break;
      case 'cast':
        _tickCast(a, progress);
        break;
      case 'hit':
        _tickHit(a, progress);
        break;
      case 'die':
        _tickDie(a, progress);
        break;
      case 'spawn':
        _tickSpawn(a, progress);
        break;
    }

    if (progress >= 1) {
      _finishAnim(a);
      toRemove.push(id);
    }
  }
  for (var i = 0; i < toRemove.length; i++) delete _anims[toRemove[i]];

  // Mob idle bob
  if (mobs) {
    for (var j = 0; j < mobs.length; j++) {
      var m = mobs[j];
      if (!m.alive || !m.go) continue;
      m.go.userData._bobTimer = (m.go.userData._bobTimer || Math.random() * 100) + dt * 2.5;
      if (!_anims[m.go.uuid]) {
        var baseY = m.go.userData._baseY;
        if (baseY === undefined) { baseY = m.go.position.y; m.go.userData._baseY = baseY; }
        m.go.position.y = baseY + Math.sin(m.go.userData._bobTimer) * 0.04;
      }
    }
  }
}

// ── Attack: white flash only (no position lunge — conflicts with game loop) ──
function _tickAttack(a, progress, dt) {
  var obj = a.obj;
  // Quick scale punch
  var s = 1 + Math.sin(progress * Math.PI) * 0.1;
  obj.scale.set(s, s, s);
  // White flash
  obj.traverse(function(child) {
    if (child.material && child.material.emissive) {
      var flash = Math.max(0, 1 - progress * 3);
      child.material.emissive = new THREE.Color(_lerp(0, 0x666666, flash));
      child.material.emissiveIntensity = flash * 0.5;
    }
  });
}

// ── Cast: body glow + upward pulse ──
function _tickCast(a, progress, dt) {
  var obj = a.obj;
  // Scale pulse
  var s = 1 + Math.sin(progress * Math.PI) * 0.15;
  obj.scale.set(s, s, s);
  // Glow
  obj.traverse(function(child) {
    if (child.material && child.material.emissive) {
      child.material.emissive = new THREE.Color(a.data.clr || 0xffffff);
      child.material.emissiveIntensity = Math.sin(progress * Math.PI) * 0.6;
    }
  });
  // Slight rise
  obj.position.y = a.origY + Math.sin(progress * Math.PI) * 0.3;
}

// ── Hit: red flash only (no knockback — conflicts with AI movement) ──
function _tickHit(a, progress, dt) {
  var obj = a.obj;
  // Red flash
  obj.traverse(function(child) {
    if (child.material && child.material.color && a.origColor) {
      var flash = Math.max(0, 1 - progress * 4);
      child.material.color.copy(a.origColor).lerp(new THREE.Color(0xff2222), flash);
    }
  });
}

// ── Die: shrink + fade + fall ──
function _tickDie(a, progress, dt) {
  var obj = a.obj;
  var s = 1 - progress;
  obj.scale.set(s, s, s);
  obj.position.y = a.origY - progress * 1.5;
  // Gradually rotate to fall over
  obj.rotation.x = progress * Math.PI / 2;
  // Fade materials
  obj.traverse(function(child) {
    if (child.material) {
      child.material.transparent = true;
      child.material.opacity = 1 - progress;
    }
  });
}

// ── Spawn: grow from nothing ──
function _tickSpawn(a, progress, dt) {
  var obj = a.obj;
  var s = _easeOut(progress);
  obj.scale.set(s, s, s);
  obj.position.y = a.origY - (1 - s) * 2;
}

// ── Finish animation: reset object ──
function _finishAnim(a) {
  var obj = a.obj;
  switch (a.type) {
    case 'attack':
      obj.scale.copy(a.origScale);
      obj.traverse(function(child) {
        if (child.material) {
          child.material.emissive = new THREE.Color(0);
          child.material.emissiveIntensity = 0;
        }
      });
      break;
    case 'cast':
      obj.scale.copy(a.origScale);
      obj.position.y = a.origY;
      obj.traverse(function(child) {
        if (child.material) {
          child.material.emissive = new THREE.Color(0);
          child.material.emissiveIntensity = 0;
        }
      });
      break;
    case 'hit':
      if (a.origColor) {
        obj.traverse(function(child) {
          if (child.material && child.material.color) {
            child.material.color.copy(a.origColor);
          }
        });
      }
      break;
    case 'die':
      // Object is being removed by killMob, no reset needed
      break;
    case 'spawn':
      obj.scale.set(1, 1, 1);
      obj.position.y = a.origY;
      break;
  }
}
