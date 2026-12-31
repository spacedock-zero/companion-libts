import type { ICompanionClient } from "../core";

export class STTModule {
	private client: ICompanionClient;

	constructor(client: ICompanionClient) {
		this.client = client;
	}

	/** Start the STT engine */
	start() {
		this.client.send('stt.start');
	}

	/** Stop the STT engine */
	stop() {
		this.client.send('stt.stop');
	}

	/** Clear recognized STT history */
	clear() {
		this.client.send('stt.clear');
	}

	/** Query current STT engine status */
	status(): Promise<{ status: string }> {
		return this.client.request<{ status: string }>('stt.status');
	}

	/** Listen for finalized STT transcriptions */
	onResult(cb: Function) {
		this.client.on('stt.result', cb);
	}

	/** Listen for partial/interim STT transcriptions */
	onPartial(cb: Function) {
		this.client.on('stt.partial', cb);
	}

	/** Listen for STT engine status updates */
	onStatus(cb: Function) {
		this.client.on('stt.status', cb);
	}

	/** Listen for STT keyword triggers */
	onTrigger(cb: Function) {
		this.client.on('stt.trigger', cb);
	}
}
