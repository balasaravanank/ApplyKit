(() => {
 const clean=s=>(s||'').replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').replace(/\b(required|optional|please|enter|your|candidate|applicant)\b/g,' ').trim().replace(/\s+/g,' ')
 const exact=s=>(s||'').normalize('NFKC').toLowerCase().replace(/(?:\s|[*?:]|\(required\)|\(optional\))+$/g,'').trim().replace(/\s+/g,' ')
 const rules={
 first:/^(?:(?:legal )?(?:first|given|fore) ?name(?: s)?|first|fname|given names)$/,
 last:/^(?:(?:legal )?(?:last|family) ?name|surname|last|lname)$/,
 middle:/^middle ?name$/,preferred:/^(preferred (first )?name|nickname)$/,
 full:/^(?:(?:full|legal|full legal) )?name(?: as on resume)?$/,
 email:/^(?:(?:confirm|contact|personal|primary) )?e ?mail(?: id| address| confirmation)?$/,
 phone:/^(?:(?:primary|cell|mobile|personal|contact|home|main) )?(?:phone|mobile|cell|telephone|tel|contact)(?: phone)?(?: number| no| num)?$/,
 address:/^(?:(?:current|home|mailing|street) )?address(?: line)?(?: 1)?$|^street$/,
 city:/^(?:current )?(?:city|town|town city|city of residence|city town)$/,
 state:/^(?:state|province|region|state province|province state|state region|state province region)$/,
 zip:/^(?:zip|pin|postal|post)(?: ?code)?(?: postal code)?$/,
 country:/^(?:current )?country(?: region| of residence)?$/,
 location:/^(?:current |home )?location(?: city)?$|^city (?:and )?state$/,
 linkedin:/^linked ?in(?: profile)?(?: url| link| address)?$/,
 github:/^git ?hub(?: profile)?(?: url| link)?$/,
 website:/^(?:personal )?(?:website|web site|homepage)(?: url| link)?$/,
 portfolio:/^(?:personal )?portfolio(?: website| site)?(?: url| link)?$/,
 company:/^(?:(?:current|most recent|previous|present|latest) )?(?:company|employer|organization)(?: name)?$/,
 title:/^(?:(?:current|most recent|previous|present|latest) )?(?:job title|position title|designation|role|position held)$|^current (?:title|position)$/,
 years:/^(?:total )?(?:years (?:of )?)?(?:(?:professional|work|relevant) )?experience (?:in )?years$|^(?:total )?years (?:of )?(?:professional |work )?experience$|^how many years of (?:work |professional )?experience do you have$/,
 skills:/^(?:key |technical )?skills(?: list)?$/,
 summary:/^(?:professional |career |profile |resume )?summary$|^about (?:me|you|yourself)$/,
 experience:/^(?:work experience|work history|employment history|professional experience)$/,
 school:/^(?:school|college|university|institution|school university|school or university|college university|university college|school name|university name|institute name)$/,
 degree:/^(?:highest )?degree(?: type| level| obtained)?$/,
 major:/^(?:major|field of study|discipline|specialization|course of study)$/,
 grad:/^(?:graduation year|year of graduation|grad year|year of passing|expected graduation year)$/,
 gpa:/^(?:cumulative )?(?:c?gpa|grade point average)$/,
 education:/^(?:education|education history|educational background)$/,
 salary:/^(?:(?:expected|desired|target) (?:annual |base )?(?:salary|compensation|ctc))(?: expectations)?$|^salary expectations$/,
 notice:/^(?:current )?notice period(?: in days)?$/,
 start:/^(?:available start date|availability date|earliest start date|start date available|date available|when can you start)$/,
 relocate:/^(?:are you )?(?:willing|open|able) to relocate$|^relocation$/,
 authorized:/^(?:are you (?:currently )?)?(?:legally )?authori[sz]ed to work(?: in [a-z ]+)?$|^work authori[sz]ation$/,
 sponsor:/^(?:will|do) you (?:now or in the future )?(?:ever )?(?:require|need) (?:[a-z ]+ )?sponsorship(?: [a-z ]+)?$|^(?:need |require )?(?:visa )?sponsorship$/,
 cover:/^cover ?letter(?: text)?$/,
 resume:/^(?:(?:upload|attach|choose|select|add) )?(?:resume|cv|curriculum vitae|resume cv|resume or cv)(?: file| upload| attachment)?$/
 }
 const autocomplete={name:'full','given-name':'first','family-name':'last','additional-name':'middle',email:'email',tel:'phone','street-address':'address','address-line1':'address','address-level2':'city','address-level1':'state','postal-code':'zip',country:'country','country-name':'country',organization:'company','organization-title':'title'}
 const aliases={
   'first name given name':'first','given name first name':'first','last name surname':'last','last name family name':'last','surname last name':'last',
   'name as per resume':'full','name in full':'full','name as per records':'full','name first':'first','name last':'last',
   'primary email address':'email','email id':'email','personal email id':'email','emailaddress':'email','emailid':'email',
   'mobile number with country code':'phone','phone number including country code':'phone','mobile no':'phone','phonenumber':'phone','mobilenumber':'phone','contact no':'phone',
   'country of current residence':'country','country region of residence':'country','zip postal code':'zip','postal zip code':'zip',
   'residential address':'address','city of current residence':'city','current city town':'city','current city of residence':'city',
   'present designation':'title','current job role':'title','jobtitle':'title','currentcompany':'company',
   'college or university':'school','name of institution':'school','name of the university':'school','name of college':'school','highest qualification':'degree','course major':'major','passing year':'grad',
   'linkedin profile link':'linkedin','linkedinurl':'linkedin','linked in url':'linkedin','githuburl':'github','personal site':'website','portfolio url':'portfolio',
   'total experience':'years','total experience in years':'years','total yrs of experience':'years','total experience yrs':'years',
   'resume cv upload':'resume','upload cv resume':'resume','cv resume':'resume','resume upload':'resume','attach resume cv':'resume'
 }
 const workday={legalNameSection_firstName:'first',legalNameSection_lastName:'last',phoneNumber:'phone',addressSection_addressLine1:'address',addressSection_city:'city',addressSection_postalCode:'zip',jobTitle:'title',companyName:'company',emailAddress:'email'}
 function match(s){
   const hint=clean(s).replace(/^(?:(?:job application|application|personal information|personal details|profile|contact information|contact details|basic information|user|job seeker|legal name section|address section|urls) )+/,'')
     .replace(/ (?:pdf|doc|docx|txt|max size|accepted file types|maximum size|example|eg|e g)(?: .*)?$/,'')
     .replace(/^(?:what is|what s|provide|type in) /,'')
   if(Object.hasOwn(aliases,hint))return aliases[hint]
   return Object.keys(rules).find(k=>rules[k].test(hint))
 }
 function labelText(node){
   if(!node)return ''
   const copy=node.cloneNode(true)
   copy.querySelectorAll('select,textarea,script,style,svg,button,[aria-hidden=true]').forEach(c=>c.remove())
   return copy.textContent.replace(/\s+/g,' ').trim().slice(0,240)
 }
 function nearby(el){
   let node=el
   for(let level=0;level<3 && node.parentElement;level++,node=node.parentElement){
     const prev=node.previousElementSibling
     if(prev?.matches('label,span,strong,b,p,div,legend') && !prev.querySelector('input,select,textarea') && !prev.getAttribute('for')){
       const text=labelText(prev)
       if(text&&text.length<130)return text
     }
     if(node.parentElement.querySelectorAll('input,textarea,select').length>1)break
   }
   return ''
 }
 function detect(el,custom){
   const radio=el.type==='radio'
   const aria=el.getAttribute('aria-labelledby')?.split(/\s+/).map(id=>el.getRootNode().getElementById(id)?.textContent).join(' ')
   const labels=[...el.labels||[]].map(labelText)
   const legend=labelText(el.closest('fieldset')?.querySelector('legend'))
   const group=el.closest('[role=radiogroup]')
   const title=group?.getAttribute('aria-label')||legend
   const explicit=[radio?title:'',aria,el.getAttribute('aria-label'),...labels].filter(v=>v?.trim())
   const adjacent=explicit.length?'':nearby(el)
   const hints=[...explicit,adjacent].filter(Boolean)
   const names=[el.name,el.id,el.dataset.automationId].filter(Boolean)
   const description=hints[0]||el.placeholder||names[0]||el.autocomplete||el.type
   const block=reason=>({description,reason})
   const section=el.closest('section,[role=group],.form-section')?.querySelector(':scope > :is(h1,h2,h3,h4,legend)')
   const context=[...hints,...names,legend,el.placeholder,section?.textContent].map(clean).join(' ')
   if(/\b(references?|referee|emergency|supervisor|hiring manager|manager name|reporting manager|recruiter|referral|referrer|relative|spouse|parent|password|former name|other name|maiden|social security|passport|otp|verification code|national id|how did you hear about us from|previous employer|previous company|desired location|preferred location|dial code|phone extension|address line 2|preferred city|job location|birth|nationality|citizenship|mailing list|newsletter|coupon|promo|billing|payment)\b/.test(context))return block('Separate details')
   if(/\bcountry code\b/.test(context)&&!/\b(?:phone|mobile) number (?:with|including) country code\b/.test(context))return block('Choose on page')
   if(el.closest('[role=combobox]') || el.getAttribute('aria-autocomplete')==='list')return block('Choose on page')
   if(!radio&&el.type!=='file'){
     const k=custom.get(exact(hints[0]||el.placeholder))
     if(k)return {key:k,description}
   }
   const labeled=[...new Set(hints.map(match).filter(Boolean))]
   const kind=el.autocomplete?.split(' ').at(-1)
   if(kind&&/^(?:cc-|bday|one-time-code|tel-|username|current-password|new-password)/.test(kind))return block('Separate details')
   const ac=Object.hasOwn(autocomplete,kind)?autocomplete[kind]:undefined
   const attr=Object.hasOwn(workday,el.dataset.automationId)?workday[el.dataset.automationId]:undefined
   const named=names.map(match).filter(Boolean)
   const key=labeled[0]||ac||attr||match(el.placeholder)||named[0]||({email:'email',tel:'phone'}[el.type])
   if(!key || (hints.length&&!labeled.length))return block('No clear match')
   if(labeled.length>1 || (ac && key!==ac && !(key==='country'&&ac==='country')) ||
     (attr && attr!==key) || named.some(n=>n!==key && !(n==='full'&&['first','last','middle','preferred'].includes(key))))return block('Conflicting labels')
   if((el.type==='email'&&key!=='email')||(el.type==='tel'&&key!=='phone')||
      (el.type==='url'&&!['linkedin','website','github','portfolio'].includes(key))||
      (el.type==='date'&&key!=='start')||(el.type==='file'&&key!=='resume')||
      (key==='resume'&&el.type!=='file')||(radio&&!['authorized','sponsor','relocate'].includes(key)))return block('Check field type')
   if((key==='authorized'||key==='sponsor')&&/\b(without|not|except|unless|and|or do you)\b/.test(clean(description)))return block('Check wording')
   return {key,description}
 }
 function collect(root=document){
   const fields=[...root.querySelectorAll('input,textarea,select')]
   for(const el of root.querySelectorAll('*'))if(el.shadowRoot)fields.push(...collect(el.shadowRoot))
   return fields
 }
 function accountField(el){
   const group=el.form||el.closest('[role=form],dialog')
   if(group){
     if(/\b(log in|login|sign in|signin|sign up|signup|create account|register|password reset)\b/.test(clean([group.id,group.name,group.getAttribute('aria-label')].join(' '))))return true
     const auth='input[type=password],input[autocomplete~="one-time-code"],input[autocomplete~="current-password"],input[autocomplete~="new-password"]'
     if(group.querySelector(auth)||[...group.elements||[]].some(input=>input.matches(auth)))return true
   }
   return /\b(login|sign in|sign up|one time code|otp|password|passcode|username)\b/.test(clean([el.autocomplete,el.name,el.id,el.placeholder,el.getAttribute('aria-label')].join(' ')))
 }
 function empty(el){
   if(accountField(el))return false
   if(el.matches(':disabled')||el.readOnly||el.closest('[hidden],[inert],[aria-hidden=true]'))return false
   if(el.type==='file')return !el.files.length && (el.getClientRects().length||[...el.labels||[]].some(l=>l.getClientRects().length))
   if(!el.checkVisibility({visibilityProperty:true,opacityProperty:true})||!el.getClientRects().length)return false
   if(el.type==='radio')return !el.checked && el.name && ![...el.getRootNode().querySelectorAll('input[type=radio]:checked')].some(r=>r.name===el.name&&r.form===el.form)
   if(el.type==='select-one')return !el.value || /^(select|choose)\b/i.test(clean(el.selectedOptions[0]?.text))
   return !el.value
 }
 const regions=[
   ['US','USA','United States','United States of America'],['GB','UK','United Kingdom','Great Britain'],
   ['IN','India'],['AE','United Arab Emirates','UAE'],['CA','Canada'],['AU','Australia'],['DE','Germany'],
   ['SG','Singapore'],['NZ','New Zealand'],['FR','France'],['NL','Netherlands'],['IE','Ireland']
 ]
 function prepare(el,key,value){
   if(!value)return
   if(el.type==='radio')return clean(el.labels?.[0]?.textContent||el.getAttribute('aria-label')||el.value)===clean(value)?value:null
   if(el.type==='select-one'){
     const values=key==='country'?regions.find(row=>row.some(s=>exact(s)===exact(value)))||[value]:[value]
     const options=[...el.options].filter(o=>!o.matches(':disabled')&&o.value)
     const found=options.filter(o=>values.some(v=>exact(o.text)===exact(v)))
     const option=found.length===1?found[0]:options.find(o=>values.some(v=>exact(o.value)===exact(v)))
     return option?.value
   }
   if(['education','experience','cover','summary'].includes(key)&&el.type!=='textarea')return
   if(key==='phone' && (el.type==='number'||el.maxLength>0&&value.length>el.maxLength))value=value.replace(/\D/g,'')
   if(el.maxLength>0&&value.length>el.maxLength)return
   if(el.type==='number'&&!/^\d+(?:\.\d+)?$/.test(value))return
   if(el.tagName==='INPUT'){
     const check=el.cloneNode()
     check.value=value
     if(!check.value||!check.validity.valid)return
   }
   return value
 }
 function write(el,key,value){
   if(!value||!el.isConnected||!empty(el))return false
   if(el.type==='radio'){
     el.click()
     return el.checked
   }
   const proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype
   Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value)
   if(!el.value)return false
   for(const name of ['input','change'])el.dispatchEvent(new Event(name,{bubbles:true,composed:true}))
   return true
 }
 const ids=new WeakMap()
 let serial=0
 const aiKeys=['first','middle','last','full','preferred','email','phone','city','state','zip','country','location','linkedin','github','portfolio','website','title','company','years','skills','school','degree','major','grad','gpa','notice','start']
 function candidates(el,description,profile){
   if(!description||description.length>170||description.length<4||!['text','textarea','date','url','email','tel','number','select-one'].includes(el.type))return []
   if(el.closest('form')?.querySelector('input[type=password]'))return []
   if(/\b(sign in|login|password|auth|passcode|token|secret|ssn|pin|salary|compensation|visa|sponsorship|disability|gender|race|ethnicity|veteran|pronouns|medical|religion|nationality|consent|authorize|agree|how many years .+ (using|with|in) )\b/i.test(description))return []
   const typed={date:['start'],email:['email'],tel:['phone'],url:['linkedin','github','website','portfolio'],number:['years','grad','gpa','zip']}
   return (typed[el.type]||aiKeys).filter(k=>profile[k]&&prepare(el,k,profile[k]))
 }
 async function run(attach=false,automatic=false,selection=null,choices=[]){
   const {profile:p,answers=[]}=await chrome.storage.local.get(['profile','answers'])
   if(!p)return {count:0}
   p.full=[p.first,p.middle,p.last].filter(Boolean).join(' ')
   p.location ||= [p.city,p.state,p.country].filter(Boolean).join(', ')
   const custom=new Map()
   answers.forEach(({question,answer},i)=>{
     const k='custom'+i
     if(exact(question))custom.set(exact(question),k)
     p[k]=answer
   })
   const fields=[]
   const report=[]
   const seen=new Set()
   const radioGroups=new Set()
   for(const el of collect()){
     if(!['text','tel','email','url','number','date','textarea','select-one','radio','file'].includes(el.type)||!empty(el))continue
     let {key,description,reason}=detect(el,custom)
     let reviewed=false
     if(!ids.has(el))ids.set(el,++serial)
     if(!automatic&&!key&&reason==='No clear match'){
       const allowed=candidates(el,description,p)
       const ref=JSON.stringify([ids.get(el),description,el.type])
       if(allowed.length&&selection==='preview'){
         report.push({description,reason,allowed,ref,type:el.type})
         continue
       }
       const pick=choices.find(item=>item.ref===ref)
       if(pick&&allowed.includes(pick.key)&&pick.value===p[pick.key]){key=pick.key;reviewed=true}
     }
     const skip=why=>report.push({description:description.slice(0,95),reason:why})
     if(!key){
       if(el.type!=='file'&&el.type!=='radio')skip(reason)
       continue
     }
     if(el.type==='radio'){
       if(radioGroups.has(el.name))continue
       if(p[key]&&!prepare(el,key,p[key]))continue
       radioGroups.add(el.name)
     }
     if(seen.has(key)&&!(key==='email'&&/\b(confirm|confirmation|repeat|retype)\b/.test(clean(description)))){
       if(key!=='resume')skip('Repeated field')
       continue
     }
     const token=ids.get(el)+'-'+key+'-'+description.slice(0,100)
     const value=prepare(el,key,p[key])
     if(key!=='resume'){
       if(!p[key]){skip('Missing in profile');continue}
       if(!value){skip('Choose on page');continue}
       report.push({token,key,description:description.slice(0,95),value:p[key].slice(0,140)})
     }
     fields.push({el,key,value,token,reviewed})
     seen.add(key)
   }
   if(selection==='preview')return {report,upload:fields.find(f=>f.key==='resume')?.token}
   if(automatic && (seen.size<3||!['resume','cover','linkedin','sponsor','authorized','experience','school','company','title'].some(k=>seen.has(k))||!['email','first','full','phone'].some(k=>seen.has(k))))return
   let count=0,attachment
   const pending=[]
   for(const {el,key:k,value,token,reviewed} of fields){
     if(k!=='resume' && selection && !selection.includes(token)&&!reviewed)continue
     if(automatic && (k.startsWith('custom')||['authorized','sponsor','salary','relocate','cover'].includes(k)))continue
     try{
       if(el.type==='file'){
         if(attach===token && k==='resume' && !attachment && empty(el)){
           const {resume}=await chrome.storage.local.get('resume')
           if(!resume)continue
           const blob=await (await fetch(resume.data)).blob()
           const transfer=new DataTransfer()
           transfer.items.add(new File([blob],resume.name,{type:blob.type}))
           if(!el.isConnected||!empty(el)||detect(el,custom).key!=='resume')continue
           el.files=transfer.files
           for(const name of ['input','change'])el.dispatchEvent(new Event(name,{bubbles:true}))
           attachment={el,file:transfer.files[0]}
         }
       }else if(write(el,k,value))pending.push({el,value})
     }catch{ /* A portal may replace a control during input. */ }
   }
   if(pending.length||attachment)await new Promise(resolve=>setTimeout(resolve,220))
   for(const {el,value} of pending){
     if(el.isConnected&&(el.type==='radio'?el.checked:el.value===String(value).replace(/\r\n/g,'\n')))count++
   }
   const current=attachment?.el.files?.[0]
   const attached=!!(current&&attachment.el.isConnected&&current.name===attachment.file.name&&current.size===attachment.file.size)
   return {count,attached}
 }
 globalThis.applyKitFill=run
})()
