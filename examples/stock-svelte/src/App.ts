import type { RemoteProps } from 'frontweave';
import type { RemoteApp } from 'frontweave/app';
import { defineSvelteApp } from 'frontweave/svelte';
import StockApp from './StockApp.svelte';

type StockAppProps = RemoteProps<'stock', 'App'>;

const App: RemoteApp<StockAppProps> = defineSvelteApp<StockAppProps>(StockApp);

export default App;
