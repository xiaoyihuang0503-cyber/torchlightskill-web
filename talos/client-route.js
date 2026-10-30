// Separate version: never change the action space or RNG of existing saves.
export const CLIENT_ROUTE_VERSION='client-20261016-v3';
export const hasClientRoute=s=>s?.reference?.version===CLIENT_ROUTE_VERSION;
export const clientRouteNotes=[
  '本局从目标确认、开局刑具进入巡监；1号为审讯室。当前停留牢房的囚犯可换、可连续吃；目标不按编号大小过滤。',
  '审讯室煽动或赏赐确认后进入下一日；若产生奖励，先领完奖励。赏赐暂提升随机囚犯1阶，煽动暂选择未开且无事变牢房，这两项随机筛选与幅度尚待实测。',
  '骰子等权独立、重复点数合并、五目标等权抽取及部分统计边界仍为练习参数。异闻、欺压和僭越事件链尚未接入；经营后的目标秘藏奖励尚未模拟。',
];
export function clientRouteBlockReason(s,actor,target){
  if(!hasClientRoute(s))return '';
  if(actor===0)return '1号是审讯室，没有囚犯，不能吞噬。';
  if(actor!==s.position)return `本次只能由当前停留的${s.position+1}号牢房发起吞噬。`;
  if(target===0)return '1号是审讯室，没有可吞噬的囚犯。';
  return '';
}
