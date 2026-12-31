import type { ICompanionClient } from "../core";

export type MemoryScope = 'SHORT' | 'LONG';

export interface MemoryEntry {
	key: string;
	value: unknown;
	scope: MemoryScope;
}

export class MemoryModule {
	private client: ICompanionClient;

	constructor(client: ICompanionClient) {
		this.client = client;
	}

	/** Retrieve a memory variable via RPC */
	get<T = unknown>(key: string, scope: MemoryScope = 'SHORT'): Promise<{ key: string; value: T; scope: MemoryScope }> {
		return this.client.request<{ key: string; value: T; scope: MemoryScope }>('memory.get', { key, scope });
	}

	/** Fire-and-forget query for a memory variable (triggers memory.updated) */
	query(key: string, scope: MemoryScope = 'SHORT') {
		this.client.send('memory.get', { key, scope });
	}

	/** Set a memory variable */
	set(key: string, value: unknown, scope: MemoryScope = 'SHORT') {
		this.client.send('memory.set', { key, value, scope });
	}

	/** Delete a memory variable */
	delete(key: string, scope: MemoryScope = 'SHORT') {
		this.client.send('memory.delete', { key, scope });
	}

	/** List all memory variables in a scope */
	list(scope: MemoryScope = 'SHORT'): Promise<{ scope: MemoryScope; entries: Record<string, unknown> }> {
		return this.client.request<{ scope: MemoryScope; entries: Record<string, unknown> }>('memory.list', { scope });
	}

	/** Listen for memory updates */
	onUpdate(cb: Function) {
		this.client.on('memory.updated', cb);
	}

	/** Listen for memory deletions */
	onDelete(cb: Function) {
		this.client.on('memory.deleted', cb);
	}
}
