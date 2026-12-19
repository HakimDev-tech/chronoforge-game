import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distRoot = path.join(projectRoot, 'dist');
const mountPath = '/nested/portal/';
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

const server = createServer(async (request, response) => {
  const pathname = new URL(request.url ?? '/', 'http://127.0.0.1').pathname;
  if (!pathname.startsWith(mountPath)) {
    response.writeHead(404).end('Not found');
    return;
  }

  let relativePath = decodeURIComponent(pathname.slice(mountPath.length));
  if (!relativePath || relativePath.endsWith('/')) relativePath += 'index.html';
  const filePath = path.resolve(distRoot, relativePath);
  if (!filePath.startsWith(distRoot + path.sep)) {
    response.writeHead(403).end('Forbidden');
    return;
  }

  try {
    const body = await readFile(filePath);
    response.writeHead(200, {
      'content-type': mimeTypes[path.extname(filePath)] ?? 'application/octet-stream',
      'content-length': body.byteLength,
    });
    response.end(body);
  } catch {
    response.writeHead(404).end('Not found');
  }
});

try {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Could not resolve smoke-test server address.');
  const baseUrl = 'http://127.0.0.1:' + address.port + mountPath;

  const pageResponse = await fetch(baseUrl);
  if (!pageResponse.ok) throw new Error('Nested index.html returned HTTP ' + pageResponse.status);
  const html = await pageResponse.text();
  const references = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((match) => match[1]);
  const assets = references.filter((reference) => reference.includes('assets/'));
  if (assets.length === 0) throw new Error('No local production assets were referenced by index.html.');
  if (assets.some((reference) => reference.startsWith('/'))) {
    throw new Error('An asset uses an absolute path and will break under a portal subpath.');
  }

  for (const reference of assets) {
    const assetResponse = await fetch(new URL(reference, baseUrl));
    if (!assetResponse.ok) throw new Error(reference + ' returned HTTP ' + assetResponse.status);
    if (Number(assetResponse.headers.get('content-length') ?? 0) === 0) {
      throw new Error(reference + ' is empty.');
    }
  }

  console.log('Subpath smoke test passed: index.html and ' + assets.length + ' local asset(s) loaded under ' + mountPath);
} finally {
  await new Promise((resolve) => server.close(resolve));
}
