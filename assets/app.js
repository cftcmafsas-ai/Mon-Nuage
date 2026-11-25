const supabase=window.supabase.createClient('https://aosyeewlrzibqaklhcxp.supabase.co','sb_publishable_MNA_y086hJoleBjry7sm1Q_Mt0yNAnv');
const {data}=await supabase.auth.getUser();
if(!data.user){location.href='index.html'}else{const w=document.getElementById('welcome');if(w)w.textContent='Bonjour '+(data.user.user_metadata?.name||data.user.email)}
const lo=document.getElementById('logout');
if(lo)lo.addEventListener('click',async()=>{await supabase.auth.signOut();location.href='index.html'});