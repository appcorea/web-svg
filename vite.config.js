import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // GitHub Pages는 https://<계정>.github.io/web-svg/ 하위 경로로 서비스된다
  base: process.env.GITHUB_ACTIONS ? '/web-svg/' : '/',
  // Dropbox 동기화가 node_modules/.vite 갱신(rename)을 잠가 EBUSY가 나므로
  // 의존성 캐시를 Dropbox 밖 임시 폴더에 둔다
  cacheDir: join(tmpdir(), 'vite-cache', 'web-svg'),
})
