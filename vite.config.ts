import { defineConfig } from 'vite'
export default defineConfig({
  server: { watch: { ignored: ['**/.cache/**','**/.venv/**','**/public/map/b/**','**/public/map/s/**','**/artifacts/**'] } },
  build: {
    target: 'es2022',
    license: { fileName: 'licenses.txt' },
    chunkSizeWarningLimit: 2550,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Keep the bundled physics WASM and the renderer cacheable across game updates.
          if (id.includes('/node_modules/@dimforge/rapier3d-compat/')) return 'rapier'
          if (id.includes('/node_modules/three/')) return 'three'
        }
      }
    }
  },
  worker: { format: 'es' }
})
