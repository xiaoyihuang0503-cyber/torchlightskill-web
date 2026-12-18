/* Only the reviewed edition is priced. Never promote a stale or unidentified edition. */
(() => {
  'use strict';
  const config = document.currentScript.dataset;
  const url = new URL('pulse.json',document.currentScript.src);
  const fresh = (t,h) => {
    const age=Date.now()-Date.parse(t);
    return Number.isFinite(age) && age>=-600000 && age<h*3600000;
  };
  async function read(signal) {
    const r=await fetch(url,{cache:'no-store',credentials:'omit',signal});
    if(!r.ok) throw new Error('season');
    const meta=await r.json();
    if (!meta.edition || !meta.active) throw new Error('season');
    return meta;
  }
  async function resolve(raw,signal){
    let pulse=null;
    try {pulse=await read(signal)} catch {}
    const known=pulse && fresh(pulse.checkedAt,48) && pulse.edition===raw.league;
    const current=known && pulse.active===raw.league;
    for(const row of [raw.edition, ...raw.routes]) {
      row.validity=current?'current':known?'history':'unknown';
      row.seasonTag=current?'本赛季有效':known?'历史参考':'赛季待核';
    }
    if(!current){
      raw.archives=[...(raw.archives||[]),...raw.community.map(g=>({...g,validity:known?'history':'unknown',
        seasonTag:known?'历史参考':'赛季待核',netDph:null,related:[],prices:[],authors:0,published:''}))];
      raw.community=[];raw.quotes=[];raw.routes=[];
      raw.league=known?pulse.active:'赛季待核';raw.season=null;
      raw.warning=known?'已换季，旧攻略转入历史参考。':'赛季暂时无法核实，刷法可在历史参考查看。';
      raw.communityAt=null;
      return raw;
    }
    const hot=fresh(pulse.newsAt,72);
    raw.communityAt=hot?pulse.newsAt:null;
    raw.scanWarning=hot?'':'热度待更新';
    for (const card of raw.community) {
      const activity=hot?pulse.topics?.[card.id]:null;
      card.authors=activity && fresh(activity.recent,168) && Number.isSafeInteger(activity.count) ? activity.count:0;
      card.published=card.authors?activity.recent:'';
      card.validity='current';
      card.seasonTag='本赛季有效';
    }
    raw.community.sort((a,b)=>(Date.parse(b.published)||0)-(Date.parse(a.published)||0));
    return raw;
  }
  window.readPublicEdition=resolve;
  if(config.catalog){
    const mark=async()=>{
      const pulse=await read().catch(()=>null);
      const status=pulse && fresh(pulse.checkedAt,48) && pulse.edition===config.catalog ?
        (pulse.active===config.catalog?'本赛季有效':'历史参考'):'赛季待核';
      for(const e of document.querySelectorAll('[data-edition-label]')) e.textContent=config.catalog+' · '+status;
    };
    mark(); setInterval(mark,300000);
  }
})();
