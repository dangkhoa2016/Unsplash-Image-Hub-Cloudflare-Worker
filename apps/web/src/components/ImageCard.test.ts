import { describe, it, expect } from 'vitest';
import { shallowMount } from '@vue/test-utils';
import ImageCard from './ImageCard.vue';

function factory(image: any) {
  return shallowMount(ImageCard, {
    props: { image },
    global: {
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
  });
}

const baseImage = {
  id: 'img_1',
  imageId: 'img_1',
  filename: 'photo.jpg',
  title: 'Photo',
  sourceUrl: 'https://example.com/photo.jpg',
  width: 1920,
  height: 1080,
  sizeBytes: 204800,
  license: 'CC0' as const,
  status: 'active' as const,
  tags: [],
  createdAt: 100,
  updatedAt: 200,
};

describe('ImageCard', () => {
  it('renders image filename', () => {
    const wrapper = factory(baseImage);
    expect(wrapper.text()).toContain('photo.jpg');
  });

  it('renders resolution and size', () => {
    const wrapper = factory(baseImage);
    expect(wrapper.text()).toContain('1920');
    expect(wrapper.text()).toContain('1080');
    expect(wrapper.text()).toContain('200 KB');
  });

  it('renders license and status badges', () => {
    const wrapper = factory(baseImage);
    expect(wrapper.text()).toContain('CC0');
    expect(wrapper.text()).toContain('active');
  });

  it('links to image detail page', () => {
    const wrapper = factory(baseImage);
    const link = wrapper.find('a');
    expect(link.exists()).toBe(true);
    expect(link.attributes('to')).toBe('/images/img_1');
  });

  it('handles missing optional fields (null width/height)', () => {
    const wrapper = factory({
      ...baseImage,
      width: null,
      height: null,
      sizeBytes: null,
      license: null,
      status: null,
    });
    expect(wrapper.text()).toContain('photo.jpg');
    expect(wrapper.text()).toContain('\u2014');
    expect(wrapper.text()).not.toContain('200 KB');
    expect(wrapper.text()).not.toContain('CC0');
  });
});
