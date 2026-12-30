"use strict";
(function(){
const root=document.querySelector(".council-intel");
if(!root)return;
const scriptURL=document.currentScript?.src;
if(!scriptURL)return;
const base=new URL("./",scriptURL),isHome=root.classList.contains("ci-home");
const $=id=>document.getElementById(id);
const q=selector=>root.querySelector(selector);
const labels={all:"全部情报",official:"最新公告",statements:"暗鸦发言与回复",hotfix:"赛季热修",domestic:"国内社区",overseas:"海外论坛",rumor:"小道消息"};
const empty={official:"暂无已核实的公告。",statements:"暂无已核实的追踪账号发言。",hotfix:"该赛季暂无已核实热修。",domestic:"暂无已核实的国内社区讨论。",overseas:"暂无已核实的海外社区讨论。",rumor:"暂无符合来源要求的未确认消息。",all:"暂无符合筛选条件的情报。"};
let items=[],registry={},feed={},accountIds=new Set();
let view="all",season="all",account="all",statement="all",order="desc",query="";
function el(tag,text,cls){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==null&&text!==undefined)e.textContent=String(text);return e;}
function link(url,text,cls,external=false){
 let u;try{u=new URL(url,base);}catch(e){return null;}
 if(u.protocol!=="https:"&&u.protocol!=="http:")return null;
 if(external&&u.protocol!=="https:")return null;
 const a=el("a",text,cls);a.href=u.href;if(external){a.target="_blank";a.rel="noopener noreferrer";}return a;
}
function detailURL(v,seasonValue,id){
 const u=new URL("./",base);
 if(v&&v!=="all")u.searchParams.set("view",v);
 if(seasonValue&&seasonValue!=="all")u.searchParams.set("season",seasonValue);
 if(id)u.hash=id;return u.href;
}
function statementURL(kind,accountID){
 const u=new URL(detailURL("statements"));if(kind&&kind!=="all")u.searchParams.set("statement",kind);if(accountID&&accountID!=="all")u.searchParams.set("account",String(accountID));return u.href;
}
function category(r){return r.category||(r.type==="official"?(r.tags||[]).includes("热修")?"hotfix":"announcement":r.type==="developer"?"statement":"discussion");}
function isStatement(r){return r.statement_kind==="reply"||category(r)==="statement"||(accountIds.has(String(r.account_id))&&category(r)!=="hotfix");}
function statementKind(r){return r.statement_kind==="reply"?"reply":r.response_format==="public_qa"?"qa":"post";}
function isResponse(r){return ["reply","qa"].includes(statementKind(r));}
function isOverseas(r){return r.region==="global"||r.region==="overseas"||(r.region!=="CN"&&r.language&&r.language!=="zh-CN"&&r.language!=="zh");}
function match(r,v){
 const c=category(r);
 if(v==="all")return true;
 if(v==="official")return r.type==="official"&&c!=="hotfix";
 if(v==="statements")return isStatement(r);
 if(v==="hotfix")return c==="hotfix";
 if(v==="rumor")return c==="rumor";
 if(v==="overseas")return r.type==="community"&&c!=="rumor"&&isOverseas(r);
 if(v==="domestic")return r.type==="community"&&c!=="rumor"&&!isOverseas(r);
 return false;
}
function dateText(value){
 if(!value)return "日期待核实";
 if(/^\d{4}-\d{2}-\d{2}$/.test(value))return value;
 const d=new Date(value);if(Number.isNaN(d.getTime()))return "日期待核实";
 return new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false}).format(d);
}
function eventDate(r){const d=r.event_at||r.source_published_at;return d&&Number.isFinite(Date.parse(d))?Date.parse(d):null;}
function sortRows(rows,direction="desc"){
 return rows.slice().sort((a,b)=>{
  const da=eventDate(a),db=eventDate(b);
  if(da===null&&db===null)return String(b.verified_on||"").localeCompare(String(a.verified_on||""));
  if(da===null)return 1;if(db===null)return -1;
  return direction==="asc"?da-db:db-da;
 });
}
function seasons(){
 const set=new Set([feed.season,...items.map(r=>r.season),...Object.keys(feed.hotfix_coverage||{})].filter(x=>typeof x==="string"&&x));
 return [...set].sort((a,b)=>{const x=/^SS(\d+)$/i.exec(a),y=/^SS(\d+)$/i.exec(b);return x&&y?Number(y[1])-Number(x[1]):x?-1:y?1:a.localeCompare(b,"zh-CN");});
}
function latestHotfixSeason(){return seasons().find(s=>items.some(r=>r.season===s&&match(r,"hotfix")))||feed.season||"all";}
function seasonText(s){return s==="未确认"?"赛季待核实":s||"赛季待核实";}
function sourcePlatform(r){
 if(r.platform)return r.platform;
 try{const h=new URL(r.source_url).hostname;
 if(h.includes("taptap"))return "TapTap";if(h.includes("reddit"))return "Reddit";if(h.includes("steam"))return "Steam";if(h.includes("discord"))return "Discord";if(h.includes("youtube"))return "YouTube";if(h.includes("gamespress"))return "XD 英文新闻稿";if(h.includes("bilibili"))return "B站";return h.replace(/^www\./,"");}catch{return "原始来源";}
}
function typeText(r){
 if(category(r)==="rumor"){
  if(r.claim_status==="confirmed")return "传闻已证实";
  if(["refuted","debunked","false"].includes(r.claim_status))return "传闻已辟谣";
  return "未确认消息";
 }
 if(category(r)==="hotfix")return r.update_kind||"版本更新";
 if(r.statement_kind==="reply")return "官方评论回复";
 if(r.response_format==="public_qa")return "官方集中答疑";
 if(isStatement(r))return "官方发帖";
 if(r.type==="official")return "官方公告";
 return isOverseas(r)?"海外讨论":"玩家讨论";
}
function meta(r){
 const m=el("div",null,"ci-meta"),uncertain=category(r)==="rumor"&&r.claim_status!=="confirmed";
 m.append(el("span",typeText(r),uncertain?"ci-warn":"ci-type"),el("span",seasonText(r.season)),el("span",sourcePlatform(r)),el("span",r.author||"作者待核实"));
 const t=eventDate(r)===null?"发帖日期待核实 · 采集 "+dateText(r.verified_on):dateText(r.event_at||r.source_published_at);
 m.append(el("span",t));return m;
}
function notes(r,container,compact=false){
 if(isResponse(r)&&!compact)container.append(el("p",statementKind(r)==="qa"?"来源为官方集中答疑帖，非单条评论回复。":"来源为官方公开评论回复。","ci-note"));
 if(!compact&&r.quote){const b=el("blockquote",r.quote);container.append(b);}
 if(r.commitment_status)container.append(el("p","后续状态："+r.commitment_status,"ci-note"));
 if(category(r)==="rumor"){
  container.append(el("p","证据状态："+(r.confidence_note||"未经官方确认，请勿作为事实。"),"ci-note"));
  if(r.verification_gap)container.append(el("p","待核实："+r.verification_gap,"ci-note"));
 }else if(r.type==="community"&&!compact)container.append(el("p","社区讨论或作者自述，未独立验证其游戏结论。","ci-note"));
 if(!compact&&r.correction_note)container.append(el("p","更正："+r.correction_note,"ci-note"));
}
function appendResponse(r,container){
 if(r.reply_to){const context=el("div",null,"ci-reply-context");context.append(el("strong","玩家问题"),el("p",r.reply_to));container.append(context);}
 container.append(el("h5","官方回应","ci-answer-label"),el("p",r.summary,"ci-reply-answer"));
}
function mini(r,v){
 const card=el("article",null,"ci-mini");card.append(meta(r));
 const title=el("h4"),a=link(detailURL(v,v==="hotfix"?r.season:null,r.id),r.title);
 if(a)title.append(a);else title.textContent=r.title||"情报";
 card.append(title);if(isResponse(r)){appendResponse(r,card);notes(r,card,true);}else{card.append(el("p",r.summary));notes(r,card,true);}
 const original=link(r.source_url,"查看原帖 ↗","ci-source",true);if(original)card.append(original);
 return card;
}
function entry(r){
 const card=el("article",null,"ci-entry");card.id=r.id;card.append(meta(r),el("h2",r.title));
 if(isResponse(r)){appendResponse(r,card);notes(r,card,false);}else{card.append(el("p",r.summary));notes(r,card,false);}
 if(r.source_title)card.append(el("p","原帖："+r.source_title,"ci-note"));
 if(r.tags?.length)card.append(el("div",r.tags.map(t=>"#"+t).join("  "),"ci-tags"));
 const a=link(r.source_url,"查看原始出处 ↗","ci-source",true);if(a)card.append(a);
 if(Array.isArray(r.related_sources)&&r.related_sources.length){
  const rel=el("div",null,"ci-related");for(const s of r.related_sources){const b=link(s.url,s.title||"相关来源","ci-source",true);if(b)rel.append(b);}card.append(rel);
 }
 return card;
}
function coverageText(s){
 const h=feed.hotfix_coverage?.[s],count=items.filter(r=>match(r,"hotfix")&&(s==="all"||r.season===s)).length;
 if(h)return seasonText(s)+" · "+h.from+" 至 "+h.through+" · "+count+" 条更新索引。"+(h.scope||"");
 if(s==="all")return "所有已核实赛季共 "+count+" 条更新。选择赛季可查看从开服到赛季末的时间线。";
 return seasonText(s)+" · 已核实 "+count+" 条热修；尚未建立完整覆盖记录。";
}
function renderMilestones(){
 const host=q("[data-ci-milestones]");if(!host)return;
 const list=[],seen=new Set();
 for(const r of items)for(const m of r.milestones||[]){
  const k=m.title+"|"+m.at;if(seen.has(k)||!m.at)continue;seen.add(k);list.push(m);
 }
 // Prefer current/upcoming season milestones; never relabel local and overseas previews as one.
 const active=list.filter(m=>m.title.includes(feed.season||"SS15"));
 const show=(active.length?active:list).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)).slice(0,4);
 host.replaceChildren();
 for(const m of show){const node=el("div",null,"ci-milestone");let title=m.title;
  if(title==="SS15 赛季前瞻")title="SS15 中文前瞻";
  node.append(el("span",title),el("strong",dateText(m.at)),el("small","北京时间 · 官方公告"));host.append(node);}
 host.hidden=!show.length;
}
function panel(v){
 const box=el("section",null,"ci-panel");box.dataset.view=v;
 const head=el("div",null,"ci-panel-head"),body=el("div",null,"ci-panel-body"),h=el("h3",labels[v]);
 const more=link(detailURL(v),"全部 ↗","ci-more");
 head.append(h,more);box.append(head,body);
 if(v==="hotfix"){
  const select=el("select",null,"ci-season-select");select.setAttribute("aria-label","选择热修赛季");
  for(const s of seasons().filter(x=>/^SS\d+$/.test(x))){
   const count=items.filter(r=>r.season===s&&match(r,"hotfix")).length;
   const option=el("option",s+" · "+count+" 条更新");option.value=s;select.append(option);
  }
  select.value=latestHotfixSeason();const info=el("p",null,"ci-coverage"),list=el("div",null,"ci-hotfix-preview");
  function fill(){const s=select.value||latestHotfixSeason();more.href=detailURL("hotfix",s);info.textContent=coverageText(s);
   const rows=sortRows(items.filter(r=>match(r,"hotfix")&&r.season===s),"asc").slice(-3);
   list.replaceChildren();for(const row of rows)list.append(mini(row,"hotfix"));if(!rows.length)list.append(el("p",empty.hotfix,"ci-empty"));}
  select.addEventListener("change",fill);body.append(select,info,el("h4","最近更新 · 从早到晚","ci-subheading"),list);fill();return box;
 }
 const rows=sortRows(items.filter(r=>match(r,v)));
 if(v==="statements"){
  const roster=el("div",null,"ci-tracked-accounts");
  roster.append(el("span","追踪账号","ci-subheading"));
  for(const a of registry.accounts||[]){
   const n=rows.filter(r=>String(r.account_id)===String(a.id)).length;
   roster.append(link(statementURL("all",a.id),a.name+" · "+n,"ci-account-link"));
  }
  body.append(roster);
  const columns=el("div",null,"ci-statement-columns");
  const posts=el("section",null,"ci-statement-column"),responses=el("section",null,"ci-statement-column");
  for(const [kind,label,host,limit] of [["post","主动发言",posts,3],["reply","评论区回复",responses,2],["qa","集中答疑",responses,2]]){
   const matched=rows.filter(r=>statementKind(r)===kind),group=el("div",null,"ci-statement-group"),heading=el("div",null,"ci-subpanel-head");
   heading.append(el("h4",label+" · "+matched.length+" 条"),link(statementURL(kind),"查看全部 ↗","ci-more"));group.append(heading);
   for(const r of matched.slice(0,limit))group.append(mini(r,"statements"));
   if(!matched.length)group.append(el("p",kind==="reply"?"暂未取得可核实的单条评论回复直链。":kind==="qa"?"暂无已核实的集中答疑。":"暂无已核实的主动发言。","ci-empty"));
   host.append(group);
  }
  columns.append(posts,responses);
  body.append(columns);return box;
 }
 const show=rows.slice(0,v==="overseas"?3:v==="official"?3:2);
 for(const r of show)body.append(mini(r,v));
 if(!show.length)body.append(el("p",empty[v],"ci-empty"));
 return box;
}
function renderHome(){
 const grid=q("[data-ci-home-grid]");grid.replaceChildren();
 for(const v of ["statements","official","overseas","hotfix","domestic","rumor"])grid.append(panel(v));
 q("[data-ci-status]").textContent="共 "+items.length+" 条情报 · 最近核对 "+dateText(feed.verified_on)+"。发帖日期未核实的海外讨论单独标注。";
}
function selectOptions(id,values,first,format=x=>x){
 const s=$(id);s.replaceChildren();
 const a=el("option",first);a.value="all";s.append(a);
 for(const v of values){const a=el("option",format(v));a.value=v;s.append(a);}
}
function renderSources(){
 const accounts=$("ci-accounts"),sources=$("ci-sources");
 for(const a of registry.accounts||[]){
  const card=el("div",null,"ci-account-card"),name=link(a.url,a.name+" ↗","ci-source",true);
  if(name)card.append(name);card.append(el("p",a.verified_as||"身份待核实"));accounts.append(card);
 }
 for(const s of registry.sources||[]){
  const card=el("div",null,"ci-source-row"),a=s.url?link(s.url,s.label+" ↗","ci-source",true):null;
  card.append(a||el("strong",s.label));card.append(el("p",s.coverage||"覆盖状态待核实"));sources.append(card);
 }
}
function setView(v,reset=true){
 view=Object.prototype.hasOwnProperty.call(labels,v)?v:"all";
 for(const b of q("[data-ci-tabs]").querySelectorAll("[data-view]"))b.setAttribute("aria-pressed",String(b.dataset.view===view));
 $("ci-account-wrap").hidden=view!=="statements";$("ci-statement-wrap").hidden=view!=="statements";
 if(reset){
  season=view==="hotfix"?latestHotfixSeason():"all";account="all";statement="all";order=view==="hotfix"?"asc":"desc";
  $("ci-season").value=season;$("ci-account").value=account;$("ci-statement").value=statement;$("ci-order").value=order;
 }
}
function renderFull(){
 const filtered=items.filter(r=>{
  if(!match(r,view)||(season!=="all"&&r.season!==season))return false;
  if(view==="statements"&&account!=="all"&&String(r.account_id)!==account)return false;
  if(view==="statements"&&statement!=="all"&&statementKind(r)!==statement)return false;
  const hay=[r.title,r.summary,r.author,r.season,r.source_title,r.reply_to,r.quote,r.platform,...(r.tags||[])].join(" ").toLowerCase();
  return !query||hay.includes(query);
 });
 const rows=sortRows(filtered,order),host=$("ci-feed");
 host.replaceChildren();
 if(view==="hotfix"&&season==="all"){
  for(const s of seasons().filter(x=>rows.some(r=>r.season===x))){
   const group=el("section",null,"ci-archive-group"),heading=el("header",null,"ci-archive-heading");
   heading.append(el("h2",seasonText(s)),el("p",coverageText(s)));group.append(heading);
   for(const r of rows.filter(r=>r.season===s))group.append(entry(r));host.append(group);
  }
 }else for(const r of rows)host.append(entry(r));
 if(!rows.length)host.append(el("p",view==="statements"&&statement==="reply"?"尚未取得可核实的公开回复直链；请切换主动发帖查看已有内容。":empty[view]||empty.all,"ci-entry ci-empty"));
 const cov=$("ci-coverage");cov.hidden=view!=="hotfix";if(view==="hotfix"){
  cov.replaceChildren(el("span",coverageText(season)));
  const source=feed.hotfix_coverage?.[season]?.source_url;
  if(source){const a=link(source,"官方更新合集 ↗","ci-source",true);if(a)cov.append(el("span"," · "),a);}
 }
 const archive=$("ci-archive-seasons");if(archive){
  archive.hidden=view!=="hotfix";archive.replaceChildren();
  if(view==="hotfix")for(const s of ["all",...seasons().filter(x=>/^SS\d+$/.test(x))]){
   const count=items.filter(r=>match(r,"hotfix")&&(s==="all"||r.season===s)).length;
   const b=el("button",(s==="all"?"全部赛季":s)+" · "+count+" 条");b.type="button";b.setAttribute("aria-pressed",String(s===season));
   b.addEventListener("click",()=>{season=s;$("ci-season").value=s;renderFull();});archive.append(b);
  }
 }
 q("[data-ci-status]").textContent=labels[view]+" · "+rows.length+" 条 · 最近核对 "+dateText(feed.verified_on)+" · 北京时间";
}
function initFull(){
 const params=new URLSearchParams(location.search);
 const ss=seasons();
 selectOptions("ci-season",ss,"全部赛季",seasonText);
 selectOptions("ci-account",(registry.accounts||[]).map(a=>String(a.id)),"全部追踪账号",id=>registry.accounts.find(a=>String(a.id)===id)?.name||id);
 setView(params.get("view")||"all");
 const requested=params.get("season");
 if(requested&&ss.includes(requested)){season=requested;$("ci-season").value=season;}
 if(view==="statements"){
  const kind=params.get("statement"),id=params.get("account");
  if(["post","reply","qa"].includes(kind)){statement=kind;$("ci-statement").value=kind;}
  if(id&&accountIds.has(id)){account=id;$("ci-account").value=id;}
 }
 q("[data-ci-tabs]").addEventListener("click",e=>{const b=e.target.closest("[data-view]");if(!b)return;setView(b.dataset.view);renderFull();});
 $("ci-season").addEventListener("change",e=>{season=e.target.value;renderFull();});
 $("ci-account").addEventListener("change",e=>{account=e.target.value;renderFull();});
 $("ci-statement").addEventListener("change",e=>{statement=e.target.value;renderFull();});
 $("ci-order").addEventListener("change",e=>{order=e.target.value;renderFull();});
 $("ci-query").addEventListener("input",e=>{query=e.target.value.trim().toLowerCase();renderFull();});
 renderSources();renderFull();
 if(location.hash){
  let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}
  const row=items.find(r=>r.id===id);
  if(row&&!$(id)){setView("all");renderFull();}
  $(id)?.scrollIntoView?.({block:"start"});
 }
}
async function start(){
 try{
  const [dr,sr]=await Promise.all([fetch(new URL("data.json",base),{cache:"no-cache"}),fetch(new URL("sources.json",base),{cache:"no-cache"})]);
  if(!dr.ok||!sr.ok)throw Error("fetch failed");
  feed=await dr.json();registry=await sr.json();
  if(feed.schema_version!==1||!Array.isArray(feed.items))throw Error("invalid data");
  items=feed.items;accountIds=new Set((registry.accounts||[]).map(a=>String(a.id)));
  renderMilestones();if(isHome)renderHome();else initFull();
 }catch(e){q("[data-ci-status]").textContent="情报暂时无法加载，请刷新重试。";console.warn("Council intelligence",e);}
}
start();
})();
