import type { ICompanionClient } from "../core";

export class MediaModule {
	private client: ICompanionClient;

	constructor(client: ICompanionClient) {
		this.client = client;
	}

	/** Listen for song details (recognition) */
	onDetails(cb: Function) {
		this.client.on('media.details', cb);
	}

	/** Listen for compound current/last/next lyric lines */
	onLyricCompound(cb: Function) {
		this.client.on('media.lyricCompound', cb);
	}

	/** Listen for full song lyrics */
	onLyrics(cb: Function) {
		this.client.on('media.lyrics', cb);
	}

	/** Listen for a single lyric line */
	onLyric(cb: Function) {
		this.client.on('media.lyric', cb);
	}
}
