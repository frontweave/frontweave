import { Component, type ReactNode } from 'react';

type RemoteErrorBoundaryProps = {
	fallback: (error: unknown) => ReactNode;
	children: ReactNode;
};

type RemoteErrorBoundaryState = { failed: boolean; error: unknown };

export class RemoteErrorBoundary extends Component<RemoteErrorBoundaryProps, RemoteErrorBoundaryState> {
	override state: RemoteErrorBoundaryState = { failed: false, error: undefined };

	static getDerivedStateFromError(error: unknown): RemoteErrorBoundaryState {
		return { failed: true, error };
	}

	override render(): ReactNode {
		return this.state.failed ? this.props.fallback(this.state.error) : this.props.children;
	}
}
