'use strict';
(() => {
if(window.top!==window.self){document.body.textContent='Open directly / 请在独立窗口打开';return}
const $=id=>document.getElementById(id), value=id=>$(id).value.trim();
let zh=navigator.language.startsWith('zh'), busy=false;
const t=(en,cn)=>zh?cn:en;
function translate(){
 document.documentElement.lang=zh?'zh':'en';
 document.querySelectorAll('[data-l]').forEach(el=>el.textContent=el.dataset.l.split('|')[+zh]);
 $('lang').textContent=zh?'English':'中文';
}
translate();
function reset(){
 $('draft').hidden=$('report').hidden=$('print').hidden=$('download').hidden=true;
 for(const id of ['report','status','secret','public']) $(id).textContent='';
}
document.addEventListener('input',reset);
$('lang').onclick=()=>{zh=!zh;translate()};
for(const id of ['make','check']) $(id).onclick=()=>{
 reset(); $('prepare').hidden=id==='check'; $('verify').hidden=id==='make';
 for(const name of ['make','check']) $(name).setAttribute('aria-pressed',String(id===name));
};
function bind(id,run){
 $(id).onclick=async()=>{
  if(busy)return;
  busy=true; reset(); $('status').textContent=t('Checking…','核验中…');
  const controls=document.querySelectorAll('button,input,textarea');
  controls.forEach(e=>e.disabled=true);
  try{$('status').textContent=await run()}
  catch(e){$('status').textContent=e instanceof UserError?e.message:t('Inconclusive. Check evidence, finality support, network and contract.','无法确定。请核查证据、节点最终性支持、网络及合约。')}
  finally{controls.forEach(e=>e.disabled=false);busy=false}
 };
}
class UserError extends Error{}
function need(ok,en,cn){if(!ok)throw new UserError(t(en,cn))}
function save(id,name){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([$(id).textContent],{type:'text/plain;charset=utf-8'}));
 a.download=name; a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
$('print').onclick=()=>window.print();
$('save').onclick=()=>save('secret','SV1-private-salt.txt');
$('export').onclick=()=>save('public','SV1-public.txt');
$('download').onclick=()=>save('report','SV1-evidence.json');
const hex=b=>ethers.hexlify(b).slice(2), hash=async b=>new Uint8Array(await crypto.subtle.digest('SHA-256',b));
const valid=s=>/^[a-f0-9]{64}$/i.test(s);
async function commitment(s){
 const f=$('file').files[0];
 need(f&&f.size<=67108864&&f.size>=22,'Choose the original ZIP (up to 64 MiB).','请选择原始 ZIP（不超过64 MiB）。');
 need(valid(s),'Check the 64-digit salt.','请核对64位盐值。');
 const bytes=new Uint8Array(await f.arrayBuffer());
 need(hex(bytes.slice(0,4))==='504b0304','Expected a non-empty ZIP.','请选择非空 ZIP。');
 const input=new Uint8Array(64);
 input.set(ethers.getBytes('0x'+s)); input.set(await hash(bytes),32);
 return hex(await hash(input));
}
bind('generate',async()=>{
 const fields=['reference','summary','channel'].map(value);
 need(fields.every(v=>v&&!/commitment\s*:|[\u202a-\u202e\u2066-\u2069]/i.test(v))&&$('access').checked,'Complete disclosure, confirm access and omit extra commitment lines.','请补全披露信息，确认查阅安排，勿重复填写承诺值。');
 const s=hex(crypto.getRandomValues(new Uint8Array(32))), c=await commitment(s);
 $('secret').textContent=s;
 $('public').textContent=[t('Reference: ','编号：')+fields[0],t('Summary: ','脱敏要点：')+fields[1],t('Confidential review: ','保密查阅：')+fields[2],t('Full decision materials available to eligible voters before and throughout voting.','投票前至截止，合资格投票人可保密查阅完整决策材料。'),'SV1 / SHA-256','Commitment: '+c].join('\n');
 $('draft').hidden=false;
 return t('Draft only. Save both outputs separately before editing.','仅为草稿。修改前请分别保存两项输出。');
});
bind('compare',async()=>{
 const c=await commitment(value('salt')), e=value('expected');
 need(valid(e),'Enter 64 published hex digits.','请填写公开的64位十六进制值。');
 return c===e.toLowerCase()?t('Bytes match only. Vote not checked.','仅原件匹配，未核验公决。'):t('Mismatch. Stop.','不匹配，停止办理。');
});
const abi=new ethers.Interface(['event ProposalCreated(uint256 indexed proposalId,address indexed proposer,uint64 voteStart,uint64 voteEnd,string title,string description)','function state(uint256) view returns(uint8)']);
function node(url){
 const u=new URL(url);
 if(u.protocol!=='https:'||u.username||u.password||u.hash)throw Error();
 let id=0;
 return {host:u.hostname,call:async(method,...params)=>{
  const n=++id, r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(14000),body:JSON.stringify({jsonrpc:'2.0',id:n,method,params})});
  if(!r.ok)throw Error();
  const j=await r.json();
  if(j.id!==n||j.error||j.result==null)throw Error();
  return j.result;
 }};
}
const blockHash=h=>/^0x[a-f0-9]{64}$/i.test(h);
async function inspect(call,gov,tx,id,height){
 const [block,receipt]=await Promise.all([call('eth_getBlockByNumber',height,false),call('eth_getTransactionReceipt',tx)]);
 if(block.number!==height||!blockHash(block.hash)||receipt.status!=='0x1'||receipt.transactionHash.toLowerCase()!==tx||BigInt(receipt.blockNumber)>BigInt(height))throw Error();
 const created=await call('eth_getBlockByNumber',receipt.blockNumber,false);
 if(!blockHash(created.hash)||created.hash!==receipt.blockHash||created.number!==receipt.blockNumber)throw Error();
 const logs=receipt.logs.filter(l=>l.address.toLowerCase()===gov&&l.topics[0]===abi.getEvent('ProposalCreated').topicHash&&l.topics[1]===ethers.toBeHex(id,32));
 if(logs.length!==1)throw Error();
 const l=logs[0];
 if(l.removed||l.transactionHash.toLowerCase()!==tx||l.blockHash!==created.hash||l.logIndex==null)throw Error();
 const [pid,proposer,start,end,title,description]=abi.parseLog(l).args;
 if(pid!==id||start>end||!block.timestamp||/[\u202a-\u202e\u2066-\u2069]/.test(title+description))throw Error();
 const raw=await call('eth_call',{to:gov,data:abi.encodeFunctionData('state',[id])},height);
 if(!blockHash(raw)||BigInt(raw)>4n)throw Error();
 const state=['Active','Defeated','Succeeded','Invalid','Refunded'][Number(BigInt(raw))];
 if(state==='Succeeded'&&BigInt(block.timestamp)<=end)throw Error();
 return {chain:56,gov,id:String(id),tx,creationBlock:created.number,creationHash:created.hash,log:l.logIndex,proposer,start:String(start),end:String(end),title,description,height,hash:block.hash,state};
}
bind('read',async()=>{
 const gov=ethers.getAddress(value('gov')).toLowerCase(), tx=value('tx').toLowerCase();
 need(blockHash(tx)&&/^\d{1,78}$/.test(value('pid')),'Check transaction hash and proposal ID.','请核对提案创建交易哈希及编号。');
 const id=BigInt(value('pid')), nodes=[node(value('rpc')),node(value('other'))];
 need(nodes[0].host!==nodes[1].host,'Use two independent hosts.','请使用两个独立节点域名。');
 const heads=await Promise.all(nodes.map(async({call})=>{
  if(BigInt(await call('eth_chainId'))!==56n)throw Error();
  return BigInt((await call('eth_getBlockByNumber','finalized',false)).number);
 }));
 const height=ethers.toQuantity(heads[0]<heads[1]?heads[0]:heads[1]);
 const [a,b]=await Promise.all(nodes.map(n=>inspect(n.call,gov,tx,id,height)));
 need(JSON.stringify(a)===JSON.stringify(b),'Sources disagree. Stop.','节点证据不一致，停止办理。');
 const lines=a.description.split(/\r?\n/).filter(v=>/commitment\s*:/i.test(v));
 const expected=lines.length===1&&/^Commitment: ([a-f0-9]{64})$/i.exec(lines[0]);
 const selected=$('file').files.length||value('salt');
 let match=null;
 if(expected&&selected)match=expected[1].toLowerCase()===await commitment(value('salt'));
 const result=a.state!=='Succeeded'?t('Vote not passed','未确认通过'):!expected?t('Missing or ambiguous commitment','承诺值缺失或不唯一'):match===null?t('Vote passed. Package not checked','公决通过，未核对原包'):match?t('Vote passed and ZIP matches. Manual checks pending','公决通过且原包匹配，仍须人工核查'):t('Package mismatch. Stop','原包不匹配，停止办理');
 $('report').textContent=JSON.stringify({tool:'Sign-Verify 0.4.0',time:new Date().toISOString(),result,match,legalApproval:false,sourceCount:2,manualChecks:'Authority, later votes, disclosure, access, identity, consent, filings',...a},null,2);
 $('report').hidden=$('print').hidden=$('download').hidden=false;return result;
});
})();
