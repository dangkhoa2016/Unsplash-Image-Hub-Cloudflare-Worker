<script setup lang="ts">
import { ref, watch } from 'vue';

const props = defineProps<{
  q: string;
  license: string;
  licenses: string[];
}>();
const emit = defineEmits<{
  'update:q': [value: string];
  'update:license': [value: string];
}>();

const searchInput = ref(props.q);

watch(
  () => props.q,
  (v) => {
    searchInput.value = v;
  }
);

let debounceTimer: ReturnType<typeof setTimeout> | null = null;
watch(searchInput, (val) => {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => emit('update:q', val), 300);
});
</script>

<template>
  <div class="flex flex-col sm:flex-row gap-2">
    <input
      v-model="searchInput"
      type="search"
      :placeholder="$t('images.search')"
      class="flex-1 px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
    />
    <select
      :value="license"
      class="px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
      @change="emit('update:license', ($event.target as HTMLSelectElement).value)"
    >
      <option value="">{{ $t('images.all_licenses') }}</option>
      <option v-for="l in licenses" :key="l" :value="l">{{ l }}</option>
    </select>
  </div>
</template>
