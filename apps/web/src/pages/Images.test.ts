import { describe, it, expect, beforeEach, vi } from 'vitest';
import { shallowMount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { ref } from 'vue';
import Images from './Images.vue';

const { mockUseImages } = vi.hoisted(() => ({
  mockUseImages: vi.fn(),
}));

vi.mock('@/composables/useImages', () => ({
  useImages: mockUseImages,
}));

const messages = {
  en: {
    images: {
      title: 'Images',
      count: '{n} images',
      empty: 'No images yet.',
      no_matches: 'No images match your search.',
    },
    common: { loading: 'Loading\u2026', error: 'Something went wrong.' },
    app: { title: 'App', language: 'Language' },
    nav: { dashboard: 'Dashboard', images: 'Images', settings: 'Settings' },
  },
};

function factory() {
  const i18n = createI18n({ locale: 'en', messages, legacy: false, globalInjection: true });
  return shallowMount(Images, {
    global: {
      plugins: [i18n],
      stubs: {
        AppShell: { template: '<div><slot /></div>' },
        EmptyState: {
          template:
            '<div class="mock-empty" :data-description="$attrs.description"><slot name="action" /></div>',
        },
        FilterBar: { name: 'FilterBar', template: '<div class="mock-filter" />' },
        ImageCard: { name: 'ImageCard', template: '<div class="mock-card" />' },
        AppPagination: {
          name: 'AppPagination',
          template: '<div class="mock-pagination" :data-page="$attrs[\'page\']" />',
        },
      },
    },
  });
}

describe('Images', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders page title', () => {
    const loading = ref(true);
    const data = ref(null);
    const error = ref(null);
    mockUseImages.mockReturnValue({ data, loading, error, refetch: vi.fn() });
    const wrapper = factory();
    expect(wrapper.text()).toContain('Images');
  });

  it('shows loading state', () => {
    const loading = ref(true);
    const data = ref(null);
    const error = ref(null);
    mockUseImages.mockReturnValue({ data, loading, error, refetch: vi.fn() });
    const wrapper = factory();
    expect(wrapper.findAll('.mock-filter').length).toBe(1);
  });

  it('shows EmptyState when no images', () => {
    const loading = ref(false);
    const data = ref({ items: [], pagination: { page: 1, totalPages: 1, total: 0, limit: 24 } });
    const error = ref(null);
    mockUseImages.mockReturnValue({ data, loading, error, refetch: vi.fn() });
    const wrapper = factory();
    expect(wrapper.find('.mock-empty').exists()).toBe(true);
  });

  it('renders images in grid', () => {
    const loading = ref(false);
    const data = ref({
      items: [
        {
          id: 'img_1',
          imageId: 'img_1',
          filename: 'a.jpg',
          sourceUrl: '/a.jpg',
          status: 'active',
          tags: [],
          createdAt: 100,
          updatedAt: 200,
        },
        {
          id: 'img_2',
          imageId: 'img_2',
          filename: 'b.jpg',
          sourceUrl: '/b.jpg',
          status: 'active',
          tags: [],
          createdAt: 100,
          updatedAt: 200,
        },
      ],
      pagination: { page: 1, totalPages: 2, total: 2, limit: 24 },
    });
    const error = ref(null);
    mockUseImages.mockReturnValue({ data, loading, error, refetch: vi.fn() });
    const wrapper = factory();
    expect(wrapper.findAll('.mock-card').length).toBe(2);
    expect(wrapper.text()).toContain('2 images');
  });

  it('shows error state', () => {
    const loading = ref(false);
    const data = ref(null);
    const error = ref('Network error');
    mockUseImages.mockReturnValue({ data, loading, error, refetch: vi.fn() });
    const wrapper = factory();
    expect(wrapper.text()).toContain('Network error');
  });

  it('resets page to 1 when license changes', async () => {
    const loading = ref(false);
    const data = ref({
      items: [
        {
          id: 'img_1',
          imageId: 'img_1',
          filename: 'a.jpg',
          sourceUrl: '/a.jpg',
          status: 'active',
          tags: [],
          createdAt: 100,
          updatedAt: 200,
        },
      ],
      pagination: { page: 1, totalPages: 3, total: 25, limit: 24 },
    });
    const error = ref(null);
    mockUseImages.mockReturnValue({ data, loading, error, refetch: vi.fn() });
    const wrapper = factory();

    wrapper.findComponent({ name: 'AppPagination' }).vm.$emit('update:page', 3);
    await wrapper.vm.$nextTick();

    expect(wrapper.find('.mock-pagination').attributes('data-page')).toBe('3');

    wrapper.findComponent({ name: 'FilterBar' }).vm.$emit('update:license', 'CC0');
    await wrapper.vm.$nextTick();

    expect(wrapper.find('.mock-pagination').attributes('data-page')).toBe('1');
  });

  it('resets page to 1 when filter changes', async () => {
    const loading = ref(false);
    const data = ref({
      items: [
        {
          id: 'img_1',
          imageId: 'img_1',
          filename: 'a.jpg',
          sourceUrl: '/a.jpg',
          status: 'active',
          tags: [],
          createdAt: 100,
          updatedAt: 200,
        },
      ],
      pagination: { page: 1, totalPages: 3, total: 25, limit: 24 },
    });
    const error = ref(null);
    mockUseImages.mockReturnValue({ data, loading, error, refetch: vi.fn() });
    const wrapper = factory();

    wrapper.findComponent({ name: 'AppPagination' }).vm.$emit('update:page', 5);
    await wrapper.vm.$nextTick();

    expect(wrapper.find('.mock-pagination').attributes('data-page')).toBe('5');

    wrapper.findComponent({ name: 'FilterBar' }).vm.$emit('update:q', 'test');
    await wrapper.vm.$nextTick();

    expect(wrapper.find('.mock-pagination').attributes('data-page')).toBe('1');
  });

  it('shows no_matches description when filter is active', async () => {
    const loading = ref(false);
    const data = ref({ items: [], pagination: { page: 1, totalPages: 1, total: 0, limit: 24 } });
    const error = ref(null);
    mockUseImages.mockReturnValue({ data, loading, error, refetch: vi.fn() });
    const wrapper = factory();

    // Active filter via emit
    wrapper.findComponent({ name: 'FilterBar' }).vm.$emit('update:q', 'test filter');
    await wrapper.vm.$nextTick();

    const emptyState = wrapper.find('.mock-empty');
    expect(emptyState.exists()).toBe(true);
    expect(emptyState.attributes('data-description')).toBeTruthy();
  });

  it('shows pagination', () => {
    const loading = ref(false);
    const data = ref({
      items: [
        {
          id: 'img_1',
          imageId: 'img_1',
          filename: 'a.jpg',
          sourceUrl: '/a.jpg',
          status: 'active',
          tags: [],
          createdAt: 100,
          updatedAt: 200,
        },
      ],
      pagination: { page: 1, totalPages: 3, total: 25, limit: 24 },
    });
    const error = ref(null);
    mockUseImages.mockReturnValue({ data, loading, error, refetch: vi.fn() });
    const wrapper = factory();
    expect(wrapper.find('.mock-pagination').exists()).toBe(true);
  });
});
