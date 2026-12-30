// Only inspect Umetrip advertising assets. Never log URLs or image data.
function known(path) {
  let a = 5381, b = 0;
  for (let i = 0; i < path.length; i++) {
    a = (a * 33 + path.charCodeAt(i)) >>> 0;
    b = (b * 65599 + path.charCodeAt(i)) >>> 0;
  }
  const hex = n => ('00000000' + n.toString(16)).slice(-8);
  return ['520a264fe96fe858', '7fbb54ae9474d6b5', '1d5c108094c4c9b5'].includes(hex(a) + hex(b));
}

function portrait(bytes) {
  if (!bytes || bytes.length < 32 || typeof bytes.subarray !== 'function') return false;
  const match = (w, h) => (w === 1080 && h === 1920) || (w === 1620 && h === 2880);
  const be = i => bytes[i] * 256 + bytes[i + 1];
  const le = i => bytes[i] + bytes[i + 1] * 256;
  const tag = i => String.fromCharCode(...bytes.subarray(i, i + 4));
  if (tag(0) === 'RIFF' && tag(8) === 'WEBP') {
    if (tag(12) === 'VP8X') return match(le(24) + bytes[26] * 65536 + 1, le(27) + bytes[29] * 65536 + 1);
    if (tag(12) === 'VP8 ' && bytes[23] === 157 && le(24) === 10753)
      return match(le(26) & 16383, le(28) & 16383);
    if (tag(12) === 'VP8L' && bytes[20] === 47)
      return match((le(21) & 16383) + 1, ((le(22) >> 6) | ((bytes[24] & 15) << 10)) + 1);
  }
  if (be(0) !== 0xffd8) return false;
  for (let i = 2; i + 9 < Math.min(bytes.length, 131072) && bytes[i] === 255;) {
    const marker = bytes[i + 1], len = be(i + 2);
    if (len < 2 || i + len + 2 > bytes.length || marker === 218 || marker === 217) break;
    if ([192,193,194].includes(marker)) return len >= 8 && match(be(i + 7), be(i + 5));
    i += len + 2;
  }
  return false;
}

function decide(url, response) {
  const m = /^https:\/\/oss\.umetrip\.com(\/fs\/advert\/polite\/[0-9]+,[a-zA-Z0-9]+)(?:\?.*)?$/.exec(url);
  if (!m) return {};
  if (!response) return known(m[1]) ? {response: {status: 404, headers: {'Cache-Control':'no-store'}, body: ''}} : {};
  if (!portrait(response.body)) return {};
  return {status: 404, headers: {'Cache-Control':'no-store'}, body: new Uint8Array(0)};
}
let result = {};
try { result = decide($request.url, typeof $response === 'undefined' ? null : $response); } catch (_) {}
$done(result);
