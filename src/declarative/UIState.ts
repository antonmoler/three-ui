export type UIStateShape = Record<string, unknown>;

const UI_BINDING = Symbol( 'UIBinding' );

/** Read-only reactive value intended for declarative node properties. */
export interface UIBinding<T> {
	/** Current computed value. Reading it never creates a subscription. */
	readonly value: T;
}

/** Small local state value for one component. It does not rerender component functions. */
export interface UIStateValue<T> extends UIBinding<T> {
	/** Replaces the current value. */
	set(value: T): void;
	/** Replaces the value using its previous value. */
	update(updater: (value: T) => T): void;
	/** Creates a derived binding without exposing subscriptions to component code. */
	map<R>(mapper: (value: T) => R): UIBinding<R>;
}

/** Boolean state adds a convenient toggle operation. */
export interface UIBooleanState extends UIStateValue<boolean> {
	/** Inverts the value and returns the new one. */
	toggle(): boolean;
}

interface InternalBinding<T> extends UIBinding<T> {
	[ UI_BINDING ](listener: (value: T) => void): () => void;
}

class StateValue<T> implements UIStateValue<T> {

	private current: T;
	private readonly listeners = new Set<(value: T) => void>();

	constructor(initial: T) {

		this.current = initial;

	}

	get value(): T { return this.current; }

	set(value: T): void {

		if ( Object.is( this.current, value ) ) return;
		this.current = value;
		for ( const listener of this.listeners ) listener( value );

	}

	update(updater: (value: T) => T): void {

		this.set( updater( this.current ) );

	}

	map<R>(mapper: (value: T) => R): UIBinding<R> {

		const source = this;
		return {
			get value() { return mapper( source.value ); },
			[ UI_BINDING ]: listener => source[ UI_BINDING ]( value => listener( mapper( value ) ) ),
		} as InternalBinding<R>;

	}

	[ UI_BINDING ](listener: (value: T) => void): () => void {

		this.listeners.add( listener );
		return () => { this.listeners.delete( listener ); };

	}

}

class BooleanStateValue extends StateValue<boolean> implements UIBooleanState {

	toggle(): boolean {

		const next = !this.value;
		this.set( next );
		return next;

	}

}

/** Creates local component state. Boolean values additionally expose `toggle()`. */
export function state(initial: boolean): UIBooleanState;
export function state<T>(initial: T): UIStateValue<T>;
export function state<T>(initial: T): UIStateValue<T> {

	return typeof initial === 'boolean'
		? new BooleanStateValue( initial ) as unknown as UIStateValue<T>
		: new StateValue( initial );

}

/** @internal Connects a binding to runtime property updates. */
export function watchUIBinding<T>(binding: UIBinding<T>, listener: (value: T) => void): () => void {

	const internal = binding as Partial<InternalBinding<T>>;
	if ( !internal[ UI_BINDING ] ) throw new TypeError( 'Value is not a UI binding' );
	return internal[ UI_BINDING ]!( listener );

}

type BooleanKey<T extends UIStateShape> = {
	[K in keyof T]-?: T[K] extends boolean ? K : never;
}[keyof T];

export type UIStateListener<T extends UIStateShape, K extends keyof T> = (
	value: T[K],
	previous: T[K],
	state: Readonly<T>,
) => void;

export interface UIStateSubscribeOptions {
	/** Immediately invoke the listener with the current value. Defaults to `false`. */
	immediate?: boolean;
}

/** Minimal synchronous state store. It has no implicit connection to UI nodes. */
export class UIState<T extends UIStateShape> {

	private readonly value: T;
	private readonly listeners = new Map<keyof T, Set<UIStateListener<T, keyof T>>>();

	constructor(initial: T) {

		this.value = { ...initial };

	}

	/** Returns a shallow snapshot of all state. */
	get(): Readonly<T>;
	/** Returns the current value for one state key. */
	get<K extends keyof T>(key: K): T[K];
	get<K extends keyof T>(key?: K): Readonly<T> | T[K] {

		return key === undefined ? { ...this.value } : this.value[ key ];

	}

	/** Replaces one value and synchronously notifies its subscribers when it changed. */
	set<K extends keyof T>(key: K, value: T[K]): void {

		const previous = this.value[ key ];
		if ( Object.is( previous, value ) ) return;
		this.value[ key ] = value;
		for ( const listener of this.listeners.get( key ) ?? [] ) listener( value, previous, this.value );

	}

	/** Updates several keys using the same per-key notification rules as `set`. */
	patch(patch: Partial<T>): void {

		for ( const key of Object.keys( patch ) as ( keyof T )[] ) this.set( key, patch[ key ] as T[keyof T] );

	}

	/** Inverts a boolean key and returns its new value. */
	toggle<K extends BooleanKey<T>>(key: K): boolean {

		const next = !this.value[ key ] as T[K];
		this.set( key, next );
		return next as boolean;

	}

	/** Watches one key. Returns a function that removes this listener. */
	subscribe<K extends keyof T>(
		key: K,
		listener: UIStateListener<T, K>,
		options: UIStateSubscribeOptions = {},
	): () => void {

		let listeners = this.listeners.get( key );
		if ( !listeners ) {

			listeners = new Set();
			this.listeners.set( key, listeners );

		}
		listeners.add( listener as UIStateListener<T, keyof T> );
		if ( options.immediate ) listener( this.value[ key ], this.value[ key ], this.value );
		return () => { listeners!.delete( listener as UIStateListener<T, keyof T> ); };

	}

}

/** Creates a small typed synchronous state store from the inferred initial shape. */
export function createUIState<T extends UIStateShape>(initial: T): UIState<T> {

	return new UIState( initial );

}
