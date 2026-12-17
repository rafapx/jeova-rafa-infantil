import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.pdf':'application/pdf','.json':'application/json; charset=utf-8'};
http.createServer(async(req,res)=>{
  try {
    const requestPath=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const file=path.resolve(root,'.'+requestPath);
    if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
    const target=(await stat(file)).isDirectory()?path.join(file,'index.html'):file;
    const data=await readFile(target);
    res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(data);
  }catch{res.writeHead(404);res.end('Arquivo não encontrado.');}
}).listen(4176,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:4176'));
