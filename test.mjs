import {chromium} from 'playwright-core'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=process.cwd()+'/scratch/testbuild'
const id=createHash('sha256').update(dir).digest('hex').slice(0,32).replace(/./g,c=>String.fromCharCode(97+parseInt(c,16)))
const ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,ignoreDefaultArgs:['--disable-extensions'],enableExtensions:[dir],args:['--enable-unsafe-extension-debugging','--no-sandbox','--disable-extensions-except='+dir,'--load-extension='+dir]})
ctx.setDefaultTimeout(15000)
ctx.on('page',p=>{p.on('pageerror',e=>console.error(e));p.on('console',m=>console.log(m.text().slice(0,220)))})
const url='chrome-extension://'+id+'/'
try{
 const page=await ctx.newPage()
 await page.goto('chrome://extensions');await page.waitForTimeout(500);console.log(await page.locator('extensions-item').evaluateAll(els=>els.map(el=>el.id)))
 await page.goto(url+'popup.html')
 await page.waitForSelector('#create')
 await page.screenshot({path:'welcome.png',clip:{x:0,y:0,width:388,height:440}})
 await page.goto(url+'profile.html')
 await page.waitForSelector('#first')
 await page.screenshot({path:'profile.png'})
 for(const ext of ['txt','docx','pdf']){
  await page.locator('#upload').setInputFiles('sample.'+ext)
  await page.waitForSelector('#review[open]')
  if(ext==='pdf')await page.screenshot({path:'review.png'})
  await page.click('#import')
  await page.waitForFunction(()=>/Added|Could not|No readable/.test(document.querySelector('#message').textContent))
  console.log(ext,await page.locator('#message').innerText(),await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('form input,textarea')].filter(v=>v.value).map(v=>[v.id,v.value]))))
  assert.equal(await page.inputValue('#first'),'Maya')
  assert.equal(await page.inputValue('#company'),'Example Co')
  if(ext!=='pdf')await page.reload()
 }
 await page.fill('#first','Maya Edited')
 await page.locator('#upload').setInputFiles('sample.txt')
 await page.waitForSelector('#review[open]')
 assert.equal(await page.locator('.proposal').filter({hasText:'First name'}).locator('input[type=checkbox]').isChecked(),false)
 await page.click('#cancel')
 assert.equal(await page.inputValue('#first'),'Maya Edited')
 await page.fill('#first','Maya')
 await page.click('#add');await page.fill('.question input','How did you hear about us?');await page.fill('.question textarea','Alumni network')
 await page.selectOption('#sponsor','No')
 await page.click('#save')
 await page.waitForSelector('#toast')
 await page.reload()
 assert.equal(await page.inputValue('#first'),'Maya')
 const job=await ctx.newPage()
 await ctx.route('https://apply.example.org/**',r=>r.fulfill({contentType:'text/html',body:`<form>
 <label>First Name * <input></label>
 <input autocomplete="family-name">
 <input type=email>
 <label>State<select><option value="">Select</option><option value=CA>California</option></select></label>
 <input name=city value="Keep me">
 <label>Current Company<input></label>
 <label>School<input></label>
 <label>LinkedIn URL<input></label>
 <label>Resume<input type=file></label>
 <label>Cover letter<input type=file></label>
 <fieldset><legend>Will you now or in the future require visa sponsorship?</legend><label><input type=radio name=visa value=yes>Yes</label><label><input type=radio name=visa value=no>No</label></fieldset>
 <label>How did you hear about us? *<input id=source></label><input type=checkbox required><button>Submit</button></form>`}))
 await job.goto('https://apply.example.org/form')
 // Test fixture grants the site's optional access to the extension in this temporary profile.
 const grant=await page.evaluate(async()=>chrome.permissions.request({origins:['https://apply.example.org/*']})).catch(e=>e.message)
 console.log('grant',grant)
 await page.goto(url+'popup.html')
 await page.waitForSelector('#edit')
 await page.waitForSelector('#attach')
 await page.screenshot({path:'scan.png',clip:{x:0,y:0,width:388,height:600}})
 await page.check('#attach')
 await page.click('#fill')
 await page.waitForFunction(()=>!document.querySelector('#fill').disabled)
 console.log('popup', await page.innerText('#result'),await page.innerText('#host'))
 await page.screenshot({path:'ready.png',clip:{x:0,y:0,width:370,height:485}})
 assert.match(await page.innerText('#result'),/Filled 9 fields/)
 assert.equal(await job.inputValue("#source"),"Alumni network")
 assert.equal(await job.inputValue('[name=city]'),'Keep me')
 assert.equal(await job.locator('input[type=file]').first().evaluate(el=>el.files[0].name),'sample.pdf')
 assert.equal(await job.locator('input[type=file]').last().inputValue(),'')
 assert.equal(await job.isChecked('[type=checkbox]'),false)
 page.once('dialog',d=>d.accept())
 await page.check('#auto')
 await page.waitForFunction(()=>!document.querySelector('#auto').disabled)
 console.log(await page.innerText('#result'))
 await job.reload()
 await job.waitForFunction(()=>document.querySelector('input').value==='Maya')
 assert.equal(await job.locator('input[type=file]').first().inputValue(),'')
 console.log('passed automatic')
 assert.equal(await job.isChecked('[value=no]'),false)
 assert.equal(await job.inputValue('#source'),'')
 await job.setContent(`<section>
 <div><span>Given name</span><input id=a></div>
 <span id=l>Family name</span><input aria-labelledby=l id=b>
 <input name="job_application[urls][LinkedIn]" id=c>
 <input data-automation-id=phoneNumber id=d>
 <label>Preferred location <input name=city id=e></label>
 <label>First name<input name=last_name id=f></label>
 <fieldset><legend>Reference details</legend><label>Email<input type=email id=g></label></fieldset>
 <label>How many years of Java experience do you have?<input name=years id=h></label>
 <label>Country code<input type=tel id=i></label>
 <label>Job title<input id=j></label>
 <input id=k name=company type=text hidden>
 <label>Home address<input autocomplete=street-address id=m></label>
 <input id=n role=combobox aria-label=City>
 <input id=o autocomplete=one-time-code type=tel>
 <div id=host></div>
 </section>`)
 await job.evaluate(()=>document.querySelector('#host').attachShadow({mode:'open'}).innerHTML='<input id="shadow" aria-label="Email address">')
 await page.click('#refresh')
 await page.waitForFunction(()=>!document.querySelector('#refresh').disabled)
 console.log('match',await page.innerText('#matches'))
 await page.click('#skipped')
 console.log('skips',await page.innerText('#manual'))
 await page.click('#matched')
 await page.locator('#matches label').filter({hasText:'Last name'}).locator('input').uncheck()
 await page.click('#fill')
 await page.waitForFunction(()=>!document.querySelector('#fill').disabled)
 const orig=await job.evaluate(()=>Object.fromEntries([...document.querySelectorAll('input')].map(el=>[el.id,el.value])))
 console.log(orig)
 assert.deepEqual(orig,{a:'Maya',b:'',c:'https://linkedin.com/in/mayapatel',d:'+1 (415) 555-0100',e:'',f:'',g:'',h:'',i:'',j:'Product Designer',k:'',m:'',n:'',o:''})
 assert.equal(await job.inputValue('#shadow'),'maya@example.com')
 console.log('ambiguous field tests passed')

 // Keep an application separate from account access, even on the same page.
 await job.setContent(`<form><label>Email<input id="login" type="email"></label><input type="password"></form>
 <form><label>Email<input id="appEmail" type="email"></label>
 <label>Resume<input type="file" onchange="this.value=''"></label>
 <label>Terms<input id="terms" type="checkbox" required></label></form>`)
 await page.click('#refresh')
 await page.waitForSelector('#attach')
 await page.check('#attach')
 await page.click('#fill')
 await page.waitForFunction(()=>!document.querySelector('#fill').disabled)
 console.log('Regression',await job.inputValue('#login'), await job.inputValue('#appEmail'),await page.innerText('#result'))
 assert.equal(await job.inputValue('#login'),'')
 assert.equal(await job.inputValue('#appEmail'),'maya@example.com')
 assert.match(await page.innerText('#result'),/Attach the résumé manually/)
 assert.equal(await job.isChecked('#terms'),false)
 await job.setContent(`<form><label>Resume<input type=file></label><label>First name<input id="name"></label></form>`)
 await page.click('#refresh')
 await page.waitForSelector('#attach')
 await page.check('#attach')
 await job.evaluate(()=>document.querySelector('input').replaceWith(document.querySelector('input').cloneNode()))
 await page.click('#fill')
 await page.waitForFunction(()=>!document.querySelector('#fill').disabled)
 assert.equal(await job.inputValue('[type=file]'),'')
 assert.equal(await job.inputValue('#name'),'Maya')
 console.log('passed sign-in isolation, rejected and replaced file inputs')
 await page.goto(url+"profile.html");page.once("dialog",d=>d.accept());await page.click("#clear");await page.waitForFunction(async()=>Object.keys(await chrome.storage.local.get()).length===0);assert.deepEqual(await page.evaluate(()=>chrome.scripting.getRegisteredContentScripts()),[]);console.log("passed clear")
}finally{await ctx.close()}
