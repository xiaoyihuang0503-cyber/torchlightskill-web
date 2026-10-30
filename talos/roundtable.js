import {hasClientProgress,clientProgressNotes} from './client-progress.js?v=0.6.18-20261030';
import {hasClientRoute,clientRouteNotes} from './client-route.js?v=0.6.18-20261030';
import {isClient,clientTools,clientEvents,clientNotes} from './client-rules.js?v=0.6.18-20261030';
import {TOOLS} from './rules.js?v=0.6.18-20261030';

// Versioned evidence subset. Never extend the legacy random pool in place.
export const LEGACY_ROUNDTABLE_VERSION='roundtable-20261014-v1';
export const ROUNDTABLE_VERSION='roundtable-20261015-v2';
export const isRoundtable=s=>isClient(s)||[LEGACY_ROUNDTABLE_VERSION,ROUNDTABLE_VERSION].includes(s?.reference?.version);
export const isRoundtableV2=s=>isClient(s)||s?.reference?.version===ROUNDTABLE_VERSION;
export const ROUND_TOOLS=[
  {id:'badge',name:'重刑铭牌',text:'开后有 25% 概率使当前囚犯稀有度提升 1 阶。'},
  {id:'cage',name:'拥挤兽笼',text:'囚犯被吃后有 40% 概率立即开启该牢房，不触发其他效果。'},
  {id:'forged',name:'伪造钥匙',text:'每日目的地选项减少 1。开后有 50% 概率随机额外开启 1 间牢房，不触发其他效果。'},
  {id:'iron',name:'铁杵',text:'换后保留原囚犯代号。'},
  {id:'whip',name:'棘刺铁鞭',text:'每日目的地选项减少 1。吃后有 35% 概率额外提升 1 阶。'},
];
export const ROUND_TOOLS_V2=[
  {id:'scales',name:'典狱官的天平',text:'换后有 80% 概率探查未开启牢房中稀有度最高的囚犯。练习只揭示稀有度。'},
  {id:'blacklist',name:'执刑官的黑名册',text:'未开牢房不超过 5 间时，开后随机使 2 名囚犯各升 1 阶。练习按开门后、其他开门刑具前计数。'},
  {id:'axe',name:'狱卒的行刑巨斧',text:'换后若稀有度提升，随机开 2 间牢房。练习暂按额外开门不连带其他效果处理。'},
];
export const toolCatalogue=s=>isClient(s)?clientTools:isRoundtable(s)?[...TOOLS,...ROUND_TOOLS,...(isRoundtableV2(s)?ROUND_TOOLS_V2:[])]:TOOLS;
export const eventCatalogue={
  ...clientEvents,
  chain:{name:'连锁反应',text:'下次移动开启路径上所有未开牢房，不触发其他效果。'},
  execution:{name:'处刑效率',text:'移除当前囚犯克制且稀有度严格低于它的已开囚犯，每移除一名提升一阶。按发动前代号与稀有度筛选。'},
  seek:{name:'寻“宝”',text:'探查所有未开启牢房中低于稀有的囚犯。只显示稀有度，不开门、不显示代号。'},
  freedom:{name:'自由的滋味',text:'随机开启最多 3 间未开启牢房，不触发其他效果。'},
  scarce:{name:'暗箱操作',text:'当前牢房囚犯代号定为稀缺代号，稀有度定为至臻，不触发其他效果。练习按场上其他囚犯计数，并列随机。'},
  share:{name:'有福同享',text:'每存在 1 名同代号囚犯，当前囚犯提升 1 阶。练习只计其他已开囚犯，封顶绮彩。'},
  enemy:{name:'宿敌',text:'随机开启 1 间牢房，其中囚犯必定为当前囚犯的可吃目标。练习不连带其他开门效果。'},
  copy:{name:'同罪移押',text:'将当前牢房囚犯复制到随机一间未开启牢房。练习复制代号与稀有度，保持关闭，不复制标记。'},
  passage:{name:'暗渠鼠道',text:'选择任意 1 间牢房，移动至该房并触发后续内容。此棋盘的 16 间均为普通牢房，审讯室尚未实现。'},
};
export const referenceEventKinds=s=>isClient(s)?Object.keys(clientEvents):isRoundtableV2(s)?['chain','execution','seek','freedom','scarce','share','enemy','copy','passage']:isRoundtable(s)?['chain','execution','seek','freedom']:['chain','execution'];
export const destinationCount=s=>Math.max(1,s.config.destinations-s.tools.filter(id=>['fire',...(isRoundtable(s)?['forged','whip']:[])].includes(id)).length);
export const roundtableNotes=[
  '本地第二批：16件可玩刑具、9种事件、4件珍藏；加入选房移动、复制、补可吃目标和探查最高品质。旧局保持旧卡池。',
  '每次刑具选择允许免费刷新一次，刷新排除本次旧候选；次数、费用与排除规则仍为练习设置。',
  '新刑具按卡面概率执行。叠加顺序、目的地最少保留一项、兽笼在吞噬结算后开门均为本地练习时序。',
  '基础克制沿用本模拟器此前扩展的斗兽棋关系，不据此宣称正式服也允许全部扩展配对。',
  '天平并列随机且仅显示稀有度；黑名册在主开门后先判人数；巨斧与宿敌暂不连带开门效果。上述执行细节为练习口径。',
  '暗箱按其他已开囚犯选稀缺代号；同享不计自身；移押保持关门、不复制标记。实际筛选与时序待核。',
  '阶段目标仍为困兽称王；巡狱之路、暗流涌动、审讯室、欺压及另5件刑具尚未接入。自由操作主体与行动耗天仍待核实。',
];
export const roundtableNotesFor=s=>isClient(s)?(hasClientProgress(s)?[...clientNotes.filter(n=>!n.startsWith('目的地仍')&&!n.startsWith('审讯、')),...(hasClientRoute(s)?[...clientProgressNotes.filter(n=>!n.includes('尚未接入')&&!n.includes('审讯室未实现')),...clientRouteNotes]:clientProgressNotes)]:clientNotes):isRoundtableV2(s)?roundtableNotes:[
  '此局沿用圆桌首批规则：13件刑具、4种事件、4件珍藏。新建经营局可使用第二批卡池。',
  '旧局保留原随机状态、候选池与操作记录，不自动转换；完整规则与真实行动成本仍待核实。',
];
