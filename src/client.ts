import type {
	CompanionAction,
	CompanionClientOptions,
	CompanionCommandPacket,
	CompanionHttpClient,
	CompanionResponsePacket,
	ICompanionClient,
} from "./core";
import { SystemModule } from "./modules/system";
import { TTSModule } from "./modules/tts";
import { STTModule } from "./modules/stt";
import { MemoryModule } from "./modules/memory";
import { InputModule } from "./modules/input";
import { MediaModule } from "./modules/media";
import { SoundboardModule } from "./modules/soundboard";
import { TwitchModule } from "./modules/twitch";
import { DesignerModule } from "./modules/designer";

interface PendingRequest {
	resolve: (data: any) => void;
	reject: (err: Error) => void;
	timer: ReturnType<typeof setTimeout>;
}

const DEFAULT_BACKOFF_MS = [1000, 2000, 5000, 15000];

function createRequestId(): string {
	if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
		return crypto.randomUUID();
	}
	return `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Companion Library Client (protocol version 1)
 */
export class CompanionClient implements ICompanionClient {
	ws: WebSocket | null = null;
	currentUrl: string | null = null;
	listeners: Map<string, Function[]> = new Map();
	modules: Map<string, any> = new Map();

	private pendingRequests: Map<string, PendingRequest> = new Map();
	private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
	private reconnectAttempt = 0;
	private manualDisconnect = false;
	private httpBaseUrl = 'http://localhost:19136';
	private readonly defaultTimeoutMs: number;
	private readonly autoReconnect: boolean;
	private readonly backoffMs: number[];

	public readonly System: SystemModule;
	public readonly TTS: TTSModule;
	public readonly STT: STTModule;
	public readonly Memory: MemoryModule;
	public readonly Input: InputModule;
	public readonly Media: MediaModule;
	public readonly Soundboard: SoundboardModule;
	public readonly Twitch: TwitchModule;
	public readonly Designer: DesignerModule;

	public readonly http: CompanionHttpClient;

	public readonly Core = {
		connect: this.connect.bind(this),
		disconnect: this.disconnect.bind(this),
		on: this.on.bind(this),
		off: this.off.bind(this),
		send: this.send.bind(this),
		request: this.request.bind(this),
		reactive: this.reactive.bind(this),
		renderList: this.renderList.bind(this),
	};

	constructor(options: CompanionClientOptions = {}) {
		this.defaultTimeoutMs = options.requestTimeoutMs ?? 5000;
		this.autoReconnect = options.reconnect ?? true;
		this.backoffMs = options.reconnectBackoffMs?.length ? options.reconnectBackoffMs : DEFAULT_BACKOFF_MS;
		if (options.httpUrl) {
			this.httpBaseUrl = options.httpUrl.replace(/\/+$/, '');
		}

		this.http = {
			setBaseUrl: (url: string) => {
				this.httpBaseUrl = url.replace(/\/+$/, '');
			},
			health: async <T = unknown>() => {
				const res = await fetch(`${this.httpBaseUrl}/api/v1/health`);
				if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
				return (await res.json()) as T;
			},
			info: async <T = unknown>() => {
				const res = await fetch(`${this.httpBaseUrl}/api/v1/info`);
				if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
				return (await res.json()) as T;
			},
			command: async <T = unknown>(action: CompanionAction, payload?: unknown, timeoutMs?: number) => {
				const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
				const timeout = timeoutMs ?? this.defaultTimeoutMs;
				const timer = controller ? setTimeout(() => controller.abort(), timeout) : null;
				try {
					const res = await fetch(`${this.httpBaseUrl}/api/v1/command`, {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ action, payload }),
						signal: controller?.signal,
					});
					const json = (await res.json()) as CompanionResponsePacket<T>;
					if (!json.ok) {
						throw new Error(`[${json.error.code}] ${json.error.message}`);
					}
					return json.data as T;
				} finally {
					if (timer) clearTimeout(timer);
				}
			},
		};

		this.System = new SystemModule(this);
		this.TTS = new TTSModule(this);
		this.STT = new STTModule(this);
		this.Memory = new MemoryModule(this);
		this.Input = new InputModule(this);
		this.Media = new MediaModule(this);
		this.Soundboard = new SoundboardModule(this);
		this.Twitch = new TwitchModule(this);
		this.Designer = new DesignerModule(this);

		this.modules.set('System', this.System);
		this.modules.set('TTS', this.TTS);
		this.modules.set('STT', this.STT);
		this.modules.set('Memory', this.Memory);
		this.modules.set('Input', this.Input);
		this.modules.set('Media', this.Media);
		this.modules.set('Soundboard', this.Soundboard);
		this.modules.set('Twitch', this.Twitch);
		this.modules.set('Designer', this.Designer);

		return new Proxy(this, {
			get: (target, prop: string | symbol) => {
				if (prop in target) return (target as any)[prop];
				if (typeof prop === 'string' && target.modules.has(prop)) return target.modules.get(prop);
				return undefined;
			},
		});
	}

	connect(url: string) {
		this.manualDisconnect = false;
		if (this.reconnectTimer) {
			clearTimeout(this.reconnectTimer);
			this.reconnectTimer = null;
		}
		if (
			this.ws &&
			(this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) &&
			this.currentUrl === url
		) {
			return;
		}
		if (this.ws) {
			const old = this.ws;
			this.ws = null;
			old.close();
		}

		this.currentUrl = url;
		console.log(`[Companion] Connecting to ${url}...`);

		const socket = new WebSocket(url);
		this.ws = socket;

		socket.onopen = () => {
			if (this.ws !== socket) return;
			this.reconnectAttempt = 0;
			this._trigger('connected', { url });
		};

		socket.onmessage = (event) => {
			if (this.ws !== socket) return;
			try {
				const packet = JSON.parse(event.data);
				if (!packet || typeof packet !== 'object') return;

				if (packet.kind === 'response' && typeof packet.id === 'string') {
					const pending = this.pendingRequests.get(packet.id);
					if (pending) {
						clearTimeout(pending.timer);
						this.pendingRequests.delete(packet.id);
						if (packet.ok) {
							pending.resolve(packet.data);
						} else {
							const msg = packet.error?.message || 'Companion command failed';
							const code = packet.error?.code || 'ERR_UNKNOWN';
							pending.reject(new Error(`[${code}] ${msg}`));
						}
					}
					return;
				}

				if (packet.kind === 'event' && typeof packet.event === 'string') {
					this._trigger(packet.event, packet.payload);
					this._trigger('data', packet);
					return;
				}

				this._trigger('data', packet);
			} catch (e) {
				console.warn('[Companion] Failed to parse WS message', e);
			}
		};

		socket.onclose = () => {
			if (this.ws !== socket) return;
			this.ws = null;
			this._rejectAllPending(new Error('WebSocket disconnected'));
			this._trigger('disconnected', {});

			if (this.autoReconnect && !this.manualDisconnect && this.currentUrl === url) {
				const delay = this.backoffMs[Math.min(this.reconnectAttempt, this.backoffMs.length - 1)] ?? 15000;
				this.reconnectAttempt++;
				this.reconnectTimer = setTimeout(() => {
					this.reconnectTimer = null;
					if (!this.manualDisconnect && this.currentUrl === url) {
						this.connect(url);
					}
				}, delay);
			}
		};

		socket.onerror = (event) => {
			console.error('[Companion] WebSocket Error', event);
		};
	}

	disconnect() {
		this.manualDisconnect = true;
		if (this.reconnectTimer) {
			clearTimeout(this.reconnectTimer);
			this.reconnectTimer = null;
		}
		this._rejectAllPending(new Error('Client disconnected'));
		if (this.ws) {
			const old = this.ws;
			this.ws = null;
			old.close();
		}
	}

	on(event: string, callback: Function) {
		if (!this.listeners.has(event)) {
			this.listeners.set(event, []);
		}
		this.listeners.get(event)!.push(callback);
	}

	off(event: string, callback: Function) {
		const callbacks = this.listeners.get(event);
		if (!callbacks) return;
		const index = callbacks.indexOf(callback);
		if (index !== -1) {
			callbacks.splice(index, 1);
		}
	}

	private _trigger(event: string, data: any) {
		const callbacks = this.listeners.get(event);
		if (!callbacks) return;
		for (const cb of callbacks) {
			try {
				cb(data);
			} catch (e) {
				console.error(`[Companion] Error in listener for ${event}:`, e);
			}
		}
	}

	private _rejectAllPending(err: Error) {
		for (const [id, pending] of this.pendingRequests.entries()) {
			clearTimeout(pending.timer);
			pending.reject(err);
			this.pendingRequests.delete(id);
		}
	}

	send(action: CompanionAction, payload?: unknown) {
		if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
			console.warn('[Companion] WebSocket not connected, cannot send command:', action);
			return;
		}
		const packet: CompanionCommandPacket = {
			version: 1,
			kind: 'command',
			action,
			...(payload !== undefined ? { payload } : {}),
		};
		this.ws.send(JSON.stringify(packet));
	}

	request<T = unknown>(action: CompanionAction, payload?: unknown, timeoutMs?: number): Promise<T> {
		if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
			return Promise.reject(new Error('WebSocket is not connected'));
		}
		const id = createRequestId();
		const timeout = timeoutMs ?? this.defaultTimeoutMs;
		return new Promise<T>((resolve, reject) => {
			const timer = setTimeout(() => {
				this.pendingRequests.delete(id);
				reject(new Error(`Request timed out for action '${action}' after ${timeout}ms`));
			}, timeout);
			this.pendingRequests.set(id, { resolve, reject, timer });

			const packet: CompanionCommandPacket = {
				version: 1,
				kind: 'command',
				id,
				action,
				...(payload !== undefined ? { payload } : {}),
			};
			this.ws!.send(JSON.stringify(packet));
		});
	}

	reactive(data: any): any {
		const listeners = new Set<Function>();
		const notify = () => {
			listeners.forEach((cb) => {
				try { cb(); } catch (e) { console.error(e); }
			});
		};

		const handler: ProxyHandler<any> = {
			set(target, prop, value) {
				const result = Reflect.set(target, prop, value);
				notify();
				return result;
			},
			deleteProperty(target, prop) {
				const result = Reflect.deleteProperty(target, prop);
				notify();
				return result;
			},
		};

		const proxy = new Proxy(data, handler);

		Object.defineProperty(proxy, '_subscribe', {
			value: (callback: Function) => {
				listeners.add(callback);
				return () => listeners.delete(callback);
			},
			enumerable: false,
			writable: false,
			configurable: false,
		});

		return proxy;
	}

	renderList(elementId: string, list: any) {
		if (!list || typeof list !== 'object') return;
		if (typeof document === 'undefined') return;

		let anchor = document.getElementById(`repeat:${elementId}:anchor`) as Comment | HTMLElement | null;
		let templateHtml = "";

		const templateEl = document.getElementById(elementId);
		if (templateEl) {
			const parent = templateEl.parentNode!;
			anchor = document.createComment(`repeat:${elementId}:anchor`) as unknown as HTMLElement;
			parent.replaceChild(anchor, templateEl);
			templateHtml = templateEl.outerHTML;
			(anchor as any)._templateHtml = templateHtml;
		} else if (anchor) {
			templateHtml = (anchor as any)._templateHtml;
		} else {
			const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_COMMENT, null);
			while (walker.nextNode()) {
				if (walker.currentNode.nodeValue === `repeat:${elementId}:anchor`) {
					anchor = walker.currentNode as unknown as HTMLElement;
					templateHtml = (anchor as any)._templateHtml;
					break;
				}
			}
			if (!anchor) {
				console.warn(`[Companion] renderList: Template '${elementId}' not found and no anchor exists.`);
				return;
			}
		}

		const parent = anchor.parentNode!;

		const render = () => {
			const items = Array.isArray(list) ? list : Object.values(list);
			const getNestedValue = (obj: any, path: string) =>
				path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);

			items.forEach((item: any, index: number) => {
				const instanceId = `${elementId}-${index}`;
				const existingEl = document.getElementById(instanceId);

				const itemHtml = templateHtml.replace(/\{\{([\w.]+)\}\}/g, (_match, path: string) => {
					const val = path === 'self' ? item : getNestedValue(item, path);
					return val !== undefined ? String(val) : '';
				});

				const tempDiv = document.createElement('div');
				tempDiv.innerHTML = itemHtml;
				const newNode = tempDiv.firstElementChild as HTMLElement;

				if (newNode) {
					newNode.id = instanceId;
					if (existingEl) {
						existingEl.replaceWith(newNode);
					} else if (index === 0) {
						parent.insertBefore(newNode, anchor!.nextSibling);
					} else {
						const prevEl = document.getElementById(`${elementId}-${index - 1}`);
						if (prevEl) {
							parent.insertBefore(newNode, prevEl.nextSibling);
						} else {
							parent.insertBefore(newNode, anchor!.nextSibling);
						}
					}
				}
			});

			let i = items.length;
			while (true) {
				const deadEl = document.getElementById(`${elementId}-${i}`);
				if (deadEl) {
					deadEl.remove();
					i++;
				} else {
					break;
				}
			}
		};

		render();

		if (list._subscribe) {
			let debounceTimer: number;
			list._subscribe(() => {
				cancelAnimationFrame(debounceTimer);
				debounceTimer = requestAnimationFrame(render);
			});
		}
	}
}
