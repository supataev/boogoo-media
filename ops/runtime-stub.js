// Isolated workerd fixture. No requests reach the network.
export default {async fetch(req){
 const path=new URL(req.url).pathname
 if(path==='/auth/v1/token'){
   if((await req.json()).email==='redirect@example.invalid')return Response.redirect('https://example.invalid/unexpected',307)
   return Response.json({access_token:'fixture'})
 }
 if(path==='/rest/v1/rpc/boogoo_situation' && req.headers.get('authorization')==='Bearer fixture')
   return Response.json({at:'2026-12-28T01:00:00Z',total:1,feeds:[],news:[]})
 if(path==='/auth/v1/logout')return new Response(null,{status:204})
 return Response.json({access_token:'fixture'})
}}
