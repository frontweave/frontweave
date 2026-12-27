import type { RemoteName } from 'frontweave';
import { RemoteWidget } from 'frontweave/react';
import type { RemoteWidgetProps } from 'frontweave/react';
import type { Navigator } from 'frontweave/router';
import type { Remotes } from 'frontweave/runtime';
import type { TestPlatform } from './register.js';

declare const navigator: Navigator;
declare const remotes: Remotes;
declare const platform: TestPlatform;
declare const entries: readonly { name: RemoteName }[];

const shared = { remotes, navigator };
const base = { ...shared, platform };

export const emptyPropsOmitted = <RemoteWidget {...base} remote='orders' module='App' />;

export const initialPathGiven = <RemoteWidget {...base} remote='orders' module='App' initialPath='/1' />;

export const requiredPropsGiven = <RemoteWidget {...base} remote='team' module='Card' props={{ memberId: 1 }} />;

export const unionRemoteNames = entries.map((entry) => <RemoteWidget key={entry.name} {...base} remote={entry.name} module='App' />);

export const namedProps: RemoteWidgetProps<'orders', 'App'> = { ...base, remote: 'orders', module: 'App' };

// @ts-expect-error
export const missingPlatform = <RemoteWidget {...shared} remote='orders' module='App' />;

// @ts-expect-error
export const unknownRemote = <RemoteWidget {...base} remote='billing' module='App' />;

// @ts-expect-error
export const unknownModule = <RemoteWidget {...base} remote='orders' module='Card' />;

// @ts-expect-error
export const wrongPropType = <RemoteWidget {...base} remote='team' module='Card' props={{ memberId: '1' }} />;

// @ts-expect-error
export const missingProps = <RemoteWidget {...base} remote='team' module='Card' />;

// @ts-expect-error
export const basePathRejected = <RemoteWidget {...base} remote='orders' module='App' basePath='/' />;
