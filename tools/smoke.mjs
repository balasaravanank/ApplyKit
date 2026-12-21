import assert from 'node:assert/strict'
import {gateway} from '../api/gateway.mjs'
import {edit} from '../api/access.mjs'
import {mkdtempSync,rmSync,mkdirSync} from 'node:fs'
mkdirSync('scratch',{recursive:true})
const testdir=mkdtempSync('scratch/llm-')
const file=testdir+'/users.json'
const token=edit(file,'grant','smoke')
const server=gateway({ACCESS_FILE:file,AI_ENABLED:'true',OLLAMA_URL:'http://127.0.0.1:11434',MODEL:process.env.LIVE_MODEL||'qwen2.5:0.5b',TIMEOUT_MS:100000})
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const response=await fetch('http://127.0.0.1:'+server.address().port+'/v1/match',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({questions:[{id:'q0',label:'When would you be available to start work?',type:'date',allowed:['start']}]})})
 assert.equal(response.status,200)
 const result=await response.json()
 console.log(result)
 assert.deepEqual(result,{matches:['start']})
}finally{server.close();rmSync(testdir,{recursive:true})}
