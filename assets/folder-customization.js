import { centralAuth, requireMonNuageUser } from './central-auth.js?v=6';
import { uploadStoredVerified, catalogMonNuageFile, fileUrl } from './central-storage.js?v=9';

const user = await requireMonNuageUser();
const PREFERENCE_KEY = 'folder-customizations-v1';
const db = centralAuth;
let customizations = {};

const loaded = await db.from('app_preferences')
  .select('value')
  .eq('owner_id', user.id)
  .eq('app_slug', 'mon-nuage')
  .eq('preference_key', PREFERENCE_KEY)
  .maybeSingle();
if (loaded.error) throw new Error('Chargement des personnalisations impossible : ' + loaded.error.message);
if (loaded.data?.value && typeof loaded.data.value === 'object' && !Array.isArray(loaded.data.value)) {
  customizations = loaded.data.value;
}

async function persist() {
  const { data, error } = await db.from('app_preferences').upsert({
    owner_id: user.id,
    app_slug: 'mon-nuage',
    preference_key: PREFERENCE_KEY,
    value: customizations
  }, { onConflict: 'owner_id,app_slug,preference_key' }).select('id').single();
  if (error || !data?.id) throw error || new Error('Enregistrement central non confirmé.');
}

async function saveCustomization(folderId, value) {
  const previous = customizations[folderId];
  if (value === null) delete customizations[folderId];
  else customizations[folderId] = value;
  try {
    await persist();
  } catch (error) {
    if (previous === undefined) delete customizations[folderId];
    else customizations[folderId] = previous;
    throw error;
  }
}

function glyphFor(item) {
  if (!item) return '📁';
  if (item.kind === 'symbol') return item.value || '📁';
  const type = String(item.mimeType || '').toLowerCase();
  if (type.startsWith('image/')) return '🖼️';
  if (type.startsWith('video/')) return '🎬';
  if (type.startsWith('audio/')) return '🎵';
  if (type.includes('pdf')) return '📄';
  if (/model|3d|gltf|obj|stl/.test(type + ' ' + String(item.name || '').toLowerCase())) return '🧊';
  if (/zip|compressed|archive/.test(type + ' ' + String(item.name || '').toLowerCase())) return '📦';
  return '📎';
}

function renderCard(card) {
  const id = card.dataset.folderId;
  if (!id) return;
  let button = card.querySelector('.folder-visual');
  if (!button) {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'folder-visual';
    button.setAttribute('aria-label', 'Personnaliser le visuel du dossier');
    button.title = 'Personnaliser le visuel du dossier';
    button.addEventListener('click', event => {
      event.stopPropagation();
      openChooser(id, card.querySelector('.fname')?.textContent?.trim() || 'Dossier');
    });
    const actions = card.querySelector('.factions');
    card.insertBefore(button, actions || null);
  }

  const item = customizations[id];
  button.replaceChildren();
  button.dataset.kind = item?.kind || 'default';
  if (item?.kind === 'file' && String(item.mimeType || '').startsWith('image/')) {
    const image = document.createElement('img');
    image.alt = '';
    image.loading = 'lazy';
    image.draggable = false;
    image.dataset.path = item.path;
    button.append(image);
    fileUrl(item.path, db).then(url => {
      if (image.isConnected && image.dataset.path === item.path) image.src = url;
    }).catch(() => {
      if (image.isConnected) image.replaceWith(document.createTextNode(glyphFor(item)));
    });
  } else {
    const mark = document.createElement('span');
    mark.textContent = glyphFor(item);
    button.append(mark);
  }
  button.setAttribute('aria-label', item ? 'Modifier le visuel du dossier ' + (card.querySelector('.fname')?.textContent || '') : 'Ajouter un visuel au dossier ' + (card.querySelector('.fname')?.textContent || ''));
}

function refresh() {
  document.querySelectorAll('#folders .folder').forEach(renderCard);
}

function closeDialog(dialog) {
  if (dialog.open) dialog.close();
  dialog.remove();
}

function openChooser(folderId, folderName) {
  const dialog = document.createElement('dialog');
  dialog.className = 'app-dialog folder-custom-dialog';

  const title = document.createElement('h3');
  title.textContent = 'Visuel du dossier « ' + folderName + ' »';

  const description = document.createElement('p');
  description.textContent = 'Choisis un symbole libre ou importe un fichier. Le visuel et son réglage seront conservés dans le stockage central Mon Univers.';

  const symbolLabel = document.createElement('label');
  symbolLabel.className = 'folder-symbol-label';
  symbolLabel.textContent = 'Symbole, émoticône ou texte court';
  const symbolInput = document.createElement('input');
  symbolInput.type = 'text';
  symbolInput.maxLength = 20;
  symbolInput.placeholder = 'Ex. 🪷, ⭐, 🎨…';
  symbolInput.value = customizations[folderId]?.kind === 'symbol' ? customizations[folderId].value : '';
  symbolInput.setAttribute('aria-label', 'Symbole du dossier');
  symbolLabel.append(symbolInput);

  const fileLabel = document.createElement('label');
  fileLabel.className = 'btn folder-file-pick';
  fileLabel.textContent = 'Importer un fichier — tous formats';
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = '*/*';
  fileInput.hidden = true;
  fileLabel.append(fileInput);

  const status = document.createElement('p');
  status.className = 'folder-custom-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const actions = document.createElement('div');
  actions.className = 'dialog-actions';

  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'btn';
  clear.textContent = 'Retirer le visuel';

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'btn';
  cancel.textContent = 'Fermer';

  const save = document.createElement('button');
  save.type = 'button';
  save.className = 'btn primary';
  save.textContent = 'Enregistrer le symbole';

  actions.append(clear, cancel, save);
  dialog.append(title, description, symbolLabel, fileLabel, status, actions);
  document.body.append(dialog);
  dialog.showModal();

  cancel.onclick = () => closeDialog(dialog);
  clear.onclick = async () => {
    clear.disabled = true;
    try {
      await saveCustomization(folderId, null);
      refresh();
      closeDialog(dialog);
    } catch (error) {
      status.textContent = 'Personnalisation non modifiée : ' + (error.message || 'erreur inconnue');
      clear.disabled = false;
    }
  };

  save.onclick = async () => {
    const value = symbolInput.value.trim();
    if (!value) {
      status.textContent = 'Saisis un symbole ou choisis un fichier.';
      return;
    }
    save.disabled = true;
    try {
      await saveCustomization(folderId, { kind: 'symbol', value, updatedAt: new Date().toISOString() });
      refresh();
      closeDialog(dialog);
    } catch (error) {
      status.textContent = 'Symbole non enregistré : ' + (error.message || 'erreur inconnue');
      save.disabled = false;
    }
  };

  fileInput.onchange = async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    fileLabel.classList.add('is-busy');
    fileInput.disabled = true;
    save.disabled = true;
    clear.disabled = true;
    status.textContent = 'Import et vérification du fichier dans Mon Univers…';
    try {
      const safeName = String(file.name || 'visuel-dossier').replace(/[^a-zA-Z0-9._-]/g, '_').slice(-90) || 'visuel-dossier';
      const path = user.id + '/mon-nuage/folder-customizations/' + crypto.randomUUID() + '-' + safeName;
      await uploadStoredVerified(path, file, db);
      await catalogMonNuageFile(file, path, file.size, db);
      await saveCustomization(folderId, {
        kind: 'file',
        path,
        name: file.name || safeName,
        mimeType: file.type || 'application/octet-stream',
        size: Number(file.size) || 0,
        updatedAt: new Date().toISOString()
      });
      refresh();
      status.textContent = 'Fichier vérifié et personnalisation enregistrée dans Mon Univers.';
      closeDialog(dialog);
    } catch (error) {
      status.textContent = 'Import non entièrement confirmé : ' + (error.message || 'erreur inconnue') + '. Le fichier n’est pas défini comme visuel du dossier.';
      fileInput.disabled = false;
      save.disabled = false;
      clear.disabled = false;
      fileLabel.classList.remove('is-busy');
    }
  };
}

const target = document.getElementById('folders');
if (target) {
  const observer = new MutationObserver(refresh);
  observer.observe(target, { childList: true, subtree: true });
}
refresh();
