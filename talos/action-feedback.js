import {nameOf} from './session-engine.js?v=0.6.18-20261030';

// Describe the committed result only. Owning a probabilistic tool is not proof of a trigger.
export function eatFeedback(before,after,action){
  const actor=before.rooms[action.room]?.prisoner;
  if(!actor)return '';
  const target=before.rooms[action.prey]?.prisoner;
  const survivor=after.rooms[action.room]?.prisoner;
  const collected=after.rainbow.find(p=>p.id===actor.id);
  const result=collected?`${nameOf(collected)}，已单独收容`:survivor?nameOf(survivor):'已离开牢房';
  const lines=[`${action.room+1}号${nameOf(actor)}吃掉${action.prey+1}号${target?nameOf(target):'划痕房囚犯'} → ${result}`];
  const logs=after.log.slice(before.log.length).map(entry=>entry.text);
  const cage=logs.some(text=>text.replace(/\s/g,'').includes(`拥挤兽笼触发：重新开启${action.prey+1}号`));
  const newcomer=after.rooms[action.prey]?.prisoner;
  if(cage)lines.push(`拥挤兽笼触发 · ${action.prey+1}号牢房重新开启${newcomer?`，出现${nameOf(newcomer)}`:''}`);
  for(const text of logs.filter(text=>/刑具|珍藏|口枷|鼠头串|锈锯|复仇者|火刑柱/.test(text)&&!text.includes('拥挤兽笼')))lines.push(text);
  return lines.join('\n');
}
