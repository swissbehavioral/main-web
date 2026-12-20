import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss(), reactRouter()],
  // Isolate the running site from the middleware-mode Vite used by SSR tests.
  cacheDir: "node_modules/.vite-site",
  // Both the router and the calendar popover must use the same React instance.
  // Preparing these together avoids a second optimization pass on the first
  // visit to a form, which otherwise invalidates a running preview.
  resolve: { dedupe: ["react", "react-dom"] },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react-router",
      "react-router/dom",
      "@radix-ui/react-popover",
      "@radix-ui/react-slot",
      "react-day-picker",
      "react-day-picker/locale",
      "lucide-react",
      "@phosphor-icons/react/ssr",
      "class-variance-authority",
      "clsx",
      "tailwind-merge",
      "appwrite",
    ],
  },
});
