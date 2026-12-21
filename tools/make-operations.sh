#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
cat > PRODUCTION.html <<'HTML'
<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ApplyKit | Multi-user operations</title>
HTML
cat tools/guide-style.html >> PRODUCTION.html
echo '<header>APPLYKIT &nbsp; / &nbsp; OPERATIONS GUIDE &nbsp; • &nbsp; 3.1.0</header>' >> PRODUCTION.html
pandoc --from=gfm --to=html5 --wrap=none PRODUCTION.md >> PRODUCTION.html
cat >> PRODUCTION.html <<'HTML'
<script>
const nav=document.createElement('nav')
const list=document.createElement('ul')
for(const h of document.querySelectorAll('h2')){
 const li=document.createElement('li')
 const link=document.createElement('a')
 link.href='#'+h.id
 link.textContent=h.textContent
 li.append(link)
 list.append(li)
}
nav.append(list)
document.querySelector('h1').after(nav)
for(const pre of document.querySelectorAll('pre')){
 const button=document.createElement('button')
 button.textContent='Copy'
 button.onclick=async()=>{
   const code=pre.querySelector('code')
   try{await navigator.clipboard.writeText(code.textContent);button.textContent='Copied'}
   catch{window.getSelection().selectAllChildren(code);button.textContent='Press Ctrl+C'}
   setTimeout(()=>button.textContent='Copy',2000)
 }
 pre.prepend(button)
}
</script></html>
HTML
