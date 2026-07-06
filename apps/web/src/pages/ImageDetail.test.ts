import { describe, it, expect, beforeEach, vi } from 'vitest';
import { shallowMount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { ref } from 'vue';
import ImageDetail from './ImageDetail.vue';

const { mockPush, mockUseRoute, mockUseImageDetail } = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockUseRoute: vi.fn(() => ({ params: { id: 'img_1' } })),
  mockUseImageDetail: vi.fn(),
}));

vi.mock('vue-router', () => ({
  useRoute: mockUseRoute,
  useRouter: vi.fn(() => ({ back: mockPush, push: mockPush })),
}));

vi.mock('@/composables/useImages', () => ({
  useImageDetail: mockUseImageDetail,
}));

const messages = {
  en: {
    common: { back: 'Back', error: 'Something went wrong.' },
    images: {
      detail: {
        resolution: 'Resolution',
        size: 'File size',
        license: 'License',
        photographer: 'Photographer',
        mime_type: 'MIME type',
        sha256: 'SHA-256',
        open_source: 'Open source',
      },
    },
  },
};

function factory() {
  const i18n = createI18n({ locale: 'en', messages, legacy: false, globalInjection: true });
  return shallowMount(ImageDetail, {
    global: {
      plugins: [i18n],
      stubs: {
        AppShell: { template: '<div><slot /></div>' },
      },
    },
  });
}

describe('ImageDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading state', () => {
    const isLoading = ref(true);
    const data = ref(null);
    const error = ref(null);
    mockUseImageDetail.mockReturnValue({ data, isLoading, error });
    const wrapper = factory();
    expect(wrapper.text()).toContain('Back');
  });

  it('shows image details when loaded', () => {
    const isLoading = ref(false);
    const data = ref({
      id: 'img_1',
      imageId: 'img_1',
      filename: 'sunset.jpg',
      title: 'Beautiful Sunset',
      sourceUrl: 'https://example.com/sunset.jpg',
      width: 1920,
      height: 1080,
      sizeBytes: 1048576,
      license: 'CC0',
      photographer: 'John Doe',
      mimeType: 'image/jpeg',
      checksumSha256: 'abc123',
      status: 'active',
      tags: ['sunset', 'nature'],
      description: 'A beautiful sunset photo',
      createdAt: 100,
      updatedAt: 200,
    });
    const error = ref(null);
    mockUseImageDetail.mockReturnValue({ data, isLoading, error });
    const wrapper = factory();
    expect(wrapper.text()).toContain('Beautiful Sunset');
    expect(wrapper.text()).toContain('sunset.jpg');
    expect(wrapper.text()).toContain('1920');
    expect(wrapper.text()).toContain('1080');
    expect(wrapper.text()).toContain('1.0 MB');
    expect(wrapper.text()).toContain('CC0');
    expect(wrapper.text()).toContain('John Doe');
    expect(wrapper.text()).toContain('image/jpeg');
    expect(wrapper.text()).toContain('abc123');
    expect(wrapper.text()).toContain('sunset');
    expect(wrapper.text()).toContain('nature');
    expect(wrapper.text()).toContain('A beautiful sunset photo');
  });

  it('shows error state', () => {
    const isLoading = ref(false);
    const data = ref(null);
    const error = ref(new Error('Not found'));
    mockUseImageDetail.mockReturnValue({ data, isLoading, error });
    const wrapper = factory();
    expect(wrapper.text()).toContain('Not found');
  });

  it('handles image with minimal data (null title, no optional fields)', () => {
    const isLoading = ref(false);
    const data = ref({
      id: 'img_1',
      imageId: 'img_1',
      filename: 'minimal.jpg',
      sourceUrl: '/minimal.jpg',
      status: 'active',
      tags: [],
      createdAt: 100,
      updatedAt: 200,
    });
    const error = ref(null);
    mockUseImageDetail.mockReturnValue({ data, isLoading, error });
    const wrapper = factory();
    expect(wrapper.text()).toContain('minimal.jpg');
    expect(wrapper.text()).not.toContain('1920');
    expect(wrapper.text()).not.toContain('John Doe');
    expect(wrapper.text()).not.toContain('CC0');
  });

  it('shows fallback when error has no message property', () => {
    const isLoading = ref(false);
    const data = ref(null);
    const error = ref({});
    mockUseImageDetail.mockReturnValue({ data, isLoading, error });
    const wrapper = factory();
    expect(wrapper.text()).toContain('Something went wrong.');
  });

  it('handles image with empty filename', () => {
    const isLoading = ref(false);
    const data = ref({
      id: 'img_3',
      imageId: 'img_3',
      filename: '',
      sourceUrl: '/empty.jpg',
      status: 'active',
      tags: [],
      createdAt: 100,
      updatedAt: 200,
    });
    const error = ref(null);
    mockUseImageDetail.mockReturnValue({ data, isLoading, error });
    const wrapper = factory();
    expect(wrapper.text()).not.toContain('img_3');
  });

  it('handles image with no status and no sizeBytes', () => {
    const isLoading = ref(false);
    const data = ref({
      id: 'img_2',
      imageId: 'img_2',
      filename: 'no-status.jpg',
      sourceUrl: '/no-status.jpg',
      status: null,
      tags: [],
      createdAt: 100,
      updatedAt: 200,
    });
    const error = ref(null);
    mockUseImageDetail.mockReturnValue({ data, isLoading, error });
    const wrapper = factory();
    expect(wrapper.text()).toContain('no-status.jpg');
    expect(wrapper.text()).not.toContain('active');
  });

  it('shows back button', () => {
    const isLoading = ref(true);
    const data = ref(null);
    const error = ref(null);
    mockUseImageDetail.mockReturnValue({ data, isLoading, error });
    const wrapper = factory();
    expect(wrapper.find('button').exists()).toBe(true);
    wrapper.find('button').trigger('click');
    expect(mockPush).toHaveBeenCalled();
  });
});
