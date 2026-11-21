import type { Constructor } from '../../utils/mix';

export interface InlineComponentInstance {
	isInline: true;
}

/**

Job: nothing yet, but adding a isInline parameter to an inline component

Knows: parent dimensions

 */
export default function InlineComponent<TBase extends Constructor>(Base: TBase): TBase & Constructor<InlineComponentInstance> {

	class InlineComponentMixin extends Base {

		declare isInline: true;

		constructor(...args: any[]) {

			super( ...args );

			this.isInline = true;

		}

	}

	return InlineComponentMixin as unknown as TBase & Constructor<InlineComponentInstance>;
}
