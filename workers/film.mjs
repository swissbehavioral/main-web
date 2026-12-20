// Workers Static Assets can return a full MP4 even for a browser's two-byte
// probe. Handle single byte ranges for the two small, local homepage files.
export async function serveFilm(request, assets) {
  const asset = await assets.fetch(request);
  if (asset.status !== 200 || asset.headers.has('content-encoding')) return asset;

  const headers = new Headers(asset.headers);
  headers.set('Accept-Ranges', 'bytes');
  const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get('Range')?.trim() || '');
  const validator = request.headers.get('If-Range');
  if (request.method !== 'GET' || !range || (!range[1] && !range[2]) ||
      (validator && validator !== headers.get('ETag') && validator !== headers.get('Last-Modified'))) {
    return new Response(asset.body, { headers });
  }

  // Preserve streaming for the common initial bytes=0- request. Only buffer
  // when slicing or when the binding has omitted the asset length.
  let bytes;
  let size = Number(headers.get('Content-Length'));
  if (!size) {
    bytes = new Uint8Array(await asset.arrayBuffer());
    size = bytes.length;
  }
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start >= size || start > end) {
    if (!bytes) await asset.body?.cancel();
    return new Response(null, {
      status: 416, headers: { 'Content-Range': `bytes */${size}`, 'Accept-Ranges': 'bytes' },
    });
  }
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  if (!bytes && start === 0 && end === size - 1) {
    return new Response(asset.body, { status: 206, headers });
  }
  bytes ??= new Uint8Array(await asset.arrayBuffer());
  return new Response(bytes.subarray(start, end + 1), { status: 206, headers });
}
