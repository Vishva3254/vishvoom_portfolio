'use client';

import { Component, Suspense, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1500;

/**
 * Wraps one 3D model. If its download fails it is tried again, and at worst that one model is
 * missing, instead of a single dropped connection taking down the whole page.
 */
export default class ModelBoundary extends Component<{ url: string, onGiveUp?: () => void, children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  private retries = 0;
  private timer?: ReturnType<typeof setTimeout>;

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn(`Model failed to load: ${this.props.url}`, error);
    if (this.retries >= MAX_RETRIES) {
      this.props.onGiveUp?.();
      return;
    }
    this.retries += 1;
    this.timer = setTimeout(() => {
      // Forget the failed attempt, otherwise it would be reported again from memory
      useGLTF.clear(this.props.url);
      this.setState({ failed: false });
    }, RETRY_DELAY_MS * this.retries);
  }

  componentWillUnmount() {
    clearTimeout(this.timer);
  }

  render() {
    if (this.state.failed) return null;
    return <Suspense fallback={null}>{this.props.children}</Suspense>;
  }
}
