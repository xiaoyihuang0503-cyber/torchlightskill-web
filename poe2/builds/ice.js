(()=>{const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
let kind='全部',term=$('#find'),cards=all('.skill'),toggle=$('#all');
function btn(){toggle.textContent=cards.filter(n=>!n.hidden).every(n=>n.open)?'全部收起':'全部展开'}
function filter(){const q=term.value.trim().toLowerCase().replace(/\s/g,'');cards.forEach(el=>{el.hidden=!(kind==='全部'||kind===el.dataset.type)||!el.dataset.search.replace(/\s/g,'').toLowerCase().includes(q);if(q&&!el.hidden)el.open=true});$('#missing').hidden=cards.some(n=>!n.hidden);all('[data-kind]').forEach(n=>n.setAttribute('aria-pressed',n.dataset.kind===kind));btn()}
all('[data-kind]').forEach(el=>el.onclick=()=>{kind=el.dataset.kind;term.value='';filter()});term.oninput=()=>{kind='全部';filter()};toggle.onclick=()=>{let v=toggle.textContent==='全部展开';cards.filter(n=>!n.hidden).forEach(n=>n.open=v);btn()};cards.forEach(c=>c.ontoggle=btn);filter();
let to;const toast=t=>{$('#toast').textContent=t;clearTimeout(to);to=setTimeout(()=>$('#toast').textContent='',2100)};
all('[data-copy]').forEach(b=>b.onclick=async()=>{let t=b.dataset.copy;try{await navigator.clipboard.writeText(t);toast('已复制')}catch{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();if(ok)toast('已复制');else prompt('选择并复制',t)}});
const dlg=$('dialog');all('[data-zoom],[data-map]').forEach(b=>b.onclick=()=>{const node=b.firstElementChild.cloneNode(true);node.removeAttribute('id');$('#preview').replaceChildren(node);$('#zoomTitle').textContent=node.alt||'92 级天赋路线';dlg.showModal()});$('#close').onclick=()=>dlg.close();dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
})();
