import type { PlatformProps } from '@demo/platform';
import type { RemoteApp } from 'mfe-flow/app';
import { defineSvelteApp } from 'mfe-flow/svelte';
import StockApp from './StockApp.svelte';

const App: RemoteApp<PlatformProps> = defineSvelteApp<PlatformProps>(StockApp);

export default App;
