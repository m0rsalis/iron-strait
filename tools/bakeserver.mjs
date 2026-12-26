import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const root=path.resolve(process.argv[2]),out=process.argv[3];
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.gltf':'application/json','.jpg':'image/jpeg','.png':'image/png'};
http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);
 if(q.method==='POST'){const n=path.basename(u);const c=[];q.on('data',d=>c.push(d));q.on('end',()=>{fs.writeFileSync(path.join(out,n),Buffer.concat(c));r.end('ok')});return}
 const f=path.join(root,u);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end()}
 r.setHeader('content-type',T[path.extname(f)]||'application/octet-stream');r.setHeader('content-length',fs.statSync(f).size);fs.createReadStream(f).pipe(r)}).listen(5198,'127.0.0.1');
