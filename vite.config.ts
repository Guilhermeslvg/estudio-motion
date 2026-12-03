import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import type { IncomingMessage, ServerResponse } from "node:http";

const RAIZ = __dirname;
const PROJETO = path.join(RAIZ, "src/projeto.json");
// na primeira vez, o projeto começa pelo exemplo
if (!fs.existsSync(PROJETO)) fs.copyFileSync(path.join(RAIZ, "src/projeto.exemplo.json"), PROJETO);
const PEDIDOS = path.join(RAIZ, "pedidos/pedidos.json");
const BACKUPS = path.join(RAIZ, "pedidos/backups");

const lerCorpo = (req: IncomingMessage) =>
  new Promise<string>((ok) => {
    let d = "";
    req.on("data", (c) => (d += c));
    req.on("end", () => ok(d));
  });

const json = (res: ServerResponse, dado: unknown, status = 200) => {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(dado));
};

const listar = (pasta: string, ext: RegExp) =>
  fs.existsSync(pasta)
    ? fs
        .readdirSync(pasta)
        .filter((f) => ext.test(f))
        .map((f) => ({ arquivo: f, tamanho: fs.statSync(path.join(pasta, f)).size }))
    : [];

const lerPedidos = () => (fs.existsSync(PEDIDOS) ? JSON.parse(fs.readFileSync(PEDIDOS, "utf8")) : []);

let render: { status: "parado" | "rodando" | "pronto" | "erro"; progresso: number; arquivo?: string; log: string } = {
  status: "parado",
  progresso: 0,
  log: "",
};

const api = (): Plugin => ({
  name: "estudio-api",
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const url = req.url ?? "";
      if (!url.startsWith("/api/")) return next();
      try {
        if (url === "/api/projeto" && req.method === "GET") return json(res, JSON.parse(fs.readFileSync(PROJETO, "utf8")));
        if (url === "/api/projeto" && req.method === "PUT") {
          const corpo = await lerCorpo(req);
          const novo = JSON.parse(corpo);
          fs.mkdirSync(BACKUPS, { recursive: true });
          fs.copyFileSync(PROJETO, path.join(BACKUPS, `projeto-${Date.now()}.json`));
          const velhos = fs.readdirSync(BACKUPS).filter((f) => /^projeto-\d+\.json$/.test(f)).sort(); // backup com nome nunca é apagado
          velhos.slice(0, Math.max(0, velhos.length - 30)).forEach((f) => fs.unlinkSync(path.join(BACKUPS, f)));
          fs.writeFileSync(PROJETO, JSON.stringify(novo, null, 2) + "\n");
          return json(res, { ok: true });
        }
        if (url === "/api/sons") return json(res, listar(path.join(RAIZ, "public/sfx"), /\.(mp3|wav|m4a|ogg)$/i));
        if (url === "/api/videos") {
          const pasta = path.join(RAIZ, "public/brutos");
          const lista = listar(pasta, /\.(mp4|mov|webm)$/i).map((v) => {
            const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path.join(pasta, v.arquivo)]);
            return { ...v, dur: Number(String(r.stdout).trim()) || 0 };
          });
          return json(res, lista);
        }
        if (url === "/api/personagens") return json(res, listar(path.join(RAIZ, "public/personagens"), /\.(svg|png|webp|jpg)$/i));
        if (url === "/api/pedidos" && req.method === "GET") return json(res, lerPedidos());
        if (url === "/api/pedidos" && req.method === "POST") {
          const { texto, frame } = JSON.parse(await lerCorpo(req));
          if (!texto?.trim()) return json(res, { erro: "Escreve o que tu quer que o agente faça." }, 400);
          const lista = lerPedidos();
          const pedido = { id: `pd${Date.now()}`, texto: texto.trim(), frame, criado: new Date().toISOString(), status: "novo" };
          lista.push(pedido);
          fs.mkdirSync(path.dirname(PEDIDOS), { recursive: true });
          fs.writeFileSync(PEDIDOS, JSON.stringify(lista, null, 2) + "\n");
          return json(res, pedido);
        }
        if (url === "/api/show") {
          const f = path.join(RAIZ, "pedidos/show.json");
          return json(res, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {});
        }
        if (url === "/api/render" && req.method === "GET") return json(res, render);
        if (url === "/api/render" && req.method === "POST") {
          if (render.status === "rodando") return json(res, render);
          const p = JSON.parse(fs.readFileSync(PROJETO, "utf8"));
          const saida = `saida/${p.nome}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.mp4`;
          render = { status: "rodando", progresso: 0, arquivo: saida, log: "" };
          const proc = spawn("npx", ["remotion", "render", "src/index.ts", "Video", saida, `--props=${PROJETO}`], { cwd: RAIZ });
          const ler = (b: Buffer) => {
            const s = b.toString();
            render.log = (render.log + s).slice(-3000);
            const m = [...s.matchAll(/(\d+)\/(\d+)/g)].pop();
            if (m) render.progresso = Math.round((Number(m[1]) / Number(m[2])) * 100);
          };
          proc.stdout.on("data", ler);
          proc.stderr.on("data", ler);
          proc.on("close", (code) => {
            render.status = code === 0 ? "pronto" : "erro";
            if (code === 0) render.progresso = 100;
          });
          return json(res, render);
        }
        if (url === "/api/abrir-saida") {
          if (render.status === "pronto" && render.arquivo) spawn("open", ["-R", path.join(RAIZ, render.arquivo)]);
          else spawn("open", [path.join(RAIZ, "saida")]);
          return json(res, { ok: true });
        }
        json(res, { erro: "rota não existe" }, 404);
      } catch (e) {
        json(res, { erro: String(e) }, 500);
      }
    });
  },
});

export default defineConfig({
  root: path.join(RAIZ, "editor"),
  publicDir: path.join(RAIZ, "public"),
  plugins: [react(), api()],
  server: {
    port: 5190,
    strictPort: true,
    watch: { ignored: ["**/src/projeto.json", "**/pedidos/**", "**/saida/**"] },
  },
});
