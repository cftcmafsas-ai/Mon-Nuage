const supabase = window.supabase.createClient(
  'https://lsvfgknxxbhpsgptfxwt.supabase.co',
  'sb_publishable_EOu9Iteyr3zDCkWOMGzSUA_-6SM04ZM'
);

const statusLabels = {
  guest: 'Invité — consultation uniquement',
  trial: 'Essai — consultation uniquement',
  pending: 'En attente — consultation uniquement',
  full: 'Accès complet',
  admin: 'Administrateur',
  blocked: 'Accès suspendu — consultation interdite'
};

const statusOptions = [
  ['guest', 'Invité'],
  ['trial', 'Essai'],
  ['pending', 'En attente'],
  ['full', 'Accès complet'],
  ['blocked', 'Bloquer ce compte']
];

const el = (tag, text) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
};

async function startAccessControl() {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return;

  const user = userData.user;
  const { data: access, error } = await supabase
    .from('app_access')
    .select('access_level, managed_apps!inner(slug)')
    .eq('user_id', user.id)
    .eq('managed_apps.slug', 'mon-nuage')
    .maybeSingle();

  const statusNode = document.getElementById('account-access-status');
  const status = error ? 'trial' : (access?.access_level || 'trial');
  if (statusNode) {
    statusNode.textContent = error
      ? 'Impossible de vérifier le statut du compte pour le moment.'
      : 'Statut de ton compte : ' + (statusLabels[status] || statusLabels.trial) + '.';
  }

  if (!statusNode && status !== 'full' && status !== 'admin') {
    const main = document.querySelector('main');
    if (main) {
      const banner = el('section');
      banner.className = 'panel account-access-banner';
      banner.setAttribute('role', 'status');
      banner.textContent = status === 'blocked'
        ? 'Ton accès à Mon Nuage est suspendu. Contacte l’administrateur si tu penses qu’il s’agit d’une erreur.'
        : 'Mode ' + (status === 'guest' ? 'Invité' : status === 'pending' ? 'En attente' : 'Essai') +
          ' : tu peux consulter ton espace, mais les ajouts, modifications et suppressions sont bloqués tant que l’administrateur ne t’accorde pas l’accès complet.';
      main.prepend(banner);
    }
  }

  const panel = document.getElementById('admin-access-panel');
  if (!panel || status !== 'admin') return;
  panel.hidden = false;
  const settingsNav = document.querySelector('.settings-page-nav');
  if (settingsNav && !settingsNav.querySelector('a[href="#admin-access-panel"]')) {
    const link = el('a', 'Administration des comptes');
    link.className = 'btn';
    link.href = '#admin-access-panel';
    settingsNav.append(link);
  }
  // Les droits d'accès sont désormais gérés depuis Mon Administration.
}

async function loadAccounts() {
  const root = document.getElementById('admin-access-list');
  const feedback = document.getElementById('admin-access-message');
  if (!root) return;
  root.replaceChildren(el('p', 'Chargement des comptes…'));

  const { data, error } = await supabase.functions.invoke('manage-access', { method: 'GET' });
  if (error || !data?.accounts) {
    root.replaceChildren(el('p', 'Impossible de charger les comptes. ' + (error?.message || '')));
    if (feedback) feedback.textContent = 'Vérifie la connexion puis actualise la page.';
    return;
  }

  root.replaceChildren();
  if (!data.accounts.length) {
    root.append(el('p', 'Aucun compte utilisateur pour le moment.'));
    return;
  }

  data.accounts.forEach(account => {
    const card = el('article');
    card.className = 'admin-account-row';
    const details = el('div');
    details.className = 'admin-account-details';
    const email = el('strong', account.email || 'Adresse non renseignée');
    const date = account.created_at
      ? new Date(account.created_at).toLocaleDateString('fr-FR')
      : 'Date inconnue';
    const meta = el('small', 'Créé le ' + date + ' · ' + (statusLabels[account.status] || account.status));
    details.append(email, meta);
    card.append(details);

    if (account.status === 'admin') {
      const adminTag = el('span', 'Administrateur');
      adminTag.className = 'admin-account-tag';
      card.append(adminTag);
    } else {
      const select = el('select');
      select.setAttribute('aria-label', 'Statut de ' + (account.email || 'ce compte'));
      statusOptions.forEach(([value, label]) => {
        const option = el('option', label);
        option.value = value;
        select.append(option);
      });
      select.value = statusOptions.some(([value]) => value === account.status) ? account.status : 'trial';

      const save = el('button', 'Enregistrer');
      save.type = 'button';
      save.className = 'btn primary';
      save.addEventListener('click', async () => {
        save.disabled = true;
        save.textContent = 'Enregistrement…';
        if (feedback) feedback.textContent = '';
        const result = await supabase.functions.invoke('manage-access', {
          body: { user_id: account.user_id, status: select.value }
        });
        if (result.error) {
          if (feedback) feedback.textContent = 'Modification impossible : ' + result.error.message;
          save.disabled = false;
          save.textContent = 'Réessayer';
          return;
        }
        if (feedback) feedback.textContent = 'Statut mis à jour pour ' + (account.email || 'le compte') + '.';
        await loadAccounts();
      });
      card.append(select, save);
    }
    root.append(card);
  });
}

startAccessControl().catch(error => {
  const node = document.getElementById('account-access-status');
  if (node) node.textContent = 'Vérification du compte indisponible : ' + error.message;
});
