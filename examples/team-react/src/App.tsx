import './tailwind.css';
import type { RemoteProps } from 'mfe-flow';
import { defineReactApp } from 'mfe-flow/react';
import TeamApp from './TeamApp';

export default defineReactApp<RemoteProps<'team', 'App'>>(TeamApp);
