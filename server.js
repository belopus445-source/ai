// Сервер на Node.js (без Python) — раздаёт статику
const http=require('http'),fs=require('fs'),path=require('path');
const PORT=process.env.PORT||3000;
const MIME={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.jsonl':'application/jsonl','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
http.createServer((req,res)=>{
  let url=req.url.split('?')[0]; if(url==='/')url='/index.html';
  const file=path.join(__dirname,decodeURIComponent(url));
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404);return res.end('Not found')}
    res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','Access-Control-Allow-Origin':'*'});
    res.end(data);
  });
}).listen(PORT,'0.0.0.0',()=>console.log(`NEUROFORGE на http://0.0.0.0:${PORT}`));
