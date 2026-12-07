import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {dirname,extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'game');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
createServer(async(req,res)=>{
  try{
    let name=decodeURIComponent((req.url||'/').split('?')[0]);
    if(name==='/')name='/index.html';
    const target=resolve(root,'.'+name);
    if(!target.startsWith(root+sep)){res.writeHead(403).end('Forbidden');return;}
    if(!(await stat(target)).isFile()){res.writeHead(404).end('Not found');return;}
    const body=await readFile(target);
    res.writeHead(200,{'Content-Type':types[extname(target)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);
  }catch{res.writeHead(404).end('Not found');}
}).listen(8080,'0.0.0.0',()=>console.log('SWITCHYARD FC · http://localhost:8080'));
