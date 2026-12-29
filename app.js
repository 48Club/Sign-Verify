'use strict'
;(()=>{
const E=ethers,K=SafeKit,$=id=>document.getElementById(id),v=id=>$(id).value.trim(),put=(id,str)=>$(id).textContent=str
let zh=false,mode='verify',pending=null,report=null,rid=0
const t=(a,b)=>zh?b:a,assert=(ok,a,b)=>{if(!ok)throw Error(t(a,b))}
function status(s='',good=false){put('status',s);$('status').className=good?'good':''}
function clear(){pending=report=null;status();$('save').hidden=$('evidence').hidden=$('submit').hidden=true;$('agree').checked=false;put('evidence','')}
function show(obj){$('evidence').hidden=false;put('evidence',JSON.stringify(obj,null,2))}
function tab(id){
 clear();mode=id
 for(const [key,sec] of Object.entries({verify:'v',request:'r',prepare:'p',pair:'c'})){
 $(key).classList.toggle('active',key===id);$(sec).hidden=key!==id}
 $('inputs').hidden=!['request','verify'].includes(id)
 $('check').hidden=id!=='verify';$('review').hidden=id!=='request'
}
for(const id of ['verify','request','prepare','pair'])$(id).onclick=()=>tab(id)
$('lang').onclick=()=>{zh=!zh;document.documentElement.lang=zh?'zh-CN':'en';put('lang',zh?'EN':'中文')
 for(const el of document.querySelectorAll('[data-z]')){el.dataset.en??=el.textContent;el.textContent=zh?el.dataset.z:el.dataset.en}
 clear()}
for(const input of document.querySelectorAll('input:not([type=checkbox])'))input.oninput=input.onchange=clear
function action(id,fn){$(id).onclick=async()=>{
 const controls=document.querySelectorAll('input,button')
 controls.forEach(x=>x.disabled=true)
 try{if(id!=='send')clear();status(t('Checking…','处理中…'));await fn()}
 catch(e){clear();status(t('Not confirmed · ','未确认 · ')+String(e.message).slice(0,180))}
 finally{controls.forEach(x=>x.disabled=false)}
}}
function download(data,name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
const read=async f=>{assert(f&&f.size>0&&f.size<=55*1048576,'Select a non-empty file up to 55 MiB','请选择不超过 55 MiB 的非空文件');return new Uint8Array(await f.arrayBuffer())}
action('make',async()=>{
 const docs=Array.from($('docs').files)
 assert(v('recipient')&&v('purpose')&&v('reference')&&docs.length&&docs.length<=100&&docs.reduce((n,f)=>n+f.size,0)<=50*1048576,'Complete fields and select 1–100 files up to 50 MiB combined','请填妥资料，选择 1–100 份合计不超过 50 MiB 的文件')
 const manifest={format:'Seal/2',recipient:v('recipient'),purpose:v('purpose'),reference:v('reference'),salt:E.hexlify(E.randomBytes(32)),files:[]},entries={}
 for(const [i,f] of docs.entries()){
 const b=await read(f),path='files/'+String(i+1).padStart(3,'0')+'-'+f.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(-140)
 entries[path]=b;manifest.files.push({path,name:f.name,sha256:E.sha256(b)})}
 entries['manifest.json']=K.strToU8(JSON.stringify(manifest,null,2))
 const zip=K.zipSync(entries,{level:0})
 download(zip,'Seal-private.zip');show({sha256:E.sha256(zip)});status(t('Keep this ZIP private. Use this exact file for all steps.','请保密保存此 ZIP，后续均使用这一原包。'),true)
})
action('calc',async()=>{
 const s=v('salt')||E.hexlify(E.randomBytes(32)).slice(2)
 assert(/^[0-9a-f]{64}$/i.test(s),'Invalid salt','盐值格式错误')
 const [a,b]=await Promise.all(['a','b'].map(async id=>E.sha256(await read($(id).files[0]))))
 $('salt').value=s;show({A:a,B:b,commitment:E.sha256(E.concat(['0x'+s,a,b])).slice(2)});status(t('Back up the private salt separately.','请单独备份保密盐值。'),true)
})
const abi=new E.Interface(['function VERSION() view returns(string)','function signedMessages(bytes32) view returns(uint256)','function isValidSignature(bytes32,bytes) view returns(bytes4)','function signMessage(bytes)'])
async function rpc(method,...params){
 const id=++rid,url=new URL(v('rpc'))
 assert(!url.username&&!url.password&&(url.protocol==='https:'||['127.0.0.1','localhost'].includes(url.hostname)&&url.protocol==='http:'),'Use trusted HTTPS','请使用可信 HTTPS 节点')
 const r=await fetch(url,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',method,params,id})})
 const j=await r.json()
 assert(r.ok&&j.id===id&&!j.error&&j.result!=null,'Node or contract unavailable · '+method,'节点或合约响应异常 · '+method)
 return j.result
}
const call=async(x,fn,args=[])=>abi.decodeFunctionResult(fn,await rpc('eth_call',{to:x.safe,data:abi.encodeFunctionData(fn,args)},x.block))[0]
const code=async(a,b)=>E.keccak256(await rpc('eth_getCode',a,b))
const slot=async(x,n)=>E.getAddress(E.dataSlice(E.zeroPadValue(await rpc('eth_getStorageAt',x.safe,n,x.block),32),12))
async function inspect(){
 assert(E.isAddress(v('safe'))&&E.getAddress(v('safe'))!==E.ZeroAddress,'Enter a valid Safe address','请填写有效的 Safe 地址')
 const safe=E.getAddress(v('safe')),zip=await read($('zip').files[0])
 assert(E.hexlify(zip.slice(0,4))==='0x504b0304','Select the original ZIP','请选择 ZIP 原包')
 const sha256=E.sha256(zip),[chain,head]=await Promise.all([rpc('eth_chainId'),rpc('eth_getBlockByNumber','finalized',false)])
 assert(BigInt(chain)===56n&&E.isHexString(head.hash,32)&&/^0x[0-9a-f]+$/i.test(head.number),'Check network and finality','请检查网络及最终性')
 const x={chainId:56,safe,block:head.number,blockHash:head.hash,sha256}
 const [proxy,ver,impl,handler]=await Promise.all([code(safe,x.block),call(x,'VERSION'),slot(x,'0x0'),slot(x,E.id('fallback_manager.handler.address'))])
 const cfg=K.deployments[ver]
 assert(['0xb89c1b3bdf2cf8827818646bce9a8f6e372885f8c55e5c07acbd307cb133b000','0xd7d408ebcd99b2b70be43e20253d6d92a8ea8fab29bd3be7f55b10032331fb4c'].includes(proxy),'Unrecognised Safe proxy','无法识别 Safe 代理合约')
 assert(Array.isArray(cfg?.implementations),'Unsupported Safe version','暂不支持该 Safe 版本')
 const [ih,hh]=await Promise.all([code(impl,x.block),code(handler,x.block)])
 assert(cfg.implementations.includes(ih)&&cfg.handler===hh,'Unrecognised implementation or handler','无法确认实现或处理器')
 const domain={name:'Seal',version:'2',chainId:56,verifyingContract:safe},types={Document:[{name:'sha256',type:'bytes32'}]},message={sha256}
 const typed={domain,types:{EIP712Domain:[{name:'name',type:'string'},{name:'version',type:'string'},{name:'chainId',type:'uint256'},{name:'verifyingContract',type:'address'}],...types},primaryType:'Document',message}
 const digest=K.hashSafeMessage(typed)
 assert(digest===E.TypedDataEncoder.hash(domain,types,message),'Digest mismatch','摘要不一致')
 const key=K.calculateSafeMessageHash(safe,digest,ver,56n)
 return {...x,version:ver,impl,handler,digest,key,typed}
}
async function stable(x){assert((await rpc('eth_getBlockByNumber',x.block,false)).hash===x.blockHash,'Block changed','区块变化，请重试')}
action('check',async()=>{
 const {typed,...x}=await inspect()
 const approved=await call(x,'signedMessages',[x.key])
 if(approved===0n){await stable(x);show(x);status(t('No approval found at this block. Check the ZIP, address and execution.','该区块未查到认可。请核对原包、地址及执行状态。'));return}
 const response=await call(x,'isValidSignature',[x.digest,'0x'])
 await stable(x)
 assert(approved===1n&&response==='0x1626ba7e','Inconsistent contract result','合约结果不一致')
 report={...x,response,tool:'Seal 0.3.0',scope:'Account approval at stated block only',checkedAt:new Date().toISOString()}
 show(report);$('save').hidden=false;status(t('Account approval verified. Check authority, timing and scope separately.','账户认可核验通过。另查授权、时间及范围。'),true)
})
$('save').onclick=()=>{if(report)download(JSON.stringify(report,null,2),'Seal-review.json')}
action('review',async()=>{
 const x=await inspect(),lib=K.deployments[x.version].lib
 assert(await code(lib.address,x.block)===lib.codeHash,'Library code mismatch','签署库代码不符')
 await stable(x)
 pending=x
 show({safe:x.safe,chainId:56,sha256:x.sha256,digest:x.digest,expectedTransaction:{to:lib.address,value:'0',operation:'DELEGATECALL',data:abi.encodeFunctionData('signMessage',[x.digest])}})
 $('submit').hidden=false;status(t('Review only · no request sent','仅供复核，尚未发起请求'))
})
action('send',async()=>{
 const x=pending
 assert(x&&$('agree').checked,'Review and confirm first','请先核对并勾选确认')
 assert(parent!==window,'Open the hosted app inside Safe Wallet','请在 Safe Wallet 中打开托管的应用')
 const sdk=new K.SDK({allowedDomains:[/^https:\/\/app\.safe\.global$/]})
 const timeout=(p,ms)=>Promise.race([p,new Promise((_,reject)=>setTimeout(()=>reject(Error(t('Response unknown. Check Safe before retrying.','响应未知，重试前请先检查 Safe 队列。'))),ms))])
 const info=await timeout(sdk.safe.getInfo(),10000)
 assert(Number(info.chainId)===56&&E.getAddress(info.safeAddress)===x.safe&&!info.isReadOnly,'Check Safe account, network and access','检查 Safe 账户、网络及权限')
 pending=null;$('submit').hidden=true
 status(t('Check the Safe prompt. Confirm only an on-chain transaction.','核对 Safe 提示，仅确认链上交易。'))
 const result=await timeout(sdk.txs.signTypedMessage(x.typed),180000)
 assert(E.isHexString(result.safeTxHash,32),'No on-chain request confirmed. Check Safe Apps signing mode.','未确认链上请求，请核对 Safe Apps 签署模式。')
 show({safe:x.safe,sha256:x.sha256,safeTxHash:result.safeTxHash})
 status(t('Request received by Safe. Confirm and execute in Safe, then verify separately.','Safe 已接收请求。请在 Safe 确认并执行后另行核验。'))
})
tab('verify')
})()
