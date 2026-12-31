import type { ICompanionClient } from "../core";

export class SoundboardModule {
	private client: ICompanionClient;

	constructor(client: ICompanionClient) {
		this.client = client;
	}

	/** Play a sound file by name */
	play(name: string) {
		this.client.send('soundboard.play', { name });
	}

	/** Stop all playing sounds */
	stop() {
		this.client.send('soundboard.stop');
	}

	/** Set the soundboard volume (0.0 to 1.0) */
	setVolume(volume: number) {
		this.client.send('soundboard.setVolume', { volume: Number(volume) });
	}

	/** List configured soundboard sound names */
	list(): Promise<{ sounds: string[] }> {
		return this.client.request<{ sounds: string[] }>('soundboard.list');
	}
}
