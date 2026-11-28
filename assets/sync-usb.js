const db=window.supabase.createClient('https://aosyeewlrzibqaklhcxp.supabase.co','sb_publishable_MNA_y086hJoleBjry7sm1Q_Mt0yNAnv');
const {data:auth,error:authError}=await db.auth.getUser();
if(authError||!auth.user){location.replace('index.html');throw Error('Connexion requise');}
const user=auth.user,root=document.getElementById('usb-sync');
if(root){
 const pick=root.querySelector('#usb-pick'),run=root.querySelector('#usb-run'),status=root.querySelector('#usb-status'),folder=root.querySelector('#usb-folder');
 const toCloud=root.querySelector('#usb-to-cloud'),toUsb=root.querySelector('#cloud-to-usb');
 const googleToggle=root.querySelector('#google-temp-toggle');
 if(googleToggle){googleToggle.addEventListener('change',()=>{const details=document.getElementById('settings-storage-options');if(details){details.open=googleToggle.checked;if(googleToggle.checked)details.scrollIntoView({behavior:'smooth',block:'center'});}else{say('Le panneau Google Drive temporaire n’est pas encore chargé. Recharge les paramètres puis réessaie.');}});document.addEventListener('toggle',event=>{if(event.target?.id==='settings-storage-options')googleToggle.checked=event.target.open;},true);}
 let directory=null,busy=false;
 const say=t=>status.textContent=t;
 const safeName=n=>String(n||'fichier').replaceAll('/','_').replaceAll(String.fromCharCode(92),'_').replaceAll(String.fromCharCode(0),'_');
 const kind=f=>{const ext=String(f.name).toLowerCase().split('.').pop();return f.type?.startsWith('image/')||['heic','heif','jpg','jpeg','png','gif','webp','avif','tif','tiff'].includes(ext)?'image':f.type?.startsWith('video/')?'video':f.type?.startsWith('audio/')?'audio':'document';};
 async function walk(handle){
  const found=[];
  for await(const entry of handle.values()){
   if(entry.kind==='file'){const file=await entry.getFile();found.push({file,relative:entry.name});}
  }
  return found;
 }
 async function cloudRows(){
  const {data,error}=await db.from('files').select('id,name,type,size,mime_type,storage_path,folder').eq('user_id',user.id).order('name').limit(2000);
  if(error)throw error;return data||[];
 }
 pick.addEventListener('click',async()=>{
  if(!('showDirectoryPicker'in window)){say('Ce navigateur ne permet pas de choisir un dossier USB directement. Essaie Chrome ou Edge sur ordinateur, dans une page sécurisée.');return;}
  try{directory=await window.showDirectoryPicker({id:'mon-nuage-usb',mode:'readwrite'});folder.textContent='Dossier connecté : '+directory.name;say('Dossier prêt. Les fichiers directement à sa racine seront synchronisés ; les sous-dossiers ne sont pas inclus.');run.disabled=false;}
  catch(e){if(e.name!=='AbortError')say('Connexion du dossier impossible : '+e.message);}
 });
 run.addEventListener('click',async()=>{
  if(busy||!directory)return;
  if(!toCloud.checked&&!toUsb.checked){say('Coche au moins un sens de synchronisation.');return;}
  busy=true;run.disabled=true;pick.disabled=true;let sent=0,received=0,skipped=0,failed=0;
  try{
   const local=await walk(directory),cloud=await cloudRows();
   const localByName=new Map(local.map(x=>[x.file.name,x]));
   const cloudByName=new Map(cloud.map(x=>[x.name,x]));
   if(toCloud.checked){
    for(const item of local){
     const existing=cloudByName.get(item.file.name);
     if(existing){if(Number(existing.size)!==item.file.size)skipped++;continue;}
     if(!item.file.size){skipped++;continue;}
     try{
      const id=crypto.randomUUID(),path=user.id+'/'+id+'-'+safeName(item.file.name);
      const uploaded=await db.storage.from('files').upload(path,item.file,{upsert:false,contentType:item.file.type||'application/octet-stream'});
      if(uploaded.error)throw uploaded.error;
      const row={id,user_id:user.id,name:item.file.name,type:kind(item.file),size:item.file.size,mime_type:item.file.type||null,storage_path:path,folder:'',tags:[],is_favorite:false};
      const saved=await db.from('files').insert(row);
      if(saved.error)throw saved.error;
      sent++;cloudByName.set(item.file.name,row);
     }catch(e){failed++;say('Envoi de '+item.file.name+' impossible : '+e.message);}
    }
   }
   if(toUsb.checked){
    const fresh=await cloudRows();
    for(const item of fresh){
     if(String(item.storage_path||'').startsWith('gdrive/')){skipped++;continue;}
     const localItem=localByName.get(item.name);
     if(localItem){if(localItem.file.size!==Number(item.size))skipped++;continue;}
     try{
      const signed=await db.storage.from('files').createSignedUrl(item.storage_path,300);
      if(signed.error||!signed.data?.signedUrl)throw signed.error||Error('Lien de téléchargement indisponible');
      const response=await fetch(signed.data.signedUrl);if(!response.ok)throw Error('Téléchargement HTTP '+response.status);
      const blob=await response.blob();if(blob.size!==Number(item.size))throw Error('Taille reçue différente : fichier non écrit');
      const handle=await directory.getFileHandle(safeName(item.name),{create:true});
      const writable=await handle.createWritable();await writable.write(blob);await writable.close();received++;
     }catch(e){failed++;say('Copie de '+item.name+' impossible : '+e.message);}
    }
   }
   say('Synchronisation terminée : '+sent+' envoyé(s) vers Mon Nuage, '+received+' copié(s) sur la clé, '+skipped+' ignoré(s) (déjà présent(s), conflit ou source Google), '+failed+' erreur(s). Aucun fichier source n’a été supprimé ni remplacé.');
  }catch(e){say('Synchronisation interrompue : '+e.message+' — les fichiers déjà copiés restent conservés.');}
  finally{busy=false;run.disabled=false;pick.disabled=false;}
 });
}
