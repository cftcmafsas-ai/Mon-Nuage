const supabase=window.supabase.createClient('https://aosyeewlrzibqaklhcxp.supabase.co','sb_publishable_MNA_y086hJoleBjry7sm1Q_Mt0yNAnv');
const {data:ud}=await supabase.auth.getUser();
if(!ud.user){location.replace('index.html');throw Error('Connexion requise');}
const user=ud.user;
const $=id=>document.getElementById(id);
$('name').value=user.user_metadata?.name||'';
$('email').value=user.email||'';
if(localStorage.getItem('theme')==='dark'){document.documentElement.dataset.theme='dark';$('theme').textContent='Désactiver';}
$('save').addEventListener('click',async()=>{const {error}=await supabase.auth.updateUser({data:{name:$('name').value.trim()}});$('message').textContent=error?'Enregistrement impossible : '+error.message:'Profil enregistré.';});
$('theme').addEventListener('click',()=>{const dark=document.documentElement.dataset.theme==='dark';if(dark){document.documentElement.dataset.theme='';localStorage.setItem('theme','light');$('theme').textContent='Activer';}else{document.documentElement.dataset.theme='dark';localStorage.setItem('theme','dark');$('theme').textContent='Désactiver';}});
$('logout').addEventListener('click',async()=>{await supabase.auth.signOut();location.href='index.html';});

const shortcutsKey='home-shortcuts-v1:'+user.id;
const shortcutDefaults=[
 {id:'files',label:'Mes fichiers',href:'files.html'},
 {id:'collections',label:'Collections',href:'collections.html'},
 {id:'contacts',label:'Contacts et photos',href:'contacts.html'},
 {id:'duplicates',label:'Photos en double',href:'duplicates.html'}
];
let shortcuts=shortcutDefaults.map(x=>({...x,visible:true}));
try{
 const saved=JSON.parse(localStorage.getItem(shortcutsKey));
 if(Array.isArray(saved)){
  const byId=new Map(shortcutDefaults.map(x=>[x.id,x]));
  const seen=new Set();
  shortcuts=saved.filter(x=>byId.has(x.id)&&!seen.has(x.id)&&seen.add(x.id)).map(x=>({...byId.get(x.id),visible:x.visible!==false}));
  shortcuts.push(...shortcutDefaults.filter(x=>!seen.has(x.id)).map(x=>({...x,visible:true})));
 }
}catch{}
const make=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
function saveShortcuts(){try{localStorage.setItem(shortcutsKey,JSON.stringify(shortcuts.map(({id,visible})=>({id,visible}))));$('shortcut-status').textContent='Tes raccourcis sont enregistrés sur cet appareil.';}catch{$('shortcut-status').textContent='Impossible d’enregistrer les préférences dans ce navigateur.';}}
function renderShortcuts(){
 const root=$('shortcut-options');if(!root)return;root.replaceChildren();
 shortcuts.forEach((item,index)=>{
  const row=make('div');row.className='md-setting-row';
  const label=make('label');label.className='md-setting-check';
  const box=make('input');box.type='checkbox';box.checked=item.visible;
  box.addEventListener('change',()=>{item.visible=box.checked;saveShortcuts();});
  label.append(box,make('span',item.label));row.append(label);
  const controls=make('div');controls.className='md-setting-order';
  [['↑',-1,'Monter'],['↓',1,'Descendre']].forEach(([glyph,delta,title])=>{
   const b=make('button',glyph);b.type='button';b.className='md-icon-button';b.title=title;b.setAttribute('aria-label',title+' '+item.label);b.disabled=index+delta<0||index+delta>=shortcuts.length;
   b.addEventListener('click',()=>{const target=index+delta;[shortcuts[index],shortcuts[target]]=[shortcuts[target],shortcuts[index]];saveShortcuts();renderShortcuts();});controls.append(b);
  });
  row.append(controls);root.append(row);
 });
 const note=make('p','Coche les raccourcis que tu veux voir sur l’accueil. Utilise les flèches pour changer leur ordre.');note.className='md-settings-help';root.prepend(note);
}
renderShortcuts();

const displayKey='display-options-v1:'+user.id;
let display={stats:true,favorites:true,recent:true,view:'grid',sort:'date'};
try{const saved=JSON.parse(localStorage.getItem(displayKey));if(saved&&typeof saved==='object')display={...display,...saved};}catch{}
function saveDisplay(){try{localStorage.setItem(displayKey,JSON.stringify(display));$('display-options-status').textContent='Présentation enregistrée sur cet appareil.';}catch{$('display-options-status').textContent='Impossible d’enregistrer cette préférence.';}}
const displayRoot=$('display-options-controls');
if(displayRoot){
 const checks=[['stats','Afficher les statistiques sur l’accueil'],['favorites','Afficher les favoris sur l’accueil'],['recent','Afficher les fichiers récents sur l’accueil']];
 checks.forEach(([key,title])=>{const label=make('label');label.className='md-setting-check md-setting-block';const input=make('input');input.type='checkbox';input.checked=!!display[key];input.addEventListener('change',()=>{display[key]=input.checked;saveDisplay();});label.append(input,make('span',title));displayRoot.append(label);});
 [['view','Affichage des fichiers',[['grid','Grille'],['list','Liste']]],['sort','Tri par défaut',[['date','Plus récents'],['name','Nom A–Z'],['size','Plus volumineux']]]].forEach(([key,title,values])=>{const label=make('label',title);label.className='md-setting-select';const select=make('select');values.forEach(([value,text])=>{const option=make('option',text);option.value=value;select.append(option);});select.value=display[key];select.addEventListener('change',()=>{display[key]=select.value;saveDisplay();});label.append(select);displayRoot.append(label);});
}
const analysisRoot=$('analysis-options-controls');
if(analysisRoot){
 [['autoCollections:'+user.id,'Proposer le classement automatique à l’ouverture de Collections'],['auto-photo-duplicates:'+user.id,'Lancer la recherche des doublons exacts à l’ouverture de Doublons']].forEach(([key,title])=>{const label=make('label');label.className='md-setting-check md-setting-block';const input=make('input');input.type='checkbox';input.checked=localStorage.getItem(key)==='yes';input.addEventListener('change',()=>{try{localStorage.setItem(key,input.checked?'yes':'no');$('analysis-settings-status').textContent='Préférence enregistrée.';}catch{$('analysis-settings-status').textContent='Enregistrement impossible.';}});label.append(input,make('span',title));analysisRoot.append(label);});
 const timeout=make('label','Délai maximal du moteur photo');timeout.className='md-setting-select';const select=make('select');[35,60,120].forEach(n=>{const o=make('option',n+' secondes');o.value=String(n);select.append(o);});select.value=localStorage.getItem('photo-engine-timeout')||'35';select.addEventListener('change',()=>{localStorage.setItem('photo-engine-timeout',select.value);$('analysis-settings-status').textContent='Délai enregistré.';});timeout.append(select);analysisRoot.append(timeout);
 const review=make('label');review.className='md-setting-check md-setting-block';const box=make('input');box.type='checkbox';box.checked=localStorage.getItem('vcard-review-default')!=='no';box.addEventListener('change',()=>{localStorage.setItem('vcard-review-default',box.checked?'yes':'no');$('analysis-settings-status').textContent='Préférence d’import enregistrée.';});review.append(box,make('span','Afficher un récapitulatif avant l’import des contacts'));analysisRoot.append(review);
}

const transferRoot=$('transfer-options-controls');
if(transferRoot){
 const key='transfer-options-v1:'+user.id;
 let transfer={uploads:24,localUploads:24,downloads:24};
 try{const saved=JSON.parse(localStorage.getItem(key));if(saved&&typeof saved==='object')transfer={...transfer,...saved};}catch{}
 const migrationKey='transfer-settings-migrated-24:'+user.id;try{if(!localStorage.getItem(migrationKey)){if(Number(transfer.uploads)<16)transfer.uploads=24;if(Number(transfer.localUploads)<16)transfer.localUploads=24;if(Number(transfer.downloads)<16)transfer.downloads=24;localStorage.setItem(key,JSON.stringify(transfer));localStorage.setItem(migrationKey,'1');}}catch{}
 const addSelect=(id,title,field,options,help,unit='transferts simultanés')=>{
  const label=make('label',title);label.className='md-setting-select';
  const select=make('select');select.id=id;
  options.forEach(n=>{const option=make('option',n+' '+unit);option.value=String(n);select.append(option);});
  select.value=String(transfer[field]);if(!options.includes(Number(select.value)))select.value=String(options[options.length-1]);
  select.addEventListener('change',()=>{transfer[field]=Number(select.value);try{localStorage.setItem(key,JSON.stringify(transfer));$('transfer-settings-status').textContent='Réglages enregistrés sur cet appareil.';}catch{$('transfer-settings-status').textContent='Impossible d’enregistrer ces réglages.';}});
  label.append(select);transferRoot.append(label);
  if(help){const p=make('p',help);p.className='md-settings-help';transferRoot.append(p);}
 };
 addSelect('upload-concurrency','Envois depuis « Ajouter »', 'uploads',[1,2,4,8,12,16,20,24],'Valeur initiale : 24. S’applique aux envois depuis Ajouter et à la synchronisation Clé USB → Mon Nuage.');
 addSelect('local-upload-concurrency','Transferts depuis le stockage provisoire', 'localUploads',[1,2,4,8,12,16,20,24],'Valeur initiale : 24. Plafond de test actuel : 24 transferts locaux simultanés.');
 addSelect('download-concurrency','Préparation des téléchargements groupés', 'downloads',[1,2,4,8,12,16,20,24],'Valeur initiale : 24. S’applique à la préparation des téléchargements groupés et à la copie Mon Nuage → clé USB. Le navigateur gère les téléchargements directs.','liens préparés simultanément');
}
