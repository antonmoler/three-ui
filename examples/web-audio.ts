export interface MuteController {
	toggle(): boolean;
	isMuted(): boolean;
}

export function createMuteController(initialMuted: boolean, onChange: (muted: boolean) => void): MuteController {

	let muted = initialMuted;
	return {
		toggle: () => {

			muted = !muted;
			onChange( muted );
			return muted;

		},
		isMuted: () => muted,
	};

}

/** Looping Web Audio API player with a GainNode-backed mute switch. */
export class WebAudioLoopPlayer {

	private readonly gain: GainNode;
	private buffer?: AudioBuffer;
	private source?: AudioBufferSourceNode;
	private started = false;
	private pending = false;
	private muted: boolean;
	private volume: number;

	constructor(
		readonly context: AudioContext,
		options: { buffer?: AudioBuffer; volume?: number; muted?: boolean } = {},
	) {

		this.buffer = options.buffer;
		this.volume = Math.min( 1, Math.max( 0, options.volume ?? 1 ) );
		this.muted = options.muted ?? false;
		this.gain = context.createGain();
		this.gain.gain.value = this.muted ? 0 : this.volume;
		this.gain.connect( context.destination );

	}

	async load(url: string): Promise<void> {

		const response = await fetch( url );
		if ( !response.ok ) throw new Error( `Failed to load audio: ${ url } (${ response.status })` );
		this.buffer = await this.context.decodeAudioData( await response.arrayBuffer() );
		if ( this.pending ) this.start();

	}

	start(): void {

		if ( this.context.state !== 'running' ) {

			if ( !this.started ) this.pending = true;
			void this.context.resume().then( () => this.start() ).catch( () => undefined );
			return;

		}
		if ( this.started ) return;
		if ( !this.buffer ) {

			this.pending = true;
			return;

		}
		const source = this.context.createBufferSource();
		source.buffer = this.buffer;
		source.loop = true;
		source.connect( this.gain );
		const now = this.context.currentTime;
		const target = this.muted ? 0 : this.volume;
		this.gain.gain.cancelScheduledValues( now );
		this.gain.gain.setValueAtTime( 0, now );
		source.start();
		this.gain.gain.linearRampToValueAtTime( target, now + 0.08 );
		this.source = source;
		this.started = true;
		this.pending = false;

	}

	setMuted(muted: boolean): void {

		this.muted = muted;
		const now = this.context.currentTime;
		this.gain.gain.cancelScheduledValues( now );
		this.gain.gain.setTargetAtTime( muted ? 0 : this.volume, now, 0.015 );

	}

	setVolume(volume: number): void {

		this.volume = Math.min( 1, Math.max( 0, volume ) );
		this.setMuted( this.muted );

	}

	isMuted(): boolean { return this.muted; }

	dispose(): void {

		if ( this.source ) {

			try { this.source.stop(); } catch { /* It may not have started yet. */ }
			this.source.disconnect();

		}
		this.gain.disconnect();
		this.source = undefined;
		this.started = false;
		this.pending = false;

	}

}
