import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // In dev, forward the contact form to the local mail server (run `npm start` in server/)
  server: { proxy: { "/api": "http://127.0.0.1:3001" } },
});
