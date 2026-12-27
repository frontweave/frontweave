import type { ReactNode } from 'react';
import type { SerializedError } from '@reduxjs/toolkit';
import { isNotFound } from '@demo/platform';
import { Button } from '@/components/ui/button';
import NotFound from './NotFound';
import type { TeamQueryError } from './teamBaseQuery';

type Resource<T> = {
	currentData?: T | undefined;
	error?: TeamQueryError | SerializedError | undefined;
	isFetching: boolean;
	refetch: () => unknown;
};

type ResourceBoundaryProps<T> = { resource: Resource<T>; children: (data: T) => ReactNode };

const ResourceBoundary = <T,>({ resource, children }: ResourceBoundaryProps<T>) => {
	const { currentData, error, isFetching, refetch } = resource;

	if (currentData !== undefined) {
		return children(currentData);
	}
	if (isFetching || error === undefined) {
		return <p role="status">Chargement</p>;
	}
	if (isNotFound(error)) {
		return <NotFound />;
	}
	return (
		<>
			<p role="alert">Erreur de chargement</p>
			<Button type="button" onClick={() => void refetch()}>
				Réessayer
			</Button>
		</>
	);
};

export default ResourceBoundary;
