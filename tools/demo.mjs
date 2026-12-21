import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
const html=readFileSync(new URL('./demo.html',import.meta.url))
const server=createServer((req,res)=>{
  if(req.method!=='GET'||req.url!=='/'){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; frame-ancestors 'none'"})
  res.end(html)
})
server.listen(4317,'127.0.0.1',()=>console.log('Practice form on http://127.0.0.1:4317/   •   Use fictional data. Ctrl+C stops the server.'))
