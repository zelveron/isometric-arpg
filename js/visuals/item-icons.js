// Small, offline vector illustrations. Item data/save IDs stay unchanged.
var _itemIconSerial=0;
function itemIconKind(it) {
  if(it.t!=='weapon')return it.t==='acc'?'ring':it.t;
  var name=(it.n||'').toLowerCase();
  if(it.cls==='archer'||/bow/.test(name))return 'bow';
  if(it.cls==='assassin'||/dagger/.test(name))return 'dagger';
  if(it.cls==='mage'||/staff|wand/.test(name))return 'staff';
  if(it.cls==='priest'||/mace|maul|hammer|breaker/.test(name))return 'mace';
  if(/axe|cleaver/.test(name))return 'axe';
  return 'sword';
}
function itemIconHTML(it,size) {
  if(!it)return '';
  var id='item-art-'+(++_itemIconSerial),kind=itemIconKind(it),name=(it.n||'').toLowerCase();
  var tier=TIERS[it.tier]||TIERS.c,accent='#'+tier.clr.toString(16).padStart(6,'0');
  var gem=/frost|ice|glacier|moon|silver|crystal/.test(name)?'#79dcff':/fire|flame|crimson|ruby|hell|dragon/.test(name)?'#ff916a':/poison|viper|fen|emerald/.test(name)?'#82e6ad':/holy|divine|grace|heaven/.test(name)?'#fff0ac':accent;
  var metal=/copper|bronze|wood|leather|hunter/.test(name)?'#b68b5b':'#b9ccd9';
  var dark=/robe|cloth|cotton/.test(name)?'#63578a':'#354c62';
  var m='url(#'+id+'-metal)',g='url(#'+id+'-gem)',gold='url(#'+id+'-gold)';
  var paths={
    upgrade_booster:'<path d="M32 5 48 20 43 44 32 57 20 44 16 20Z" fill="'+gold+'"/><path d="M32 10 43 22 38 42 32 51 25 42 21 22Z" fill="'+g+'"/><path d="m32 11-5 13 5 24 6-24Z" fill="#e6faff" opacity=".6"/><path d="M9 18v10m-5-5h10m40 9v12m-6-6h12" stroke="#d8edff" stroke-width="2"/><path d="M18 49q14 13 28-1" fill="none" stroke="'+gold+'" stroke-width="2"/>',
    sword:'<path d="M16 49 44 9 49 7 49 15 23 53Z" fill="'+m+'"/><path d="M23 43 47 11" stroke="#effaff"/><path d="m13 40 17 12-3 4-18-11Z" fill="'+gold+'"/><path d="m18 48-8 10 4 3 8-10" fill="#6a3843"/><circle cx="12" cy="58" r="3" fill="'+gold+'"/>',
    dagger:'<path d="M23 42 41 18 49 13 46 25 29 47Z" fill="'+m+'"/><path d="m29 38 14-18" stroke="#f4ffff"/><path d="m19 36 16 12-3 4-17-12Z" fill="'+gold+'"/><path d="m22 43-10 12 5 4 10-13" fill="#50395b"/><circle cx="14" cy="57" r="3" fill="'+g+'"/>',
    axe:'<path d="m16 58 24-44 4 2-23 45Z" fill="#996b40"/><path d="M27 13 39 9 43 18 56 20 52 36 40 32 37 24 21 29Z" fill="'+m+'"/><path d="m53 23-3 10-9-3M25 26l5-10" stroke="#e5f9ff"/><path d="m35 18 9 4-3 6-9-4Z" fill="'+gold+'"/>',
    mace:'<path d="m17 58 20-34 6 3-20 34Z" fill="'+gold+'"/><path d="m28 18 9-11 15 7 4 16-13 10-14-8Z" fill="'+m+'"/><path d="m37 9-1 19 8 9 3-19Z" fill="'+gold+'"/><path d="m33 21 7-5 7 5-2 9-7 1Z" fill="'+g+'"/><path d="m19 49 8 4m-10 0 7 4" stroke="#41334c"/>',
    bow:'<path d="M18 8Q54 14 47 34T20 58L24 49Q44 33 36 23L24 15Z" fill="'+gold+'"/><path d="m18 8 11 26-9 24" fill="none" stroke="#dfeddb"/><path d="m12 49 38-35m-7 0 10-5-5 10" fill="none" stroke="'+metal+'" stroke-width="2"/><path d="m35 27 6 3-5 10-5-3Z" fill="'+g+'"/>',
    staff:'<path d="m18 59 18-35 5 2-18 35Z" fill="'+gold+'"/><path d="m30 13 2 15 10 7 12-12-1-14-5 15-9 2-5-6Z" fill="'+gold+'"/><path d="m41 6 8 9-3 10-10-3-2-9Z" fill="'+g+'"/><path d="m41 9 4 7-5 6-3-8" fill="#fff" opacity=".55"/><path d="m19 52 7 3m-4-10 7 3" stroke="#f7deb1"/>',
    armor:'<path d="m17 11 10-4q5 10 10 0l10 4 10 12-9 8-3-7 3 30-16 7-16-7 3-30-3 7-9-8Z" fill="'+m+'"/><path d="m22 17 10 6 10-6-1 26-9 7-9-7Z" fill="'+dark+'"/><path d="M32 23v26m-9-16h18m-19 9h20" stroke="'+metal+'"/><path d="m26 20 6-5 6 5-6 8Z" fill="'+g+'"/><path d="m17 52 15 6 15-6" stroke="'+gold+'" stroke-width="3"/>',
    helmet:'<path d="M12 47V28Q13 8 32 7q20 1 20 21v19L40 57l-4-24h-8l-4 24Z" fill="'+m+'"/><path d="m15 31 13 3-1 7-12-4m34-6-13 3 1 7 12-4" fill="#0a1826"/><path d="M32 9v42m-18-23 18-8 18 8" stroke="'+gold+'" stroke-width="3"/><path d="m27 18 5-8 5 8-5 7Z" fill="'+g+'"/>',
    shield:'<path d="M9 14 32 6l23 8-3 24Q45 53 32 61 18 53 12 38Z" fill="'+gold+'"/><path d="m14 18 18-6 18 6-3 19q-6 11-15 18-10-7-15-18Z" fill="'+dark+'"/><path d="M32 14v39M17 29h30" stroke="'+metal+'" stroke-width="4"/><path d="m32 21 9 9-9 12-9-12Z" fill="'+g+'"/>',
    pauldron:'<path d="M7 35Q6 10 30 10q24-1 27 25l-9 17-18-9-17 6Z" fill="'+m+'"/><path d="M13 28q17-16 37 0L46 37 30 30 16 37Z" fill="'+dark+'"/><path d="m13 40 17-5 20 8m-19-31v17" stroke="'+gold+'" stroke-width="3"/><path d="m27 17 5-5 6 6-6 7Z" fill="'+g+'"/>',
    gauntlet:'<path d="m14 15 30-5 5 15-8 5 5 22-24 6-8-22Z" fill="'+m+'"/><path d="m18 19 24-4 3 10-24 6Z" fill="'+dark+'"/><path d="m22 34 17-4m-15 12 17-4m-15 12 17-4" stroke="'+gold+'" stroke-width="3"/><path d="m29 18 6 2-2 7-7-3Z" fill="'+g+'"/>',
    gloves:'<path d="m18 54-6-18 3-17q1-5 5-1l1 12V12q3-5 6 0v17l2-21q4-3 6 1l-1 20 4-17q4-3 6 2l-4 20 8-8q6-1 5 4L42 48l-2 9Z" fill="'+m+'"/><path d="m18 41 24 5-3 12-20-4Z" fill="'+dark+'"/><path d="m23 43 12 2-1 9-12-2Z" fill="'+gold+'"/>',
    boots:'<path d="m22 9 23 2-3 27 9 10v9H12V44l9-8Z" fill="'+dark+'"/><path d="m21 10 25 1-1 9-24-1m-2 13 23 2-1 9-22-3" fill="'+m+'"/><path d="m13 48 21-7 16 7v7H13Z" fill="'+m+'"/><path d="M14 57h36M25 24l11 1" stroke="'+gold+'" stroke-width="3"/>',
    ring:'<ellipse cx="32" cy="38" rx="17" ry="19" fill="none" stroke="'+gold+'" stroke-width="8"/><path d="m20 18 8-10h9l8 10-13 16Z" fill="'+g+'"/><path d="m28 11-3 8 7 11 6-11-3-8m-10 8h13" fill="none" stroke="#ffffff" opacity=".55"/>',
    earring:'<path d="M21 12q20-14 23 8 0 12-12 15" fill="none" stroke="'+gold+'" stroke-width="4"/><path d="m31 29 13 15-12 16-13-16Z" fill="'+g+'"/><path d="m31 32-5 12 6 13 5-13Z" fill="#fff" opacity=".35"/><circle cx="24" cy="12" r="4" fill="'+gold+'"/>',
    pendant:'<path d="M12 8q0 25 20 33Q52 33 52 8" fill="none" stroke="'+gold+'" stroke-width="3"/><path d="m32 32 14 13-14 16-14-16Z" fill="'+gold+'"/><path d="m32 37 9 8-9 10-8-10Z" fill="'+g+'"/>',
    belt:'<path d="M6 23q26 8 52-1v23Q32 52 6 44Z" fill="#715145"/><path d="M7 26q25 8 50-1M7 42q25 6 50-1" fill="none" stroke="'+gold+'"/><rect x="23" y="24" width="20" height="23" rx="3" fill="'+gold+'"/><path d="m28 29 10 1v11l-10 1Z" fill="'+dark+'"/><path d="M33 31v8" stroke="'+g+'" stroke-width="3"/>',
    scroll:'<path d="M15 10h35l-7 42H10l8-33Z" fill="#e4ce93"/><path d="M15 10q-9 0-8 9h11m25 33q12 2 12-9H20q-1 12-10 9" fill="'+gold+'"/><path d="m26 19 10 5-7 6 5 7-10-3m0-17 15 3" fill="none" stroke="#886042" stroke-width="2"/>',
    potion:'<path d="M24 9h16v14q13 9 13 25-1 12-21 12-20 0-21-12 0-16 13-25Z" fill="#98cad6" fill-opacity=".25" stroke="#a8d7e5"/><path d="M18 38q14 5 29 0l2 9q-1 10-17 10-15-1-17-10Z" fill="'+g+'"/><path d="M22 10h20v8H22Z" fill="'+gold+'"/><path d="M22 28q-8 9-7 17" fill="none" stroke="#fff" opacity=".65" stroke-width="3"/><circle cx="29" cy="43" r="2" fill="#fff" opacity=".7"/>',
    robe:'<path d="m22 8 10 5 10-5 15 20-10 9-6-11 6 32H17l6-32-6 11-10-9Z" fill="'+dark+'"/><path d="m24 9 8 19 8-19m-8 19v28m-12-6h24" fill="none" stroke="'+gold+'" stroke-width="3"/><path d="m28 26 4-5 5 5-5 7Z" fill="'+g+'"/>'
  };
  if(/potion/.test(kind)){gem=kind==='hp_potion'?'#ff6379':kind==='mp_potion'?'#59baff':'#73efba';kind='potion';}
  if(it.t==='armor'&&/robe|cloth|cotton/.test(name))kind='robe';
  var enchanted=(it.upg||0)>=7;
  return '<svg class="item-art'+(enchanted?' enchanted':'')+'" width="'+(size||48)+'" height="'+(size||48)+'" viewBox="0 0 64 64" aria-hidden="true" focusable="false" style="--item-glow:'+gem+'"><defs><linearGradient id="'+id+'-metal" x2=".8" y2="1"><stop stop-color="#f0f8ff"/><stop offset=".35" stop-color="'+metal+'"/><stop offset=".6" stop-color="#647d92"/><stop offset="1" stop-color="#c1d3e0"/></linearGradient><linearGradient id="'+id+'-gold" x2="1" y2="1"><stop stop-color="#ffedbb"/><stop offset=".45" stop-color="#d4ad60"/><stop offset="1" stop-color="#80603a"/></linearGradient><linearGradient id="'+id+'-gem" x2="1" y2="1"><stop stop-color="#f1ffff"/><stop offset=".3" stop-color="'+gem+'"/><stop offset="1" stop-color="#293c65"/></linearGradient><radialGradient id="'+id+'-back"><stop stop-color="'+gem+'" stop-opacity=".22"/><stop offset="1" stop-color="'+gem+'" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="33" r="30" fill="url(#'+id+'-back)"/><ellipse cx="32" cy="56" rx="21" ry="4" fill="#000" opacity=".35"/><g stroke="#121d2b" stroke-width="1.3" stroke-linejoin="round">'+(paths[kind]||paths.pendant)+'</g>'+(enchanted?'<path d="m10 18 2-5 2 5 5 2-5 2-2 5-2-5-5-2Zm41 25 1-4 2 4 4 2-4 1-2 4-1-4-4-1Z" fill="'+gem+'"/>':'')+'</svg>';
}
function renderItemSlot(element,it) {
  element.innerHTML=itemIconHTML(it);
  element.setAttribute('aria-label',it.n+((it.upg||0)>0?' +'+it.upg:'')+(it.locked?', locked':''));
  if((it.qty||0)>1)element.insertAdjacentHTML('beforeend','<span class="item-quantity">'+it.qty+'</span>');
  if((it.upg||0)>0)element.insertAdjacentHTML('beforeend','<span class="item-rank">+'+it.upg+'</span>');
  if(it.locked)element.insertAdjacentHTML('beforeend','<span class="item-lock">L</span>');
}
