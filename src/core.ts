import type {
	TwitchModerationPayload,
	TwitchChannelPayload,
	TwitchInteractionPayload,
} from "./modules/twitch";

export type CompanionAction =
	| 'system.ping'
	| 'system.info'
	| 'tts.speak'
	| 'tts.skip'
	| 'tts.pause'
	| 'tts.resume'
	| 'tts.setRate'
	| 'tts.setVolume'
	| 'tts.listVoices'
	| 'stt.start'
	| 'stt.stop'
	| 'stt.clear'
	| 'stt.status'
	| 'memory.get'
	| 'memory.set'
	| 'memory.delete'
	| 'memory.list'
	| 'soundboard.play'
	| 'soundboard.stop'
	| 'soundboard.setVolume'
	| 'soundboard.list'
	| 'twitch.moderation'
	| 'twitch.channel'
	| 'twitch.interaction'
	| 'twitch.sendChat'
	| 'designer.list'
	| (string & {});

export interface CompanionCommandPacket<T = unknown> {
	version: 1;
	kind: 'command';
	id?: string;
	action: CompanionAction;
	payload?: T;
}

export interface CompanionError {
	code: string;
	message: string;
	details?: unknown;
}

export type CompanionResponsePacket<T = unknown> =
	| {
		version: 1;
		kind: 'response';
		id: string;
		ok: true;
		data?: T;
	}
	| {
		version: 1;
		kind: 'response';
		id: string;
		ok: false;
		error: CompanionError;
	};

export interface CompanionEventPacket<T = unknown> {
	version: 1;
	kind: 'event';
	event: string;
	timestamp: number;
	payload: T;
}

export type CompanionPacket =
	| CompanionCommandPacket
	| CompanionResponsePacket
	| CompanionEventPacket
	| CompanionCommandPacket<TwitchModerationPayload>
	| CompanionCommandPacket<TwitchChannelPayload>
	| CompanionCommandPacket<TwitchInteractionPayload>;

export interface CompanionHttpOptions {
	baseUrl?: string;
	timeoutMs?: number;
}

export interface CompanionClientOptions {
	httpUrl?: string;
	requestTimeoutMs?: number;
	reconnect?: boolean;
	reconnectBackoffMs?: number[];
}

export interface CompanionHttpClient {
	setBaseUrl(url: string): void;
	health<T = unknown>(): Promise<T>;
	info<T = unknown>(): Promise<T>;
	command<T = unknown>(action: CompanionAction, payload?: unknown, timeoutMs?: number): Promise<T>;
}

export interface ICompanionClient {
	ws: WebSocket | null;
	modules: Map<string, any>;
	listeners: Map<string, Function[]>;
	http: CompanionHttpClient;
	connect(url: string): void;
	disconnect(): void;
	send(action: CompanionAction, payload?: unknown): void;
	request<T = unknown>(action: CompanionAction, payload?: unknown, timeoutMs?: number): Promise<T>;
	on(event: string, callback: Function): void;
	off(event: string, callback: Function): void;
}
