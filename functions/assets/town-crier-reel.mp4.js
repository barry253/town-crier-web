// Cloudflare Pages ignores Range headers on static files, but Safari (and so every
// iPhone browser) needs 206 responses to play video, and all browsers need them to seek.
export async function onRequestGet({ request, env }) {
  const asset = await env.ASSETS.fetch(new URL(request.url));
  const headers = new Headers(asset.headers);
  headers.set('Accept-Ranges', 'bytes');
  if (asset.status !== 200) return new Response(asset.body, { status: asset.status, headers });

  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') || '');
  if (!range || (!range[1] && !range[2])) return new Response(asset.body, { headers });

  const file = await asset.arrayBuffer();
  const size = file.byteLength;
  const start = range[1] ? Number(range[1]) : Math.max(size - Number(range[2]), 0);
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(file.slice(start, end + 1), { status: 206, headers });
}
