const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const ROOT_DIR = __dirname;
const ASSETS_DIR = path.join(ROOT_DIR, "assets");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8",
  ".webm": "video/webm",
  ".mp4": "video/mp4"
};

function findFallbackLogo() {
  try {
    const entries = fs.readdirSync(ASSETS_DIR);
    const files = entries.filter((name) => {
      const full = path.join(ASSETS_DIR, name);
      return fs.statSync(full).isFile();
    });
    const preferred =
      files.find((f) => /\.(png|svg|ico)$/i.test(f)) ||
      files.find((f) => /\.(webp|jpg|jpeg)$/i.test(f));
    return preferred ? path.join(ASSETS_DIR, preferred) : null;
  } catch {
    return null;
  }
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split("?")[0]);
  const cleanPath = urlPath === "/" ? "/index.html" : urlPath;
  const filePath = path.normalize(path.join(ROOT_DIR, cleanPath));

  if (!filePath.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  const isFrame = urlPath.startsWith("/assets/frames/");

  const serveFile = (targetPath) => {
    fs.stat(targetPath, (err, stats) => {
      if (err || !stats.isFile()) {
        if (/\/assets\/(favicon|logo)\.(png|webp|jpg|svg)$/i.test(urlPath)) {
          const fallback = findFallbackLogo();
          if (fallback && fallback !== targetPath) {
            return serveFile(fallback);
          }
        }
        res.writeHead(404, { "Content-Type": "text/plain" });
        return res.end("404 Not Found: " + urlPath);
      }

      const ext = path.extname(targetPath).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME[ext] || "application/octet-stream",
        "Content-Length": stats.size,
        "Cache-Control": isFrame ? "public, max-age=31536000, immutable" : "no-cache"
      });
      fs.createReadStream(targetPath).pipe(res);
    });
  };

  serveFile(filePath);
});

server.listen(PORT, () => {
  console.log(`\n  SAIXORA Technology Server active at:`);
  console.log(`  --> http://localhost:${PORT}\n`);
  console.log(`  120FPS Frames : ${path.join(ASSETS_DIR, "frames")}\n`);
});