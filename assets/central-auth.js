// Authentification unique de Mon Nuage via le compte central Mon Univers.
const centralAuth = window.supabase.createClient(
  'https://lsvfgknxxbhpsgptfxwt.supabase.co',
  'sb_publishable_EOu9Iteyr3zDCkWOMGzSUA_-6SM04ZM',
  { auth: { storage: window.sessionStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }
);
export async function requireMonNuageUser({ redirect = true } = {}) {
  const { data, error } = await centralAuth.auth.getUser();
  if (error || !data?.user) {
    if (redirect) {
      const requestedPage = (location.pathname.split('/').pop() || 'home.html') + location.search + location.hash;
      const allowedPage = /^(home|files|settings|contacts|duplicates|collections|collection|add|security|analysis)\.html(?:\?[^#]*)?(?:#.*)?$/.test(requestedPage)
        ? requestedPage
        : 'home.html';
      location.assign('login.html?next=' + encodeURIComponent(allowedPage));
    }
    throw new Error('Session Mon Univers absente ou expirée. Connecte-toi depuis Mon Univers.');
  }
  return data.user;
}
export { centralAuth };
