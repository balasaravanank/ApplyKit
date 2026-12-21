import {chromium} from 'playwright-core'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
mkdirSync('scratch',{recursive:true})
mkdirSync('store',{recursive:true})
const dir=mkdtempSync(resolve('scratch/release-'))
execFileSync('unzip',['-q','dist/applykit-store.zip','-d',dir])
const id=createHash('sha256').update(dir).digest('hex').slice(0,32).replace(/./g,c=>String.fromCharCode(97+parseInt(c,16)))
const ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,viewport:{width:1280,height:800},ignoreDefaultArgs:['--disable-extensions'],args:['--disable-extensions-except='+dir,'--load-extension='+dir]})
ctx.setDefaultTimeout(12000)
try{
 const editor=await ctx.newPage()
 await editor.goto('chrome-extension://'+id+'/profile.html')
 await editor.waitForSelector('#first')
 await editor.locator('#upload').setInputFiles('sample.pdf')
 await editor.waitForSelector('#review[open]')
 await editor.evaluate(()=>document.fonts.ready)
 await editor.screenshot({path:'store/01-review.png'})
 await editor.click('#import')
 await editor.click('#save')
 await editor.waitForSelector('#toast')
 await editor.reload()
 await editor.waitForFunction(()=>document.getElementById('first')?.value==='Maya')
 await editor.click('a[href="#group-user"]')
 await editor.evaluate(()=>document.fonts.ready)
 await editor.screenshot({path:'store/02-profile.png'})
 // Exercise the release script on a local copy of the practice page.
 // This harness emulates the isolated storage interface with fictional data.
 const p=await editor.evaluate(async()=>(await chrome.storage.local.get('profile')).profile)
 const job=await ctx.newPage()
 await job.setContent(readFileSync('tools/demo.html','utf8').replace(/<meta http-equiv[^>]*>/ig,''))
 await job.evaluate(profile=>{window.chrome.storage={local:{get:async()=>({profile})}}},p)
 await job.addScriptTag({path:dir+'/fill.js'})
 const report=await job.evaluate(async()=>{
   const {report}=await globalThis.applyKitFill(false,false,'preview')
   return globalThis.applyKitFill(false,false,report.map(r=>r.token).filter(Boolean))
 })
 assert.equal(report.count,7)
 assert.equal(await job.inputValue('select'),'CA')
 assert.equal(await job.inputValue('[type=file]'),'')
 assert.equal(await job.inputValue('input[value]'),'Keep this value')
 assert.equal(await job.inputValue('input[placeholder="Leave blank"]'),'')
 console.log('Release ZIP loaded in Chromium. Profile import and seven practice answers verified.')
}finally{await ctx.close()}
