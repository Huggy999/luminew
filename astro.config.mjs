import { defineConfig } from 'astro/config';

// Плоские .html и относительные пути: сборка открывается с любого хостинга и из любой подпапки.
export default defineConfig({
  build: { format: 'file' },
  devToolbar: { enabled: false },
});
