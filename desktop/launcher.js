// NEUROFORGE — лаунчер десктопной версии (собирается в один .exe через Bun, Python не используется)
// Всё приложение (HTML/CSS/JS + Three.js) вшито внутрь экзешника: интернет не нужен.
import indexHtmlRaw from "../index.html" with { type: "text" };
import styleCss      from "../css/style.css" with { type: "text" };
import chartsJs      from "../js/charts.js" with { type: "text" };
import datasetJs     from "../js/dataset.js" with { type: "text" };
import modelJs       from "../js/model.js" with { type: "text" };
import chatJs        from "../js/chat.js" with { type: "text" };
import robotJs       from "../js/robot.js" with { type: "text" };
import appJs         from "../js/app.js" with { type: "text" };
import threeJs       from "../vendor/three/three.module.min.js" with { type: "text" };
import orbitJs       from "../vendor/three/addons/controls/OrbitControls.js" with { type: "text" };
import faviconSvg    from "../favicon.svg" with { type: "text" };

const VERSION = "1.0.0";

// --- Сердечный ритм: закрыл вкладку — экзешник сам завершится ---
const HEARTBEAT = `<script>
(function(){
  var beat=function(){fetch("/__hb").catch(function(){})};
  beat(); setInterval(beat,4000);
  addEventListener("pagehide",function(){
    if(navigator.sendBeacon)navigator.sendBeacon("/__bye");else beat();
  });
})();
</script>`;
const indexHtml = indexHtmlRaw.includes("</body>")
  ? indexHtmlRaw.replace("</body>", HEARTBEAT + "\n</body>")
  : indexHtmlRaw + HEARTBEAT;

// --- Таблица файлов, которые раздаёт встроенный сервер ---
const HTML = "text/html; charset=utf-8", JS = "text/javascript; charset=utf-8",
      CSS = "text/css; charset=utf-8", SVG = "image/svg+xml";
const FILES = {
  "/index.html":                              [indexHtml, HTML],
  "/css/style.css":                           [styleCss, CSS],
  "/js/charts.js":                            [chartsJs, JS],
  "/js/dataset.js":                           [datasetJs, JS],
  "/js/model.js":                             [modelJs, JS],
  "/js/chat.js":                              [chatJs, JS],
  "/js/robot.js":                             [robotJs, JS],
  "/js/app.js":                               [appJs, JS],
  "/vendor/three/three.module.min.js":        [threeJs, JS],
  "/vendor/three/addons/controls/OrbitControls.js": [orbitJs, JS],
  "/favicon.svg":                             [faviconSvg, SVG],
};

let lastBeat = 0, opened = false, stopping = false, server = null;

function finish(why) {
  if (stopping) return;
  stopping = true;
  console.log(`\n  ${why}. NEUROFORGE остановлен.`);
  try { server && server.stop(true); } catch {}
  process.exit(0);
}

function handler(req) {
  const url = new URL(req.url);
  const p = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);

  if (p === "/__ping") return Response.json({ app: "neuroforge", version: VERSION });
  if (p === "/__hb")   { lastBeat = Date.now(); opened = true; return new Response("ok"); }
  if (p === "/__bye")  { setTimeout(() => finish("Вкладка браузера закрыта"), 600); return new Response("bye"); }

  const hit = FILES[p];
  if (!hit) return new Response("Not found", { status: 404 });
  return new Response(hit[0], {
    headers: {
      "Content-Type": hit[1],
      "Cache-Control": "no-store",
      "X-NEUROFORGE": VERSION,
    },
  });
}

// --- Порт фиксированный, чтобы состояние (localStorage) не терялось между запусками ---
const candidates = [];
if (process.env.NEUROFORGE_PORT) candidates.push(Number(process.env.NEUROFORGE_PORT));
for (let p = 8765; p <= 8774; p++) if (!candidates.includes(p)) candidates.push(p);

async function alreadyRunning(port) {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/__ping`, { signal: AbortSignal.timeout(1200) });
    const j = await r.json();
    return j && j.app === "neuroforge";
  } catch { return false; }
}

function openBrowser(url) {
  const attempts = [
    ["cmd", "/c", "start", "", url],
    ["rundll32", "url.dll,FileProtocolHandler", url],
    ["powershell", "-NoProfile", "-Command", `Start-Process '${url}'`],
  ];
  for (const cmd of attempts) {
    try {
      const proc = Bun.spawn(cmd, { stdout: "ignore", stderr: "ignore", windowsHide: true });
      if (proc.pid) return true;
    } catch {}
  }
  return false;
}

async function main() {
  for (const port of candidates) {
    if (await alreadyRunning(port)) {
      console.log(`\n  NEUROFORGE уже запущен на порту ${port} — открываю браузер.`);
      openBrowser(`http://127.0.0.1:${port}/`);
      process.exit(0);
    }
    try {
      server = Bun.serve({ port, hostname: "127.0.0.1", fetch: handler, error: () => new Response("err", { status: 500 }) });
      break;
    } catch { server = null; }
  }
  if (!server) {
    console.error("  Не удалось занять ни один порт 8765-8774. Запусти с переменной NEUROFORGE_PORT=<порт>.");
    process.exit(1);
  }

  const url = `http://127.0.0.1:${server.port}/`;
  const okBrowser = openBrowser(url);

  console.log(`
  ███ NEUROFORGE — AI Training Lab  v${VERSION}
  --------------------------------------------------
    Адрес:      ${url}
    Браузер:    ${okBrowser ? "открыт автоматически" : "открой адрес вручную"}
    Данные:     всё вшито в exe, интернет не нужен
    Состояние:  сохраняется в браузере (localStorage)

    Q + Enter или закрытие вкладки — выход.
  --------------------------------------------------`);

  // Завершаемся, если вкладку закрыли (сердечный ритм пропал)
  setInterval(() => {
    if (opened && lastBeat && Date.now() - lastBeat > 20000) finish("Вкладка браузера закрыта");
  }, 3000);

  // Q + Enter — выход
  try {
    process.stdin.setEncoding && process.stdin.setEncoding("utf8");
    process.stdin.on && process.stdin.on("data", (d) => {
      if (/^\s*[qQйЙхХ]\s*$/i.test(String(d))) finish("Выход по команде Q");
    });
    process.stdin.resume && process.stdin.resume();
  } catch {}

  process.on("SIGINT", () => finish("Ctrl+C"));
  process.on("SIGTERM", () => finish("Завершение процесса"));
}

main();
