import {CLIENT_CATALOGUE} from './client-catalogue.js?v=0.6.18-20261030';
import {CLIENT_ROUTE_VERSION} from './client-route.js?v=0.6.18-20261030';

// Keep v1 saves deterministic. This module is an explicitly versioned practice
// implementation: data supplies thresholds, not all server timing or weights.
export const CLIENT_PROGRESS_VERSION='client-20261015-v2';
export const hasClientProgress=s=>[CLIENT_PROGRESS_VERSION,CLIENT_ROUTE_VERSION].includes(s?.reference?.version);
const thresholds=[1,4,10,3,18];
export const CLIENT_GOALS=CLIENT_CATALOGUE.cards.filter(c=>c.kind==='goal').map((c,i)=>({id:i+1,name:c.name.replace('目标：',''),condition:c.effect,target:thresholds[i]}));
export function initClientProgress(s,random){
  if(!hasClientProgress(s))return;
  const chosen=s.config.clientGoal??1+Math.floor(random(s)*5);
  if(!CLIENT_GOALS.some(g=>g.id===chosen))throw new Error('练习目标必须为1至5');
  s.reference.progress={goal:chosen,reachedExquisite:false,moved:0,dice:{from:s.position,rolls:[]}};
}
export function clientGoalState(s){
  if(!hasClientProgress(s))return null;
  const p=s.reference.progress,g=CLIENT_GOALS.find(g=>g.id===p.goal);
  const value=[Number(p.reachedExquisite),s.stats.eaten,s.stats.opened,s.reference.specialEventRecords.length,p.moved][g.id-1];
  return {...g,value,complete:value>=g.target,text:`${g.name} · ${Math.min(value,g.target)}/${g.target}`};
}
export function rollClientDestinations(s,count,random){
  const dice={from:s.position,rolls:Array.from({length:count},()=>1+Math.floor(random(s)*6))};
  s.reference.progress.dice=dice;
  s.destinations=[...new Set(dice.rolls.map(step=>(dice.from+step)%16))];
}
export function trimClientDice(s,count){
  if(!hasClientProgress(s))return;
  const d=s.reference.progress.dice;d.rolls=d.rolls.slice(0,count);
  s.destinations=[...new Set(d.rolls.map(step=>(d.from+step)%16))];
}
export function clientDestinationText(s,id){
  if(!hasClientProgress(s))return '';
  const d=s.reference.progress.dice,steps=d.rolls.filter(step=>(d.from+step)%16===id);
  return steps.length?`前进 ${steps[0]} 格${steps.length>1?` · ${steps.length}枚同点合并`:''}`:'';
}
export function validateClientProgress(s){
  if(!hasClientProgress(s))return;
  const p=s.reference.progress,d=p?.dice;
  const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
  if(!p||Object.keys(p).sort().join()!=='dice,goal,moved,reachedExquisite'||!integer(p.goal,1,5)||typeof p.reachedExquisite!=='boolean'||!integer(p.moved,0,6*s.day)||!d||Object.keys(d).sort().join()!=='from,rolls'||!integer(d.from,0,15)||!Array.isArray(d.rolls)||d.rolls.length<1||d.rolls.length>3||d.rolls.some(n=>!integer(n,1,6)))throw new Error('新规则目标或骰子记录无效');
  if(s.config.clientGoal!==undefined&&s.config.clientGoal!==p.goal)throw new Error('练习目标与配置不一致');
  if(s.phase==='patrol'&&(d.from!==s.position||JSON.stringify(s.destinations)!==JSON.stringify([...new Set(d.rolls.map(step=>(d.from+step)%16))])))throw new Error('骰子与巡监目的地不一致');
  if(Boolean(s.goalIndex)!==clientGoalState(s).complete)throw new Error('经营目标进度与奖励状态不一致');
}
export const clientProgressNotes=[
  '骰子按已知参数给出3个1～6点候选；影响候选数的刑具会减少骰子，最少1枚。',
  '骰子等权独立掷出、重复点数合并按钮、从当前编号顺时针移动、已开牢房仍可停留，均为本地练习口径。审讯室未实现，16格编号用于定位。',
  '开局从五种目标等权抽取一个，达成只奖励一次刑具。目标阈值来自卡面，等权和奖励时序为练习口径。',
  '累计开门包含开局4间、额外开门和重复开门；事变按出现次数计，略过仍计；移动只计骰子巡监，暗渠传送不计。这些统计边界待正式实测。',
  '异闻、审讯、欺压、连吃、僭越事件链尚未接入；静态配置不等于完整服务端规则。',
];
