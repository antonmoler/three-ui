<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { withBase } from 'vitepress';

const props = defineProps<{
	name: string;
	title?: string;
}>();

const source = withBase( `/demos/${ props.name }.html` );
const frame = ref<HTMLIFrameElement>();
let observer: IntersectionObserver | undefined;
let visible = true;
const sendVisibility = (): void => {

	frame.value?.contentWindow?.postMessage( { type: 'three-ui-demo-visibility', visible }, '*' );

};

onMounted( () => {

	if ( !frame.value || typeof IntersectionObserver === 'undefined' ) return;
	observer = new IntersectionObserver( entries => {

		visible = entries[ 0 ]?.isIntersecting ?? true;
		sendVisibility();

	}, { rootMargin: '160px 0px' } );
	observer.observe( frame.value );

} );

onBeforeUnmount( () => observer?.disconnect() );
</script>

<template>
	<div class="demo-frame">
		<iframe ref="frame" :src="source" :title="title || name" loading="lazy" @load="sendVisibility" />
	</div>
</template>
