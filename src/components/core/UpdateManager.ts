import type { Object3D } from 'three';

/**
 * The minimal shape UpdateManager actually needs from a UI component —
 * kept separate from the full MeshUIComponent mixin type to avoid a
 * circular import (MeshUIComponent calls into UpdateManager, UpdateManager
 * calls back into whatever MeshUIComponent instance it's tracking).
 */
export interface UpdatableComponent extends Object3D {
	isUI?: boolean;
	parentUI: UpdatableComponent | null;
	childrenUIs: UpdatableComponent[];
	/** Box components only: the laid out size, read to decide whether children need relayout. */
	size?: { x: number; y: number };
	parseParams(): void;
	updateLayout(): void;
	updateInner(): void;
	onAfterUpdate(): void;
}

interface UpdateRequest {
	updateParsing: boolean;
	updateLayout: boolean;
	updateInner: boolean;
	/** Layout was asked for this component itself, not only passed down by a relaid parent. */
	explicitLayout: boolean;
	needCallback: boolean;
}

/**
 * Job:
 * - recording components required updates
 * - trigger those updates when 'update' is called
 *
 * This module is a bit special. It is, with FontLibrary, one of the only modules in the 'component'
 * directory not to be used in component composition (Object.assign).
 *
 * When MeshUIComponent is instanciated, it calls UpdateManager.register().
 *
 * Then when MeshUIComponent receives new attributes, it doesn't update the component right away.
 * Instead, it calls UpdateManager.requestUpdate(), so that the component is updated when the user
 * decides it (usually in the render loop).
 *
 * This is best for performance, because when a UI is created, thousands of componants can
 * potentially be instantiated. If they called updates function on their ancestors right away,
 * a given component could be updated thousands of times in one frame, which is very ineficient.
 *
 * Instead, redundant update request are moot, the component will update once when the use calls
 * update() in their render loop.
 *
 * Layout is incremental: a component whose own params changed relays out itself
 * and its ancestors (MeshUIComponent asks for that chain). A relaid component
 * relays out its direct children (their positions come from it), and those go
 * further down only when their own size changed: a subtree whose box did not
 * change keeps its layout (and a Text keeps its glyph geometry).
 */
export default class UpdateManager {

	/** Root components (no UI parent): where update() starts its traversals. */
	static components: Set<UpdatableComponent> = new Set();
	static requestedUpdates: Record<number, UpdateRequest> = {};
	/** A request was made since the last update(): no tree walk on frames with nothing to do. */
	static dirty = false;

	/*
	 * get called by MeshUIComponent when component.set has been used.
	 * It registers this component and all its descendants for the different types of updates that were required.
	 */
	static requestUpdate(component: UpdatableComponent, updateParsing?: boolean, updateLayout?: boolean, updateInner?: boolean): void {

		if ( !updateParsing && !updateLayout && !updateInner ) return;

		component.traverse( ( child ) => {

			if ( ( child as UpdatableComponent ).isUI ) this.request( child as UpdatableComponent, !!updateParsing, !!updateLayout, !!updateInner, true );

		} );

	}

	/** Request a layout pass of this component alone (not its descendants) and of each UI ancestor. */
	static requestLayoutChain(component: UpdatableComponent): void {

		for ( let node: UpdatableComponent | null = component; node; node = node.parentUI ) {

			this.request( node, false, true, false, true );

		}

	}

	static request(component: UpdatableComponent, updateParsing: boolean, updateLayout: boolean, updateInner: boolean, explicit: boolean, markDirty = true): void {

		let request = this.requestedUpdates[ component.id ];
		if ( !request ) {

			request = this.requestedUpdates[ component.id ] = {
				updateParsing: false,
				updateLayout: false,
				updateInner: false,
				explicitLayout: false,
				needCallback: true,
			};

		}
		if ( updateParsing ) request.updateParsing = true;
		if ( updateLayout ) {

			request.updateLayout = true;
			if ( explicit ) request.explicitLayout = true;

		}
		if ( updateInner ) request.updateInner = true;
		if ( markDirty ) this.dirty = true;

	}

	/** Register a root component (one without a UI parent) for later updates */
	static register(component: UpdatableComponent): void {

		if ( component.parentUI || this.components.has( component ) ) return;
		this.components.add( component );
		// it may carry requests made while it was detached
		if ( this.requestedUpdates[ component.id ] ) this.dirty = true;

	}

	/** Stop tracking a component as a root (it got a UI parent, or was detached) */
	static unregister(component: UpdatableComponent): void {

		this.components.delete( component );

	}

	/** Forget a component entirely (when it's disposed) */
	static disposeOf(component: UpdatableComponent): void {

		this.components.delete( component );
		delete this.requestedUpdates[ component.id ];

	}

	/** Trigger all requested updates of registered components */
	static update(): void {

		if ( !this.dirty ) return;
		this.dirty = false;

		for ( const root of this.components ) {

			// it got a UI parent since: its parent's traversal reaches it now
			if ( root.parentUI ) {

				this.components.delete( root );
				continue;

			}
			this.traverseParsing( root );

		}
		for ( const root of this.components ) this.traverseUpdates( root );

	}

	/**
	 * Calls parseParams update of all components from parent to children
	 * @private
	 */
	static traverseParsing(component: UpdatableComponent): void {

		const request = this.requestedUpdates[ component.id ];

		if ( request && request.updateParsing ) {

			component.parseParams();

			request.updateParsing = false;

		}

		const children = component.childrenUIs;
		for ( let i = 0; i < children.length; i++ ) this.traverseParsing( children[ i ]! );

	}

	/**
	 * Calls updateLayout and updateInner functions of components that need an update
	 * @private
	 */
	static traverseUpdates(component: UpdatableComponent): void {

		const request = this.requestedUpdates[ component.id ];
		// instant remove the requested update,
		// allowing code below ( especially onAfterUpdate ) to add it without being directly remove
		if ( request ) delete this.requestedUpdates[ component.id ];

		let relayoutChildren = false;

		if ( request && request.updateLayout ) {

			const size = component.size;
			const width = size?.x;
			const height = size?.y;

			component.updateLayout();

			// children are positioned by this component: they follow when its own params
			// changed, or when its box changed (their size may depend on it: stretch)
			relayoutChildren = request.explicitLayout || !size || size.x !== width || size.y !== height;

		}

		if ( request && request.updateInner ) component.updateInner();

		// Update any child
		const children = component.childrenUIs;
		for ( let i = 0; i < children.length; i++ ) {

			const child = children[ i ]!;
			// consumed right below, in this same pass: not a reason for another one
			if ( relayoutChildren ) this.request( child, false, true, false, false, false );
			this.traverseUpdates( child );

		}

		// before sending onAfterUpdate
		if ( request && request.needCallback ) {

			component.onAfterUpdate();

		}

	}

}
