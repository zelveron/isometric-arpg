// Five-slot loadout. Ability IDs, rather than button positions, own cooldowns.
var _pendingSkillId=-1, _skillFilter='all';
function openSkillTree(){
  if(!PCLS)return;
  clearGameInput();
  _pendingSkillId=-1;$('skill-assignment-status').textContent='';
  renderSkillTree();$('skill-tree-popup').style.display='block';
}
function filterSkillTree(filter){
  if(!['all','available','equipped'].includes(filter))return;
  _skillFilter=filter;_pendingSkillId=-1;renderSkillTree();
}
function renderSkillTree(){
  var grid=$('skill-grid'),scroll=grid.scrollTop;grid.replaceChildren();
  document.querySelectorAll('[data-skill-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.skillFilter===_skillFilter));
  var skills=PCLS.skills.slice().sort((a,b)=>a.lvlReq-b.lvlReq||a.id-b.id);
  for(var sk of skills){
    var unlocked=P.lv>=sk.lvlReq,slot=P.skillSlots.indexOf(sk.id),equipped=slot>=0||sk.ultimate&&unlocked;
    if(_skillFilter==='available'&&!unlocked||_skillFilter==='equipped'&&!equipped)continue;
    var card=document.createElement('button');card.type='button';card.className='skill-card'+(!unlocked?' locked':'')+(equipped?' equipped':'');
    card.dataset.skillId=sk.id;card.setAttribute('aria-pressed',sk.id===_pendingSkillId);
    // All names and descriptions are authored class data, never save text.
    card.innerHTML='<span class="sk-icon">'+sk.icon+'</span><span class="sk-content"><span class="sk-name">'+sk.name+'</span><span class="sk-lvl">'+(!unlocked?'Unlocks at Lv.'+sk.lvlReq:sk.ultimate?'Ultimate · R':slot>=0?'Slot '+(slot+1):'Unlocked · Lv.'+sk.lvlReq)+'</span><span class="sk-desc">'+sk.desc+'</span><span class="sk-stats">'+sk.mana+' mana · '+sk.cd+'s cooldown'+(sk.windup?' · '+sk.windup+'s cast':'')+'</span></span>';
    card.onclick=(id=>()=>{_pendingSkillId=id;$('skill-assignment-status').textContent='';refreshSkillSelection();})(sk.id);
    grid.appendChild(card);
  }
  grid.scrollTop=scroll;refreshSkillSelection();
}
function refreshSkillSelection(){
  var chosen=PCLS.skills.find(s=>s.id===_pendingSkillId),assignable=chosen&&!chosen.ultimate&&P.lv>=chosen.lvlReq;
  $('skill-selection-summary').textContent=!chosen?'Select a skill from the list.':chosen.name+(chosen.ultimate?' · Uses the separate ultimate button.':P.lv<chosen.lvlReq?' · Unlocks at level '+chosen.lvlReq+'.':' · Tap a slot below to assign.');
  document.querySelectorAll('#skill-grid .skill-card').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.skillId)===_pendingSkillId));
  for(let i=0;i<GAME_RULES.skillSlots;i++){
    var button=$('slot-btn-'+i),skill=P.skills[i];button.disabled=!assignable;
    button.innerHTML='<small>Slot '+(i+1)+'</small><span class="slot-icon">'+skill.icon+'</span><span>'+skill.name+'</span>'+(P.lv<skill.lvlReq?'<small>Lv.'+skill.lvlReq+'</small>':'');
    button.setAttribute('aria-label',(assignable?'Assign '+chosen.name+' to ':'')+'Slot '+(i+1)+' · '+skill.name);
    button.classList.toggle('chosen',!!chosen&&P.skillSlots[i]===chosen.id);
    button.onclick=()=>equipSkill(i);
  }
  var ultimate=P.ultimateSkill;
  $('skill-ultimate-note').textContent=ultimate?ultimate.icon+' '+ultimate.name+' · '+(P.lv>=ultimate.lvlReq?'Separate ultimate button / R':'Ultimate unlocks at Lv.'+ultimate.lvlReq):'';
}
function equipSkill(slotIdx){
  if(!Number.isInteger(slotIdx)||slotIdx<0||slotIdx>=GAME_RULES.skillSlots)return false;
  var sk=PCLS.skills.find(s=>s.id===_pendingSkillId);
  if(!sk||sk.ultimate||P.lv<sk.lvlReq)return false;
  var oldSlot=P.skillSlots.indexOf(sk.id),swap=oldSlot>=0&&oldSlot!==slotIdx;
  if(swap)P.skillSlots[oldSlot]=P.skillSlots[slotIdx];
  P.skillSlots[slotIdx]=sk.id;rebuildSkills();
  var message=sk.name+' assigned to Slot '+(slotIdx+1)+(swap?' · swapped with Slot '+(oldSlot+1):'')+'.';
  addLog(message);renderSkillTree();$('skill-assignment-status').textContent=message;markSaveDirty();return true;
}
function updateSkillButtons(){
  for(var i=0;i<GAME_RULES.skillSlots;i++){
    var el=$('sk'+i),skill=P.skills[i];if(!el)continue;
    if(!skill){el.disabled=true;el.textContent=String(i+1);continue;}
    var locked=P.lv<skill.lvlReq,cd=P.cooldowns?.[skill.id]||0;
    el.disabled=locked;el.classList.toggle('skill-locked',locked);
    el.setAttribute('aria-label','Skill '+(i+1)+': '+skill.name+(locked?' · unlocks at level '+skill.lvlReq:''));
    el.title=skill.name+' · '+skill.mana+' mana · '+skill.cd+'s cooldown';
    el.innerHTML='<span class="skill-icon">'+skill.icon+'</span><span class="skill-hotkey">'+(i+1)+'</span>'+(locked?'<span class="skill-level">Lv.'+skill.lvlReq+'</span>':'')+'<div class="cd-sweep" style="display:'+(cd>0?'block':'none')+'"></div><div class="cd-overlay" style="display:'+(cd>0?'flex':'none')+'">'+Math.ceil(cd)+'</div>';
  }
  var ultimate=P.ultimateSkill,btn=$('ult-btn');
  if(btn&&ultimate){btn.style.display=P.lv>=ultimate.lvlReq?'flex':'none';$('ult-icon').textContent=ultimate.icon;btn.setAttribute('aria-label','Ultimate: '+ultimate.name+' · R');btn.title=ultimate.name+' · R';}
}
// HTML exists before these classic scripts execute; retain the pinned close header.
document.getElementById('skill-tree-close').onclick=()=>$('skill-tree-popup').style.display='none';
