import {room} from './room.js'
// Only the public client key is used. The RPC independently checks identity, session and password age.
const api='https://zsltcfkadveysjqcenpu.supabase.co'
const key='sb_publishable_GbTKGvfeGaHv7DGxqjEz7w_cRvI5kwb'
const cookie='__Host-boogoo_ops'
const headers={'content-type':'text/html; charset=utf-8','cache-control':'private, no-store',
  'content-security-policy':"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'referrer-policy':'same-origin','x-content-type-options':'nosniff','x-frame-options':'DENY'}
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function page(body,status=200,extra={}){
 return new Response(`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <meta name="robots" content="noindex,nofollow"><title>BooGoo · Ситуационная комната</title>
 <style>
 *{box-sizing:border-box}body{background:#101925;color:#eff4fa;font:16px/1.5 system-ui;margin:auto;padding:5vh 5vw;max-width:1160px}
 header,form,.stats{display:flex;flex-wrap:wrap;align-items:center;gap:14px}header{justify-content:space-between}
 b{letter-spacing:.12em;color:#92daf7}h1{font-size:clamp(26px,4vw,42px);letter-spacing:-.04em;margin:.65em 0}
 input,select,button{font:inherit;padding:10px;border:1px solid #516579;border-radius:8px;color:inherit;background:#102030}
 button{cursor:pointer;background:#a5e6fc;color:#102030;font-weight:650}a{color:#a5e6fc}
 .login,article,.panel{border:1px solid #324357;background:#172435;border-radius:14px;padding:20px}
 .login{margin:8vh auto;max-width:440px}.login *{width:100%}small,time,label,p{color:#b4c6d9}
 article{flex:1;min-width:145px}strong{display:block;font-size:32px}table{border-collapse:collapse;width:100%;white-space:nowrap}
 td,th{padding:12px 14px 12px 0;text-align:left;border-bottom:1px solid #324357}th{font-size:14px;color:#b4c6d9}
 .panel{overflow:auto;margin:22px 0}section{padding:14px 0;border-bottom:1px solid #324357;overflow-wrap:anywhere}
 .ok{color:#7ce6c7}.warn{color:#ffca86}label select{display:block;margin-top:4px}form{align-items:end}
 </style><body><header><b>BOOGOO MEDIA</b>Бишкек · UTC+6</header>${body}</body></html>`,
 {status,headers:{...headers,...extra}})
}
const session=value=>({'set-cookie':cookie+'='+value+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(value?1800:0)})
function login(error=''){
 return page(`<div class="login"><h1>Ситуационная комната</h1><p>${error}</p>
 <form method="post" action="/admin/login"><label>Электронная почта<input required type="email" name="email" autocomplete="username"></label>
 <label>Пароль BooGoo<input required type="password" name="password" autocomplete="current-password"></label>
 <button>Войти</button></form><p><a href="/setup-admin">Создать пароль через Google</a></p></div>`,401,session(''))
}
async function post(path,body,token){
 const response=await fetch(api+path,{method:'POST',redirect:'manual',headers:{apikey:key,'Content-Type':'application/json',
 ...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)})
 if(response.status>=300 && response.status<400)throw Error('Unexpected upstream redirect')
 return response
}
const snapshot=token=>post('/rest/v1/rpc/boogoo_situation',{},token)
export default {async fetch(req,env){
 const u=new URL(req.url),path=u.pathname
 if(path!=='/admin'&&!path.startsWith('/admin/'))return env.ASSETS.fetch(req)
 if(u.origin!=='https://boogoo.media')return u.origin==='https://www.boogoo.media'&&req.method==='GET'?Response.redirect('https://boogoo.media/admin'+u.search,302):page('404',404)
 const token=(req.headers.get('cookie')||'').split(/; */).find(c=>c.startsWith(cookie+'='))?.slice(cookie.length+1)
 const redirect=value=>new Response(null,{status:303,headers:{...headers,Location:'/admin',...session(value)}})
 try{
   if(req.method==='POST'){
     if(req.headers.get('origin')!==u.origin)return page('<p>Не удалось подтвердить источник формы. Откройте страницу входа заново.</p><a href="/admin">Вернуться ко входу</a>',403)
     if(path==='/admin/logout'){
       if(token)await post('/auth/v1/logout?scope=local',{},token).catch(()=>null)
       return redirect('')
     }
     if(path==='/admin/report'){
       if(!token)return login()
       if(!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return page('400',400)
       const form=await req.formData()
       const params={network:form.get('network'),period_end:form.get('period_end')}
       for(const k of ['audience','impressions','actions'])params[k]=form.get(k)||null
       const r=await post('/rest/v1/rpc/boogoo_record_channel',params,token)
       if([401,403].includes(r.status))return login('Войдите снова.')
       if(!r.ok)return page('<p>Проверьте дату и показатели. Импортированные отчёты нельзя перезаписывать.</p><a href="/admin?view=channels">Назад</a>',400)
       return new Response(null,{status:303,headers:{...headers,Location:'/admin?view=channels&saved=1'}})
     }
     if(path!=='/admin/login'||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return page('400',400)
     const form=await req.formData()
     const email=form.get('email'),password=form.get('password')
     if(!email||!password||email.length>254||password.length>128)return login('Проверьте данные.')
     const response=await post('/auth/v1/token?grant_type=password',{email,password})
     if(response.status===429)return login('Слишком много попыток. Попробуйте позже.')
     if(!response.ok)return login('Не удалось войти.')
     const {access_token}=await response.json()
     if(!access_token||!(await snapshot(access_token)).ok)return login('Не удалось войти.')
     return redirect(access_token)
   }
   if(req.method!=='GET'||!['/admin','/admin/'].includes(path))return page('404',404)
   if(!token)return login()
   const r=await snapshot(token)
   if([401,403].includes(r.status))return login('Войдите снова.')
   if(!r.ok)throw Error()
   return await room(await r.json(),u.searchParams,page)
 }catch{return page('<p>Панель временно недоступна.</p><a href="/admin">Повторить</a>',503)}
}}
