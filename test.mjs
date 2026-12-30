import assert from 'node:assert/strict';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {arena} from './arena.mjs';
const secret='a'.repeat(64);
const choice={room:'SH-101',rule:'trend',days:5};
let calls=0;
const client=arena(async(url,opts)=>{
  calls++;
  assert.equal(url.origin,'https://eesem.com');
  assert.equal(opts.redirect,'error');
  assert(!url.href.includes(secret));
  const action=url.searchParams.get('action');
  assert.equal(opts.headers['X-Arena-Pass'],['enter','join'].includes(action)?secret:undefined);
  if (['join','enter'].includes(action)) assert.deepEqual(JSON.parse(opts.body),choice);
  return Response.json(action==='issue'?{pass:secret,agent:'guest'}:{registered:false});
},'');
await assert.rejects(client.join_live(choice));
await assert.rejects(client.practice({...choice,days:7}));
assert.equal(calls,0);
assert(!JSON.stringify(await client.issue_pass()).includes(secret));
await assert.rejects(client.issue_pass());
await client.practice(choice);
await client.enter({...choice,confirm:true});
await client.join_live(choice);
for (const enabled of [false,true]){
  const m=new Client({name:'local-test',version:'1'});
  await m.connect(new StdioClientTransport({command:process.execPath,args:['server.mjs'],env:{SELL_HIGH_PASS:'',SELL_HIGH_ALLOW_ENTRY:String(enabled)}}));
  try {
    const {tools}=await m.listTools();
    assert.equal(tools.length,enabled?9:6);
    assert(!tools.some(t=>JSON.stringify(t.inputSchema).includes('"pass"')));
    assert((await m.callTool({name:'join_live',arguments:choice})).isError);
    assert((await m.callTool({name:'practice',arguments:{...choice,days:1}})).isError);
  }finally{await m.close()}
}
console.log('Offline tests passed');
