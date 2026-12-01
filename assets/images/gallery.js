'use strict';
const $ = id => document.getElementById(id);
const pt = document.documentElement.lang === 'pt-PT', lang = pt ? 'pt-PT' : 'en';
const t = (en, portuguese) => pt ? portuguese : en;
const local = obj => typeof obj?.[lang] === 'string' ? obj[lang] : '';
const dialog = $('gallery'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
let current, index = 0, timer, playing = false, interval = 5000, opener;
const valid = name => typeof name === 'string'
  && !name.startsWith('/')
  && !name.includes('\\')
  && name.split('/').every(part => part && part !== '.' && part !== '..')
  && /\.(png|jpe?g|jfif|gif|webp)$/i.test(name);
const url = name => 'assets/images/' + name.split('/').map(encodeURIComponent).join('/');
function element(tag, cls, text) { const el = document.createElement(tag); if(cls) el.className=cls; if(text !== undefined) el.textContent=text; return el; }
function loadImage(parent, file, alt, lazy=true) { if(!valid(file)) return; const img=element('img'); img.alt=alt; if(lazy) img.loading='lazy'; img.addEventListener('error',()=>img.remove(),{once:true}); img.src=url(file); parent.append(img); }
function setTheme(theme) { document.documentElement.dataset.theme=theme; $('theme').textContent=theme==='dark'?t('☀ Light','☀ Claro'):t('☾ Dark','☾ Escuro'); try {localStorage.setItem('gallery-theme',theme);} catch {} }
let saved; try { saved=localStorage.getItem('gallery-theme'); } catch {} setTheme(['dark','light'].includes(saved)?saved:matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');
$('theme').onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
function makeCard(cat) { const button=element('button','project'); button.type='button'; const cover=element('div','cover'); const fallback=element('div','cover-fallback',t('Project photographs','Fotografias do projeto')); cover.append(fallback); loadImage(cover,cat.cover||cat.images[0]?.file,local(cat.title)); const body=element('div','project-body'); body.append(element('h2','',local(cat.title)),element('p','',local(cat.description))); const meta=element('div','meta'); meta.append(element('span','',t('Explore gallery','Explorar galeria')),element('span','','↗')); body.append(meta); button.append(cover,body); button.onclick=()=>openGallery(cat,button); $('cards').append(button); }
function stopTimer(){clearInterval(timer);timer=undefined;}
function refreshTimer(){stopTimer(); if(playing && dialog.open && current.images.length>1 && !document.hidden) timer=setInterval(()=>show(index+1),interval);}
function setPlaying(value){playing=value && current.images.length>1; $('play').textContent=playing?t('Pause slideshow','Pausar apresentação'):t('Play slideshow','Iniciar apresentação'); $('play').setAttribute('aria-pressed',String(playing)); refreshTimer();}
function show(n){const count=current.images.length; if(!count)return; index=(n+count)%count; const item=current.images[index], img=$('large'), placeholder=$('placeholder'); img.hidden=false; placeholder.hidden=true; img.alt=local(item.description)||`${local(current.title)} — ${index+1}`; img.onerror=()=>{img.hidden=true;placeholder.hidden=false;placeholder.textContent=t('Photograph not yet added','Fotografia ainda não adicionada')+'\n'+item.file;}; img.src=url(item.file); $('caption').textContent=local(item.description); $('counter').textContent=`${index+1} / ${count}`; Array.from($('thumbs').children).forEach((thumb,i)=>thumb.setAttribute('aria-current',String(i===index))); $('thumbs').children[index]?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'auto'}); }
function move(n){show(index+n);refreshTimer();}
function openGallery(cat,button){current=cat;opener=button; $('gallery-title').textContent=local(cat.title); $('thumbs').replaceChildren(); cat.images.forEach((item,i)=>{const thumb=element('button','thumb',String(i+1));thumb.type='button';thumb.setAttribute('aria-label',`${t('View image','Ver imagem')} ${i+1}`); loadImage(thumb,item.file,local(item.description)||'');thumb.onclick=()=>{show(i);refreshTimer();};$('thumbs').append(thumb);}); const empty=!cat.images.length; $('prev').hidden=$('next').hidden=cat.images.length<2; $('play').disabled=cat.images.length<2; dialog.showModal(); if(empty){$('large').hidden=true;$('placeholder').hidden=false;$('placeholder').textContent=t('No photographs added yet.','Ainda não foram adicionadas fotografias.');$('caption').textContent='';$('counter').textContent='0 / 0';}else show(0);setPlaying(!reduced.matches);$('close').focus();}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('play').onclick=()=>setPlaying(!playing);$('close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
// Clicking the left or right half of the photograph navigates; right-click also advances.
$('photo-area').addEventListener('click',e=>{if(e.target.closest('button')||!current.images.length)return;const r=$('photo-area').getBoundingClientRect();move(e.clientX<r.left+r.width/2?-1:1);});
$('photo-area').addEventListener('contextmenu',e=>{e.preventDefault();if(current.images.length)move(1);});
dialog.addEventListener('keydown',e=>{if(!current.images.length)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}});
dialog.addEventListener('close',()=>{stopTimer();$('large').onerror=null;$('large').removeAttribute('src');opener?.focus();});
document.addEventListener('visibilitychange',refreshTimer);reduced.addEventListener('change',()=>{if(dialog.open&&reduced.matches)setPlaying(false);});
(async()=>{try{const response=await fetch('assets/gallery.json');if(!response.ok)throw Error(`HTTP ${response.status}`);const data=await response.json();if(!Array.isArray(data.categories))throw Error('Invalid categories');interval=Number.isFinite(data.autoplayMs)?Math.max(2000,Math.min(60000,data.autoplayMs)):5000;for(const cat of data.categories){if(!cat||!Array.isArray(cat.images))continue;cat.images=cat.images.filter(item=>item&&valid(item.file));makeCard(cat);}if(!$('cards').children.length)throw Error('No categories');}catch(error){console.error('Gallery configuration:',error);$('status').textContent=t('Unable to load the gallery. Please check the configuration or open this site through a web server.','Não foi possível carregar a galeria. Verifique a configuração ou abra o site através de um servidor web.');}finally{$('cards').setAttribute('aria-busy','false');}})();
