// Serves the built site in out/ the way GitHub Pages does: directory
// indexes, a redirect to add the trailing slash, and 404.html.
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

const root = path.resolve("out");
const port = Number(process.env.PORT ?? 4173);

const types = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".js": "text/javascript",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
};

if (!existsSync(path.join(root, "index.html"))) {
  console.error("No built site in out/. Run `npm run build` first.");
  process.exit(1);
}

createServer((request, response) => {
  const { pathname } = new URL(request.url, "http://localhost");
  let file = path.join(root, decodeURIComponent(pathname));
  let status = 200;

  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!pathname.endsWith("/")) {
      response.writeHead(301, { Location: `${pathname}/` }).end();
      return;
    }
    file = path.join(file, "index.html");
  }
  if (!file.startsWith(root) || !existsSync(file)) {
    file = path.join(root, "404.html");
    status = 404;
  }

  response.writeHead(status, {
    "Content-Type": types[path.extname(file)] ?? "application/octet-stream",
  });
  createReadStream(file).pipe(response);
}).listen(port, "127.0.0.1");
