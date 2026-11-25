
const root=document.documentElement;
const palettes=['nature','turquoise','mint','sky','sand','lavender'];
function applyPalette(value){root.dataset.mdPalette=palettes.includes(value)?value:'nature';}
try{applyPalette(localStorage.getItem('md-palette-nature25')||'nature');}catch{applyPalette('nature');}
document.body.classList.add('md-interface');
const page=location.pathname.split('/').pop()||'index.html';
const main=document.querySelector('main');
const node=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
function navigation(entries){if(!main)return;const nav=node('nav');nav.className='md-page-nav';nav.setAttribute('aria-label','Rubriques de la page');for(const [label,href] of entries){const a=node('a',label);a.href=href;nav.append(a);}if(['files.html','collections.html','collection.html'].includes(page)){const tools=document.getElementById('page-tools');if(tools)tools.insertBefore(nav,tools.querySelector('[data-storage-options]'));else main.append(nav);}else main.prepend(nav);}
if(page==='duplicates.html')navigation([['Copies identiques','#exact-photos'],['Versions ressemblantes','#local-photo-comparison'],['Réglages','settings.html#analysis-settings']]);
if(page==='duplicates.html'){const scan=document.getElementById('scan');const panel=scan?.closest('section');if(panel)panel.id='exact-photos';const local=document.getElementById('local-photo-comparison');if(panel&&local)panel.after(local);}
if(page==='files.html')navigation([['Ajouter','add.html'],['Collections','collections.html'],['Photos en double','duplicates.html']]);
if(page==='collections.html'||page==='collection.html')navigation([['Toutes les collections','collections.html'],['Classement automatique','analysis.html'],['Contacts','contacts.html'],['Fichiers','files.html']]);
if(page==='add.html'){navigation([['Mes fichiers','files.html'],['Réglages des transferts','settings.html#transfer-settings']]);const hint=node('p','Le nombre d’envois simultanés est réglable dans Paramètres. Gardez cette page ouverte pendant l’envoi. Aucun gain de débit ni transfert après fermeture n’est garanti.');main?.prepend(hint);}
if(page==='settings.html'&&main){const section=node('section');section.className='panel';section.id='transfer-settings';section.append(node('h2','Transferts'));const status=node('p');status.setAttribute('role','status');const transfer=node('label','Fichiers envoyés simultanément');const count=node('select');for(const [v,title] of [[1,'1 — connexion fragile'],[3,'3 — équilibré, par défaut'],[6,'6 — parallèle renforcé']]){const o=node('option',title);o.value=v;count.append(o);}let saved='3';try{saved=localStorage.getItem('md-upload-concurrency')||'3';}catch{}count.value=['1','3','6'].includes(saved)?saved:'3';count.onchange=()=>{try{localStorage.setItem('md-upload-concurrency',count.value);status.textContent='Réglage appliqué au prochain lancement d’une file d’envoi.';}catch{status.textContent='Enregistrement impossible.';}};transfer.append(count);section.append(transfer,node('p','Ces préférences sont locales à ce navigateur. Six transferts ne garantissent pas un meilleur débit. Les limites de taille et de stockage du serveur restent inchangées. Le mode sombre existant reste disponible séparément.'),status);main.prepend(section);
const categories=[['Compte et sécurité',['Mon profil','Sécurité']],['Présentation et accueil',['Apparence','Personnaliser À portée de main','Personnalisation de la présentation']],['Installation',['Installer Mes Documents']]];
for(const [title,titles] of categories){const sections=[...main.querySelectorAll(':scope > section.panel')].filter(s=>titles.includes(s.querySelector('h2')?.textContent));if(!sections.length)continue;const details=node('details');details.className='md-settings-group';details.open=true;details.append(node('summary',title));sections[0].before(details);details.append(...sections);}}

if(page==='index.html'){
  const destinations=new Map([
    ['https://headless-zlqlgqkfrnz-guerrisseur-140b.wix-site-host.com/','https://guerisseur-de-lame.rodolphetorres.workers.dev'],
    ['https://headless-jzsfhrdevmx-guerrisseur-140b.wix-site-host.com/','https://ma-gestion-web.rodolphetorres.workers.dev'],
    ['https://headless-ujizxddugul-guerrisseur-140b.wix-site-host.com/','https://bleu-pro.rodolphetorres.workers.dev']
  ]);
  for(const link of document.querySelectorAll('.duo a[href],#other-spaces a[href]')){
    const destination=destinations.get(link.href);
    if(destination)link.href=destination;
  }
  const creativeUrl='https://espace-creatif.rodolphetorres.workers.dev';
  const list=document.querySelector('.duo-list');
  if(list&&!list.querySelector('a[href="'+creativeUrl+'"]')){
    const item=node('div');item.className='duo-item';
    const link=node('a','Accéder');link.className='duo-btn';link.href=creativeUrl;
    item.append(node('b','Espace Créatif'),node('span','Découvrir mon espace créatif.'),link);list.append(item);
  }
  const grid=document.querySelector('#other-spaces > div');
  if(grid&&!grid.querySelector('a[href="'+creativeUrl+'"]')){
    const template=grid.querySelector('a');
    if(template){const link=template.cloneNode(true);link.href=creativeUrl;link.querySelector('strong').textContent='Espace Créatif';grid.append(link);}
  }
}
