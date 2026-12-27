export type ReadableStore<T> = { get(): T; subscribe(listener: () => void): () => void };

export type Store<T> = ReadableStore<T> & { set(next: T): void };
