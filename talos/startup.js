import {CLIENT_PROGRESS_VERSION} from './client-progress.js?v=0.6.18-20261030';
import {CLIENT_ROUTE_VERSION,hasClientRoute} from './client-route.js?v=0.6.18-20261030';
import {CLIENT_VERSION,isClient} from './client-rules.js?v=0.6.18-20261030';
import {DEFAULT_CONFIG} from './rules.js?v=0.6.18-20261030';
import {createChallenge,createReferenceGame,exportRun,importRun,isChallenge,isReference,hasReferenceRewards} from './session-engine.js?v=0.6.18-20261030';

import {ROUNDTABLE_VERSION} from './roundtable.js?v=0.6.18-20261030';

export const RUN_STORE='ss14-prison-lab-v1';

// Reading the entry screen validates a save, but never starts or writes a run.
export function readStartupSave(storage){
  try{
    if(!storage)throw new Error('浏览器不允许读取本机存档');
    const raw=storage.getItem(RUN_STORE);
    if(!raw)return {run:null,error:'',protectedSave:false};
    try{return {run:importRun(JSON.parse(raw)),error:'',protectedSave:false};}
    catch(error){return {run:null,error:`旧存档未载入：${error.message}。原存档已保留，新局请导出保存。`,protectedSave:true};}
  }catch(error){return {run:null,error:`${error.message}。仍可开始，本次不写入本机存档，请导出保存。`,protectedSave:true};}
}

export function createStartupRun({seed='talos',mode='reference',preset='normal',build='supply',config=DEFAULT_CONFIG,roundtable=false,client=false,clientProgress=false,clientRoute=false}={}){
  if(!['reference','challenge'].includes(mode))throw new Error('新局仅支持经营规则演习和原创挑战；旧版样本请继续或导入已有存档。');
  const current=mode==='reference'?createReferenceGame(seed,config,preset==='empty'?'normal':preset,clientRoute&&['normal','empty'].includes(preset)?CLIENT_ROUTE_VERSION:clientProgress?CLIENT_PROGRESS_VERSION:client?CLIENT_VERSION:roundtable?ROUNDTABLE_VERSION:undefined):createChallenge(seed,{build});
  return {current,initial:structuredClone(current)};
}

// Call only for an explicit start/import or a committed game action.
export function saveStartupRun(storage,run,{protectedSave=false}={}){
  if(protectedSave)return {saved:false,error:'本机存档未能验证，已保留原内容。本局请使用导出保存。'};
  try{
    if(!storage)throw new Error('存档不可用');
    storage.setItem(RUN_STORE,JSON.stringify(exportRun(run.current,run.initial)));
    return {saved:true,error:''};
  }catch{return {saved:false,error:'浏览器未能保存，本局仍可继续。请使用导出保留这局。'};}
}

export function startupRunSummary(state){
  const reference=isReference(state),complete=reference&&['riot','finished'].includes(state.phase);
  const mode=reference?'经典经营':isChallenge(state)?'挑战经营':state.config.initialPrisoners===0?'空监狱经营':'预设练习';
  const phase=state.phase==='goal'?'确认本局目标':state.pending.length?state.pending[0].kind==='tool'?'刑具待选择':'珍藏待选择':complete?'经营完成 · 待镇压交接':({patrol:'待巡监',manage:'经营中',event:'事件待处理',interrogation:'审讯室决策',interrogationReward:'审讯室奖励',riot:'暴乱演算',finished:'已结束'})[state.phase];
  const oldRewards=reference&&!hasReferenceRewards(state)?' · 此局保留旧奖励规则，新建一局可体验刑具和珍藏选择':'';
  return {mode,phase,day:state.day,days:state.config.days,finished:state.phase==='finished'||complete,
    label:complete?'查看经营交接':state.phase==='finished'?'查看上局结果':`继续第 ${state.day} 日`,
    detail:`${mode} · 第 ${state.day} / ${state.config.days} 日 · ${phase}${oldRewards}`};
}

export function startupConfigDraft(state){
  const draft=structuredClone(state.config);
  // Zero belongs to the explicit empty start; keep preset practice populated.
  if(draft.initialPrisoners===0)draft.initialPrisoners=DEFAULT_CONFIG.initialPrisoners;
  // v1 disabled all events internally. Restore the explicit new-game default
  // only in this draft, without changing the continued/imported legacy run.
  if(state.reference?.version==='public-preview-v1'){
    draft.eventsChance=DEFAULT_CONFIG.eventsChance;
    draft.referenceParameters={...draft.referenceParameters,specialEvents:true,executionChangesCode:false};
  }
  return draft;
}

export function startupPhaseHelp(state){
  if(hasClientRoute(state)&&state.phase==='goal')return '确认本局目标，选择开局刑具后开始巡监。';
  if(hasClientRoute(state)&&state.phase==='interrogation')return '1号审讯室：煽动或赏赐二选一，确认后进入下一日。';
  if(hasClientRoute(state)&&state.phase==='interrogationReward')return '领取本次奖励后，进入下一日。';
  if(hasClientRoute(state)&&state.phase==='manage')return `当前停留${state.position+1}号：由此处囚犯选择可吃目标；换后可继续吃，吞噬变号后重新判断。`;
  if(isClient(state)&&state.phase==='patrol'&&state.day===1&&state.reference.preset==='normal')return '第1日：已随机开启4间牢房。选择刑具后，选择目的地并确认巡监。';
  if(state.phase==='patrol')return state.day===1&&state.history.length===0?
    state.config.initialPrisoners===0&&!isChallenge(state)?'第 1 日：监狱还是空的。选择一间目的地，确认巡监后开启第一扇牢门。':
    '第 1 日：场上囚犯由所选开局配给。选择目的地，再确认巡监。':
    '选择目的地，再确认巡监；已开启的牢房也可能成为目的地。';
  if(state.phase==='manage')return '先选囚犯，查看当前可吞噬的目标或更换；准备好后选择结束，再确认。';
  return '';
}
