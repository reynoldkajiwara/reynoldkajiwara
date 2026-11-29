/*
 * A static file server for the end-to-end suites, with HTTP Range support (206 Partial Content), as a
 * real static host has: video needs it (iOS Safari will not play a film from a server without it).
 *
 *   const server = await serveStatic(root, { cacheControl: 'no-store', extra: (req, res, path) => handled, log: [] });
 *
 * `extra` may answer a path itself (return true). `log` collects { path, range, status } per request.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4',
  '.vtt': 'text/vtt; charset=utf-8', '.srt': 'text/plain; charset=utf-8',
};

function serveStatic(root, { cacheControl = 'no-store', extra = null, log = null } = {}) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const note = (status, range) => { if (log) log.push({ path: p, range: range || null, status }); };
      if (extra && extra(req, res, p)) return note(res.statusCode);
      const file = path.join(root, p);
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404); res.end('not found'); return note(404);
      }
      const size = fs.statSync(file).size;
      const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': cacheControl, 'accept-ranges': 'bytes' };
      const range = req.headers.range;
      if (range) {
        const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
        let start = m && m[1] !== '' ? Number(m[1]) : null;
        let end = m && m[2] !== '' ? Number(m[2]) : null;
        if (m && start === null && end !== null) { start = Math.max(0, size - end); end = size - 1; }
        if (m && start !== null && end === null) end = size - 1;
        if (!m || start === null || start > end || start >= size) {
          res.writeHead(416, { 'content-range': `bytes */${size}` }); res.end(); return note(416, range);
        }
        end = Math.min(end, size - 1);
        res.writeHead(206, { ...headers, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1 });
        if (req.method === 'HEAD') res.end(); else fs.createReadStream(file, { start, end }).pipe(res);
        return note(206, range);
      }
      res.writeHead(200, { ...headers, 'content-length': size });
      if (req.method === 'HEAD') res.end(); else fs.createReadStream(file).pipe(res);
      return note(200);
    }).listen(0, '127.0.0.1', () => resolve(server));
  });
}

module.exports = { serveStatic, TYPES };
