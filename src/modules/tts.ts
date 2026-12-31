import type { ICompanionClient } from "../core";

export interface TTSOptions {
	key?: string;
	voice?: string;
}

export interface TTSVoice {
	name: string;
	shortName: string;
	friendlyName: string;
	locale: string;
	gender: string;
}

export class TTSModule {
	private client: ICompanionClient;

	constructor(client: ICompanionClient) {
		this.client = client;
	}

	/** Queue text to be spoken via TTS */
	speak(text: string, options: TTSOptions = {}) {
		this.client.send('tts.speak', {
			text,
			...(options.voice ? { voice: options.voice } : {}),
			...(options.key ? { key: options.key } : {}),
		});
	}

	/** Skip the currently playing TTS message */
	skip() {
		this.client.send('tts.skip');
	}

	/** Pause the TTS queue */
	pause() {
		this.client.send('tts.pause');
	}

	/** Resume the TTS queue */
	resume() {
		this.client.send('tts.resume');
	}

	/** Set TTS playback rate */
	setRate(rate: number) {
		this.client.send('tts.setRate', { rate: Number(rate) });
	}

	/** Set TTS volume (0.1 to 1.0) */
	setVolume(volume: number) {
		this.client.send('tts.setVolume', { volume: Number(volume) });
	}

	/** List available TTS voices */
	listVoices(): Promise<{ voices: TTSVoice[] }> {
		return this.client.request<{ voices: TTSVoice[] }>('tts.listVoices');
	}

	/** Listen for TTS engine status changes */
	onStatus(cb: Function) {
		this.client.on('tts.status', cb);
	}
}
