import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "dsmocks",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-21",
    observability: {
      enabled: true,
      logs: { enabled: true },
      traces: { enabled: true },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      DB: bindings.d1({ name: "dsmocks-db" }),
      MEDIA_BUCKET: bindings.r2({ name: "dsmocks-media" }),
      VINEXT_KV_CACHE: bindings.kv({ id: "aeac6bef5d7e40e2a260c2fbf3f347d7" }),
    },
  }),
});
