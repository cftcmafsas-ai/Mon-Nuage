// Authentification unique de Mon Nuage via le compte central Mon Univers.
const centralAuth = window.supabase.createClient(
  'https://lsvfgknxxbhpsgptfxwt.supabase.co',
  'sb_publishable_EOu9Iteyr3zDCkWOMGzSUA_-6SM04ZM',
  { auth: { storage: window.sessionStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }
);
export async function requireMonNuageUser({ redirect = true } = {}) {
  const { data, error } = await centralAuth.auth.getUser();
  if (error || !data?.user) {
    if (redirect) location.assign('login.html');
    throw new Error('Session Mon Univers absente ou expirée. Connecte-toi depuis Mon Univers.');
  }
  return data.user;
}
export { centralAuth };
