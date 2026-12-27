import type { RemoteName } from 'frontweave';
import { RemoteAppView } from 'frontweave/react';
import type { Navigator } from 'frontweave/router';
import type { Remotes } from 'frontweave/runtime';
import type { TestPlatform } from './register.js';

declare const navigator: Navigator;
declare const remotes: Remotes;
declare const platform: TestPlatform;
declare const entries: readonly { name: RemoteName }[];

const shared = { remotes, navigator, basePath: '/' };
const base = { ...shared, platform };

export const emptyPropsOmitted = <RemoteAppView {...base} remote='orders' module='App' />;

export const optionalPropsOmitted = <RemoteAppView {...base} remote='team' module='App' />;

export const optionalPropsGiven = <RemoteAppView {...base} remote='team' module='App' props={{ title: 'Membres' }} />;

export const requiredPropsGiven = <RemoteAppView {...base} remote='team' module='Card' props={{ memberId: 1 }} />;

export const unionRemoteNames = entries.map((entry) => <RemoteAppView key={entry.name} {...base} remote={entry.name} module='App' />);

// @ts-expect-error
export const missingPlatform = <RemoteAppView {...shared} remote='orders' module='App' />;

// @ts-expect-error
export const unknownRemote = <RemoteAppView {...base} remote='billing' module='App' />;

// @ts-expect-error
export const unknownModule = <RemoteAppView {...base} remote='orders' module='Card' />;

// @ts-expect-error
export const wrongPropType = <RemoteAppView {...base} remote='team' module='Card' props={{ memberId: '1' }} />;

// @ts-expect-error
export const missingProps = <RemoteAppView {...base} remote='team' module='Card' />;

// @ts-expect-error
export const missingRequiredProp = <RemoteAppView {...base} remote='team' module='Card' props={{ compact: true }} />;
