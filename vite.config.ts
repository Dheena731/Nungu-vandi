import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rolldownOptions: { input: { home: 'index.html', game: 'play/index.html', design: 'design/index.html', cinematic: 'cinematic/index.html' } },
  },
});
