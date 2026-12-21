const sessionKey='sharedMatching'
function originFor(value){
 let url
 try{url=new URL(value)}catch{throw Error('Enter the full HTTPS address supplied by your operator.')}
 if((url.protocol!=='https:'&&url.origin!=='http://127.0.0.1:8787')||
    url.pathname!=='/'||url.username||url.password||url.search||url.hash||
    !/^[a-z0-9.-]+$/i.test(url.hostname))throw Error('Use an HTTPS origin without a path, username or query.')
 return url.origin
}
function permissionFor(origin){
 const url=new URL(originFor(origin))
 return {origins:[url.protocol+'//'+url.hostname+'/*']}
}
export async function sharedSession(){
 const session=(await chrome.storage.session.get(sessionKey))[sessionKey]
 if(!session||session.expires<=Date.now())return null
 if(!await chrome.permissions.contains(permissionFor(session.origin)))return null
 return session
}
async function call(session,questions,signal){
 const timeout=AbortSignal.timeout(questions?115000:10000)
 const headers={Authorization:'Bearer '+session.key}
 if(questions)headers['Content-Type']='application/json'
 let response
 try{
   response=await fetch(originFor(session.origin)+(questions?'/v1/match':'/v1/session'),{
     method:questions?'POST':'GET',headers,credentials:'omit',redirect:'error',cache:'no-store',
     body:questions?JSON.stringify({questions}):undefined,
     signal:signal?AbortSignal.any([signal,timeout]):timeout
   })
 }catch{throw Error('Shared server unreachable. Basic matching is still available.')}
 if(response.status===401)throw Error('Access denied. Check your key or ask your operator to renew it.')
 if(response.status===429)throw Error('Server busy or usage limit reached. Try again in a minute.')
 if(!response.ok)throw Error('Matching unavailable. Check with your operator.')
 try{return await response.json()}catch{throw Error('Invalid server response.')}
}
export async function matchShared(session,questions,signal){
 const current=await sharedSession()
 if(!current||current.origin!==session.origin||current.key!==session.key)throw Error('Connection changed. Scan again.')
 const {matches}=await call(current,questions,signal)
 if(!Array.isArray(matches)||matches.length!==questions.length)throw Error('Invalid server response.')
 return questions.map((q,i)=>q.allowed.includes(matches[i])?matches[i]:null)
}
export async function setupShared(){
 const get=id=>document.getElementById(id)
 const info=get('sharedStatus'),url=get('sharedOrigin'),key=get('sharedToken'),join=get('join'),leave=get('leave')
 function render(s){
   get('stateLabel').dataset.shared=s?'on':'off'
   if(s){
     get('stateLabel').textContent='Shared'
     get('stateLabel').classList.add('enabled')
   }else if(get('stateLabel').dataset.local){
     const enabled=get('stateLabel').dataset.local==='on'
     get('stateLabel').textContent=enabled?'Enabled':'Off'
     get('stateLabel').classList.toggle('enabled',enabled)
   }
   url.disabled=key.disabled=!!s
   if(s)url.value=s.origin
   key.value=''
   join.hidden=!!s
   leave.hidden=!s
   get('tokenRow').hidden=!!s
   info.textContent=s?'Connected for this browser session. Shared matching takes priority over local field matching.':'Disconnected. Your access key stays in browser session storage until disconnect, restart or extension reload.'
 }
 render(await sharedSession())
 join.onclick=async()=>{
   join.disabled=true
   try{
     const origin=originFor(url.value.trim())
     const session={origin,key:key.value.trim()}
     if(!/^ak_[\w-]{43}$/.test(session.key))throw Error('Enter the access key from your operator.')
     if(!await chrome.permissions.request(permissionFor(origin)))throw Error('Site access was declined.')
     info.textContent='Checking access…'
     const {service,expires}=await call(session)
     if(service!=='applykit'||!Number.isSafeInteger(expires)||expires<=Date.now())throw Error('Invalid server or expired key.')
     session.expires=expires
     await chrome.storage.session.set({[sessionKey]:session})
     render(session)
   }catch(e){info.textContent=e.message}
   finally{join.disabled=false}
 }
 leave.onclick=async()=>{
   const {sharedMatching:session}=await chrome.storage.session.get(sessionKey)
   await chrome.storage.session.remove(sessionKey)
   render(null)
   if(session){
     const permission=permissionFor(session.origin)
     const {sites=[],localModel}=await chrome.storage.local.get(['sites','localModel'])
     const required=chrome.runtime.getManifest().host_permissions||[]
     const local=session.origin.startsWith('http://')
     if(!required.includes(permission.origins[0])&&!(local?localModel:sites.includes(new URL(session.origin).hostname))){
       await chrome.permissions.remove(permission)
     }
   }
 }
}
