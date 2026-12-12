import express, { type Express } from "express";
import fs from "fs";
import { type Server } from "http";
import { nanoid } from "nanoid";
import path from "path";
import { createServer as createViteServer } from "vite";
import viteConfig from "../../vite.config";

/** Fill the __SITE_URL__ placeholder used by share-preview meta tags. */
export function renderIndex(html: string, req: express.Request) {
  const configured = process.env.SITE_URL?.replace(/\/+$/, "");
  const host = req.get("host") ?? "";
  const safeHost = /^[A-Za-z0-9.-]+(:\d+)?$/.test(host) ? host : "localhost";
  const base = configured || `${req.protocol}://${safeHost}`;
  return html.replaceAll("__SITE_URL__", base);
}

export async function setupVite(app: Express, server: Server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true as const,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    server: serverOptions,
    appType: "custom",
  });

  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "../..",
        "client",
        "index.html"
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = renderIndex(await vite.transformIndexHtml(url, template), req);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

export function serveStatic(app: Express) {
  const distPath =
    process.env.NODE_ENV === "development"
      ? path.resolve(import.meta.dirname, "../..", "dist", "public")
      : path.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }

  app.use(
    express.static(distPath, {
      index: false,
      setHeaders(res, filePath) {
        // Vite fingerprints files in /assets, so they never change under one URL.
        if (path.basename(filePath) === "sw.js" || path.basename(filePath) === "manifest.webmanifest") {
          res.setHeader("Cache-Control", "no-cache");
        } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        } else {
          res.setHeader("Cache-Control", "public, max-age=3600");
        }
      },
    })
  );

  // fall through to index.html if the file doesn't exist
  const indexHtml = fs.existsSync(path.resolve(distPath, "index.html"))
    ? fs.readFileSync(path.resolve(distPath, "index.html"), "utf-8")
    : "";
  app.use("*", (req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.status(200).type("html").send(renderIndex(indexHtml, req));
  });
}
