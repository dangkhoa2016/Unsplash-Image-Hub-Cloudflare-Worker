<script setup lang="ts">
defineProps<{
  q: string;
  license: string;
  licenses: string[];
}>();
const emit = defineEmits<{
  'update:q': [value: string];
  'update:license': [value: string];
}>();
</script>

<template>
  <div class="flex flex-col sm:flex-row gap-2">
    <input
      :value="q"
      type="search"
      :placeholder="$t('images.search')"
      class="flex-1 px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
      @input="emit('update:q', ($event.target as HTMLInputElement).value)"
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
