/* Shared data-driven desk for the Council homepage and the full archive.
 * Content updates come exclusively from the news feed; no separate home-page data.
 */
"use strict";
const BASE=new URL("./",import.meta.url);
const TABS=[["latest","最新资讯"],["crow","暗鸦发言"],["hotfix","赛季热修"],["community","社区讨论"],["rumor","小道消息"],["all","全部"]];
const REGIONS={CN:"国服",global:"国际服"};
const CLAIMS={confirmed:"官方已确认",implemented:"已实装",announced:"已公告",planned:"计划中",considering:"考虑中",unconfirmed:"未证实",refuted:"已辟谣",disputed:"存在争议",community:"玩家反馈"};
const dateLabel=(value,short=false)=>{
 if(/^\d{4}-\d{2}-\d{2}$/.test(value||""))return short?value.slice(5).replace("-","/"):value;
 const d=new Date(value);if(!Number.isFinite(d.getTime()))return "时间未核实";
 const options={timeZone:"Asia/Shanghai",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"};
 if(!short)options.year="numeric";
 return new Intl.DateTimeFormat("zh-CN",options).format(d);
};
function timeValue(value){const s=String(value||"");return Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(s)?s+"T00:00:00+08:00":s)||0;}
function isHotfix(r){return r.category==="hotfix"||(!r.category&&r.type==="official"&&(r.tags||[]).includes("热修"));}
function isRumor(r){return r.category==="rumor"||r.type==="rumor";}
function sourceURL(raw){try{const u=new URL(raw);return u.protocol==="https:"?u.href:null;}catch{return null;}}
function displayText(raw){if(typeof raw==="string")return raw;if(raw&&typeof raw==="object")return raw.summary||raw.text||raw.title||"";return "";}
function modelFrom(feed,registry){
 if(feed.schema_version!==1||!Array.isArray(feed.items))throw Error("Unsupported feed");
 const records=feed.items.filter(r=>r&&typeof r.id==="string"&&typeof r.title==="string"&&sourceURL(r.source_url));
 const accounts=(registry?.accounts||[]).filter(a=>a&&typeof a.id==="string"&&typeof a.name==="string");
 const accountIds=new Set(accounts.map(a=>a.id));
 const isCrow=r=>!isHotfix(r)&&!isRumor(r)&&accountIds.has(String(r.account_id||""))&&(r.type==="official"||r.type==="developer");
 const isCommunity=r=>r.type==="community"&&!isRumor(r);
 const isLatest=r=>r.type==="official"&&!isHotfix(r)&&!isRumor(r);
 const inTab=(r,tab)=>tab==="all"||tab==="latest"&&isLatest(r)||tab==="crow"&&isCrow(r)||tab==="hotfix"&&isHotfix(r)||tab==="community"&&isCommunity(r)||tab==="rumor"&&isRumor(r);
 const seasonNames=new Set([feed.season,...records.map(r=>r.season),...Object.keys(feed.hotfix_coverage||{})].filter(s=>/^SS\d+$/i.test(s||"")));
 const seasons=[...seasonNames].sort((a,b)=>Number(b.slice(2))-Number(a.slice(2)));
 const hotfixSeasons=seasons.filter(s=>records.some(r=>r.season===s&&isHotfix(r)));
 return{feed,records,accounts,accountIds,isCrow,isCommunity,isLatest,inTab,seasons,hotfixSeasons};
}
function queryRecords(model,filter){
 const {tab="latest",season="all",region="all",account="all",statement="all",order="asc",query=""}=filter;
 const search=String(query||"").trim().toLocaleLowerCase();
 let list=model.records.filter(r=>model.inTab(r,tab)&&
  (season==="all"||r.season===season)&&(region==="all"||r.region===region)&&
  (tab!=="crow"||account==="all"||String(r.account_id)===account)&&
  (tab!=="crow"||statement==="all"||r.statement_kind===statement)&&
  (!search||[r.title,r.summary,r.author,r.season,displayText(r.reply_to),r.original_quote,r.quote,r.source_title,...(r.tags||[])].join(" ").toLocaleLowerCase().includes(search)));
 const asc=tab==="hotfix"&&order!=="desc";
 return list.sort((a,b)=>(asc?1:-1)*(timeValue(a.event_at)-timeValue(b.event_at))||a.id.localeCompare(b.id));
}
function inferredTab(model,r){return isRumor(r)?"rumor":isHotfix(r)?"hotfix":model.isCrow(r)?"crow":model.isCommunity(r)?"community":model.isLatest(r)?"latest":"all";}
function getMilestones(model,now=Date.now()){
 const unique=new Map();
 for(const r of model.records)if(r.type==="official"&&!isRumor(r))for(const m of r.milestones||[]){
  if(m.title&&timeValue(m.at))unique.set(m.title+"|"+m.at,{...m,season:r.season,source_url:r.source_url});
 }
 const all=[...unique.values()].sort((a,b)=>timeValue(a.at)-timeValue(b.at));
 const future=all.filter(m=>timeValue(m.at)>=now);
 return (future.length?future:all.slice(-3)).slice(0,3);
}
function el(tag,content,cls){const n=document.createElement(tag);if(cls)n.className=cls;if(content!==null&&content!==undefined)n.textContent=String(content);return n;}
function aLink(href,label,cls,external=false){
 const url=external?sourceURL(href):String(href||"");if(!url)return null;
 const a=el("a",label,cls);a.href=url;
 if(external){a.target="_blank";a.rel="noopener noreferrer";}
 return a;
}
function archiveURL(params={},id=""){
 const u=new URL("./",BASE);for(const [k,v] of Object.entries(params))if(v!=null&&v!=="")u.searchParams.set(k,v);
 if(id)u.hash=id;return u.href;
}
function archiveRecord(model,r){return archiveURL({tab:inferredTab(model,r),season:r.season||"all"},r.id);}
function appendLink(node,href,label,cls,external=false){const a=aLink(href,label,cls,external);if(a)node.append(a);}
function topicLabel(r){
 if(isRumor(r))return "小道消息";
 if(isHotfix(r))return "热修"+(r.update_kind?" · "+r.update_kind:"");
 if(r.type==="community")return "玩家讨论";
 if(r.statement_kind==="reply")return "官方回复";
 if(r.statement_kind==="post")return "官方发帖";
 return r.type==="official"?"官方公告":r.type==="developer"?"官方发言":"资讯";
}
function stateLabel(r){
 if(isRumor(r))return r.claim_status==="confirmed"?"已证实":r.claim_status==="refuted"?"已辟谣":"未获官方确认";
 if(r.type==="community")return "玩家观点";
 return CLAIMS[r.claim_status]||"";
}
function recordMeta(r,short=false){
 const m=el("div",null,"intel-meta");
 for(const value of [r.season,topicLabel(r),r.author,dateLabel(r.event_at,short),REGIONS[r.region]])if(value)m.append(el("span",value));
 return m;
}
function empty(text){return el("p",text,"intel-empty");}
function renderMilestones(root,model){
 const target=root.querySelector("[data-intel-milestones]");if(!target)return;target.replaceChildren();
 for(const m of getMilestones(model)){
  const node=el("article",null,"intel-milestone");
  node.append(el("span",m.title,"intel-milestone-label"),el("strong",dateLabel(m.at,true),"intel-milestone-time"));
  node.append(el("small",timeValue(m.at)<Date.now()?"已公布日程 · 北京时间":"官方日程 · 北京时间"));
  appendLink(node,m.source_url,"原公告 ↗","intel-inline-link",true);target.append(node);
 }
 if(!target.children.length)target.hidden=true;else target.hidden=false;
}
function renderPreview(model,r,full=false){
 const row=el("article",null,"intel-preview");
 row.append(recordMeta(r,true));
 const title=el("h4");appendLink(title,archiveRecord(model,r),r.title,"intel-record-link");row.append(title);
 if(r.statement_kind==="reply")row.append(el("p","回复问题："+(displayText(r.reply_to)||"原问题上下文待补证"),"intel-context"));
 if(full||r.statement_kind==="reply"||isRumor(r)){
  row.append(el("p",r.summary||"","intel-summary"));
  if(isRumor(r))row.append(el("p",stateLabel(r)+" · "+(displayText(r.confidence_reason)||displayText(r.evidence_note)||"请勿当成官宣。"),"intel-caution"));
 }
 return row;
}
function panel(title,href,linkLabel="查看全部 ↗"){
 const node=el("section",null,"intel-panel"),head=el("header",null,"intel-panel-head");
 head.append(el("h3",title));appendLink(head,href,linkLabel,"intel-panel-link");node.append(head);return node;
}
function renderHome(root,model){
 const host=root.querySelector("[data-intel-home]");
 const latest=panel("最新资讯",archiveURL({tab:"latest"}));
 const news=queryRecords(model,{tab:"latest"}).slice(0,3);
 if(news.length)news.forEach((r,i)=>latest.append(renderPreview(model,r,i===0)));else latest.append(empty("暂无已核验的新赛季公告。"));
 const crow=panel("暗鸦说了什么",archiveURL({tab:"crow"}),"发言档案 ↗");
 const people=model.accounts.map(a=>a.name).join("、");
 if(people)crow.append(el("p","追踪："+people,"intel-account-line"));
 const statements=queryRecords(model,{tab:"crow"});
 const posts=statements.filter(r=>r.statement_kind!=="reply").slice(0,2),replies=statements.filter(r=>r.statement_kind==="reply").slice(0,2);
 for(const [name,rows,kind,message] of [["最近发帖",posts,"post","暂无已核验的主动发帖。"],["最近回复",replies,"reply","暂未取得可核验的公开回复原文。"]]){
  const group=el("div",null,"intel-subgroup");const head=el("div",null,"intel-subhead");
  head.append(el("strong",name));appendLink(head,archiveURL({tab:"crow",statement:kind}),"更多 ↗","intel-inline-link");group.append(head);
  if(rows.length)rows.forEach(r=>group.append(renderPreview(model,r,true)));else group.append(empty(message));crow.append(group);
 }
 const hotfix=panel("赛季热修",archiveURL({tab:"hotfix",season:model.hotfixSeasons[0]||model.seasons[0]||"all"}),"完整时间线 ↗");
 const choose=el("select",null,"intel-home-season");choose.setAttribute("aria-label","选择热修赛季");
 for(const s of model.seasons){const option=el("option",s);option.value=s;choose.append(option);}
 choose.value=model.hotfixSeasons[0]||model.seasons[0]||"";
 hotfix.append(choose);
 const hotList=el("div",null,"intel-hotfix-preview");hotfix.append(hotList);
 const showHotfix=()=>{
  const season=choose.value||"all",rows=queryRecords(model,{tab:"hotfix",season,order:"desc"});
  hotList.replaceChildren(el("p",season+" · 已收录 "+rows.length+" 个更新时刻","intel-hotfix-count"));
  const c=model.feed.hotfix_coverage?.[season];
  if(c)hotList.append(el("p","核验范围："+(c.from||"—")+" 至 "+(c.through||"—"),"intel-context"));
  if(rows.length)rows.slice(0,3).forEach(r=>hotList.append(renderPreview(model,r)));else hotList.append(empty("该赛季暂无已核验热修记录。"));
  const link=hotfix.querySelector(".intel-panel-link");if(link)link.href=archiveURL({tab:"hotfix",season});
 };choose.addEventListener("change",showHotfix);showHotfix();
 const community=panel("中外社区讨论",archiveURL({tab:"community"}));
 for(const [region,label] of [["CN","国服"],["global","国际服"]]){
  const rows=queryRecords(model,{tab:"community",region}).slice(0,1);const group=el("div",null,"intel-subgroup");const head=el("div",null,"intel-subhead");
  head.append(el("strong",label));appendLink(head,archiveURL({tab:"community",region}),"更多 ↗","intel-inline-link");group.append(head);
  if(rows.length)rows.forEach(r=>group.append(renderPreview(model,r,true)));else group.append(empty("暂无已核验讨论。"));community.append(group);
 }
 const rumor=panel("小道消息",archiveURL({tab:"rumor"}),"传闻档案 ↗");rumor.classList.add("intel-rumor");
 rumor.append(el("p","仅收录有公开出处的游戏相关传闻，未证实与已辟谣分开标记。","intel-caution"));
 const rumors=queryRecords(model,{tab:"rumor"}).slice(0,2);
 if(rumors.length)rumors.forEach(r=>rumor.append(renderPreview(model,r,true)));else rumor.append(empty("目前没有达到收录条件的传闻。"));
 host.replaceChildren(latest,crow,hotfix,community,rumor);
}
function archiveCard(model,r){
 const card=el("article",null,"intel-entry");card.id=r.id;
 card.append(recordMeta(r));
 const status=stateLabel(r);
 if(status)card.append(el("span",status,"intel-claim"+(isRumor(r)?" intel-claim-rumor":"")));
 card.append(el("h2",r.title));
 if(r.statement_kind==="reply")card.append(el("p","回复问题："+(displayText(r.reply_to)||"原问题上下文待补证"),"intel-context"));
 const quote=displayText(r.original_quote||r.quote);
 if(quote&&model.isCrow(r)){const b=el("blockquote",quote,"intel-quote");card.append(el("p","原话摘录","intel-context"),b);}
 card.append(el("p",r.summary||"","intel-summary"));
 if(isRumor(r)){
  const evidence=displayText(r.confidence_reason)||displayText(r.evidence_note);
  const pending=displayText(r.verification_needed)||displayText(r.unverified_points);
  card.append(el("p","传闻状态："+stateLabel(r)+(evidence?"。依据："+evidence:"。仅为公开社区线索。")+(pending?" 待核实："+pending:""),"intel-caution"));
 }
 if(r.correction_note)card.append(el("p","更正："+displayText(r.correction_note),"intel-context"));
 if(r.tags?.length)card.append(el("p",r.tags.map(t=>"#"+t).join("  "),"intel-tags"));
 const foot=el("div",null,"intel-entry-foot");
 appendLink(foot,r.source_url,r.statement_kind==="reply"?"查看原回复 ↗":"查看原始出处 ↗","intel-source",true);
 for(const s of r.related_sources||[])appendLink(foot,s.url,s.title||"补充出处 ↗","intel-inline-link",true);
 const dates=[r.source_published_at?"原帖发布 "+dateLabel(r.source_published_at):"",r.verified_on?"核验 "+r.verified_on:""].filter(Boolean).join(" · ");
 if(dates)foot.append(el("small",dates));card.append(foot);return card;
}
function renderAccounts(root,model){
 const host=root.querySelector("[data-intel-accounts]");if(!host)return;host.replaceChildren(el("h2","官方账号追踪"),el("p","账号身份以公开认证名单为准，具体岗位未经核实不推断。","intel-context"));
 const grid=el("div",null,"intel-accounts");
 for(const a of model.accounts){
  const row=el("div",null,"intel-account");row.append(el("strong",a.name),el("small",a.verified_as||"公开账号"));
  appendLink(row,archiveURL({tab:"crow",account:a.id}),"查发帖和回复 ↗","intel-inline-link");
  appendLink(row,a.url,"原始主页 ↗","intel-inline-link",true);grid.append(row);
 }
 if(!grid.children.length)grid.append(empty("账号名单暂不可读取。"));host.append(grid);
}
function mountArchive(root,model){
 const controls=Object.fromEntries([...root.querySelectorAll("[data-intel-filter]")].map(n=>[n.dataset.intelFilter,n]));
 const params=new URLSearchParams(location.search);
 let hashId="";try{hashId=decodeURIComponent(location.hash.slice(1));}catch{}
 const target=model.records.find(r=>r.id===hashId);
 let tab=TABS.some(([id])=>id===params.get("tab"))?params.get("tab"):target?inferredTab(model,target):"latest";
 for(const s of model.seasons){const n=el("option",s);n.value=s;controls.season.append(n);}
 for(const a of model.accounts){const n=el("option",a.name);n.value=a.id;controls.account.append(n);}
 const valid=(n,value,fallback)=>Array.from(n.options||[]).some(o=>o.value===value)?value:fallback;
 controls.season.value=valid(controls.season,params.get("season"),target?.season&&model.seasons.includes(target.season)?target.season:tab==="hotfix"?model.hotfixSeasons[0]||"all":"all");
 for(const key of ["region","account","statement","order"])controls[key].value=valid(controls[key],params.get(key),key==="order"?"asc":"all");
 controls.query.value=params.get("q")||"";
 const nav=root.querySelector("[data-intel-tabs]");
 for(const [key,label] of TABS){
  const b=el("button",label+" "+model.records.filter(r=>model.inTab(r,key)).length);b.type="button";b.dataset.tab=key;
  b.addEventListener("click",()=>{tab=key;if(key==="hotfix"&&controls.season.value==="all")controls.season.value=model.hotfixSeasons[0]||"all";render(true);});nav.append(b);
 }
 function render(updateURL=false){
  nav.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tab===tab)));
  root.querySelector("[data-intel-account-wrap]").hidden=tab!=="crow";
  root.querySelector("[data-intel-statement-wrap]").hidden=tab!=="crow";
  root.querySelector("[data-intel-order-wrap]").hidden=tab!=="hotfix";
  const filters={tab};for(const [key,n] of Object.entries(controls))filters[key]=n.value;
  const records=queryRecords(model,filters),host=root.querySelector("[data-intel-feed]"),coverage=root.querySelector("[data-intel-coverage]");
  root.querySelector("[data-intel-state]").textContent="已核对 "+(model.feed.verified_on||"—")+" · "+records.length+" 条 · 北京时间";
  host.replaceChildren();coverage.replaceChildren();
  if(tab==="hotfix"){
   const seasons=filters.season==="all"?model.seasons:[filters.season];
   for(const s of seasons){
    const rows=records.filter(r=>r.season===s);const c=model.feed.hotfix_coverage?.[s];
    if(filters.season==="all"&&!rows.length&&!c)continue;
    const group=el("section",null,"intel-season-group");
    group.append(el("h2",s+" · 热修时间线（"+rows.length+" 条）","intel-season-title"));
    const info=el("div",null,"intel-coverage");
    if(c){info.append(el("p","已核验范围："+(c.from||"—")+" 至 "+(c.through||"—")+"。"+(c.scope||"覆盖情况以已取得的来源为准。")));appendLink(info,c.source_url,"核对官方合集 ↗","intel-source",true);}
    else info.append(el("p","该赛季的完整覆盖情况尚待核实。"));
    group.append(info);
    if(rows.length)rows.forEach(r=>group.append(archiveCard(model,r)));else group.append(empty("该赛季暂未取得符合当前筛选的热修记录。"));host.append(group);
   }
  }else{
   if(tab==="rumor")coverage.append(el("p","以下内容来自公开讨论或传闻，状态标记优先于标题；未经证实的消息不作为游戏事实。","intel-caution"));
   if(tab==="crow")coverage.append(el("p","此处只展示已核实账号的主动发言和回复。热修公告单独在赛季热修中归档。","intel-context"));
   records.forEach(r=>host.append(archiveCard(model,r)));
  }
  if(!host.children.length)host.append(empty(tab==="crow"&&filters.statement==="reply"?"暂未取得符合筛选的公开回复原文；这不代表官方没有回复。":"暂无符合当前筛选的已核验内容。"));
  if(updateURL){
   const u=new URL(location.href);u.hash="";u.searchParams.set("tab",tab);
   for(const [k,v] of Object.entries(filters)){if(k==="tab")continue;const relevant=k==="account"||k==="statement"?tab==="crow":k==="order"?tab==="hotfix":true;const param=k==="query"?"q":k;
    if(relevant&&v&&v!=="all")u.searchParams.set(param,v);else u.searchParams.delete(param);}
   history.replaceState(null,"",u.href);
  }
 }
 for(const [key,n] of Object.entries(controls))n.addEventListener(key==="query"?"input":"change",()=>render(true));
 renderAccounts(root,model);render();
 if(target){const n=document.getElementById(target.id);if(n)requestAnimationFrame(()=>n.scrollIntoView({block:"start",behavior:"auto"}));}
}
async function startDesk(){
 const root=document.querySelector("[data-intel-view]");if(!root)return;
 try{
  const read=async name=>{const r=await fetch(new URL(name,BASE),{cache:"no-cache"});if(!r.ok)throw Error(name+" unavailable");return r.json();};
  const [feed,registry]=await Promise.all([read("data.json"),read("sources.json").catch(()=>null)]);
  const model=modelFrom(feed,registry);renderMilestones(root,model);
  if(root.dataset.intelView==="home"){
   renderHome(root,model);root.querySelector("[data-intel-state]").textContent="最近核验 "+(feed.verified_on||"—")+" · 已收录 "+model.records.length+" 条";
  }else mountArchive(root,model);
 }catch(error){
  console.warn("Council intelligence desk unavailable",error);
  const status=root.querySelector("[data-intel-state]");if(status)status.textContent="资讯暂时无法加载，请刷新后重试。";
 }
}
startDesk();
