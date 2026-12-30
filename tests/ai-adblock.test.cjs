const fs = require('node:fs'), vm = require('node:vm');
const test = require('node:test'), assert = require('node:assert/strict');
const js = fs.readFileSync('scripts/ai-adblock/ume-splash.js','utf8');
const plugin = fs.readFileSync('plugins/AI-AdBlock.plugin','utf8');
const url = 'https://oss.umetrip.com/fs/advert/polite/123,example';
function run(body, address=url) {
  let result;
  const ctx = {$request:{url:address}, $done:r=>result=r};
  if (body) ctx.$response = {body};
  vm.runInNewContext(js,ctx);
  return result;
}
function sample(format,w,h) {
  const b = Buffer.alloc(80);
  if (format==='jpg') {
    b.set([255,216,255,224,0,4,0,0,255,194,0,17,8]);
    b.writeUInt16BE(h,13); b.writeUInt16BE(w,15);
  } else {
    b.write('RIFF'); b.write('WEBP'+format,8);
    if (format==='VP8X') {
      b.writeUIntLE(w-1,24,3); b.writeUIntLE(h-1,27,3);
    } else if (format==='VP8L') {
      b[20]=47; b.writeUInt32LE((w-1)+((h-1)<<14),21);
    } else {
      b.set([157,1,42],23); b.writeUInt16LE(w,26); b.writeUInt16LE(h,28);
    }
  }
  return b;
}
for (const f of ['jpg','VP8X','VP8L','VP8 ']) {
  test(f+' limits interception to the observed resolutions',()=>{
    for (const [w,h] of [[1080,1920],[1620,2880]]) {
      const r=run(sample(f,w,h));
      assert.equal(r.status,404);
      assert.equal(r.body.length,0);
      assert.equal(r.headers['Cache-Control'],'no-store');
    }
    for (const [w,h] of [[720,1280],[1920,1080],[800,800],[640,1207],[1125,540],[26,26]])
      assert.equal(Object.keys(run(sample(f,w,h))).length,0);
  });
}
test('other resources, unknown requests and unreadable images pass through',()=>{
  for (const u of [url.replace('oss.','other.'),url.replace('advert/polite','mall/dutyfree'),url+'/',url.replace('polite','icon')])
    assert.equal(Object.keys(run(sample('jpg',1080,1920),u)).length,0);
  for (const b of [undefined,Buffer.alloc(2),Buffer.alloc(100),Buffer.from([255,216,255,224,0,0])])
    assert.equal(Object.keys(run(b)).length,0);
});
test('one script in each phase, one scoped MITM host',()=>{
  for (const phase of ['request','response']) {
    const lines=plugin.split('\n').filter(l=>l.startsWith('http-'+phase+' '));
    assert.equal(lines.length,1);
    assert.match(url,new RegExp(lines[0].split(' ')[1]));
    assert.match(lines[0],/ume-splash\.js/);
  }
  assert.deepEqual(plugin.match(/^hostname = .*$/gm),['hostname = oss.umetrip.com']);
  assert.doesNotMatch(plugin,/umestartup|blacklist\.js/);
});
