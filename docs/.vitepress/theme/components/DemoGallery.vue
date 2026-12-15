<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { withBase } from 'vitepress';
import { demoCategories, demos } from '../../../examples/registry';

const selectedId = ref( demos[ 0 ].id );
const isLoading = ref( true );
const selected = computed( () => demos.find( ( demo ) => demo.id === selectedId.value ) ?? demos[ 0 ] );
const source = computed( () => withBase( `/demos/${ selected.value.id }.html` ) );
const getSource = (id: string): string => withBase( `/demos/${ id }.html` );
const demosIn = (category: typeof demoCategories[number]) => demos.filter( demo => demo.category === category );
const selectDemo = (id: string): void => {

	if ( id === selectedId.value ) return;
	isLoading.value = true;
	selectedId.value = id;

};

onMounted( () => document.documentElement.classList.add( 'three-ui-demo-page' ) );
onBeforeUnmount( () => document.documentElement.classList.remove( 'three-ui-demo-page' ) );
</script>

<template>
	<div class="demo-gallery">
		<aside class="demo-gallery__sidebar" aria-label="Примеры @antonmoler/three-ui">
			<div class="demo-gallery__heading">
				<strong>Demo</strong>
				<span>{{ demos.length }} примеров</span>
			</div>

			<nav class="demo-gallery__nav">
				<section v-for="category in demoCategories" :key="category" class="demo-gallery__group">
					<h2>{{ category }}</h2>
					<a
						v-for="demo in demosIn( category )"
						:key="demo.id"
						:href="getSource( demo.id )"
						target="three-ui-demo"
						class="demo-gallery__item"
						:class="{ 'demo-gallery__item--active': demo.id === selectedId }"
						:aria-current="demo.id === selectedId ? 'page' : undefined"
						@click.prevent="selectDemo( demo.id )"
					>
						<strong>{{ demo.title }}</strong>
						<span>{{ demo.description }}</span>
					</a>
				</section>
			</nav>
		</aside>

		<section class="demo-gallery__content">
			<div class="demo-gallery__preview" :class="{ 'demo-gallery__preview--loading': isLoading }">
				<iframe
					name="three-ui-demo"
					:src="source"
					:title="selected.title"
					@load="isLoading = false"
				/>
				<div class="demo-gallery__loader" aria-hidden="true" />
			</div>
		</section>
	</div>
</template>
