// Remove exactly one promotional placement from the enterprise app's marketing response.
// Fail open on unexpected URLs, status codes, data shapes or JSON.
(() => {
  try {
    if (!$request || $request.method !== "GET" ||
        !/^https?:\/\/eos-marketing\.es\.xiaojukeji\.com\/api\/eos\/promotion\/list\/v3(?:\?.*)?$/i.test($request.url) ||
        !$response || Number($response.status || $response.statusCode || 200) !== 200 ||
        typeof $response.body !== "string") return $done({});
    const obj = JSON.parse($response.body);
    if (!obj || obj.success !== true || !Array.isArray(obj.data)) return $done({});
    const data = obj.data.filter(item => !item || item.promotion_position_mark !== "es_app_opening_background");
    if (data.length === obj.data.length) return $done({});
    obj.data = data;
    return $done({body: JSON.stringify(obj)});
  } catch (_) {
    return $done({});
  }
})();
