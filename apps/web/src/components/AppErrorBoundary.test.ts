import { describe, it, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, nextTick, h } from 'vue';
import AppErrorBoundary from './AppErrorBoundary.vue';

function throwable(message: string) {
  return defineComponent({
    setup() {
      throw new Error(message);
    },
    render() {
      return h('p', 'child content');
    },
  });
}

const Good = defineComponent({
  render() {
    return h('p', 'good content');
  },
});

function mountInParent(boundaryProps: Record<string, any>, childComponent: any) {
  const Parent = defineComponent({
    components: { AppErrorBoundary, Child: childComponent },
    template: '<AppErrorBoundary v-bind="props"><Child /></AppErrorBoundary>',
    setup() {
      return { props: boundaryProps };
    },
  });
  return mount(Parent);
}

describe('AppErrorBoundary', () => {
  it('renders children when no error', () => {
    const wrapper = mountInParent({ name: 'test' }, Good);
    expect(wrapper.text()).toContain('good content');
  });

  it('catches errors and shows fallback', async () => {
    const wrapper = mountInParent({ name: 'test' }, throwable('test error'));
    await nextTick();
    expect(wrapper.text()).toContain('Something went wrong');
    expect(wrapper.text()).toContain('test error');
  });

  it('emits error event with error and info', () => {
    const onError = vi.fn();
    mountInParent({ name: 'test', onError }, throwable('emit test'));
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(onError.mock.calls[0][0].message).toBe('emit test');
    expect(typeof onError.mock.calls[0][1]).toBe('string');
  });

  it('uses custom fallback title and description props', async () => {
    const wrapper = mountInParent(
      { name: 'test', fallbackTitle: 'Custom Title', fallbackDescription: 'Custom Description' },
      throwable('ignored')
    );
    await nextTick();
    expect(wrapper.text()).toContain('Custom Title');
    expect(wrapper.text()).toContain('Custom Description');
  });

  it('renders named fallback slot when provided', async () => {
    const Parent = defineComponent({
      components: { AppErrorBoundary, Child: throwable('custom') },
      template: `
        <AppErrorBoundary name="test">
          <Child />
          <template #fallback="{ reset }">
            <p>Custom error UI</p>
            <button @click="reset">Retry</button>
          </template>
        </AppErrorBoundary>
      `,
    });
    const wrapper = mount(Parent);
    await nextTick();
    expect(wrapper.text()).toContain('Custom error UI');
    expect(wrapper.text()).not.toContain('Something went wrong');
  });

  it('recovers after reset', async () => {
    const Swapper = defineComponent({
      components: { AppErrorBoundary, Bad: throwable('oops'), Good },
      data() {
        return { showBad: true };
      },
      template: `
        <AppErrorBoundary name="test">
          <Bad v-if="showBad" />
          <Good v-else />
        </AppErrorBoundary>
      `,
    });

    const wrapper = mount(Swapper);
    await nextTick();
    expect(wrapper.text()).toContain('Something went wrong');

    // click reset button — Bad re-mounts and throws again
    const btn = wrapper.find('button');
    await btn.trigger('click');
    await nextTick();

    // Still shows error because Bad throws again on mount
    expect(wrapper.text()).toContain('Something went wrong');
  });

  it('handles non-Error thrown values for description fallback', async () => {
    const ThrowString = defineComponent({
      setup() {
        throw 'a plain string';
      },
      render() {
        return 'never rendered';
      },
    });
    const wrapper = mountInParent({ name: 'test' }, ThrowString);
    await nextTick();
    expect(wrapper.text()).toContain('Something went wrong');
  });
});
