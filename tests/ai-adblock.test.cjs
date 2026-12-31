const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const js=fs.readFileSync(path.join(__dirname,'../scripts/ai-adblock/didi-enterprise-splash.js'),'utf8');
const plugin=fs.readFileSync(path.join(__dirname,'../plugins/AI-AdBlock.plugin'),'utf8');
const url='https://eos-marketing.es.xiaojukeji.com/api/eos/promotion/list/v3?test=1';
const ad={promotion_position_mark:'es_app_opening_background',key:{type:'image'}};
const normal={promotion_position_mark:'es_app_home_card',key:{type:'image'}};
function run(body,request={method:'GET',url},status=200){
 let results=[];
 vm.runInNewContext(js,{$request:request,$response:{status,body:typeof body==='string'?body:JSON.stringify(body)},$done:x=>results.push(JSON.parse(JSON.stringify(x)))});
 assert.equal(results.length,1);
 return results[0];
}
test('exact opening placement removed; normal entries and metadata preserved',()=>{
 const data={success:true,status:0,message:'ok',data:[normal,ad,{other:'value'}],testMeta:'keep'};
 assert.deepEqual(JSON.parse(run(data).body),{...data,data:[normal,{other:'value'}]});
});
test('all opening ads removed without touching metadata',()=>assert.deepEqual(JSON.parse(run({success:true,data:[ad,ad],testMeta:0}).body),{success:true,data:[],testMeta:0}));
test('non-splash and unexpected shapes fail open',()=>{
 for(const x of [{success:true,data:[normal]},{success:false,data:[ad]},{success:true,data:{ad}},'bad json'])assert.deepEqual(run(x),{});
});
test('other domains, paths, v4, methods and non-success statuses fail open',()=>{
 const x={success:true,data:[ad]};
 for(const u of ['https://esapp.xiaojukeji.com/v3/eStartView','https://eos-marketing.es.xiaojukeji.com/api/eos/promotion/list/v4','https://eos-marketing.es.xiaojukeji.com/api/eos/promotion/list/v3other','https://eos-marketing.es.xiaojukeji.com.evil.example/api/eos/promotion/list/v3'])assert.deepEqual(run(x,{method:'GET',url:u}),{});
 assert.deepEqual(run(x,{method:'POST',url}),{});
 assert.deepEqual(run(x,{method:'GET',url},500),{});
});
test('single narrowly scoped Script block, no new MITM',()=>{
 assert.equal((plugin.match(/^\[Script\]$/gm)||[]).length,1);
 assert.ok(!/^\[Mitm\]$/mi.test(plugin));
 assert.equal((plugin.match(/^response if /gm)||[]).length,1);
 assert.match(plugin,/didi-enterprise-splash\.js/);
});
