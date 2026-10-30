import {CLIENT_PROGRESS_VERSION} from './client-progress.js?v=0.6.18-20261030';
import {CLIENT_ROUTE_VERSION} from './client-route.js?v=0.6.18-20261030';
import {CLIENT_CATALOGUE} from './client-catalogue.js?v=0.6.18-20261030';

export const CLIENT_VERSION='client-20261015-v1';
export const isClient=s=>[CLIENT_VERSION,CLIENT_PROGRESS_VERSION,CLIENT_ROUTE_VERSION].includes(s?.reference?.version);
export const CLIENT_PARAMETERS=Object.freeze({initialRooms:4,rooms:16,rainbowLimit:10,blacklistMaxClosed:4});
export const clientTools=CLIENT_CATALOGUE.cards.filter(c=>c.kind==='tool'&&c.status==='local_practice').map(c=>({id:c.id,name:c.name,text:`${c.condition}；${c.effect}`,key:c.key,exclude:Object.values(c.explicit.Exclude??{})}));
export const clientEvents=Object.fromEntries(CLIENT_CATALOGUE.cards.filter(c=>c.kind==='event'&&c.status==='local_practice').map(c=>[c.id,{name:c.name,text:c.effect}]));
export function clientToolAllowed(s,id){
  const candidate=clientTools.find(t=>t.id===id);if(!candidate)return false;
  return s.tools.every(owned=>{const t=clientTools.find(x=>x.id===owned);return t&&!candidate.exclude.includes(Number(t.key.split(':')[1]))&&!t.exclude.includes(Number(candidate.key.split(':')[1]));});
}
export const clientNotes=[
  '本地数据升级：21 件可玩刑具、12 种可玩事件。完整图鉴收录 61 张卡，未实现或有冲突的卡单独标注。',
  '普通新局随机开启 4 间牢房；黑名册改为未开牢房不超过 4 间。旧存档继续使用原规则。',
  '新刑具：灼痛的烙铁、恶欲铁钳、象脚重锤、牢中王的铁冠、脏污铁爪。种族刑具按显式互斥字段过滤候选，解锁条件仍为练习开放。',
  '绮彩上限为 10。若整次操作会超过上限，本地撤销该次操作并提示；满额后的正式处置尚未核实。',
  '目的地仍用旧练习抽样，未接骰子移动。随机权重、效果叠加顺序、行动耗天、开局刑具与至臻奖励沿用练习设置。',
  '新增事件为重刑犯、食欲大增、加餐。高品质生成和同条件候选采用练习权重；升阶达到绮彩即收容。',
  '审讯、欺压、连吃定义、僭越事件链、其他阶段目标与异闻尚未接入；静态配置不等于完整服务端规则。',
  '铜号与佳酿存在名称/类型枚举冲突；珍藏暂沿用旧练习效果，不按冲突枚举自动改写。',
];

export function clientDayTools(s,h){
  if(!isClient(s))return;
  if(s.tools.includes('tusktool')){
    const candidates=s.rooms.filter(r=>r.prisoner?.code==='elephant');
    if(candidates.length){const r=candidates[Math.floor(h.random(s)*candidates.length)];r.reference.tusk=true;h.log(s,`恶欲铁钳：${r.id+1}号添加象牙；同条件候选等权为练习设置。`);}
  }
  if(s.tools.includes('scratchtool')){
    const candidates=s.rooms.filter(r=>r.status==='closed');
    if(candidates.length){const r=candidates[Math.floor(h.random(s)*candidates.length)],p=h.ensureHidden(s,r);r.reference.scratch=true;r.reference.revealedTier=p.tier;h.log(s,`脏污铁爪：${r.id+1}号添加划痕并显示品质，保持关门。`);}
  }
}
export function clientPrimaryOpen(s,roomId,h){
  if(!isClient(s)||!s.tools.includes('brander'))return;
  const p=s.rooms[roomId].prisoner;if(!p||h.random(s)>=.35)return;
  const pool=s.rooms.filter(r=>r.status==='closed');if(!pool.length)return;
  const r=pool[Math.floor(h.random(s)*pool.length)];r.reference.hidden=h.inmate(s,p.code,p.tier);
  if(r.reference.revealedTier!==null)r.reference.revealedTier=p.tier;
  h.log(s,`灼痛的烙铁：复制至${r.id+1}号，保持关门；仅复制代号与品质，不复制标记（练习口径）。`);
}
export function clientEvent(s,event,h){
  if(!isClient(s))return false;
  if(event.kind==='heavy'){
    const rooms=s.rooms.filter(r=>r.status==='closed');if(!rooms.length)return true;
    const weights=s.config.rarityWeights.map((v,i)=>i<3?0:v);
    if(!weights.some(v=>v>0))throw new Error('重刑犯需要传奇或更高的练习生成权重；本次操作已撤销。');
    const room=rooms[Math.floor(h.random(s)*rooms.length)];
    h.extraOpen(s,room.id,{code:null,tier:h.weighted(s,weights)});
    h.log(s,`重刑犯：开启${room.id+1}号，至少传奇，不触发其他开门效果。`);return true;
  }
  if(event.kind==='meal'){
    const chosen=h.shuffle(s,s.rooms.filter(r=>r.prisoner)).slice(0,3);
    for(const r of chosen)h.promote(s,r,1);
    h.clearInvalidPrey(s);h.log(s,`加餐：${chosen.length}名囚犯各升1阶。`);return true;
  }
  if(event.kind==='appetite'){
    const rooms=s.rooms.filter(r=>r.prisoner);if(!rooms.length)return true;
    const low=Math.min(...rooms.map(r=>r.prisoner.tier));
    const candidates=rooms.filter(r=>r.prisoner.tier===low),r=candidates[Math.floor(h.random(s)*candidates.length)],id=r.prisoner.id;
    // Snapshot target identity; never transfer remaining trials to a replacement.
    let hits=0;for(let i=0;i<5;i++){const hit=h.random(s)<.5;if(hit&&r.prisoner?.id===id){h.promote(s,r,1);hits++;}}
    h.clearInvalidPrey(s);h.log(s,`食欲大增：${r.id+1}号完成5次50%判定，实际升阶${hits}次；收容后不改换目标。`);return true;
  }
  return false;
}
