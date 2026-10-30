import {isClient,CLIENT_PARAMETERS,clientEvent} from './client-rules.js?v=0.6.18-20261030';
import {SPECIES} from './rules.js?v=0.6.18-20261030';
import {isRoundtableV2} from './roundtable.js?v=0.6.18-20261030';

// All unknown timing choices are exposed in roundtableNotes. This module never
// reads hidden inmates to advise the player; only an explicit reveal can do so.
export function roundtablePrimaryOpen(s,h){
  if(!isRoundtableV2(s)||!s.tools.includes('blacklist')||s.rooms.filter(r=>r.status==='closed').length>(isClient(s)?CLIENT_PARAMETERS.blacklistMaxClosed:5))return;
  const chosen=h.shuffle(s,s.rooms.filter(r=>r.prisoner)).slice(0,2);
  const ids=chosen.map(r=>r.id+1);
  for(const room of chosen)h.promote(s,room,1);
  h.clearInvalidPrey(s);
  h.log(s,`刑具·执刑官的黑名册：${ids.length?ids.join('、')+'号各升1阶':'没有可提升的囚犯'}；开门后判阈值、人数不足全选为练习口径。`);
}

export function roundtableAfterReroll(s,before,after,h){
  if(!isRoundtableV2(s))return;
  if(s.tools.includes('axe')&&after.tier>before.tier){
    const chosen=h.shuffle(s,s.rooms.filter(r=>r.status==='closed')).slice(0,2);
    for(const room of chosen)h.extraOpen(s,room.id);
    h.log(s,`刑具·狱卒的行刑巨斧：换后升阶，额外开启${chosen.length}间；暂不连带开门效果（练习口径）。`);
  }
  if(s.tools.includes('scales')&&h.random(s)<.8){
    const rooms=s.rooms.filter(r=>r.status==='closed');
    if(!rooms.length){h.log(s,'刑具·典狱官的天平：判定命中，无未开启牢房可探查。');return;}
    const highest=Math.max(...rooms.map(r=>h.ensureHidden(s,r).tier));
    const candidates=rooms.filter(r=>r.reference.hidden.tier===highest);
    const room=candidates[Math.floor(h.random(s)*candidates.length)];
    room.reference.revealedTier=highest;
    h.log(s,`刑具·典狱官的天平：探查${room.id+1}号最高稀有度囚犯，仍未开启；并列随机、只展示品质为练习口径。`);
  }
}

export function applyRoundtableEvent(s,event,action,h){
  if(clientEvent(s,event,h))return true;
  if(!isRoundtableV2(s))return false;
  const room=s.rooms[event.room];
  if(event.kind==='passage'){
    h.log(s,`暗渠鼠道：移动至${action.room+1}号牢房；触发落点内容，暂不额外耗日（练习口径）。`);
    h.visit(s,action.room);return true;
  }
  if(!['scarce','share','enemy','copy'].includes(event.kind))return false;
  // Host checks the original actor identity before offering these actions.
  const p=room.prisoner;
  if(event.kind==='scarce'){
    const counts=SPECIES.map(({id})=>({id,n:s.rooms.filter(r=>r.id!==room.id&&r.prisoner?.code===id).length}));
    const min=Math.min(...counts.map(c=>c.n)),pool=counts.filter(c=>c.n===min);
    p.code=pool[Math.floor(h.random(s)*pool.length)].id;p.tier=4;
    h.collect(s,room);h.clearInvalidPrey(s);
    h.log(s,'暗箱操作：当前囚犯调整为至臻与稀缺代号；不触发换后刑具。目标奖励仍按本地基础记录。');
  }
  if(event.kind==='share'){
    const count=s.rooms.filter(r=>r.id!==room.id&&r.prisoner?.code===p.code).length;
    h.promote(s,room,count);h.clearInvalidPrey(s);
    h.log(s,`有福同享：其他已开同代号囚犯${count}名，当前提升${count}阶，封顶绮彩（练习口径）。`);
  }
  if(event.kind==='enemy'){
    const closed=s.rooms.filter(r=>r.status==='closed');
    if(!closed.length){h.log(s,'宿敌：没有未开启牢房，本次没有新增目标。');return true;}
    const candidates=SPECIES.filter(c=>h.canEat(s,p,{id:'candidate',code:c.id,tier:p.tier}));
    if(!candidates.length){h.log(s,'宿敌：当前规则没有可生成的合法目标。');return true;}
    const target=closed[Math.floor(h.random(s)*closed.length)],code=candidates[Math.floor(h.random(s)*candidates.length)].id;
    h.extraOpen(s,target.id,{code,tier:p.tier});
    h.log(s,`宿敌：开启${target.id+1}号，补入当前囚犯的同阶可吃目标；暂不连带开门效果（练习口径）。`);
  }
  if(event.kind==='copy'){
    const closed=s.rooms.filter(r=>r.status==='closed');
    if(!closed.length){h.log(s,'同罪移押：没有未开启牢房，本次没有复制。');return true;}
    const target=closed[Math.floor(h.random(s)*closed.length)];
    target.reference.hidden=h.inmate(s,p.code,p.tier);
    // Existing reveal must stay consistent with the newly copied occupant.
    if(target.reference.revealedTier!==null)target.reference.revealedTier=p.tier;
    h.log(s,`同罪移押：复制至${target.id+1}号，保持关门；仅复制代号和品质，新身份不继承标记（练习口径）。`);
  }
  return true;
}
