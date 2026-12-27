import type { RemoteProps } from 'mfe-flow';
import type { RemoteApp } from 'mfe-flow/app';
import { defineSvelteApp } from 'mfe-flow/svelte';
import StockApp from './StockApp.svelte';

type StockAppProps = RemoteProps<'stock', 'App'>;

const App: RemoteApp<StockAppProps> = defineSvelteApp<StockAppProps>(StockApp);

export default App;
