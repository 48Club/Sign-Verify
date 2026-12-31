const { chromium }=require('playwright-core'), E=require('./ethers.js'), assert=require('node:assert/strict'), {createHash}=require('node:crypto');
const zip=require('fflate').zipSync({'test.txt':Buffer.from('decision')});
const hash=x=>createHash('sha256').update(x).digest();
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true});
 try{
 const p=await browser.newPage({locale:'en-US'}), errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://local.test/**',r=>r.fulfill({path:__dirname+new URL(r.request().url()).pathname}));
 await p.goto('https://local.test/index.html');
 const click=id=>p.click('#'+id), fill=(id,v)=>p.fill('#'+id,v), get=id=>p.textContent('#'+id);
 const file=buffer=>p.setInputFiles('#file',{name:'test.zip',mimeType:'application/zip',buffer:Buffer.from(buffer)});
 await file(zip);for(const i of ['reference','summary']) await fill(i,'demo');
 await click('generate');await p.waitForSelector('#draft',{timeout:3000});assert(!(await get('public')).includes('Confidential review'));assert.match(await get('public'),/Commitment: [a-f0-9]{64}$/);
 await fill('channel','demo');await click('generate');await p.waitForSelector('#draft',{timeout:3000});
 const salt=await get('secret'), description=await get('public'), digest=hash(Buffer.concat([Buffer.from(salt,'hex'),hash(zip)])).toString('hex');
 assert(description.includes('Confidential review: demo')&&!description.includes('Full decision materials'));assert(description.endsWith(digest)&&!description.includes(salt));
 await click('generate');await p.waitForSelector('#draft');assert.notEqual(salt,await get('secret'));
 await click('check');await fill('salt',salt);await fill('expected',digest);
 const run=async id=>{await click(id);await p.waitForFunction(()=>!document.getElementById('read').disabled);return get('status')};
 assert.match(await run('compare'),/match only/);
 const gov='0x'+'11'.repeat(20),tx='0x'+'22'.repeat(32),blockHash='0x'+'33'.repeat(32);
 const iface=new E.Interface(['event ProposalCreated(uint256 indexed proposalId,address indexed proposer,uint64 voteStart,uint64 voteEnd,string title,string description)']);
 let mode='ok';
 await p.route(/^https:\/\/(one|two)\.test\//,async r=>{
 const request=r.request(),{method,id,params}=request.postDataJSON(), second=request.url().includes('two.test');
 assert(!request.postData().includes(salt)&&!request.postData().includes(digest));
 const log=iface.encodeEventLog(iface.getEvent('ProposalCreated'),[3,gov,10,20,'test',mode==='public'?'Ordinary motion':mode==='case'?description.replace('Commitment:', 'commitment:'):mode==='upper'?description.slice(0,-64)+'A'.repeat(64):description+(mode==='duplicate'?'\nCommitment: '+digest:'')]);
 const result={eth_chainId:mode==='chain'?'0x1':'0x38',eth_getBlockByNumber:{timestamp:'0x30',number:params[0]==='finalized'?'0x41':params[0],hash:blockHash},eth_getTransactionReceipt:{status:'0x1',blockNumber:'0x3',transactionHash:tx,blockHash,logs:[{...log,address:gov,transactionHash:tx,logIndex:'0x0',blockHash}]},eth_call:E.toBeHex(mode==='defeat'||(mode==='split'&&second)?1:2,32)}[method];
 await r.fulfill({json:{jsonrpc:'2.0',id,result},headers:{'access-control-allow-origin':'*'}});
 });
 for(const [id,v] of Object.entries({gov,tx,pid:'3',rpc:'https://one.test/key',other:'https://two.test/key'}))await fill(id,v);
 for(const [m,re] of [['ok',/ZIP matches/],['case',/invalid SV1/],['upper',/invalid SV1/],['public',/Missing/],['split',/disagree/],['duplicate',/ambiguous/],['defeat',/not passed/],['chain',/Inconclusive/]]){
 mode=m;const s=await run('read');console.log(m,s);assert.match(s,re);assert(!(await get('report')).includes(salt)&&!(await get('report')).includes('/key'))}
 await click('publicOnly');mode='public';assert.match(await run('read'),/Check the proposal type/);
 await p.setInputFiles('#file',[]);await fill('salt','');await fill('expected','');
 assert.match(await run('read'),/No attachment declared/);
 const report=JSON.parse(await get('report'));assert(report.reviewerDeclaredNoAttachment && report.match===null && !report.legalApproval);
 mode='ok';assert.match(await run('read'),/Check the proposal type/);
 await click('publicOnly');await fill('salt',salt);await fill('expected',digest);
 mode='ok';await file(Buffer.concat([zip,Buffer.from('x')]));assert.match(await run('read'),/mismatch/);
 await click('lang');await p.setViewportSize({width:375,height:780});
 assert.match(await run('compare'),/不匹配/);assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
 await file(zip);assert.match(await run('read'),/公决通过且原包匹配/);
 const pdf=await p.pdf({format:'A4'});assert(pdf.length>1000);
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
