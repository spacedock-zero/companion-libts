import type { ICompanionClient } from "../core";

export interface DesignerComponentSummary {
	id: string;
	name: string;
	url: string;
}

export class DesignerModule {
	private client: ICompanionClient;

	constructor(client: ICompanionClient) {
		this.client = client;
	}

	/** List available Designer components and their local URLs */
	list(): Promise<{ components: DesignerComponentSummary[] }> {
		return this.client.request<{ components: DesignerComponentSummary[] }>('designer.list');
	}
}
