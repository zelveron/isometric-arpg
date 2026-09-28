// Portable JSON backups keep progression independent of a browser's local storage.
let saveTransferOpen=false;
const MAX_SAVE_BYTES=16*1024*1024;
// Save instance state, not the entire item catalogue for every owned copy.
// Keep ranks untouched here: the loader performs version migrations.
function compactSavedItem(item) {
  if(!item)return null;
  const out={id:item.id};
  for(const key of ['upg','qty','locked','failures','_uid','_listed','_price'])if(item[key]!==undefined)out[key]=item[key];
  return out;
}
function compactEquipment(equipment) {
  return Object.fromEntries(Object.entries(equipment||{}).map(([slot,item])=>[slot,compactSavedItem(item)]));
}
function compactSaveData(save) {
  const out={...save,saveRevision:1};
  for(const key of ['inv','stash','pendingRewards'])if(Array.isArray(save[key]))out[key]=save[key].map(compactSavedItem);
  out.eqp=compactEquipment(save.eqp);
  if(save.auctionSell)out.auctionSell=save.auctionSell.map(listing=>({...listing,item:compactSavedItem(listing.item)}));
  if(save.companions)out.companions=save.companions.map(companion=>{
    const {buffs,...copy}=companion;
    copy.equip=compactEquipment(companion.equip);copy.stash=(companion.stash||[]).map(compactSavedItem);
    return copy;
  });
  return out;
}
const SAVE_RECOVERY_KEYS={arpg_save:'Current adventure',arpg_save_backup:'Previous save',arpg_save_checkpoint:'Earlier checkpoint',arpg_save_before_update:'Before save repair',arpg_save_before_new_game:'Before new character',arpg_save_before_import:'Before last restore'};
function hasStoredAdventure() {
  try {return Object.keys(SAVE_RECOVERY_KEYS).some(key=>!!localStorage.getItem(key));}catch(e){return false;}
}
function savedAdventures() {
  const entries=[];
  for(const [key,label] of Object.entries(SAVE_RECOVERY_KEYS)) {
    try {const raw=localStorage.getItem(key);if(!raw)continue;const data=readSaveBackup(raw,true);entries.push({key,label,data,raw});}catch(e){}
  }
  return entries;
}
function saveSummary(data) { return CLASSES[data.cls].name+' · level '+data.lv+' · '+Math.round(data.gold||0)+' coins'; }
function showSaveStatus(message,failed) {
  let notice=$('save-status');
  if(!notice){notice=document.createElement('button');notice.id='save-status';notice.type='button';notice.setAttribute('role','status');notice.onclick=()=>showSaveTransfer();document.body.appendChild(notice);}
  notice.textContent=message;notice.dataset.failed=String(!!failed);notice.title=message;notice.setAttribute('aria-label',message+'. Open save recovery and export');
  const button=$('save-btn');if(button){button.dataset.failed=String(!!failed);button.title=message;}
}
function showNewAdventureChoice() {
  showSaveTransfer();const panel=$('save-transfer');
  guideText(panel,'You already have a saved adventure. Continue or recover it below. Starting a new character keeps a separate copy of your current save.');
  guideButton(panel,'Continue saved adventure',()=>{if(loadSavedGame())closeSaveTransfer();});
  guideButton(panel,'Keep backup and start new character',()=>{
    try {
      const prior=savedAdventures()[0];
      const previous=prior?JSON.stringify(compactSaveData(prior.data)):localStorage.getItem('arpg_save');
      if(previous)localStorage.setItem('arpg_save_before_new_game',previous);
      closeSaveTransfer();PCLS=CLASSES[window.selectedClass];newGameInit();
    } catch(e) {guideText(panel,'Could not preserve your previous adventure. Export it before starting a new character.');}
  });
}
window.addEventListener('keydown',e=>{if(saveTransferOpen){if(e.key==='Escape')closeSaveTransfer();e.stopImmediatePropagation();}},true);
function readSaveBackup(text,stored=false) {
  if(typeof text!=='string'||!text.trim())throw new Error('Choose a game save JSON file.');
  if(text.length>MAX_SAVE_BYTES||new Blob([text]).size>MAX_SAVE_BYTES)throw new Error('This file is too large to be a game save (16 MB maximum).');
  let s;try{s=JSON.parse(text,(key,value)=>{if(['__proto__','prototype','constructor'].includes(key))throw new Error('Unsupported property');return value;});}catch(e){throw new Error('This is not a supported game save JSON file.');}
  if(!validSaveShape(s)||!Number.isInteger(s.lv)||s.lv<1||s.lv>GAME_RULES.levelCap)throw new Error('The save is missing valid character data.');
  if(s.ver!==undefined&&(!Number.isInteger(s.ver)||s.ver<1||s.ver>SAVE_VERSION))throw new Error('This save needs a newer game version.');
  // Existing local saves retain the legacy loader's repair rules. Imported
  // files have stricter bounds because they may come from outside the game.
  if(!stored) {
    for(const key of ['companions','party','inv','stash','pendingRewards','rewardChoices','auctionSell','qCompleted'])if(s[key]&&s[key].length>({companions:MAX_COMPANIONS,party:5,inv:200,stash:500,pendingRewards:1000,rewardChoices:100,auctionSell:1000,qCompleted:500}[key]))throw new Error('The save contains too many '+key+' entries.');
    if(s.party&&s.party.some(i=>!Number.isInteger(i)||i<0||i>=(s.companions||[]).length))throw new Error('The party data is incomplete.');
    if(s.companions&&s.companions.some(c=>c.townRoutine&&(!Number.isInteger(c.townRoutine.step)||c.townRoutine.step<0||c.townRoutine.step>6)))throw new Error('The adventurer data is invalid.');
  }
  return s;
}
function restoreSaveBackup(text,stored=false) {
  const data=readSaveBackup(text,stored),live=captureSaveData(),previous=live?JSON.stringify(live):localStorage.getItem('arpg_save');
  // Store the recovery copy before replacing the active save; quota failures leave it intact.
  if(previous) { localStorage.setItem('arpg_save_before_import',previous); }
  localStorage.setItem('arpg_save',JSON.stringify(compactSaveData(data)));
  try {
    clearGameInput();botActive=false;$('bot-btn').textContent='🤖';$('bot-btn').style.background='rgba(200,150,50,0.3)';
    _saveReady=false;restoreSaveData(data);_saveReady=true;
    showSaveStatus('Restored · '+saveSummary(data),false);
    for(const id of ['death-popup','field-guide','inv-popup','npc-window','char-popup','bot-settings-popup','upgrade-popup','auction-popup','skill-tree-popup','stash-popup'])if($(id))$(id).style.display='none';
    _saveDirty=false;addLog('Backup restored. Your previous adventure is available in Save backup & transfer.');return true;
  }catch(error){
    window._restoringWorld=false;_saveReady=false;
    if(previous){localStorage.setItem('arpg_save',previous);loadSavedGame();}else localStorage.removeItem('arpg_save');
    throw error;
  }
}
function closeSaveTransfer() {saveTransferOpen=false;const dialog=$('save-transfer');if(dialog)dialog.remove();}
function showSaveTransfer() {
  closeSaveTransfer();clearGameInput();saveTransferOpen=true;
  const panel=document.createElement('div');panel.id='save-transfer';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Save backup and transfer');document.body.appendChild(panel);
  const title=document.createElement('h2');title.textContent='Save backup & transfer';panel.appendChild(title);
  pinPopupHeader(panel,title,guideButton(panel,'Close',closeSaveTransfer));
  const native=!!window.Capacitor?.isNativePlatform?.();
  if(native)guideText(panel,'The Android app includes the game for offline play. Updates are installed as new APKs. Your adventure saves on this device; export a backup to move it elsewhere.');
  else guideText(panel,'On iPhone, open the hosted game in Safari, then Share → Add to Home Screen. Start the installed game online once to download its offline files. Use the same installed icon for each session.');
  guideText(panel,'Autosave is off. Use the 💾 Save button before closing. Progress is stored on this device. To move between computer and phone, export a backup, save it in Files or iCloud Drive, then import it here on the other device. This is a manual transfer; it does not sync automatically. Keep a backup before clearing browser data.');
  guideButton(panel,'Export current adventure',async()=>{try {status.textContent=await exportSaveBackup()?(native?'Backup saved to your chosen folder.':'Backup download started. Keep the JSON file in Files or iCloud Drive.'):(native?'Export cancelled, or no adventure to export.':'Start or continue an adventure before exporting.');}catch(e){status.textContent='Export failed: '+e.message;}});
  const label=document.createElement('label');label.textContent='Import a save (.json)';label.htmlFor='save-file';panel.appendChild(label);
  const input=document.createElement('input');input.type='file';input.id='save-file';input.accept='.json,application/json';panel.appendChild(input);
  const status=document.createElement('p');status.setAttribute('role','status');panel.appendChild(status);
  const preview=document.createElement('div');panel.appendChild(preview);let pending=null,pendingStored=false;
  function inspect(text,stored=false) {
    preview.replaceChildren();pending=null;
    try {const s=readSaveBackup(text,stored);pending=JSON.stringify(s);pendingStored=stored;guideText(preview,CLASSES[s.cls].name+' · level '+s.lv+' · '+(MAPS[s.map]?.name||'Town')+' · '+Math.round(s.gold||0)+' coins · '+(s.party||[]).length+' companions in party.');
      if(Number.isFinite(s.savedAt))guideText(preview,'Saved '+new Date(s.savedAt).toLocaleString());
      guideText(preview,'Restoring replaces the adventure on this device. A recovery copy of your current adventure will be kept here.');
      guideButton(preview,'Restore this adventure',()=>{try {restoreSaveBackup(pending,pendingStored);closeSaveTransfer();showFieldGuide();}catch(e){status.textContent='Restore failed: '+e.message;}});status.textContent='Backup checked. Review the character before restoring.';
    }catch(e){status.textContent=e.message;}
  }
  input.onchange=async()=>{const file=input.files[0];if(!file)return;preview.replaceChildren();pending=null;if(file.size>MAX_SAVE_BYTES){status.textContent='File exceeds the 16 MB limit.';return;}try{inspect(await file.text());}catch(e){status.textContent='The file could not be read.';}input.value='';};
  const recovery=document.createElement('section');recovery.className='save-recovery-list';panel.appendChild(recovery);
  const heading=document.createElement('h3');heading.textContent='Recover saved adventure';recovery.appendChild(heading);
  const entries=savedAdventures();
  if(!entries.length)guideText(recovery,'No readable saves were found in this browser. Open this screen from the same browser or Home Screen icon you played in, or import an exported backup. Existing website data has not been cleared.');
  entries.forEach(entry=>{
    const when=entry.data.savedAt?' · '+new Date(entry.data.savedAt).toLocaleString():'';
    guideButton(recovery,entry.label+' · '+saveSummary(entry.data)+when,()=>{inspect(entry.raw,true);preview.scrollIntoView({block:'nearest'});});
  });
  for(const [key,label] of Object.entries(SAVE_RECOVERY_KEYS)) {
    if(entries.some(entry=>entry.key===key))continue;
    try {
      const raw=localStorage.getItem(key);if(!raw)continue;
      guideText(recovery,label+' could not be read. Its original data is still stored.');
      guideButton(recovery,'Export unreadable '+label.toLowerCase(),()=>downloadSaveJSON(raw,key+'-recovery.json'));
    }catch(e){}
  }
  const offline=document.createElement('p');offline.textContent='Offline files: checking…';panel.appendChild(offline);
  if(native)offline.textContent='Offline game files are bundled in this APK.';
  else if('serviceWorker' in navigator)navigator.serviceWorker.getRegistration().then(r=>{offline.textContent=r?.active?'Offline files installed. Save backups are still recommended.':'Offline files are not installed yet. Open the hosted HTTPS game online and wait for its first download.';}).catch(()=>offline.textContent='Offline storage status is unavailable.');
  else offline.textContent='Offline installation requires a supported browser and HTTPS hosting.';
  if(!native&&navigator.storage?.persist)guideButton(panel,'Ask browser to retain game data',async()=>{try{status.textContent=await navigator.storage.persist()?'Browser storage protection granted. Keep file backups too.':'The browser did not grant storage protection. Export backups regularly.';}catch(e){status.textContent='Storage protection is unavailable. File backups still work.';}});
  if(!native)guideText(panel,'The address 127.0.0.1 only opens this computer’s local copy. An HTTPS hosting address is needed to install the game on your phone.');
  input.focus();
}
