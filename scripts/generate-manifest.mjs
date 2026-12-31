import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));

const manifest = {
	protocol: 1,
	version: pkg.version,
	modules: [
		{
			name: 'Core',
			description: 'Core WebSocket connection, RPC, event subscription, and reactive DOM utilities.',
			methods: [
				{ name: 'connect', args: ['url'], doc: 'Connect to Companion WebSocket server.' },
				{ name: 'disconnect', args: [], doc: 'Disconnect and stop auto-reconnecting.' },
				{ name: 'send', args: ['action', 'payload'], doc: 'Send a fire-and-forget command packet.' },
				{ name: 'request', args: ['action', 'payload', 'timeoutMs'], doc: 'Send an RPC command packet and await its response.' },
				{ name: 'on', args: ['event', 'callback'], doc: 'Subscribe to an API event.' },
				{ name: 'off', args: ['event', 'callback'], doc: 'Unsubscribe from an API event.' },
				{ name: 'reactive', args: ['data'], doc: 'Wrap an object or array in a reactive proxy.' },
				{ name: 'renderList', args: ['elementId', 'list'], doc: 'Bind a reactive list to a DOM template element.' },
			],
		},
		{
			name: 'System',
			description: 'Companion host health, ping, and metadata.',
			methods: [
				{ name: 'ping', args: [], doc: 'Ping the Companion host (system.ping).' },
				{ name: 'info', args: [], doc: 'Fetch version, protocol, ports, and modules (system.info).' },
			],
		},
		{
			name: 'TTS',
			description: 'Text-to-Speech synthesis and queue control.',
			methods: [
				{ name: 'speak', args: ['text', 'options'], doc: 'Queue text to speak (options: { voice?, key? }).' },
				{ name: 'skip', args: [], doc: 'Skip the currently playing TTS message.' },
				{ name: 'pause', args: [], doc: 'Pause the TTS queue.' },
				{ name: 'resume', args: [], doc: 'Resume the TTS queue.' },
				{ name: 'setRate', args: ['rate'], doc: 'Set TTS playback rate.' },
				{ name: 'setVolume', args: ['volume'], doc: 'Set TTS volume (0.1 to 1.0).' },
				{ name: 'listVoices', args: [], doc: 'List available TTS voices.' },
				{ name: 'onStatus', args: ['callback'], doc: 'Listen for tts.status events.' },
			],
		},
		{
			name: 'STT',
			description: 'Speech-to-Text engine control and events.',
			methods: [
				{ name: 'start', args: [], doc: 'Start the STT engine.' },
				{ name: 'stop', args: [], doc: 'Stop the STT engine.' },
				{ name: 'clear', args: [], doc: 'Clear recognized STT results.' },
				{ name: 'status', args: [], doc: 'Query current STT status.' },
				{ name: 'onResult', args: ['callback'], doc: 'Listen for stt.result events.' },
				{ name: 'onPartial', args: ['callback'], doc: 'Listen for stt.partial events.' },
				{ name: 'onStatus', args: ['callback'], doc: 'Listen for stt.status events.' },
				{ name: 'onTrigger', args: ['callback'], doc: 'Listen for stt.trigger events.' },
			],
		},
		{
			name: 'Memory',
			description: 'SHORT (in-memory) and LONG (SQLite) variable storage.',
			methods: [
				{ name: 'get', args: ['key', 'scope'], doc: 'Retrieve a memory variable via RPC.' },
				{ name: 'query', args: ['key', 'scope'], doc: 'Fire-and-forget query (emits memory.updated).' },
				{ name: 'set', args: ['key', 'value', 'scope'], doc: 'Set a memory variable.' },
				{ name: 'delete', args: ['key', 'scope'], doc: 'Delete a memory variable.' },
				{ name: 'list', args: ['scope'], doc: 'List all memory entries in a scope.' },
				{ name: 'onUpdate', args: ['callback'], doc: 'Listen for memory.updated events.' },
				{ name: 'onDelete', args: ['callback'], doc: 'Listen for memory.deleted events.' },
			],
		},
		{
			name: 'Input',
			description: 'Global keyboard and mouse input event listeners.',
			methods: [
				{ name: 'onKeyPress', args: ['callback'], doc: 'Listen for input.keyPress events.' },
				{ name: 'onKeyRelease', args: ['callback'], doc: 'Listen for input.keyRelease events.' },
				{ name: 'onMousePress', args: ['callback'], doc: 'Listen for input.mousePress events.' },
				{ name: 'onMouseRelease', args: ['callback'], doc: 'Listen for input.mouseRelease events.' },
				{ name: 'onMouseMove', args: ['callback'], doc: 'Listen for input.mouseMove events.' },
				{ name: 'onMouseScroll', args: ['callback'], doc: 'Listen for input.mouseScroll events.' },
			],
		},
		{
			name: 'Media',
			description: 'Music recognition and synced lyrics events.',
			methods: [
				{ name: 'onDetails', args: ['callback'], doc: 'Listen for media.details events.' },
				{ name: 'onLyricCompound', args: ['callback'], doc: 'Listen for media.lyricCompound events.' },
				{ name: 'onLyrics', args: ['callback'], doc: 'Listen for media.lyrics events.' },
				{ name: 'onLyric', args: ['callback'], doc: 'Listen for media.lyric events.' },
			],
		},
		{
			name: 'Soundboard',
			description: 'Audio clip playback and volume control.',
			methods: [
				{ name: 'play', args: ['name'], doc: 'Play a soundboard clip by name.' },
				{ name: 'stop', args: [], doc: 'Stop all playing soundboard clips.' },
				{ name: 'setVolume', args: ['volume'], doc: 'Set soundboard volume (0.0 to 1.0).' },
				{ name: 'list', args: [], doc: 'List configured soundboard clips.' },
			],
		},
		{
			name: 'Twitch',
			description: 'Twitch moderation, channel, interaction, chat, and EventSub events.',
			methods: [
				{ name: 'sendChat', args: ['channel', 'message'], doc: 'Send a Twitch chat message.' },
				{ name: 'banUser', args: ['target', 'reason', 'duration'], doc: 'Ban a user.' },
				{ name: 'unbanUser', args: ['target'], doc: 'Unban a user.' },
				{ name: 'timeoutUser', args: ['target', 'duration', 'reason'], doc: 'Timeout a user.' },
				{ name: 'deleteMessage', args: ['messageId'], doc: 'Delete a chat message.' },
				{ name: 'clearChat', args: [], doc: 'Clear chat.' },
				{ name: 'announce', args: ['message', 'color'], doc: 'Send an announcement.' },
				{ name: 'shoutout', args: ['targetId'], doc: 'Shoutout a user.' },
				{ name: 'setShieldMode', args: ['active'], doc: 'Toggle Shield Mode.' },
				{ name: 'executeModeration', args: ['payload'], doc: 'Execute a typed moderation payload.' },
				{ name: 'updateChannelInfo', args: ['info'], doc: 'Update title/game/language.' },
				{ name: 'createClip', args: ['hasDelay'], doc: 'Create a clip.' },
				{ name: 'startRaid', args: ['targetId'], doc: 'Start a raid.' },
				{ name: 'cancelRaid', args: [], doc: 'Cancel an active raid.' },
				{ name: 'startCommercial', args: ['length'], doc: 'Start a commercial.' },
				{ name: 'createMarker', args: ['description'], doc: 'Create a stream marker.' },
				{ name: 'executeChannel', args: ['payload'], doc: 'Execute a typed channel payload.' },
				{ name: 'createPoll', args: ['title', 'options', 'duration', 'bitsPerVote', 'pointsPerVote'], doc: 'Create a poll.' },
				{ name: 'endPoll', args: ['id', 'isArchived'], doc: 'End a poll.' },
				{ name: 'createPrediction', args: ['title', 'outcomes', 'duration'], doc: 'Create a prediction.' },
				{ name: 'endPrediction', args: ['id', 'status', 'winningOutcomeId'], doc: 'End a prediction.' },
				{ name: 'executeInteraction', args: ['payload'], doc: 'Execute a typed interaction payload.' },
				{ name: 'onChatMessage', args: ['callback'], doc: 'Listen for twitch.chatMessage.' },
				{ name: 'onFollow', args: ['callback'], doc: 'Listen for twitch.follow.' },
				{ name: 'onSubscribe', args: ['callback'], doc: 'Listen for twitch.subscribe.' },
				{ name: 'onRaid', args: ['callback'], doc: 'Listen for twitch.raid.' },
				{ name: 'onChannelUpdate', args: ['callback'], doc: 'Listen for twitch.channelUpdate.' },
				{ name: 'onStreamOnline', args: ['callback'], doc: 'Listen for twitch.streamOnline.' },
				{ name: 'onStreamOffline', args: ['callback'], doc: 'Listen for twitch.streamOffline.' },
				{ name: 'onPollBegin', args: ['callback'], doc: 'Listen for twitch.pollBegin.' },
				{ name: 'onPollProgress', args: ['callback'], doc: 'Listen for twitch.pollProgress.' },
				{ name: 'onPollEnd', args: ['callback'], doc: 'Listen for twitch.pollEnd.' },
				{ name: 'onPredictionBegin', args: ['callback'], doc: 'Listen for twitch.predictionBegin.' },
				{ name: 'onPredictionProgress', args: ['callback'], doc: 'Listen for twitch.predictionProgress.' },
				{ name: 'onPredictionEnd', args: ['callback'], doc: 'Listen for twitch.predictionEnd.' },
				{ name: 'onHypeTrainBegin', args: ['callback'], doc: 'Listen for twitch.hypeTrainBegin.' },
				{ name: 'onHypeTrainProgress', args: ['callback'], doc: 'Listen for twitch.hypeTrainProgress.' },
				{ name: 'onHypeTrainEnd', args: ['callback'], doc: 'Listen for twitch.hypeTrainEnd.' },
				{ name: 'onRedemption', args: ['callback'], doc: 'Listen for twitch.redemption.' },
			],
		},
		{
			name: 'Designer',
			description: 'Designer overlay component discovery.',
			methods: [
				{ name: 'list', args: [], doc: 'List available Designer components.' },
			],
		},
	],
};

const outDir = path.join(rootDir, 'dist');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'api-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Generated dist/api-manifest.json (${manifest.modules.length} modules)`);
