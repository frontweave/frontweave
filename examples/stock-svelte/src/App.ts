import { defineSvelteApp } from 'mfe-flow/svelte';
import StockApp from './StockApp.svelte';

export default defineSvelteApp<{ userName: string }>(StockApp);
