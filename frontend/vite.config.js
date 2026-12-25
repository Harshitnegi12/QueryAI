import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const address = {
  port: 5173,
  strictPort: true,
  // The browser talks to one address, so the login cookie just works.
  proxy: { '/api': process.env.API_URL ?? 'http://127.0.0.1:8000' },
}

// `npm start` serves the finished, fast site. `npm run dev` is for changing the code.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: address,
  preview: address,
})
