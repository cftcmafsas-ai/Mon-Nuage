const KEY='appearance-v1';
const palettes=[['serenite','Sérénité'],['nature','Nature'],['bleu','Bleu doux'],['rose','Rose poudré'],['contraste','Contraste élevé'],['sombre','Sombre profond']];
const covers=[['1','Sauge'],['2','Bleu'],['3','Terracotta'],['4','Lavande'],['5','Sable'],['6','Lavande bleue']];
function state(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return{}}}
function apply(){const s=state();const palette=s.palette||'serenite';document.documentElement.dataset.appearance=palette;document.documentElement.dataset.mdPalette=palette==='serenite'?'nature':palette;document.documentElement.style.setProperty('--md-folder-cover','var(--md-folder-'+(s.cover||'1')+')');}
function build(){const root=document.getElementById('appearance-extra');if(!root)return;root.replaceChildren();
const s=state();
const t=document.createElement('h3');t.textContent='Ambiance et couleurs';root.append(t);
const grid=document.createElement('div');grid.className='md-appearance-grid';
palettes.forEach(function(item){const b=document.createElement('button');b.type='button';b.textContent=item[1];b.setAttribute('aria-pressed',String((s.palette||'serenite')===item[0]));b.onclick=function(){const next=state();next.palette=item[0];localStorage.setItem(KEY,JSON.stringify(next));apply();build();};grid.append(b);});
root.append(grid);
const t2=document.createElement('h3');t2.textContent='Couverture des dossiers';root.append(t2);
const fg=document.createElement('div');fg.className='md-folder-grid';
covers.forEach(function(item){const b=document.createElement('button');b.type='button';b.title=item[1];b.setAttribute('aria-label',item[1]);b.dataset.cover=item[0];b.setAttribute('aria-pressed',String((s.cover||'1')===item[0]));b.onclick=function(){const next=state();next.cover=item[0];localStorage.setItem(KEY,JSON.stringify(next));apply();build();};fg.append(b);});
root.append(fg);
const t3=document.createElement('h3');t3.textContent='Transfert';root.append(t3);
const help=document.createElement('p');help.textContent='Dossier actuellement ouvert : utilise le dossier choisi dans Ajouter. Favoris : marque les nouveaux fichiers comme favoris, sans les retirer de leur dossier. Nouveaux fichiers à classer : place les nouveaux envois à la racine de Mes fichiers. Ce réglage ne déplace pas les fichiers déjà enregistrés.';root.append(help);
const label2=document.createElement('label');label2.style.display='block';label2.textContent='Destination par défaut';const select=document.createElement('select');['Dossier actuellement ouvert','Favoris','Nouveaux fichiers à classer'].forEach(function(v){const o=document.createElement('option');o.value=v;o.textContent=v;select.append(o);});select.value=localStorage.getItem('transfer-default')||'Dossier actuellement ouvert';select.onchange=function(){localStorage.setItem('transfer-default',select.value);};label2.append(select);root.append(label2);}
apply();build();