// Static server that applies Netlify _redirects, the custom 404 and the CSP. Usage: serve.cjs <site dir> <port>.
// GZIP=1 compresses text. IMAGES=1 stands in for the image service.
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib')
const root=path.resolve(process.argv[2]),port=+process.argv[3]
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.pdf':'application/pdf','.xml':'application/xml','.txt':'text/plain'}
const rules=fs.readFileSync(path.join(root,'_redirects'),'utf8').trim().split('\n').map(l=>l.trim().split(/\s+/))
const file=p=>{let f=path.join(root,p);if(!f.startsWith(root))return;if(p.endsWith('/'))f=path.join(f,'index.html');return fs.existsSync(f)&&fs.statSync(f).isFile()?f:undefined}
http.createServer((req,res)=>{
  const u=new URL(req.url,'http://x'),p=decodeURIComponent(u.pathname)
  // IMAGES=1 stands in for the Netlify image service by sending the source file unresized.
  if(process.env.IMAGES==='1'&&p==='/.netlify/images'){
    const source=file(u.searchParams.get('url')||'/')
    if(source){res.writeHead(200,{'content-type':types[path.extname(source)]});return fs.createReadStream(source).pipe(res)}
  }
  const rule=rules.find(r=>r[0]===p)
  if(rule&&(rule[2].endsWith('!')||!file(p))){res.writeHead(+rule[2].replace('!',''),{location:rule[1]});return res.end()}
  if(!file(p)&&file(p+'/')){res.writeHead(301,{location:p+'/'+u.search});return res.end()}
  const f=file(p),target=f||path.join(root,'404.html')
  const type=types[path.extname(target)]||'application/octet-stream'
  const head={'content-type':type,'content-security-policy':"script-src 'self'; object-src 'none'; base-uri 'self'"}
  const gzip=process.env.GZIP==='1'&&/text|javascript|json|xml|svg/.test(type)&&/gzip/.test(req.headers['accept-encoding']||'')
  if(gzip){head['content-encoding']='gzip';head.vary='accept-encoding'}
  res.writeHead(f?200:404,head)
  const stream=fs.createReadStream(target)
  ;(gzip?stream.pipe(zlib.createGzip()):stream).pipe(res)
}).listen(port,'127.0.0.1')
