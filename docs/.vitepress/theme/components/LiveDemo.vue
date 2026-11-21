<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

interface DemoModule {
	mountDemo(container: HTMLElement): Promise<() => void>;
}

const props = defineProps<{ name: string }>();
const host = ref<HTMLElement>();
const error = ref('');
const demos = import.meta.glob<DemoModule>( [ '../../../examples/*.ts', '!../../../examples/registry.ts' ] );
let cleanup: (() => void) | undefined;
let disposed = false;

onMounted( async () => {

	const load = demos[ `../../../examples/${ props.name }.ts` ];
	if ( !load || !host.value ) {

		error.value = `Unknown documentation demo: ${ props.name }`;
		return;

	}
	try {

		const module = await load();
		const dispose = await module.mountDemo( host.value );
		if ( disposed ) dispose();
		else cleanup = dispose;

	} catch ( cause ) {

		error.value = cause instanceof Error ? cause.message : String( cause );

	}

} );

onBeforeUnmount( () => {

	disposed = true;
	cleanup?.();

} );
</script>

<template>
	<main ref="host" class="live-demo">
		<p v-if="error" class="live-demo__error">{{ error }}</p>
	</main>
</template>
