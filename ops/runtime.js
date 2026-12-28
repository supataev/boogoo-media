import stub from './stub.js'
import worker from './worker.js'
const origin='https://boogoo.media'
const submit=(email)=>worker.fetch(new Request(origin+'/admin/login',{method:'POST',headers:{origin,'Content-Type':'application/x-www-form-urlencoded'},body:'email='+email+'&password=fixture'}))
export default {async test(){
 globalThis.fetch=(url,init)=>stub.fetch(new Request(url,init))
 const r=await submit('user@example.invalid')
 if(r.status!==303)throw Error('Login status '+r.status)
 const cookie=r.headers.get('set-cookie').split(';')[0]
 const view=await worker.fetch(new Request(origin+'/admin',{headers:{cookie}}))
 if(view.status!==200||!(await view.text()).includes('RADAR'))throw Error('Dashboard')
 const logout=await worker.fetch(new Request(origin+'/admin/logout',{method:'POST',headers:{origin,cookie}}))
 if(!logout.headers.get('set-cookie').includes('Max-Age=0'))throw Error('Logout')
 if((await submit('redirect@example.invalid')).status!==503)throw Error('Redirect must fail closed')
}}
