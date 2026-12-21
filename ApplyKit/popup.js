import {sharedSession,matchShared} from './shared.js'
import {savedModel,matchLocal} from './local.js'
import {$,icons,groups} from './fields.js'
icons()
$('create').onclick=$('edit').onclick=()=>chrome.runtime.openOptionsPage()
const {profile:p={},resume,sites=[],answers=[]}=await chrome.storage.local.get(['profile','resume','sites','answers'])
const n=Object.keys(p).length+answers.length
$('ready').hidden=!(n||resume)
$('edit').hidden=$('ready').hidden
$('welcome').hidden=!$('ready').hidden
if(n||resume){
 $('name').textContent=[p.first,p.last].filter(Boolean).join(' ')||'My profile'
 $('avatar').textContent=[p.first,p.last].map(x=>x?.[0]).join('').toUpperCase()||'AK'
 $('info').textContent=n+' saved '+(n===1?'field':'fields')+(resume?' · Résumé ready':'')
 $('file').hidden=!resume
 $('filename').textContent=resume?.name||''
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
 const labels=Object.assign({full:'Full name'},...groups.map(g=>g[2]))
 const target={tabId:tab.id,allFrames:true}
 let frames=[],uploadDoc,items=[],controller
 const data={...p,full:[p.first,p.middle,p.last].filter(Boolean).join(' '),location:p.location||[p.city,p.state,p.country].filter(Boolean).join(', ')}
 function offerAI(model,candidates,shared){
   const batch=candidates.slice(0,12)
   if((!shared&&!model)||!batch.length)return
   const questions=batch.map(({row},i)=>({id:'q'+i,label:row.description,type:row.type,allowed:row.allowed}))
   $('aiPanel').hidden=false
   $('aiPanel').open=false
   $('aiTitle').textContent=(shared?'Review with shared AI · ':'Review with local AI · ')+batch.length
   $('aiInfo').textContent=shared?'Send the displayed labels, input types and candidate field names to '+shared.origin+' and its AI processor. Labels may contain personal data. No saved answers or résumé are included.':'Send these labels, input types and possible field names to '+model+' via 127.0.0.1. SSH forwards this to your server if configured. Saved answers stay in ApplyKit.'
   $('payload').textContent=JSON.stringify({questions},null,2)
   $('aiMessage').textContent=''
   $('ask').disabled=false
   $('ask').onclick=async()=>{
     $('ask').disabled=true
     $('aiMessage').textContent='Waiting for suggestions. Keep this popup open.'
     const {signal}=controller
     try{
       const results=shared?await matchShared(shared,questions,signal):await matchLocal(model,questions,signal)
       if(signal.aborted)return
       let count=0
       const used=new Set(items.map(i=>i.key))
       results.forEach((key,i)=>{
         if(!key||used.has(key)||!data[key])return
         const {row,documentId,line}=batch[i]
         const entry=document.createElement('label')
         entry.className='aiRow'
         const box=document.createElement('input')
         box.type='checkbox'
         box.onchange=update
         const desc=document.createElement('div')
         desc.textContent=row.description
         const value=document.createElement('b')
         value.textContent=(shared?'Shared AI · ':'Local AI · ')+labels[key]+' → '+data[key]
         desc.append(value)
         entry.append(box,desc)
         $('matches').prepend(entry)
         line.remove()
         items.push({box,documentId,key,choice:{ref:row.ref,key,value:data[key]}})
         used.add(key)
         count++
       })
       if(count){
         $('matched').disabled=false
         $('matched').textContent='Matched · '+items.length
         $('skipped').textContent='Check manually · '+$('manual').childElementCount
         $('skipped').disabled=!$('manual').childElementCount
         toggle(true)
         $('matches').scrollTop=0
         $('aiPanel').hidden=true
         $('result').textContent='Review and tick any AI suggestions you want to use.'
         update()
       }else $('aiMessage').textContent='No additional matches. Complete these fields yourself.'
     }catch(e){
       if(!signal.aborted){$('aiMessage').textContent=e.message;$('ask').disabled=false}
     }
   }
 }
 function toggle(ready){
   $('matches').hidden=!ready
   $('manual').hidden=ready
   $('matched').setAttribute('aria-pressed',ready)
   $('skipped').setAttribute('aria-pressed',!ready)
 }
 $('matched').onclick=()=>toggle(true)
 $('skipped').onclick=()=>toggle(false)
 function update(){
   const count=items.filter(item=>item.box.checked).length
   $('action').textContent=count?'Fill '+count+(count===1?' field':' fields'):$('attach').checked?'Attach résumé':'Fill application'
   $('fill').disabled=!count&&!$('attach').checked
 }
 $('attach').onchange=update
 async function scan(){
   $('refresh').disabled=$('fill').disabled=true
   $('fill').onclick=applySelection
   $('attach').checked=false
   $('matches').replaceChildren()
   $('manual').replaceChildren()
   $('panel').hidden=$('file').hidden=true
   $('heading').textContent='Reading this page…'
   $('result').textContent='Review your answers before submitting.'
   items=[]
   controller?.abort()
   controller=new AbortController()
   $('aiPanel').hidden=true
   const candidates=[]
   try{
     await chrome.scripting.executeScript({target,files:['fill.js']})
     frames=await chrome.scripting.executeScript({target,func:()=>globalThis.applyKitFill(false,false,'preview')})
     uploadDoc=frames.find(f=>f.result?.upload)?.documentId
     $('file').hidden=!(resume&&uploadDoc)
     for(const {documentId,result} of frames){
       for(const row of result?.report||[]){
         const line=document.createElement(row.token?'label':'div')
         const title=document.createElement('span')
         const detail=document.createElement('span')
         title.textContent=row.token?labels[row.key]||row.description:row.description
         detail.textContent=row.reason||row.value
         line.title=row.description+' · '+detail.textContent
         if(row.token){
           const box=document.createElement('input')
           box.type='checkbox'
           box.checked=true
           box.onchange=update
           line.append(box)
           items.push({box,documentId,token:row.token,key:row.key})
         }
         if(row.allowed)candidates.push({row,documentId,line})
         line.append(title,detail)
         $(row.token?'matches':'manual').append(line)
       }
     }
     offerAI(await savedModel(),candidates,await sharedSession())
     const skipped=$('manual').childElementCount
     $('heading').textContent=items.length||skipped||uploadDoc?'Application fields':'No empty fields found'
     $('panel').hidden=!items.length&&!skipped
     $('matched').textContent='Matched · '+items.length
     $('skipped').textContent='Check manually · '+skipped
     $('matched').disabled=!items.length
     $('skipped').disabled=!skipped
     toggle(!!items.length)
     if(!items.length&&!uploadDoc)$('result').textContent=skipped?'Complete these fields on the application.':'Open the application form, then scan again.'
     update()
   }catch{
     $('heading').textContent='Open a job application'
     $('result').textContent='Scan a regular web page to find matching fields.'
   }finally{$('refresh').disabled=false}
 }
 async function applySelection(){
   $('fill').disabled=$('refresh').disabled=true
   controller?.abort()
   $('aiPanel').hidden=true
   let count=0,attached=false
   const wanted=items.filter(i=>i.box.checked)
   const attach=$('attach').checked
   try{
     for(const {documentId} of frames){
       const picks=wanted.filter(i=>i.documentId===documentId)
       const tokens=picks.map(i=>i.token).filter(Boolean)
       const choices=picks.map(i=>i.choice).filter(Boolean)
       const send=attach&&documentId===uploadDoc?frames.find(f=>f.documentId===uploadDoc).result.upload:null
       if(!picks.length&&!send)continue
       const [out]=await chrome.scripting.executeScript({
         target:{tabId:tab.id,documentIds:[documentId]},func:(send,tokens,choices)=>globalThis.applyKitFill(send,false,tokens,choices),args:[send,tokens,choices]
       })
       count+=out?.result?.count||0
       attached ||= out?.result?.attached
     }
     $('heading').textContent=count||attached?'Application updated':'Page changed'
     $('panel').hidden=$('file').hidden=true
     $('action').textContent='Scan again'
     $('fill').onclick=scan
     $('result').textContent=(count?'Filled '+count+(count===1?' field.':' fields.'):'')+(attach?(attached?' Résumé added. Confirm the upload on the site.':' Attach the résumé manually.'):'')+(count<wanted.length?' Some fields changed. Scan again.':' Review before submitting.')
   }catch{$('result').textContent='The page changed. Scan again to check the fields.'}
   $('fill').disabled=$('refresh').disabled=false
 }
 $('refresh').onclick=scan
 await scan()
 if(tab.url?.startsWith('https://')){
   const host=new URL(tab.url).hostname
   const pattern='https://'+host+'/*'
   const id='site-'+host
   const origins=[pattern]
   $('host').textContent=host
   $('site').hidden=false
   $('auto').checked=sites.includes(host)&&(await chrome.permissions.contains({origins}))
   $('auto').onchange=async()=>{
     const enable=$('auto').checked
     $('auto').disabled=true
     try{
       if(enable&&!confirm('Allow automatic filling across '+host+'? All employers on this host may read filled data before submission. Files, pay, relocation, cover letters, eligibility and custom answers stay manual.'))throw Error()
       if(enable&&!await chrome.permissions.request({origins}))throw Error()
       const scripts=await chrome.scripting.getRegisteredContentScripts({ids:[id]})
       if(scripts.length)await chrome.scripting.unregisterContentScripts({ids:[id]})
       if(enable)await chrome.scripting.registerContentScripts([{id,matches:origins,js:['fill.js','auto.js'],runAt:'document_idle'}])
       else {
         const active=await sharedSession()
         if(!active||new URL(active.origin).hostname!==host)await chrome.permissions.remove({origins})
       }
       const {sites:current=[]}=await chrome.storage.local.get('sites')
       await chrome.storage.local.set({sites:enable?[...new Set([...current,host])]:current.filter(s=>s!==host)})
       $('result').textContent=enable?'Autofill enabled for future page loads.':'Autofill disabled for this site.'
     }catch{
       $('auto').checked=!enable
       $('result').textContent='Site setting could not be changed. Check site access.'
     }finally{$('auto').disabled=false}
   }
 }
}
