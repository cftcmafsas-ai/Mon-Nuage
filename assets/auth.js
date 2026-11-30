const supabase=window.supabase.createClient('https://lsvfgknxxbhpsgptfxwt.supabase.co','sb_publishable_EOu9Iteyr3zDCkWOMGzSUA_-6SM04ZM',{auth:{storage:window.sessionStorage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const msg=document.getElementById('message');
const login=document.getElementById('login-form');
const signup=document.getElementById('signup-form');
if(login)login.addEventListener('submit',async e=>{e.preventDefault();msg.textContent='Connexion…';const {error}=await supabase.auth.signInWithPassword({email:document.getElementById('email').value,password:document.getElementById('password').value});if(error){msg.textContent=error.message}else{
 const requested=new URLSearchParams(location.search).get('next')||'home.html';
 const destination=/^(home|files|settings|contacts|duplicates|collections|collection|add|security|analysis)\.html(?:\?[^#]*)?(?:#.*)?$/.test(requested)?requested:'home.html';
 location.assign(destination);
}});
if(signup){signup.addEventListener('submit',e=>{e.preventDefault();location.href='https://mon-administration.rodolphetorrestirado.com/';});}