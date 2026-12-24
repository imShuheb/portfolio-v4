import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://imshuheb.in",
  // Styles travel inside the page, so the first paint does not wait for another request.
  build: { inlineStylesheets: "always" },
  // The dev toolbar's audit re-fetches every image and re-runs on page changes,
  // which made the dev tab sluggish. It is dev-only and not needed here.
  devToolbar: { enabled: false },
});
