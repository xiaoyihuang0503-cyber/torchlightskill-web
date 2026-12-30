"use strict";
(function(){
 const $=id=>document.getElementById(id);
 const labels={official:"官方公告",developer:"暗鸦答疑",community:"社区讨论"};
 const accountIds=new Set();
 let items=[],kind="all",verified="";
 function el(tag,content,className){const node=document.createElement(tag);if(className)node.className=className;if(content!=null)node.textContent=content;return node;}
 function link(url,label,className){let parsed;try{parsed=new URL(url);}catch{return null;}if(parsed.protocol!=="https:")return null;const a=el("a",label,className);a.href=parsed.href;a.rel="noopener noreferrer";a.target="_blank";return a;}
 function date(value){if(/^\d{4}-\d{2}-\d{2}$/.test(value||""))return value;const d=new Date(value);return Number.isNaN(d.getTime())?"时间未核实":new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false}).format(d);}
 function render(){
 const q=$("query").value.trim().toLowerCase();
 const found=items.filter(r=>(kind==="all"||kind==="accounts"&&accountIds.has(r.account_id)||r.type===kind)&&(!q||[r.title,r.summary,r.author,r.season,...(r.tags||[])].join(" ").toLowerCase().includes(q))).sort((a,b)=>String(b.event_at).localeCompare(String(a.event_at)));
 $("feed").replaceChildren();
 $("state").textContent="已核对 "+verified+" · "+found.length+" 条情报 · 北京时间";
 for(const r of found){
 const card=el("article",null,"entry");card.id=r.id;
 const meta=el("div",null,"entry-meta");meta.append(el("span",labels[r.type]||"情报","kind"),el("span",r.season||""),el("span",r.author||"作者待确认"),el("time",date(r.event_at)));
 card.append(meta,el("h2",r.title),el("p",r.summary));
 if(r.type==="community")card.append(el("p","玩家观点或讨论，尚不代表官方确认。","tags"));
 if(r.tags?.length)card.append(el("div",r.tags.map(t=>"#"+t).join("  "),"tags"));
 const source=link(r.source_url,"原始出处 ↗","source");if(source)card.append(source);
 $("feed").append(card);
 }
 if(!found.length)$("feed").append(el("p","暂无符合条件的已核对内容。","entry"));
 }
 async function start(){
 try{
 const [feedRes,regRes]=await Promise.all([fetch("./data.json",{cache:"no-cache"}),fetch("./sources.json",{cache:"no-cache"})]);
 if(!feedRes.ok||!regRes.ok)throw Error("Unable to load feed");
 const feed=await feedRes.json(),registry=await regRes.json();
 if(feed.schema_version!==1||!Array.isArray(feed.items))throw Error("Unexpected feed schema");
 items=feed.items;verified=feed.verified_on;
 for(const a of registry.accounts||[]){accountIds.add(a.id);const node=link(a.url,a.name+" ↗");if(node){node.append(el("small",a.verified_as));$("accounts").append(node);}}
 const seen=new Set();for(const row of items){for(const m of row.milestones||[]){if(seen.has(m.at))continue;seen.add(m.at);const node=el("div",null,"milestone");node.append(el("small",m.title),el("strong",date(m.at)),el("small","北京时间 · 官方公布"));$("milestones").append(node);}}
 render();
 }catch(e){$("state").textContent="资讯暂时无法加载，请刷新页面重试。";}
 }
 for(const b of document.querySelectorAll("[data-filter]"))b.addEventListener("click",()=>{kind=b.dataset.filter;document.querySelectorAll("[data-filter]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));render();});
 $("query").addEventListener("input",render);start();
})();
