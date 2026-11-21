/**
 * A function for applying multiple mixins more tersely (less verbose).
 *
 * Runtime semantics (unchanged from upstream): `mix(m1, m2, ..., mN)` applies
 * the LAST-listed mixin to `Base` FIRST, then works backwards — so `m1` ends
 * up outermost (`class X extends mix.withBase(Base)(m1, m2)` behaves like
 * `class X extends m1(m2(Base))`). The overloads below encode that exact
 * chaining so each mixin's declared parameter type matches what it's really
 * called with, instead of collapsing to `any`.
 */

export type Constructor<T = object> = new (...args: any[]) => T;

/** A mixin: takes a base constructor, returns it extended with `TResult`'s members. */
export type Mixin<TBase extends Constructor, TResult> = (Base: TBase) => TBase & Constructor<TResult>;

interface MixFn<TBase extends Constructor> {
	<A>(m1: Mixin<TBase, A>): TBase & Constructor<A>;

	<A, B>(
		m1: Mixin<TBase & Constructor<B>, A>,
		m2: Mixin<TBase, B>,
	): TBase & Constructor<A & B>;

	<A, B, C>(
		m1: Mixin<TBase & Constructor<B & C>, A>,
		m2: Mixin<TBase & Constructor<C>, B>,
		m3: Mixin<TBase, C>,
	): TBase & Constructor<A & B & C>;

	<A, B, C, D>(
		m1: Mixin<TBase & Constructor<B & C & D>, A>,
		m2: Mixin<TBase & Constructor<C & D>, B>,
		m3: Mixin<TBase & Constructor<D>, C>,
		m4: Mixin<TBase, D>,
	): TBase & Constructor<A & B & C & D>;

	<A, B, C, D, E>(
		m1: Mixin<TBase & Constructor<B & C & D & E>, A>,
		m2: Mixin<TBase & Constructor<C & D & E>, B>,
		m3: Mixin<TBase & Constructor<D & E>, C>,
		m4: Mixin<TBase & Constructor<E>, D>,
		m5: Mixin<TBase, E>,
	): TBase & Constructor<A & B & C & D & E>;
}

type WithBase = <TBase extends Constructor>(Base: TBase) => MixFn<TBase>;

interface MixNamespace extends MixFn<Constructor> {
	withBase: WithBase;
}

let _Base: Constructor | null = null;

/** The actual implementation just loops over whatever mixins were passed —
 *  the precise per-argument typing above is enforced at the call site by the
 *  overloads, not by this loop, exactly like the original untyped version. */
function mixImpl(...mixins: Array<(Base: Constructor) => Constructor>): Constructor {

	if ( !_Base ) {
		throw new Error( 'Cannot use mixins with Base null' );
	}

	let Base = _Base;

	_Base = null;

	let i = mixins.length;

	while ( --i >= 0 ) {

		Base = mixins[ i ]!( Base );

	}

	return Base;

}

const withBase: WithBase = (Base) => {

	_Base = Base;

	return mixImpl as unknown as MixFn<typeof Base>;

};

export const mix: MixNamespace = Object.assign( mixImpl, { withBase } ) as unknown as MixNamespace;
