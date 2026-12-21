import {$} from './fields.js'
import {permission,command,models,savedModel} from './local.js'

export async function setup(){
 $('launch').textContent=command
 const status=$('modelStatus')
 const select=$('models')
 function show(model){
   $('stateLabel').dataset.local=model?'on':'off'
   if($('stateLabel').dataset.shared!=='on'){
     $('stateLabel').textContent=model?'Enabled':'Off'
     $('stateLabel').classList.toggle('enabled',!!model)
   }
   $('disconnect').hidden=!model
   $('connect').textContent=model?'Refresh models':'Connect Ollama'
   status.textContent=model?'Selected model · '+model:'Off by default. Your profile and forms work without Ollama.'
 }
 function choose(list,model){
   select.replaceChildren(new Option('Select a downloaded model',''),...list.map(m=>new Option(m,m)))
   select.value=model||''
   select.hidden=!list.length
 }
 const saved=await savedModel()
 show(saved)
 $('disconnect').hidden=!await chrome.permissions.contains(permission)
 choose(saved?[saved]:[],saved)
 $('connect').onclick=async()=>{
   $('connect').disabled=true
   $('disconnect').disabled=true
   try{
     if(!await chrome.permissions.request(permission))throw Error('Local access was declined.')
     status.textContent='Looking for local models…'
     const list=await models()
     const model=await savedModel()
     choose(list,model)
     status.textContent=list.length?'Ollama connected. Choose a model to enable suggestions.':'No local models found. Download a model, then reconnect.'
     if(list.includes(model))show(model)
   }catch(e){status.textContent=e.message;$('help').open=true}
   finally{
     $('disconnect').hidden=!await chrome.permissions.contains(permission)
     $('disconnect').disabled=$('connect').disabled=false
   }
 }
 select.onchange=async()=>{
   if(select.value)await chrome.storage.local.set({localModel:select.value})
   else await chrome.storage.local.remove('localModel')
   show(select.value)
   $('disconnect').hidden=false
 }
 $('disconnect').onclick=async()=>{
   await chrome.storage.local.remove('localModel')
   const required=chrome.runtime.getManifest().host_permissions||[]
   const {sharedMatching}=await chrome.storage.session.get('sharedMatching')
   if(!sharedMatching?.origin?.startsWith('http://')&&!required.includes(permission.origins[0]))await chrome.permissions.remove(permission)
   choose([],null)
   show(null)
 }
 $('copy').onclick=async()=>{
   try{await navigator.clipboard.writeText(command);$('copy').textContent='Copied'}
   catch{window.getSelection().selectAllChildren($('launch'))}
 }
}
