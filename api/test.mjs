import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {mkdtempSync,readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs'
import {edit} from './access.mjs'
import {gateway} from './gateway.mjs'
export async function listen(server){
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve))
 return 'http://127.0.0.1:'+server.address().port
}
const questions=[{id:'q0',label:'What is your earliest joining date?',allowed:['start'],type:'date'}]
async function setup(t,overrides={}){
 mkdirSync('scratch',{recursive:true})
 const root=mkdtempSync('scratch/access-'),file=root+'/users.json'
 const a=edit(file,'grant','one'),b=edit(file,'grant','two')
 const state={calls:[],output:{q0:'start'}}
 const model=createServer(async(req,res)=>{
   let body=''
   for await(const part of req)body+=part
   state.calls.push({url:req.url,body,auth:req.headers.authorization})
   if(state.hold)await state.hold
   res.end(JSON.stringify({message:{content:JSON.stringify(state.output)}}))
 })
 const app=gateway({AI_ENABLED:'true',ACCESS_FILE:file,OLLAMA_URL:await listen(model),...overrides})
 const origin=await listen(app)
 const send=(key,data={questions},path='/v1/match')=>fetch(origin+path,{
  headers:{Authorization:'Bearer '+key,'content-type':'application/json'},method:'POST',body:JSON.stringify(data)})
 t.after(()=>{for(const s of [model,app]){s.close();s.closeAllConnections()}rmSync(root,{recursive:true})})
 return {send,state,origin,a,b,file,app}
}
test('public resources work without a model and matching stays closed',async t=>{
 const {origin,send,a}=await setup(t,{AI_ENABLED:'false'})
 for(const path of ['/','/practice','/privacy','/readyz','/healthz'])assert.equal((await fetch(origin+path)).status,200)
 assert.equal((await send(a)).status,503)
 assert.equal((await fetch(origin+'/api/chat')).status,404)
})
test('access rotation, revocation, expiry and invalid secret fail closed',async t=>{
 const {file,a,b,send,origin}=await setup(t)
 assert.ok(!readFileSync(file,'utf8').includes(a))
 assert.equal((await send('bogus')).status,401)
 const rotated=edit(file,'grant','one')
 assert.equal((await send(a)).status,401)
 assert.equal((await send(rotated)).status,200)
 edit(file,'revoke','one')
 assert.equal((await send(rotated)).status,401)
 assert.equal((await send(b)).status,200)
 const list=JSON.parse(readFileSync(file));list[0].expires=1
 writeFileSync(file,JSON.stringify(list))
 assert.equal((await send(b)).status,401)
 writeFileSync(file,'broken')
 assert.equal((await send(b)).status,503)
 assert.equal((await fetch(origin+'/readyz')).status,503)
})
test('only the matching contract reaches the model, outputs revalidated',async t=>{
 const {send,a,state}=await setup(t)
 for(const body of [{questions,profile:{}},{resume:'text'},{questions:[{...questions[0],value:'secret'}]},{questions:[{...questions[0],allowed:['password']}]},{questions:[]}]){
   assert.equal((await send(a,body)).status,400)
 }
 assert.equal((await send(a,{text:'x'.repeat(20000)})).status,413)
 assert.equal(state.calls.length,0)
 assert.deepEqual(await (await send(a)).json(),{matches:['start']})
 const call=state.calls[0]
 assert.equal(call.url,'/api/chat')
 assert.ok(!call.auth&&!call.body.includes(a))
 assert.deepEqual(JSON.parse(JSON.parse(call.body).messages[1].content),{questions})
 state.output={q0:'email',q1:'start'}
 assert.deepEqual(await (await send(a)).json(),{matches:[null]})
})
test('limits are independent across accounts',async t=>{
 const {send,a,b}=await setup(t,{PER_USER_RPM:'1'})
 assert.equal((await send(a)).status,200)
 assert.equal((await send(a)).status,429)
 assert.equal((await send(b)).status,200)
})
test('admin API returns 404 when ADMIN_SECRET not set',async t=>{
 const {origin}=await setup(t,{AI_ENABLED:'false'})
 assert.equal((await fetch(origin+'/admin')).status,200)
 assert.equal((await fetch(origin+'/admin/stats')).status,404)
})
test('admin html loads without auth, API endpoints require auth',async t=>{
 const {origin}=await setup(t,{AI_ENABLED:'false',ADMIN_SECRET:'correctsecret'})
 assert.equal((await fetch(origin+'/admin')).status,200)
 assert.equal((await fetch(origin+'/admin/stats',{headers:{authorization:'Bearer wrongsecret'}})).status,404)
 assert.equal((await fetch(origin+'/admin/users',{headers:{authorization:'Bearer wrongsecret'}})).status,404)
})
test('admin stats returns snapshot with correct secret',async t=>{
 const {origin}=await setup(t,{AI_ENABLED:'false',ADMIN_SECRET:'correctsecret'})
 const res=await fetch(origin+'/admin/stats',{headers:{authorization:'Bearer correctsecret'}})
 assert.equal(res.status,200)
 const body=await res.json()
 assert.ok('requests' in body && 'errors' in body)
})
test('admin grant creates a key and revoke removes it',async t=>{
 const {origin,file}=await setup(t,{AI_ENABLED:'false',ADMIN_SECRET:'correctsecret'})
 const h={authorization:'Bearer correctsecret','content-type':'application/json'}
 const gr=await fetch(origin+'/admin/grant',{method:'POST',headers:h,body:JSON.stringify({id:'test-u1',days:1})})
 assert.equal(gr.status,200)
 const {key}=await gr.json()
 assert.ok(key?.startsWith('ak_'))
 const rv=await fetch(origin+'/admin/revoke',{method:'POST',headers:h,body:JSON.stringify({id:'test-u1'})})
 assert.equal(rv.status,200)
 assert.deepEqual(await rv.json(),{ok:true})
})
test('bounded concurrency, timeout recovery and draining',async t=>{
 const {send,a,b,state,app}=await setup(t,{MAX_INFLIGHT:'1',TIMEOUT_MS:'350'})
 let release
 state.hold=new Promise(resolve=>release=resolve)
 const first=send(a)
 for(let i=0;i<30&&!state.calls.length;i++)await new Promise(r=>setTimeout(r,5))
 assert.equal((await send(b)).status,429)
 assert.equal((await first).status,504)
 release()
 assert.equal((await send(b)).status,200)
 app.drain()
 assert.equal((await send(a)).status,503)
})
