'use strict';
(()=>{
const $=(s,e=document)=>e.querySelector(s), all=(s,e=document)=>Array.from(e.querySelectorAll(s)), key='wb:'+store.slug+':v1', products=store.ps, find=id=>products.find(p=>p.id===id);
let bag={},saved=[],timer;
try{
 const state=JSON.parse(localStorage.getItem(key)||'{}');
 saved=Array.isArray(state.saved)?[...new Set(state.saved.filter(find))]:[];
 bag=Object.fromEntries(Object.entries(state.bag||{}).filter(([id,n])=>find(id)&&Number.isInteger(n)&&n>0&&n<=99));
}catch{}
function notify(message){let t=$('.toast');t.textContent=message;t.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('show'),2400)}
function sync(save=true){
 if(save)try{localStorage.setItem(key,JSON.stringify({saved,bag}))}catch{notify('Storage is unavailable in this browser.')}
 for(let [k,v] of [['bag',Object.values(bag).reduce((a,b)=>a+b,0)],['saved',saved.length]])$('[data-count="'+k+'"]').textContent=v||'';
 all('[data-like]').forEach(b=>b.setAttribute('aria-pressed',saved.includes(b.dataset.like)));
 if($('.saved')){
  all('.card').forEach(c=>c.hidden=!saved.includes(c.dataset.id));
  $('.empty').hidden=saved.length!==0;
 }
 if($('.basket'))renderBag();
}
const toggle=$('.mobile');
function menu(v){toggle.setAttribute('aria-expanded',String(v));$('#nav').classList.toggle('open',v)}
toggle.onclick=()=>menu(!$('#nav').classList.contains('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
document.addEventListener('click',e=>{if(!e.target.closest('header'))menu(false)});
all('[data-like]').forEach(b=>b.onclick=()=>{
 let id=b.dataset.like,liked=saved.includes(id);
 saved=liked?saved.filter(x=>x!==id):saved.concat(id);
 notify(liked?'Removed from saved':'Saved for later'); sync()
});
const add=$('[data-add]');
if(add)add.onclick=()=>{let id=add.dataset.add;bag[id]=Math.min((bag[id]||0)+1,99);sync();add.textContent='View bag →';add.onclick=()=>location.assign('bag.html');notify('Added to your bag')};
if($('.zoom')){
 const dialog=$('dialog');
 $('.zoom').onclick=()=>{if(!dialog.querySelector('img')){let im=$('.zoom img').cloneNode();im.sizes='95vw';dialog.append(im)}dialog.showModal()};
 dialog.onclick=()=>dialog.close()
}
let slide=0;
all('[data-shift]').forEach(b=>b.onclick=()=>{
 slide=(slide+Number(b.dataset.shift)+products.length)%products.length;
 all('[data-slide]').forEach(a=>{
  const p=products[(slide+Number(a.dataset.slide))%products.length],image=$('img',a),path='images/'+p.id;
  a.href=p.url;image.removeAttribute('srcset');image.src=path+'.svg';image.alt=p.title;
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)image.animate([{opacity:.4,transform:'scale(1.03)'},{opacity:1,transform:'scale(1)'}],{duration:360})
 });
 $('[data-feature]').href=products[slide].url;$('[data-feature]').textContent=products[slide].title;
 $('.num').textContent=String(slide+1).padStart(2,'0')+' / '+String(products.length).padStart(2,'0')
});
if($('#search')){
 const input=$('#search'),select=$('select'),cards=all('.card'),filters=all('[data-cat]');
 let type=new URLSearchParams(location.search).get('type')||'';if(!filters.some(b=>b.dataset.cat===type))type='';
 function filter(){
  const term=input.value.trim().toLowerCase();let count=0;
  filters.forEach(b=>b.setAttribute('aria-pressed',type===b.dataset.cat));
  let ordered=[...cards];
  if(select.selectedIndex)ordered.sort((a,b)=>$('h3',a).textContent.localeCompare($('h3',b).textContent)*(select.selectedIndex===1?1:-1));
  ordered.forEach(c=>{c.hidden=!!(type&&c.dataset.type!==type)||!(c.innerText+' '+c.textContent+' '+c.dataset.type).toLowerCase().includes(term);
   if(!c.hidden)count++;$('.grid').append(c)});
  $('.empty').hidden=!!count;$('#count').textContent=count+' item'+(count===1?'':'s')
 }
 filters.forEach(b=>b.onclick=()=>{type=b.dataset.cat;filter()});
 input.oninput=select.onchange=filter;
 $('[data-reset]').onclick=()=>{input.value='';type='';select.selectedIndex=0;filter()};filter();
 if(location.hash==='#search')input.focus()
}
function create(tag,text){const e=document.createElement(tag);e.textContent=text;return e}
function renderBag(){
 let ids=Object.keys(bag);$('.checkout').hidden=!ids.length;$('.empty').hidden=!!ids.length;
 const items=$('#items');items.replaceChildren();
 for(const id of ids){
  const p=find(id),row=create('div','');row.className='item';
  const link=create('a','');link.href=p.url;
  const img=new Image();img.src='images/'+id+'.svg';img.alt=p.title;link.append(img);
  const title=create('a',p.title);title.href=p.url;
  const info=create('div',''),qty=create('div','');qty.className='quantity';
  const control=(label,txt,doIt)=>{const b=create('button',txt);b.setAttribute('aria-label',label+' '+p.title);b.onclick=()=>{doIt();sync()};return b};
  const minus=control('Decrease','−',()=>bag[id]--),plus=control('Increase','+',()=>bag[id]++);
  minus.disabled=bag[id]===1;plus.disabled=bag[id]===99;
  qty.append(minus,create('span',bag[id]),plus,control('Remove','Remove',()=>delete bag[id]));
  info.append(title,qty);row.append(link,info);items.append(row)
 }
 if(store.n===11){let amount=Object.values(bag).reduce((a,b)=>a+b,0);items.append(create('p',amount===3?'Your trio is ready to enquire about.':amount+' selected · Choose three bottles for a trio.'))}
 updateText()
}
function updateText(){
 let when=$('#date')?.value,note=$('#notes').value.trim(),msg=['Hi '+store.name+'! Could you confirm '+(store.n===3?'rental dates and rates':store.n===4||store.n===5?'fitting availability and prices':'availability and prices')+' for these items?',...Object.keys(bag).map(k=>bag[k]+' × '+find(k).title+' '+find(k).src),when?'Preferred date '+when:'',note].filter(Boolean).join('\n');
 $('#preview').value=msg;
 if(store.wa&&!store.wa.includes('/message/'))$('#send').href=store.wa+'?text='+encodeURIComponent(msg)
}
if($('#message')){
 const date=$('#date');if(date){const now=new Date();date.min=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)}
 $('#message').onsubmit=e=>e.preventDefault();$('#message').oninput=updateText;
 $('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText($('#preview').value);notify('Message copied')}catch{$('#preview').select();notify('Select Copy to keep your message')}}
}
sync(false);
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
})();
