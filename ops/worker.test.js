import worker from './worker.js'
import assert from 'node:assert/strict'
import test from 'node:test'
const origin='https://boogoo.media'
const get=(path='/admin',token='')=>worker.fetch(new Request(origin+path,{headers:{cookie:'__Host-boogoo_ops='+token}}))
const post=(path,site=origin)=>worker.fetch(new Request(origin+path,{method:'POST',headers:{origin:site},body:new URLSearchParams({email:'test@example.invalid',password:'dummy'})}))
test('Private server pages',async t=>{
 let valid=false
 const api=t.mock.method(globalThis,'fetch',async(url,init)=>{
   if(url.includes('/token?')) return Response.json({access_token:'fake'})
   assert.ok(url.endsWith('/rpc/boogoo_situation'))
   assert.equal(init.headers.Authorization,'Bearer fake')
   if(!valid)return new Response(null,{status:403})
   return Response.json({total:9,at:'2026-12-28T01:00:00Z',feeds:[],news:[{headline:'<b>unsafe</b>',publisher:'Test',language:'ky',published_at:'2026-12-28T00:00:00Z'}]})
 })
 for(const path of ['/admin','/admin/']){
   const r=await get(path)
   assert.equal(r.status,401)
   assert.equal(r.headers.get('referrer-policy'),'same-origin')
   assert.match(r.headers.get('cache-control'),/no-store/)
   assert.doesNotMatch(await r.text(),/RADAR/)
 }
 assert.equal((await post('/admin/login','https://example.invalid')).status,403)
 for(const path of ['/admin/login','/admin/logout']){
   const blocked=await post(path,'null')
   assert.equal(blocked.status,403)
   assert.match(await blocked.text(),/href="\/admin"/)
   assert.equal((await worker.fetch(new Request(origin+path,{method:'POST'}))).status,403)
 }
 assert.equal(api.mock.callCount(),0)
 assert.equal((await post('/admin/login')).status,401)
 assert.equal((await get('/admin','fake')).status,401)
 valid=true
 const logged=await post('/admin/login')
 assert.equal(logged.status,303)
 assert.match(logged.headers.get('set-cookie'),/HttpOnly; SameSite=Strict; Path=\/; Max-Age=1800/)
 const data=await get('/admin?hours=168&refresh=60','fake')
 assert.equal(data.headers.get('referrer-policy'),'same-origin')
 assert.equal(data.headers.get('refresh'),'60')
 const html=await data.text()
 assert.match(html,/За 168 ч/)
 assert.match(html,/&lt;b&gt;unsafe/)
 assert.doesNotMatch(html,/<b>unsafe/)
 assert.match((await post('/admin/logout')).headers.get('set-cookie'),/Max-Age=0/)
})

test('All sections render without embedding untrusted HTML',async t=>{
 const data={at:'2026-12-28T07:00:00Z',total:3,
  news:[{headline:'Цены на газ <script>',publisher:'Кабар',language:'ru',published_at:'2026-12-28T06:50:00Z',url:'https://kabar.kg/a'}],
  feeds:[],brand:{count:1,at:'2026-12-28T01:00:00Z',audit:[{views:10,title:'<script>',url:'javascript:alert(1)'}]}}
 t.mock.method(globalThis,'fetch',async(url)=>url.includes('bbci.co.uk')?
 new Response('<item><title>Trade and exports</title><link>https://www.bbc.com/news/example</link><pubDate>Mon, 28 Dec 2026 06:00:00 GMT</pubDate></item>'):Response.json(data))
 for(const view of ['today','topics','world','channels','feeds','settings']){
  const r=await get('/admin?view='+view,'fake')
  assert.equal(r.status,200)
  const html=await r.text()
  assert.doesNotMatch(html,/<script>|javascript:alert|undefined/)
  if(view==='world')assert.match(html,/Trade and exports/)
  if(view==='channels')assert.match(html,/&lt;script&gt;/)
 }
 assert.equal((await post('/admin/report')).status,401)
})
