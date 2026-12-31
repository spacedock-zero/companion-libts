import type { ICompanionClient } from "../core";

export class InputModule {
	private client: ICompanionClient;

	constructor(client: ICompanionClient) {
		this.client = client;
	}

	/** Listen for key press events */
	onKeyPress(cb: Function) {
		this.client.on('input.keyPress', cb);
	}

	/** Listen for key release events */
	onKeyRelease(cb: Function) {
		this.client.on('input.keyRelease', cb);
	}

	/** Listen for mouse press events */
	onMousePress(cb: Function) {
		this.client.on('input.mousePress', cb);
	}

	/** Listen for mouse release events */
	onMouseRelease(cb: Function) {
		this.client.on('input.mouseRelease', cb);
	}

	/** Listen for mouse move events */
	onMouseMove(cb: Function) {
		this.client.on('input.mouseMove', cb);
	}

	/** Listen for mouse scroll events */
	onMouseScroll(cb: Function) {
		this.client.on('input.mouseScroll', cb);
	}
}
