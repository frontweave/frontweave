import type { Breadcrumb } from '@demo/platform';
import { useStore } from 'frontweave/react';
import type { ReadableStore } from 'frontweave/store';
import { Link, useLocation } from 'react-router';
import type { BreadcrumbTrail } from './createShell';
import { firstSegment } from './firstSegment';

type BreadcrumbsProps = { trails: ReadableStore<BreadcrumbTrail> };

const visibleItems = (trail: BreadcrumbTrail, pathname: string): readonly Breadcrumb[] =>
	trail.segment === firstSegment(pathname) ? trail.items : [];

const Breadcrumbs = ({ trails }: BreadcrumbsProps) => {
	const { pathname } = useLocation();
	const trail = useStore(trails);
	const items = visibleItems(trail, pathname);

	return (
		<nav aria-label="Fil d'Ariane">
			<ol className="my-3 flex flex-wrap items-center gap-3">
				{items.map(({ label, href }, index) => (
					<li key={index}>{href === undefined ? label : <Link to={href}>{label}</Link>}</li>
				))}
			</ol>
		</nav>
	);
};

export default Breadcrumbs;
