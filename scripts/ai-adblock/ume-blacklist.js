// Change only one byte in the embedded configuration, preserving binary lengths.
function adjust(url, body) {
  if (url !== 'https://umestartup.umetrip.com/gateway/api/umetrip/native' ||
      !body || body.length > 65536 || typeof body.subarray !== 'function') return {};
  let raw = '';
  for (let i = 0; i < body.length; i++) raw += String.fromCharCode(body[i]);
  const key = '"adBlackList":';
  const pos = raw.indexOf(key);
  if (pos < 0 || pos !== raw.lastIndexOf(key) ||
      !raw.startsWith(key + '"0",', pos) ||
      !raw.includes('"advertSdkBlacklist":') || !raw.includes('"advertTotalTimeout":')) return {};
  const copy = new Uint8Array(body);
  copy[pos + key.length + 1] = 49;
  return {body: copy};
}
let result = {};
try { result = adjust($request.url, $response.body); } catch (_) {}
$done(result);
