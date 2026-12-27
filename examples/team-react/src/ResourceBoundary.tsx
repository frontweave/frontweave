import type { ReactNode } from 'react';
import NotFound from './NotFound';
import type { Resource } from './useResource';

type ResourceBoundaryProps<T> = { resource: Resource<T>; children: (data: T) => ReactNode };

const ResourceBoundary = <T,>({ resource, children }: ResourceBoundaryProps<T>) => {
	switch (resource.status) {
		case 'loading':
			return <p role="status">Chargement</p>;
		case 'notFound':
			return <NotFound />;
		case 'failed':
			return (
				<>
					<p role="alert">Erreur de chargement</p>
					<button type="button" className="ui-button" onClick={resource.retry}>
						Réessayer
					</button>
				</>
			);
		case 'ready':
			return children(resource.data);
	}
};

export default ResourceBoundary;
