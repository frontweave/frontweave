import './tailwind.css';
import type { RemoteProps } from 'frontweave';
import { defineReactApp } from 'frontweave/react';
import TeamApp from './TeamApp';

export default defineReactApp<RemoteProps<'team', 'App'>>(TeamApp);
