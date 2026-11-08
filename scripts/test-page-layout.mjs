import { createServer } from "vite";
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, watch: null, ws: false },
  appType: "custom",
});
try {
  const check = await server.ssrLoadModule("/scripts/page-layout-check.tsx");
  check.checkPageLayouts();
  (await server.ssrLoadModule("/scripts/care-content-check.tsx")).checkCareContent();
} finally {
  await server.close();
}
