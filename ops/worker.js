// Only the public client key is used. The RPC independently checks identity, session and password age.
const api='https://zsltcfkadveysjqcenpu.supabase.co'
const key='sb_publishable_GbTKGvfeGaHv7DGxqjEz7w_cRvI5kwb'
const cookie='__Host-boogoo_ops'
const headers={'content-type':'text/html; charset=utf-8','cache-control':'private, no-store',
  'content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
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
const date=iso=>iso?new Date(Date.parse(iso)+21600000).toISOString().slice(5,16).replace('T',' · '):'—'
function dashboard(data,query){
 const choice=(name,list)=>list.find(x=>String(x)===query.get(name))??list[0]
 const hours=choice('hours',[24,168]), limit=choice('stale',[24,12,48]), refresh=choice('refresh',[0,60,300])
 const select=(key,label,items,value)=>`<label>${label}<select name="${key}">${items.map(([n,t])=>`<option value="${n}" ${value===n?'selected':''}>${t}</option>`).join('')}</select></label>`
 const age=t=>(Date.parse(data.at)-Date.parse(t))/3600000
 const feeds=(data.feeds??[]).map(f=>({...f,state:!f.active?'Пауза':!f.last||age(f.last)>.5?'Задержка':f.status!=='ok'?'Ошибка':!f.latest||age(f.latest)>limit?'Нет свежих':'В норме'}))
 const count=feeds.reduce((n,f)=>n+(hours===24?f.day:f.week),0)
 return page(`<header><h1>Ситуационная комната</h1><form method="post" action="/admin/logout"><button>Выйти</button></form></header>
 <p>RADAR · Обновлено ${date(data.at)} · Сеанс до 30 минут</p>
 <div class="stats"><article>В архиве<strong>${Number(data.total)}</strong></article><article>За ${hours} ч<strong>${count}</strong></article>
 <article>В норме<strong>${feeds.filter(f=>f.state==='В норме').length} / ${feeds.filter(f=>f.active).length}</strong></article></div>
 <div class="panel"><form action="/admin" method="get">
 ${select('hours','Период',[[24,'Сутки'],[168,'7 дней']],hours)}
 ${select('stale','Порог давности',[[12,'12 ч'],[24,'24 ч'],[48,'48 ч']],limit)}
 ${select('refresh','Обновление',[[0,'Вручную'],[60,'1 мин'],[300,'5 мин']],refresh)}
 <button>Применить</button></form><p>Настройки меняют только этот вид. Расписание сбора остаётся прежним.</p>
 <table><thead><tr><th>Источник</th><th>Состояние</th><th>Последний опрос</th><th>Публикация</th><th>За ${hours} ч</th></tr></thead><tbody>
 ${feeds.map(f=>`<tr><td>${esc(f.name)} · ${esc(f.lang)}</td><td class="${f.state==='В норме'?'ok':'warn'}">${f.state}</td><td>${date(f.last)}</td><td>${date(f.latest)}</td><td>${Number(hours===24?f.day:f.week)}</td></tr>`).join('')}</tbody></table></div>
 <h2>Последние публикации</h2>${(data.news??[]).filter(a=>age(a.published_at)<=hours).map(a=>`<section><small>${date(a.published_at)} · ${esc(a.publisher)} · ${esc(a.language)}</small><br>${esc(a.headline)}</section>`).join('')||'Нет публикаций за этот период.'}`,200,refresh?{Refresh:String(refresh)}:{})
}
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
   return dashboard(await r.json(),u.searchParams)
 }catch{return page('<p>Панель временно недоступна.</p><a href="/admin">Повторить</a>',503)}
}}
