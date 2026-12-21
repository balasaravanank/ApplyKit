(() => {
 let timer
 const observer=new MutationObserver(()=>{
   clearTimeout(timer)
   timer=setTimeout(fill,450)
 })
 async function fill(){
   const {sites=[]}=await chrome.storage.local.get('sites')
   if(!sites.includes(location.hostname))return observer.disconnect()
   const result=await globalThis.applyKitFill(false,true)
   if(result?.count)observer.disconnect()
 }
 observer.observe(document.documentElement,{childList:true,subtree:true})
 setTimeout(()=>{observer.disconnect();clearTimeout(timer)},20000)
 fill()
})()
