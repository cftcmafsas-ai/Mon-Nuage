const CLIENT='991801802842-2r9qtp5bbc3geu2mtpk0oegii50jp6bd.apps.googleusercontent.com';
const SCOPE='https://www.googleapis.com/auth/drive.file';
const db=window.supabase.createClient('https://aosyeewlrzibqaklhcxp.supabase.co','sb_publishable_MNA_y086hJoleBjry7sm1Q_Mt0yNAnv');
const auth=await db.auth.getUser();
const uid=auth.data.user?.id;
let token='',expires=0,client,connecting=false,indexing=false,epoch=0;
const cache=new Map(),bindings=new Set();
let panel,note,connect,disconnect,sync;
const driveId=path=>{if(!String(path||'').startsWith('gdrive/'))return null;const id=String(path).slice(7);if(!/^[A-Za-z0-9_-]+$/.test(id))throw Error('Identifiant Drive invalide');return id;};
const valid=()=>!!token&&Date.now()<expires;
function say(message){if(note)note.textContent=message;}
function clearSession(){token='';expires=0;epoch++;for(const value of cache.values())if(value.url)URL.revokeObjectURL(value.url);cache.clear();for(const item of bindings){if(driveId(item.path)&&item.node.tagName!=='A')item.node.removeAttribute('src');}if(connect)connect.textContent='Connecter mon Google Drive';if(disconnect)disconnect.hidden=true;window.dispatchEvent(new Event('md-storage-access-changed'));}
export function storageLink(path,source=db){const id=driveId(path);return id?'https://drive.google.com/file/d/'+encodeURIComponent(id)+'/view':source.storage.from('files').getPublicUrl(path).data.publicUrl;}
function requireDrive(){if(!valid()){say('Connectez Google Drive sur cette page pour accéder aux fichiers Drive.');throw Error('Connexion Google Drive requise sur cette page.');}}
async function googleRequest(url,options={},accept308=false){
 requireDrive();
 const target=new URL(url);
 if(target.origin!=='https://www.googleapis.com')throw Error('Destination Google inattendue');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),120000);
 let response;
 try{response=await fetch(url,{...options,headers:{...options.headers,Authorization:'Bearer '+token},signal:controller.signal});}finally{clearTimeout(timer);}
 if(response.ok||(accept308&&response.status===308))return response;
 let details;try{details=await response.json();}catch{}
 if(response.status===401)clearSession();
 const reason=details?.error?.errors?.map(x=>x.reason).filter(Boolean).join(', ')||details?.error?.status||'';
 const message=details?.error?.message||response.statusText;
 throw Error('Google Drive HTTP '+response.status+(reason?' ['+reason+']':'')+' : '+message);
}
export async function fileUrl(path,source=db){
 const id=driveId(path);if(!id){const key='signed:'+path;const cached=cache.get(key);if(cached&&cached.expires>Date.now())return cached.promise;const entry={expires:Date.now()+3300000,promise:null};entry.promise=(async()=>{const result=await source.storage.from('files').createSignedUrl(path,3600);if(result.error)throw result.error;if(!result.data?.signedUrl)throw Error('Lien temporaire non reçu');return result.data.signedUrl;})().catch(error=>{if(cache.get(key)===entry)cache.delete(key);throw error;});cache.set(key,entry);return entry.promise;}
 requireDrive();
 if(cache.has(id))return cache.get(id).promise;
 const generation=epoch,entry={url:null,promise:null};
 entry.promise=(async()=>{const response=await googleRequest('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?alt=media');const blob=await response.blob();if(epoch!==generation)throw Error('Session Drive modifiée pendant le chargement.');entry.url=URL.createObjectURL(blob);return entry.url;})().catch(error=>{cache.delete(id);throw error;});
 cache.set(id,entry);return entry.promise;
}
function previewStatus(){const gallery=document.getElementById('gallery');if(!gallery)return;let status=document.getElementById('md-preview-status');if(!status){status=document.createElement('p');status.id='md-preview-status';status.setAttribute('role','status');gallery.before(status);}const images=[...gallery.querySelectorAll('img')];const loaded=images.filter(n=>n.dataset.mdMediaState==='loaded').length;const errors=images.filter(n=>n.dataset.mdMediaState==='error').length;status.textContent=loaded+' aperçu(s) chargé(s) sur '+images.length+(errors?' — '+errors+' aperçu(s) en erreur.':'');}
export function bindMedia(node,path,source=db){
 const id=driveId(path);
 if(node.tagName==='A'){if(id)node.href=storageLink(path,source);else{node.href='#';fileUrl(path,source).then(url=>{node.href=url;}).catch(error=>{node.removeAttribute('href');node.title=error.message;say(error.message);});}node.addEventListener('click',async event=>{if(!node.hasAttribute('download'))return;event.preventDefault();try{const response=await fetch(await fileUrl(path,source));if(!response.ok)throw Error('Téléchargement HTTP '+response.status);const temporary=URL.createObjectURL(await response.blob());const link=document.createElement('a');link.href=temporary;link.download=node.getAttribute('download')||'fichier';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(temporary),60000);}catch(error){say(error.message);}});return;}
 
 const item={node,path,source,loading:false};bindings.add(item);if(node.tagName==='IMG'){node.dataset.mdMediaState='waiting';node.addEventListener('load',()=>{node.dataset.mdMediaState='loaded';previewStatus();});node.addEventListener('error',async()=>{const driveIdMatch=path&&path.startsWith('gdrive/')?path.slice(7):null;const fail=()=>{node.dataset.mdMediaState='error';node.title='Cette photo ne peut pas être affichée pour le moment. Réessaie plus tard ou vérifie ta connexion.';previewStatus();};if(driveIdMatch&&!item.retried){item.retried=true;try{node.src=await fileUrl(path,source);node.dataset.mdMediaState='loading';}catch{fail();}}else if(!item.retried2){item.retried2=true;setTimeout(async()=>{try{node.src=await fileUrl(path,source);node.dataset.mdMediaState='loading';}catch{fail();}},1500);}else{fail();}});}
 const show=async()=>{if(item.loading||!node.isConnected)return;item.loading=true;node.dataset.mdMediaState='loading';previewStatus();try{const driveIdMatch=path&&path.startsWith('gdrive/')?path.slice(7):null;node.src=driveIdMatch?('https://drive.google.com/thumbnail?id='+encodeURIComponent(driveIdMatch)+'&sz=w800'):await fileUrl(path,source);node.removeAttribute('title');}catch(error){node.dataset.mdMediaState='error';node.title=error.message;say(error.message);previewStatus();}finally{item.loading=false;}};
 item.show=show;
 requestAnimationFrame(show);
}
export async function ensureStorageAccess(paths){for(const path of new Set(paths.filter(Boolean))){const id=driveId(path);if(id)await googleRequest('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?fields=id');}}
export async function removeStored(paths,source=db){try{const local=paths.filter(path=>!driveId(path));if(local.length){const result=await source.storage.from('files').remove(local);if(result.error)throw result.error;}for(const path of paths){const id=driveId(path);if(id)await googleRequest('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({trashed:true})});}return{error:null};}catch(error){return{error};}}
export async function copyStored(path,newPath,name,source=db){
 const id=driveId(path);
 if(id){const copy=await(await googleRequest('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'/copy?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name})})).json();if(!copy.id)throw Error('Copie Drive non confirmée');return'gdrive/'+copy.id;}
 const copied=await source.storage.from('files').copy(path,newPath);if(copied.error)throw copied.error;return newPath;
}
export function providerControl(input,user){
 const label=document.createElement('label');
 label.textContent='Stockage des nouveaux fichiers : Mon Nuage';
 const select=document.createElement('select');
 select.setAttribute('aria-label','Stockage des nouveaux fichiers');
 select.hidden=true;
 const option=document.createElement('option');
 option.value='supabase';
 option.textContent='Stockage Mon Nuage';
 select.append(option);
 select.value='supabase';
 try{localStorage.setItem('md-storage:'+user,'supabase');}catch{}
 label.append(select);
 input.closest('section').prepend(label);
 return select;
}
export async function uploadDrive(file,job={},progress=()=>{}){
 requireDrive();if(job.driveSaved)return job.driveSaved;
 if(file.size===0){job.driveSaved=await(await googleRequest('https://www.googleapis.com/drive/v3/files?fields=id,name,size,mimeType',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:file.name,mimeType:file.type||'application/octet-stream'})})).json();return job.driveSaved;}
 let offset=0;
 if(!job.driveSession){const response=await googleRequest('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,size,mimeType',{method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':file.type||'application/octet-stream','X-Upload-Content-Length':String(file.size)},body:JSON.stringify({name:file.name,mimeType:file.type||'application/octet-stream'})});job.driveSession=response.headers.get('Location');if(!job.driveSession)throw Error('Adresse de reprise non reçue.');}
 else{const response=await googleRequest(job.driveSession,{method:'PUT',headers:{'Content-Range':'bytes */'+file.size}},true);if(response.ok){job.driveSaved=await response.json();return job.driveSaved;}const range=response.headers.get('Range');offset=range?Number(range.split('-').pop())+1:0;}
 while(offset<file.size){const end=Math.min(offset+8*1024*1024,file.size);const response=await googleRequest(job.driveSession,{method:'PUT',headers:{'Content-Type':file.type||'application/octet-stream','Content-Range':'bytes '+offset+'-'+(end-1)+'/'+file.size},body:file.slice(offset,end)},true);if(response.ok){const saved=await response.json();if(!saved.id)throw Error('Enregistrement Drive non confirmé.');job.driveSaved=saved;progress(file.size);return saved;}const range=response.headers.get('Range');const confirmed=range?Number(range.split('-').pop())+1:0;if(!Number.isFinite(confirmed)||confirmed<=offset)throw Error('Position confirmée indisponible ; utilisez Réessayer les échecs.');offset=confirmed;progress(offset);}
 throw Error('Envoi à vérifier ; réessayez pour interroger la session existante.');
}
async function indexDrive(){
 if(indexing)return;indexing=true;sync.disabled=true;
 try{requireDrive();say('Lecture des fichiers Drive autorisés…');const existing=new Set();for(let offset=0;;offset+=500){const result=await db.from('files').select('storage_path').eq('user_id',uid).order('id').range(offset,offset+499);if(result.error)throw result.error;for(const row of result.data)existing.add(row.storage_path);if(result.data.length<500)break;}
 let next='',added=0;
 do{const params=new URLSearchParams({q:"trashed = false and mimeType != 'application/vnd.google-apps.folder'",fields:'nextPageToken,files(id,name,size,mimeType,createdTime)',pageSize:'100'});if(next)params.set('pageToken',next);const result=await(await googleRequest('https://www.googleapis.com/drive/v3/files?'+params)).json();const rows=[];
 for(const file of result.files||[]){const path='gdrive/'+file.id;if(existing.has(path)||file.mimeType.startsWith('application/vnd.google-apps.'))continue;const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(uid+':'+path))),x=>x.toString(16).padStart(2,'0')).join('');const id=hash.slice(0,8)+'-'+hash.slice(8,12)+'-4'+hash.slice(13,16)+'-8'+hash.slice(17,20)+'-'+hash.slice(20,32);const type=file.mimeType.startsWith('image/')?'image':file.mimeType.startsWith('video/')?'video':file.mimeType.startsWith('audio/')?'audio':'document';rows.push({id,user_id:uid,name:file.name,type,size:Number(file.size||0),mime_type:file.mimeType,storage_path:path,folder:'',tags:[],is_favorite:false});existing.add(path);}
 if(rows.length){const saved=await db.from('files').upsert(rows,{onConflict:'id',ignoreDuplicates:true}).select('id');if(saved.error)throw saved.error;added+=saved.data.length;}next=result.nextPageToken||'';
 }while(next);
 say('Drive connecté. '+added+' fichier(s) ajouté(s) au catalogue Mon nuage. Les autres fichiers Drive restent hors de l’accès autorisé.');window.dispatchEvent(new Event('md-files-updated'));
 }catch(error){say('Catalogue Drive : '+error.message);}finally{indexing=false;sync.disabled=false;}
}
function mount(){
 panel=document.createElement('section');panel.className='panel';panel.id='md-storage';
 panel.innerHTML='<h2>Google Drive — connexion temporaire (essais)</h2><p>Connexion provisoire utilisée uniquement pour tester les transferts avec Mon Nuage. Google Drive ne fera pas partie des fonctionnalités définitives et sera retiré après les essais. Aucun déplacement ni aucune suppression automatique de vos fichiers existants.</p><button class="btn primary" id="md-drive-connect" disabled>Chargement de Google…</button><button class="btn" id="md-drive-disconnect" hidden>Fermer la session Drive</button><button class="btn" id="md-drive-sync">Actualiser le catalogue Drive</button><a class="btn" href="add.html">Ajouter des fichiers</a><p id="md-drive-note" role="status">Connectez Drive sur cette page pour charger ses aperçus ou ses fichiers. La connexion peut être redemandée en changeant de page. Aucun jeton n’est enregistré durablement.</p>';
 if(location.pathname.endsWith('/add.html')){panel.querySelector('a[href="add.html"]')?.remove();} const host=document.querySelector('main');const isHome=location.pathname.endsWith('/home.html');const isSettings=location.pathname.endsWith('/settings.html');const isContentPage=['files','collections','collection'].some(name=>location.pathname.endsWith('/'+name+'.html'));let storageDetails=null;if(isHome){host.append(panel);}else if(isSettings||isContentPage){storageDetails=document.createElement('details');storageDetails.className='panel';storageDetails.id=isSettings?'settings-storage-options':'home-storage-options';const summary=document.createElement('summary');summary.textContent='Google Drive — connexion temporaire (essais)';storageDetails.dataset.storageOptions='true';storageDetails.append(summary,panel);(document.getElementById('page-tools')||host).append(storageDetails);}else{host.prepend(panel);}note=panel.querySelector('#md-drive-note');connect=panel.querySelector('#md-drive-connect');disconnect=panel.querySelector('#md-drive-disconnect');sync=panel.querySelector('#md-drive-sync');sync.onclick=indexDrive;
 disconnect.onclick=()=>{clearSession();say('Session Drive fermée sur cette page. Aucun fichier supprimé.');};
 const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;
 script.onerror=()=>say('Google ne peut pas être chargé. Rechargez cette page pour réessayer.');
 script.onload=()=>{client=google.accounts.oauth2.initTokenClient({client_id:CLIENT,scope:SCOPE,callback:async response=>{connecting=false;connect.disabled=false;if(response.error||!response.access_token){say('Connexion Google refusée : '+(response.error||'jeton absent'));return;}if(!(response.scope||'').split(' ').includes(SCOPE)){say('Autorisation Drive non accordée. Reconnectez-vous en autorisant les fichiers utilisés avec Mon nuage.');return;}clearSession();token=response.access_token;expires=Date.now()+Math.max(0,Number(response.expires_in)-30)*1000;connect.textContent='Changer de compte Google Drive';disconnect.hidden=false;say('Drive connecté sur cette page.');window.dispatchEvent(new Event('md-storage-access-changed'));for(const item of bindings){if(!item.node.isConnected){bindings.delete(item);continue;}if(item.node.getBoundingClientRect().top<innerHeight*2)item.show();}await indexDrive();},error_callback:error=>{connecting=false;connect.disabled=false;say('Connexion interrompue : '+error.type);}});connect.disabled=false;connect.textContent='Connecter mon Google Drive';connect.onclick=()=>{if(connecting)return;connecting=true;connect.disabled=true;client.requestAccessToken({prompt:'select_account'});};};if(storageDetails){let loaded=false;storageDetails.addEventListener('toggle',()=>{if(storageDetails.open&&!loaded){loaded=true;document.head.append(script);}});}else{document.head.append(script);}
 window.addEventListener('pageshow',()=>{if(!valid())say('Connectez Google Drive sur cette page avant un envoi Drive.');});
}
if(uid&&document.querySelector('main')&&location.pathname.endsWith('/settings.html')&&!window.__monNuageStorageMounted){window.__monNuageStorageMounted=true;mount();}
export function storageAccessState(provider){
 if(provider==='drive')return{ready:!!uid&&valid(),reason:valid()?'Google Drive prêt.':'Connectez Google Drive sur cette page avant de sélectionner ou réessayer des fichiers.'};
 if(provider==='supabase')return{ready:!!uid,reason:uid?'Stockage actuel prêt pour une tentative d’envoi.':'Connexion à Mon nuage requise.'};
 return{ready:false,reason:'Choisissez le stockage des nouveaux fichiers.'};
}
export async function catalogFileId(path,user){
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(user+':'+path))),x=>x.toString(16).padStart(2,'0')).join('');
 return hash.slice(0,8)+'-'+hash.slice(8,12)+'-4'+hash.slice(13,16)+'-8'+hash.slice(17,20)+'-'+hash.slice(20,32);
}
export async function uploadStoredVerified(path,file,source=db,onProgress=()=>{}){
 if(!uid||!String(path).startsWith(uid+'/'))throw Error('Chemin de stockage non autorisé');
 const bucket=source.storage.from('files');
 // Supabase's documented optimum: standard multipart up to 6 MB, TUS above 6 MB.
 if(file.size>6*1048576){
  if(!window.tus?.Upload)throw Error('Le module de transfert des gros fichiers est indisponible. Rechargez la page puis réessayez.');
  const {data:session,error:sessionError}=await source.auth.getSession();
  if(sessionError||!session?.session?.access_token)throw sessionError||Error('Session expirée : reconnectez-vous.');
  const endpoint='https://aosyeewlrzibqaklhcxp.storage.supabase.co/storage/v1/upload/resumable';
  return await new Promise((resolve,reject)=>{
   const upload=new window.tus.Upload(file,{
    endpoint,
    retryDelays:[0,3000,5000,10000,20000],
    headers:{authorization:'Bearer '+session.session.access_token,apikey:'sb_publishable_MNA_y086hJoleBjry7sm1Q_Mt0yNAnv','x-upsert':'false'},
    metadata:{bucketName:'files',objectName:path,contentType:file.type||'application/octet-stream',cacheControl:'3600'},
    chunkSize:6*1024*1024,
    uploadDataDuringCreation:true,
    removeFingerprintOnSuccess:true,
    fingerprint:async(f)=>'mon-nuage:'+uid+':'+path+':'+f.size+':'+(f.lastModified||0),
    onError:error=>reject(error),
    onProgress:(sent,total)=>onProgress(sent,total),
    onSuccess:()=>resolve({recovered:false,resumable:true})
   });
   upload.findPreviousUploads().then(previous=>{if(previous.length)upload.resumeFromPreviousUpload(previous[0]);upload.start();}).catch(reject);
  });
 }
 let initial;
 try{const result=await bucket.upload(path,file,{cacheControl:'3600',contentType:file.type||'application/octet-stream',upsert:false});if(result.error)throw result.error;onProgress(file.size,file.size);return{recovered:false};}catch(error){initial=error;}
 try{
  if(file.size>64*1048576)throw Error('Vérification automatique limitée à 64 Mo');
  const signed=await bucket.createSignedUrl(path,300);if(signed.error)throw signed.error;if(!signed.data?.signedUrl)throw Error('Lien de vérification absent');
  const response=await fetch(signed.data.signedUrl);if(!response.ok)throw Error('Vérification HTTP '+response.status);const remote=await response.blob();if(remote.size!==file.size)throw Error('Taille différente : aucun fichier remplacé');
  const [a,b]=await Promise.all([file.arrayBuffer(),remote.arrayBuffer()]);const [ha,hb]=await Promise.all([crypto.subtle.digest('SHA-256',a),crypto.subtle.digest('SHA-256',b)]);const left=new Uint8Array(ha),right=new Uint8Array(hb);if(!left.every((value,index)=>value===right[index]))throw Error('Contenu différent : aucun fichier remplacé');
  return{recovered:true};
 }catch(verification){throw Error((initial?.message||String(initial))+' — reprise non confirmée : '+verification.message);}
}
export async function openStoredDownload(path,name,source=db){
 const el=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node;};
 const dialog=el('dialog');dialog.className='app-dialog';const note=el('p','Préparation du téléchargement…');note.setAttribute('role','status');const link=el('a','Télécharger le fichier');link.className='btn primary';link.hidden=true;const close=el('button','Fermer');close.type='button';close.className='btn';const finish=()=>{dialog.close();dialog.remove();};close.onclick=finish;dialog.oncancel=event=>{event.preventDefault();finish();};dialog.append(el('h3',name),note,link,close);document.body.append(dialog);dialog.showModal();
 try{
  let address;
  if(driveId(path))address=await fileUrl(path,source);
  else{const result=await source.storage.from('files').createSignedUrl(path,3600,{download:true});if(result.error)throw result.error;address=result.data?.signedUrl;}
  if(!address)throw Error('Lien de téléchargement absent');if(!dialog.isConnected)return false;
  link.href=address;link.download=name;link.hidden=false;note.textContent='Appuyez sur Télécharger. Le navigateur proposera l’enregistrement ou l’ouverture du fichier ; cela ne l’ajoute pas automatiquement à la photothèque.';return true;
 }catch(error){if(dialog.isConnected)finish();throw error;}
}
function pruneMediaBindings(){for(const item of bindings)if(!item.node.isConnected)bindings.delete(item);}
let bindingsSweepScheduled=false;
if(document.body&&typeof MutationObserver==='function'){
 const observer=new MutationObserver(()=>{if(bindingsSweepScheduled)return;bindingsSweepScheduled=true;requestAnimationFrame(()=>{bindingsSweepScheduled=false;pruneMediaBindings();});});observer.observe(document.body,{childList:true,subtree:true});
}