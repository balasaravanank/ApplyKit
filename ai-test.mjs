import {chromium} from 'playwright-core'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=process.cwd()+'/scratch/testbuild'
const id=createHash('sha256').update(dir).digest('hex').slice(0,32).replace(/./g,c=>String.fromCharCode(97+parseInt(c,16)))
const ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,ignoreDefaultArgs:['--disable-extensions'],args:['--no-sandbox','--disable-extensions-except='+dir,'--load-extension='+dir]})
const local='http://127.0.0.1:11434'
const live=process.env.LIVE_MODEL
const model=live||'test:local'
const base='chrome-extension://'+id+'/'
console.log('Allowed origin',base.slice(0,-1))
ctx.setDefaultTimeout(10000)
const payloads=[]
const errors=[]
ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
ctx.on('request',r=>{if(r.url()===local+'/api/chat')payloads.push(JSON.parse(r.postData()))})
try{
 if(!live)await ctx.route(local+'/**',async route=>{
   if(route.request().url().endsWith('/api/tags'))return route.fulfill({json:{models:[{name:model},{name:'test:cloud'},{name:'remote',remote_host:'test'}]}})
   const {messages}=route.request().postDataJSON()
   const data=JSON.parse(messages[1].content)
   const content=JSON.stringify(data.resume?{first:'Maya',company:'Acme Fictional',gpa:'999',salary:'1234',title:'Designer'}:{q0:'start',q1:'sponsor',q2:'password'})
   await route.fulfill({json:{message:{content}}})
 })
 const page=await ctx.newPage()
 await page.goto(base+'profile.html#local')
 await page.waitForSelector('#local')
 await page.click('#connect')
 await page.waitForFunction(()=>!document.getElementById('connect').disabled)
 console.log('connection',await page.innerText('#modelStatus'))
 await page.selectOption('#models',model)
 await page.waitForFunction(()=>document.getElementById('stateLabel').textContent==='Enabled')
 if(!live)assert.equal(await page.locator('#models option').count(),2)
 await page.screenshot({path:'scratch/local-ai.png'})
 await page.locator('#upload').setInputFiles('sample.txt')
 await page.click('#assist summary')
 assert.equal(payloads.length,0)
 await page.click('#analyze')
 await page.waitForFunction(()=>!document.getElementById('analysis').textContent.startsWith('Reading'),null,{timeout:130000})
 console.log('resume',await page.innerText('#analysis'))
 assert.match(await page.innerText('#analysis'),/additional suggestions|alternative or new/)
 assert.ok(!(await page.innerText('#proposals')).includes('Acme Fictional'))
 assert.equal(payloads.length,1)
 await page.click('#cancel')
 await page.fill('#start','2027-04-20')
 await page.fill('#first','PrivateName')
 await page.selectOption('#sponsor','No')
 await page.click('#save')
 await page.waitForSelector('#toast')
 await ctx.route('https://apply.example.org/**',r=>r.fulfill({contentType:'text/html',body:`<form>
 <label>What is the earliest day you could join our team?<input type=date></label>
 <label>Preferred location<input id=z></label><label>Reference contact<input type=email></label>
 <label>Anything else to add?<textarea></textarea></label>
 <label>First name<input id=first onchange="setTimeout(()=>this.value='',80)"></label>
 </form>`}))
 const job=await ctx.newPage()
 await job.goto('https://apply.example.org/job')
 await page.goto(base+'popup.html')
 await page.click('#aiPanel summary')
 const data=await page.innerText('#payload')
 assert.ok(!/PrivateName|2027|Preferred location|Reference contact/.test(data))
 assert.equal(payloads.length,1)
 await page.click('#ask')
 await page.waitForFunction(()=>document.getElementById('aiPanel').hidden||!document.getElementById('aiMessage').textContent.startsWith('Waiting'),null,{timeout:130000})
 console.log('match',await page.innerText('#matches'),await page.innerText('#aiMessage'))
 assert.equal(payloads.length,2)
 assert.ok(!/PrivateName|2027-04-20/.test(JSON.stringify(payloads[1])))
 await page.screenshot({path:'scratch/model-popup.png',clip:{x:0,y:0,width:388,height:540}})
 const suggestion=page.locator('.aiRow').filter({hasText:'earliest'}).locator('input')
 assert.equal(await suggestion.isChecked(),false)
 await suggestion.check()
 await page.click('#fill')
 await page.waitForFunction(()=>document.getElementById('action').innerText==='Scan again')
 console.log(await page.innerText('#result'))
 assert.equal(await job.inputValue('[type=date]'),'2027-04-20')
 assert.equal(await job.inputValue('#first'),'')
 assert.equal(await job.inputValue('textarea'),'')
 assert.match(await page.innerText('#result'),/Filled 1 field\./)
 await page.goto(base+'profile.html#local')
 await ctx.route(local+'/**',route=>route.abort())
 await page.click('#connect')
 await page.waitForFunction(()=>!document.getElementById('connect').disabled)
 assert.match(await page.innerText('#modelStatus'),/Cannot reach/)
 await page.click('#disconnect')
 assert.deepEqual(errors,[])
 console.log('passed model integration',model)
}finally{await ctx.close()}
