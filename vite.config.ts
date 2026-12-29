import {relay} from './src/online/relay'
import { defineConfig } from 'vite'
import {readdirSync} from 'node:fs'

// Only packaged recordings can be referenced by a remote driver.
const speech=['dialogue','radio/dj/rap','radio/dj/turbo','radio/dj/narodna','winter'].flatMap(dir=>
  readdirSync('public/audio/'+dir).filter(f=>f.endsWith('.mp3')&&(dir!=='winter'||f.startsWith('jingle-')))
    .map(f=>'./audio/'+dir+'/'+f)).sort()
export default defineConfig({
  define:{__taxiSpeech:JSON.stringify(speech)},
  plugins:[{name:'drive',configureServer(vite){if(vite.httpServer)relay(vite.httpServer)}}],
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
