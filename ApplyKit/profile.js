import {setupShared} from './shared.js'
import {savedModel,extractLocal} from './local.js'
import {setup} from './settings.js'
import {groups,long,choices,$,icons} from './fields.js'
import {parse,extract} from './parse.js'
const keys=[]
for(const [title,icon,fields] of groups){
 const heading='<i data-icon="'+icon+'"></i>'+title
 $('nav').insertAdjacentHTML('beforeend','<a href="#group-'+icon+'">'+heading+'</a>')
 let html='<section id="group-'+icon+'"><h2>'+heading+'</h2>'
 if(icon==='edit')html+='<p>Leave answers blank if they depend on the job or country. Check them before submitting.</p><br>'
 html+='<div class="grid">'
 for(const [key,label] of Object.entries(fields)){
   keys.push(key)
   const control=choices.includes(key)?'<select id="'+key+'"><option value="">Leave blank</option><option>Yes</option><option>No</option></select>':
     long.includes(key)?'<textarea rows="4" id="'+key+'"></textarea>':'<input id="'+key+'" type="'+(key==='start'?'date':'text')+'">'
   html+='<label class="'+(long.includes(key)?'wide':'')+'">'+label+control+'</label>'
 }
 $('fields').insertAdjacentHTML('beforeend',html+'</div></section>')
}
$('nav').insertAdjacentHTML('beforeend','<a href="#questions"><i data-icon="chat"></i>Custom questions</a>')
$('nav').append($('nav').querySelector('a[href="#shared"]'))
icons()
setup()
setupShared()
function active(){
 const sections=[...document.querySelectorAll('section')]
 const current=window.innerHeight+scrollY>=document.body.scrollHeight-2?sections.at(-1):sections.filter(s=>s.getBoundingClientRect().top<=135).at(-1)||sections[0]
 for(const a of $('nav').children)a.classList.toggle('active',a.hash==='#'+(current.id==='local'?'shared':current.id))
}
addEventListener('scroll',active)
active()
let {profile={},resume,answers=[]}=await chrome.storage.local.get(['profile','resume','answers'])
function addQuestion(question='',answer=''){
 const row=document.createElement('div')
 row.className='question'
 row.innerHTML='<label>Question<input placeholder="e.g. How did you hear about us?"></label><label>Answer<textarea rows="2"></textarea></label><button class="plain">Remove</button>'
 row.querySelector('input').value=question
 row.querySelector('textarea').value=answer
 row.querySelector('button').onclick=()=>{row.remove();dirty=true}
 row.oninput=()=>dirty=true
 $('answers').append(row)
 return row
}
for(const {question,answer} of answers)addQuestion(question,answer)
$('add').onclick=()=>addQuestion().querySelector('input').focus()
for(const k of keys)$(k).value=profile[k]||''
let dirty=false,timer
function show(msg){
 $('toast').hidden=false
 $('toast').textContent=msg
 clearTimeout(timer)
 timer=setTimeout(()=>$('toast').hidden=true,3500)
}
function refresh(){
 const n=keys.filter(k=>$(k).value.trim()).length
 $('count').textContent=n+' / '+keys.length
 $('meter').max=keys.length
 $('meter').value=n
 $('drop').hidden=!!resume
 $('attached').hidden=!resume
 $('filename').textContent=resume?.name||''
 $('raw').hidden=!resume?.text
 $('source').textContent=resume?.text||''
}
refresh()
$('fields').oninput=()=>{dirty=true;refresh()}
window.onbeforeunload=e=>{if(dirty)e.preventDefault()}
$('remove').onclick=()=>{
 resume=null;dirty=true;refresh()
 $('message').textContent='File removed. Save to confirm. Your profile fields are unchanged.'
}
const fieldLabels=Object.assign({},...groups.map(g=>g[2]))
function review(file){
 const found=Object.fromEntries(parse(file.text))
 $('original').textContent=file.text||'This document has no readable text. Use a text-based file or enter your details manually.'
 const proposals=$('proposals')
 proposals.replaceChildren()
 const entries=[]
 function suggest(key,ai=false){
   if(!found[key])return
   const row=document.createElement('div')
   row.className='proposal'
   const box=document.createElement('input')
   box.type='checkbox'
   const value=document.createElement(long.includes(key)?'textarea':'input')
   value.id='suggest-'+key
   value.value=found[key]
   value.oninput=()=>{box.checked=!!value.value.trim();update()}
   const title=document.createElement('label')
   title.append(box,fieldLabels[key])
   value.setAttribute('aria-label',fieldLabels[key])
   row.append(title,value)
   const previous=$(key).value.trim()
   const different=previous&&previous!==found[key]
   box.checked=!different&&!ai
   if(ai){
     title.append(' · Local AI')
     row.classList.add('aiProposal')
   }
   box.onchange=update
   if(different){
     const note=document.createElement('small')
     note.textContent='Replaces “'+previous.slice(0,80)+'” if selected'
     row.append(note)
   }
   entries.push({key,box,value})
   if(ai)proposals.prepend(row)
   else proposals.append(row)
 }
 for(const key of keys)suggest(key)
 const controller=new AbortController()
 $('assist').hidden=true
 $('assist').open=false
 $('analysis').textContent=''
 $('analyze').disabled=false
 savedModel().then(model=>{
   if(!model||!file.text||controller.signal.aborted)return
   $('assist').hidden=false
   $('privacy').textContent='Send only the editable excerpt below to '+model+' via 127.0.0.1. SSH forwards this to your server if configured. Up to 10,000 characters. Review suggestions before importing.'
   $('excerpt').value=file.text.slice(0,10000)
   $('analyze').onclick=async()=>{
     const excerpt=$('excerpt').value.trim()
     if(!excerpt)return
     $('analyze').disabled=true
     $('analysis').textContent='Reading with '+model+'…'
     try{
       const extra=await extractLocal(model,excerpt,controller.signal)
       if(controller.signal.aborted)return
       let added=0
       for(const [key,value] of Object.entries(extra)){
         if(!keys.includes(key))continue
         const existing=entries.find(e=>e.key===key)
         if(existing){
           if(existing.value.value.toLowerCase()===value.toLowerCase())continue
           const alt=document.createElement('button')
           alt.className='alternative'
           alt.textContent='Use local AI suggestion · '+value
           alt.onclick=()=>{
             existing.value.value=value
             existing.value.oninput()
             alt.remove()
           }
           existing.value.parentNode.append(alt)
         }else{
           found[key]=value
           suggest(key,true)
         }
         added++
       }
       $('all').parentElement.hidden=!entries.length
       update()
       $('analysis').textContent=added?'Review '+added+' alternative or new suggestions on the left.':'No additional suggestions supported by this text.'
       if(added)$('reviewTip').textContent='New AI fields start unchecked. Choose any replacements you want to use.'
     }catch(e){
       if(!controller.signal.aborted){
         $('analysis').textContent=e.message
         $('analyze').disabled=false
       }
     }
   }
 })
 $('reviewTip').textContent=entries.length?'Check the suggestions. Existing values stay unless you select a replacement.':'No fields recognized. You can still save the file and enter your details.'
 $('all').parentElement.hidden=!entries.length
 function update(){
   const n=entries.filter(e=>e.box.checked).length
   $('all').checked=n===entries.length
   $('all').indeterminate=n>0&&n<entries.length
   $('import').textContent=n?'Import '+n+(n===1?' field':' fields'):'Keep file only'
 }
 $('all').onchange=()=>{for(const e of entries)e.box.checked=$('all').checked;update()}
 $('cancel').onclick=()=>$('review').close()
 $('review').onclose=()=>{
   controller.abort()
   if($('review').open)return
   if($('review').returnValue!=='import')$('message').textContent='Import canceled. Your details are unchanged.'
   proposals.replaceChildren()
   $('original').textContent=''
   $('excerpt').value=''
   $('analyze').onclick=null
   $('import').onclick=null
   $('all').onchange=null
 }
 $('import').onclick=()=>{
   let count=0
   for(const {key,box,value} of entries){
     if(!box.checked||!value.value.trim())continue
     $(key).value=value.value.trim()
     count++
   }
   resume=file
   dirty=true
   refresh()
   $('message').textContent='Added '+count+' fields. Save your profile to keep these changes.'
   $('review').close('import')
 }
 update()
 $('review').returnValue=''
 $('review').showModal()
 $('proposals').scrollTop=$('original').scrollTop=0
}
async function read(file){
 if(!file||$('review').open||$('save').disabled)return
 if(file.size>5*1024*1024||!file.size||!/[.](pdf|docx|txt)$/i.test(file.name)){
   $('message').textContent='Choose a non-empty PDF, DOCX or TXT file up to 5 MB.';return
 }
 $('save').disabled=$('drop').disabled=$('remove').disabled=true
 $('message').textContent='Reading your résumé on this device…'
 try{
   const text=(await extract(file)).trim().slice(0,80000)
   const data=await new Promise((resolve,reject)=>{
     const reader=new FileReader()
     reader.onload=()=>resolve(reader.result)
     reader.onerror=reject
     reader.readAsDataURL(file)
   })
   review({data,name:file.name,text})
 }catch{
   $('message').textContent='Could not read that file. Try an unlocked PDF, DOCX or plain text file.'
 }finally{
   $('save').disabled=$('drop').disabled=$('remove').disabled=false
 }
}
$('replace').onclick=$('drop').onclick=()=>$('upload').click()
$('upload').onchange=e=>{read(e.target.files[0]);e.target.value=''}
document.ondragover=e=>{e.preventDefault();$('drop').classList.add('drag')}
document.ondragleave=()=>$('drop').classList.remove('drag')
document.ondrop=e=>{e.preventDefault();$('drop').classList.remove('drag');read(e.dataTransfer.files[0])}
$('save').onclick=async()=>{
 const profile=Object.fromEntries(keys.map(k=>[k,$(k).value.trim()]).filter(([,v])=>v))
 try{
   const answers=[...$('answers').children].map(row=>({
     question:row.querySelector('input').value.trim(),
     answer:row.querySelector('textarea').value.trim()
   })).filter(pair=>pair.question||pair.answer)
   if(answers.some(pair=>!pair.question||!pair.answer)){
     show('Enter both a question and an answer, or remove the incomplete pair.')
     location.hash='questions'
     return
   }
   await chrome.storage.local.set({profile,resume:resume||null,answers})
   dirty=false
   show('Profile saved on this device')
   $('message').textContent='Saved. Open ApplyKit on a job application to fill it.'
 }catch{show('Could not save. Try a smaller file.')}
}
$('clear').onclick=async()=>{
 if(!confirm('Delete your profile, résumé and automatic fill settings?'))return
 await chrome.storage.session.clear()
 await chrome.storage.local.clear()
 await chrome.scripting.unregisterContentScripts()
 const {origins}=await chrome.permissions.getAll()
 const required=chrome.runtime.getManifest().host_permissions||[]
 const optional=origins.filter(origin=>!required.includes(origin))
 if(optional.length)await chrome.permissions.remove({origins:optional})
 dirty=false;location.reload()
}
