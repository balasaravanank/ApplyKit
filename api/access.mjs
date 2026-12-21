import {createHash,randomBytes} from 'node:crypto'
import {readFileSync,writeFileSync,renameSync,mkdirSync,chmodSync} from 'node:fs'
import {dirname} from 'node:path'
import {pathToFileURL} from 'node:url'

export const digest=token=>createHash('sha256').update(token).digest('hex')
const validName=s=>/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(s)
export function entries(path){
 const data=JSON.parse(readFileSync(path,'utf8'))
 if(!Array.isArray(data)||data.some(e=>!e||!validName(e.id)||!/^[a-f0-9]{64}$/.test(e.hash)||!Number.isSafeInteger(e.expires))
    ||new Set(data.map(e=>e.id)).size!==data.length||new Set(data.map(e=>e.hash)).size!==data.length)throw Error('Invalid access list')
 return data
}
export function edit(path,action,id,days=30){
 if(!validName(id||'')||!['grant','revoke'].includes(action)||!Number.isInteger(days)||days<1||days>365)
   throw Error('Usage: node api/access.mjs grant USER_ID [1-365 days] | revoke USER_ID')
 if(dirname(path)==='.private/access')mkdirSync('.private',{recursive:true,mode:0o700})
 mkdirSync(dirname(path),{recursive:true,mode:0o755})
 if(dirname(path)===".private/access")chmodSync(dirname(path),0o755)
 let list
 try{list=entries(path)}catch(e){if(e.code!=='ENOENT')throw e;list=[]}
 const next=list.filter(row=>row.id!==id)
 let token
 if(action==='grant'){
   token='ak_'+randomBytes(32).toString('base64url')
   next.push({id,hash:digest(token),expires:Date.now()+days*86400000})
 }else if(next.length===list.length)throw Error('Unknown user ID')
 const tmp=path+'.'+process.pid
 writeFileSync(tmp,JSON.stringify(next,null,2)+'\n',{mode:0o600,flag:'wx'})
 chmodSync(tmp,0o644)
 renameSync(tmp,path)
 return token
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [, ,action,id,ttl]=process.argv
 const key=edit(process.env.ACCESS_FILE||'.private/access/users.json',action,id,Number(ttl??30))
 console.log(key||'Revoked')
}
