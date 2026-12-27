import { defineReactApp } from 'mfe-flow/react';
import TeamApp from './TeamApp';

export default defineReactApp<{ userName: string }>(TeamApp);
