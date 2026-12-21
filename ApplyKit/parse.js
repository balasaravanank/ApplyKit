export async function extract(file) {
 const type=file.name.split('.').pop().toLowerCase()
 if(type==='txt') return file.text()
 const data=new Uint8Array(await file.arrayBuffer())
 if(type==='docx'){
   const {unzipSync,strFromU8}=await import('./vendor/fflate.js')
   let total=0
   const xml=unzipSync(data,{filter:f=>{
     if(!/^word\/(?:_rels\/)?(document|header\d+)\.xml(?:\.rels)?$/.test(f.name))return false
     total+=f.originalSize
     if(total>20e6) throw Error()
     return true
   }})
   if(!xml['word/document.xml'])throw Error()
   const decode=key=>new DOMParser().parseFromString(strFromU8(xml[key]),'application/xml')
   return Object.keys(xml).filter(key=>key.endsWith('.xml')).sort().reverse().map(key=>{
     const rel=key.replace('word/','word/_rels/')+'.rels'
     const urls=new Map()
     if(xml[rel])for(const link of decode(rel).getElementsByTagNameNS('*','Relationship')){
       const url=link.getAttribute('Target')
       if(/^(https?:\/\/|mailto:|tel:)/i.test(url))urls.set(link.getAttribute('Id'),url)
     }
     const doc=decode(key)
     for(const link of doc.getElementsByTagNameNS('*','hyperlink')){
       const url=urls.get(link.getAttribute('r:id'))
       if(url && !link.textContent.includes(url)){
         const t=doc.createElement('t')
         t.textContent=' '+url+' '
         link.append(t)
       }
     }
     return [...doc.getElementsByTagNameNS('*','p')].map(p=>[...p.getElementsByTagNameNS('*','*')].map(t=>{
       if(t.localName==='t')return t.textContent
       if(['br','cr'].includes(t.localName))return '\n'
       if(t.localName==='tab')return ' | '
       return ''
     }).join('')).join('\n')
   }).join('\n')
 }
 if(type!=='pdf') throw Error()
 const pdf=await import('./vendor/pdf.min.mjs')
 pdf.GlobalWorkerOptions.workerSrc=chrome.runtime.getURL('vendor/pdf.worker.min.mjs')
 const task=pdf.getDocument({data,isEvalSupported:false,useWasm:false})
 let result=''
 try{
   const doc=await task.promise
   for(let i=1;i<=Math.min(30,doc.numPages);i++){
     const page=await doc.getPage(i)
     let last
     const links=new Set()
     for(const annotation of await page.getAnnotations()){
       if(/^(?:https?:\/\/|mailto:|tel:)/i.test(annotation.url))links.add(annotation.url)
     }
     for(const item of (await page.getTextContent()).items){
       if(!item.str)continue
       if(last){
         const gap=item.transform[4]-last.transform[4]-last.width
         const size=Math.max(6,item.height)
         if(last.hasEOL || Math.abs(last.transform[5]-item.transform[5])>size*.35)result+='\n'
         else if(gap>size*2)result+=' | '
         else if(gap>size*.12)result+=' '
       }
       result+=item.str
       last=item
     }
     result+='\n'
     for(const link of links)if(!result.includes(link))result+='\nLinks\n'+link+'\n' 
   }
   return result
 }finally{await task.destroy()}
}

export function parse(text){
 text=text.normalize('NFKC').replace(/[\u00ad\u200b-\u200d\ufeff]/g,'').replace(/\u00a0/g,' ')
 const lines=text.split(/[\r\n]+/).map(s=>s.trim().replace(/\s+/g,' ')).filter(Boolean)
 const p={}
 const sections={
   summary:/^(?:professional |career |personal )?(?:summary|profile|objective|about me)$/i,
   skills:/^(?:(?:technical|core|key|professional) )?(skills|competencies|technologies|tech stack)$/i,
   experience:/^(?:(?:work|professional|relevant|employment|career) )?(?:experience|history|employment)$/i,
   education:/^(?:education(?:al background)?|academic qualifications|academics)$/i,
   other:/^(?:(?:personal|academic) )?(?:links|contact(?: information)?|additional information|projects|awards|languages|certifications?|references|interests|hobbies|achievements|volunteering|publications)$/i
 }
 const labels={first:'first name|given name',last:'last name|surname',middle:'middle name',city:'city',state:'state|province',country:'country',address:'street address|address',location:'location|current location',zip:'zip code|postal code|pin code',title:'(?:current |job )?title|designation|role|current position',company:'(?:current )?(?:employer|company)(?: name)?',school:'college|university|school',degree:'degree',major:'major|field of study',grad:'graduation year|year of graduation',years:'(?:total )?years of experience',portfolio:'portfolio',website:'website'}
 let section
 for(const line of lines){
   const [heading,...rest]=line.replace(/^[•■▪#]+\s*/,'').replace(/\s+[–—-]\s+/g,': ').split(':')
   const found=Object.keys(sections).find(k=>sections[k].test(heading.trim().replace(/^(?:[a-z] ){3,}[a-z]$/i,m=>m.replaceAll(' ',''))))
   if(found){section=found;if(!rest.join('').trim())continue}
   for(const [key,re] of Object.entries(labels)){
     if(rest.length && new RegExp('^('+re+')$','i').test(heading.trim()))p[key] ||= rest.join(':').trim()
   }
   if(section && section!=='other'){
     const value=found?rest.join(':').trim():line
     p[section]=p[section]?p[section]+'\n'+value:value
   }
 }
 const header=[]
 for(const line of lines.slice(0,12)){
   if(Object.keys(sections).some(k=>k!=='other'&&sections[k].test(line.split(':')[0])))break
   header.push(...line.split(/\s*[|•·]\s*/))
 }
 const name=header.slice(0,5).map(s=>s.replace(/^(?:full )?name\s*:\s*|^(?:mr|ms|mrs|dr)\.?\s+/i,'').trim()).find(s=>
   /^[\p{L}.'’-]+(?: [\p{L}.'’-]+){1,5}$/u.test(s)&&!/\b(resume|résumé|curriculum|engineer|developer|manager|designer|summary|experience|analyst|consultant|skills|education|phone|contact|email|linkedin|github|university|college|specialist|scientist|intern|lead|marketing|student|professional|portfolio|software|full stack|data|senior|junior|associate|director|address)\b/i.test(s))
 if(name){
   const parts=name.split(' ')
   p.first ||= parts.shift()
   p.last ||= parts.pop()
   p.middle ||= parts.join(' ')
 }
 const contacts=text.split(/^\s*references?\s*:?\s*$/im)[0]
 const email=contacts.match(/[\w.+%-]+@[\w.-]+\.[a-z]{2,}/i)?.[0]
 if(email)p.email=email
 const numbers=contacts.split(/[\n|•·]/).flatMap((line,i)=>{
   if(/(?:\b(?:zip|postal|student id|employee id|passport|dob|graduat\w*)\b|(?:19|20)\d{2}\s*[-–]\s*(?:19|20)\d{2})/i.test(line))return []
   const labeled=/\b(?:mobile|telephone|tel|phone|cell|contact)\b/i.test(line)
   if(!labeled && (i>15||/@[\w.-]*\d{8}|(?:https?:\/\/|linkedin\.com|github\.com)/i.test(line)))return []
   line=line.replace(/[\w.+%-]+@[\w.-]+\.[a-z]{2,}/ig,' ')
   return [...line.matchAll(/(?:\+?\d|\(\d)(?:[ ().-]*\d){8,14}\b/g)].map(([v])=>({v,rank:(labeled?5:0)+(v.startsWith('+')?2:0)}))
 })
 p.phone=numbers.sort((a,b)=>b.rank-a.rank)[0]?.v
 for(const url of contacts.match(/(?:https?:\/\/|www\.|(?:linkedin|github)\.com\/)[^\s|,<>]+/ig)||[]){
   try{
     const parsed=new URL((/^https?:/i.test(url)?'':'https://')+url.replace(/[.)]+$/,''))
     const host=parsed.hostname.replace(/^www\./,'')
     if(/(^|\.)linkedin\.com$/.test(host)){
       if(/^\/(?:in|pub)\/[^/]+/i.test(parsed.pathname))p.linkedin ||= parsed.origin+parsed.pathname
     }else if(host==='github.com'){
       const user=parsed.pathname.split('/')[1]
       if(user && !/^(?:orgs|topics|login|features)$/i.test(user))p.github ||= parsed.origin+'/'+user
     }else if(header.some(s=>s.includes(url))&&!p.portfolio?.includes(url))p.website ||= parsed.href
   }catch{}
 }
 p.years ||= text.match(/\b(\d{1,2})\+? years? (?:of )?(?:professional |work |relevant )?experience/i)?.[1]
 const loc=header.map(s=>s.trim()).find(s=>!/(engineer|designer|developer|analyst|university|college|manager|github|linkedin)/i.test(s)&&/^[\p{L} .'-]+, [\p{L} .'-]+(?:, [\p{L} .'-]+)?(?: \d{4,6})?$/u.test(s))
 p.location ||= loc
 if(p.location){
   const parts=p.location.split(/,\s*/)
   p.city ||= parts[0]
   p.zip ||= p.location.match(/\b\d{4,6}\b/)?.[0]
   if(parts.length>2||/^(?:India|USA|United States|Canada|Australia|UK|United Kingdom|Germany|France|Singapore|UAE|Pakistan|Bangladesh|Nepal)(?: \d+)?$/i.test(parts[1]))p.country ||= parts.at(-1).replace(/ \d+$/,'')
   if(parts.length>2||(!p.country&&/^[A-Z]{2}(?: \d+)?$/.test(parts[1]||'')))p.state ||= parts[1].replace(/ \d+$/,'')
 }
 const work=(p.experience||'').split('\n')
 const role=/\b(engineer|developer|designer|manager|specialist|scientist|intern|consultant|analyst|director|lead|architect|associate|coordinator|officer|accountant|administrator|executive|researcher|writer|recruiter|assistant)\b/i
 const job=work.slice(0,2).map(line=>line.replace(/\s*(?:[|,–—-]\s*)?(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+)?(?:19|20)\d{2}\b.*/i,'')).flatMap(line=>line.split(/\s+(?:at|@|[|–—-])\s+/i)).map(v=>v.trim()).filter(v=>v&&v.length<90&&!/^[•*-]|:/.test(v))
 const title=job.find(s=>role.test(s))
 if(title){
   p.title ||= title
   if(job.length>1&&!role.test(job[0]===title?job[1]:job[0]))p.company ||= job[0]===title?job[1]:job[0]
 }
 const edu=(p.education||'').replace(/[’]/g,"'")
 const schoolPattern=/\b(?:university|college|institute|school|polytechnic)\b/i
 p.school ||= edu.split(/\n|\s+[–—-]\s+|[|,]/).find(l=>schoolPattern.test(l))?.trim()
 const degree=edu.match(/\b(bachelor(?:'s)?(?: of \w+)?|master(?:'s)?(?: of \w+)?|[bm]\.?\s?(?:tech|sc|s|a|e|ba|ca)|ph\.?d|diploma)\b\.?\s*(?:(?:in|of)\s+)?([^\n,|–—\d]*)/i)
 if(degree){p.degree ||= degree[1];const major=degree[2].replace(/^\s*[-(]\s*|\s*[-)]\s*$/g,'').trim();if(!/university|college|institute/i.test(major))p.major ||= major}
 // fallback: "Degree, Institution" on one line e.g. "B.Tech, IIT Madras"
 if(!p.school||!p.degree){
   for(const line of edu.split('\n')){
     const m=line.match(/^((?:bachelor|master|b\.?\s?tech|m\.?\s?tech|b\.?sc|m\.?sc|ph\.?d|diploma)[^,|–—\n]{0,40}),\s*([^,|–—\n]{3,60})/i)
     if(m){
       p.degree||=m[1].trim()
       if(schoolPattern.test(m[2])||/\b(?:iit|nit|iim|bits)\b/i.test(m[2]))p.school||=m[2].replace(/\s*[|]\s*.*/,'').trim()
     }
   }
 }
 const years=edu.match(/\b(?:19|20)\d{2}\b/g)
 if(years)p.grad ||= years.slice(0,2).sort().at(-1)
 p.gpa=text.match(/\bc?gpa\s*[:=-]?\s*(\d{1,2}(?:\.\d+)?)/i)?.[1]
 return Object.entries(p).filter(([,v])=>v?.trim()).map(([k,v])=>[k,v.trim()])
}
