import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: {
    // Old phones: Safari 15 and Chrome 87 are the first with all the game draws with.
    target: ['es2020', 'safari15', 'chrome87'],
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
          if (id.endsWith('/three/build/three.module.js')) return 'three-renderer'
        },
      },
    },
  },
})
