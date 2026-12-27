import { defineConfig } from 'vite';
import frontweave from '../frontweave/package.json' with { type: 'json' };

export default defineConfig({
	define: { FRONTWEAVE_VERSION: JSON.stringify(frontweave.version) },
	build: { ssr: 'src/index.ts', target: 'node20', minify: false },
	ssr: { noExternal: true },
});
