import type { ICompanionClient } from "../core";

export interface SystemInfo {
	version: string;
	protocol: number;
	wsPort: number;
	httpPort: number;
	modules: string[];
}

export interface SystemPingResponse {
	pong: boolean;
	timestamp: number;
}

export class SystemModule {
	private client: ICompanionClient;

	constructor(client: ICompanionClient) {
		this.client = client;
	}

	/** Ping the Companion host over WebSocket RPC */
	ping(): Promise<SystemPingResponse> {
		return this.client.request<SystemPingResponse>('system.ping');
	}

	/** Retrieve Companion version, protocol version, ports, and enabled modules */
	info(): Promise<SystemInfo> {
		return this.client.request<SystemInfo>('system.info');
	}
}
