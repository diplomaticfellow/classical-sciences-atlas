// The shared build configuration wires TanStack Start, React, Tailwind, path aliases,
// and the Nitro server target. Keep app-specific server entry configuration here.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
});
