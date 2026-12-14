const {createServer}=require('node:http');
const {PORT=3000,HOOK_KEY:h,BOT_KEY:b,MODE='DEMO'}=process.env;
if(![h,b].every(k=>/^[a-f0-9]{64}$/.test(k||''))||h===b||!['DEMO','LIVE'].includes(MODE)) throw Error('Check keys and MODE');
const boot=Date.now();
let pending=null, last=Math.floor(boot/300000)*300000;
createServer(async(req,res)=>{
 const reply=(status,msg)=>{res.writeHead(status,{'Cache-Control':'no-store'});res.end(msg)};
 if(req.url==='/health')return reply(200,'DG M5 OK');
 if(req.method!=='POST')return reply(405,'POST only');
 if(req.url==='/poll'){
   if(req.headers.authorization!=='Bearer '+b||req.headers['x-mode']!==MODE)return reply(403,'Denied');
   const p=pending;pending=null;
   return reply(200,p && Date.now()-p.time<=10000?p.side+'|'+p.time:'WAIT');
 }
 if(req.url!=='/pivot/'+h)return reply(404,'Unknown');
 try{
   let body='';
   for await(const chunk of req){body+=chunk;if(body.length>1024)return reply(413,'Large')}
   const {strategy,symbol,tf,side,bar,sent}=JSON.parse(body);
   const time=Date.parse(sent),close=Date.parse(bar)+300000,age=Date.now()-time;
   if(strategy!=='DG_PIVOT_V2_M5'||symbol!=='XAUUSD'||tf!=='5'||!['BUY','SELL'].includes(side)||
    !Number.isFinite(time)||!Number.isFinite(close)||close%300000!==0||
    time<close||time-close>10000||time<boot||age< -1000||age>10000)return reply(400,'Invalid or stale');
   if(close<=last)return reply(409,'Duplicate');
   last=close; pending={side,time};console.log(MODE,side,sent);reply(202,'Accepted');
 }catch{reply(400,'Invalid')}
}).listen(Number(PORT));
