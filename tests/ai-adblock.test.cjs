const fs=require('node:fs'), vm=require('node:vm'), test=require('node:test'), assert=require('node:assert/strict');
const js=fs.readFileSync('scripts/ai-adblock/ume-blacklist.js','utf8');
const plugin=fs.readFileSync('plugins/AI-AdBlock.plugin','utf8');
const url='https://umestartup.umetrip.com/gateway/api/umetrip/native';
const src='\x00\xff{"adBlackList":"0","advertSdkBlacklist":"","advertTotalTimeout":"3000"}\x81';
function run(s,u=url){
 let result;
 vm.runInNewContext(js,{$request:{url:u},$response:{body:Buffer.from(s,'latin1')},$done:r=>result=r});
 return result.body && Buffer.from(result.body).toString('latin1');
}
test('single-byte change only',()=>assert.equal(run(src),src.replace('"0"','"1"')));
test('other hosts, paths, unknown configurations and duplicate keys pass through',()=>{
 for(const u of [url+'2',url.replace('umestartup','umehome'),url.replace('umestartup','flightstatus')])assert.equal(run(src,u),undefined);
 for(const s of [src+src,src.replace('"0"','"1"'),src.replace('advertSdkBlacklist','other'),''])assert.equal(run(s),undefined);
});
test('single rule and scoped hostname',()=>{
 assert.equal(plugin.match(/^http-response /gm).length,1);
 assert.deepEqual(plugin.match(/^hostname = .*$/gm),['hostname = umestartup.umetrip.com']);
});
