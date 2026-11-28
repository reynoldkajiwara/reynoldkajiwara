/**
 * A screen-level error boundary. The shell wraps the route outlet in it, keyed by route, so a
 * render error in one screen shows a calm in-page state in place of that screen, the navigation
 * and the focus bar stay usable, and the boundary starts fresh on the next route.
 */
import { Component, Fragment } from 'preact';
import type { ComponentChildren } from 'preact';
import { go, route } from '../lib/router';
import { Button } from './controls';
import { Cluster, Page, PageHeader } from './layout';

interface Props {
  children: ComponentChildren;
}

interface State {
  error: unknown;
  /** Bumped by "Try again" so the screen mounts afresh rather than keeping half-built state. */
  attempt: number;
}

export class ScreenBoundary extends Component<Props, State> {
  state: State = { error: null, attempt: 0 };

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return { error: error ?? new Error('Unknown render error') };
  }

  componentDidCatch(error: unknown): void {
    console.error('A screen could not be shown', error);
  }

  retry = (): void => {
    this.setState((s) => ({ error: null, attempt: s.attempt + 1 }));
  };

  /** Already on Today: the route will not change, so start the screen again instead. */
  toToday = (): void => {
    if (route.peek().name === 'today') this.retry();
    else go('today');
  };

  render({ children }: Props, { error, attempt }: State) {
    if (error) {
      return (
        <Page>
          <div role="alert">
            <PageHeader title="This page hit a problem" lede="The rest of the guide still works, and nothing you saved was lost." />
            <Cluster>
              <Button variant="primary" onClick={this.retry}>
                Try again
              </Button>
              <Button onClick={this.toToday}>Go to Today</Button>
            </Cluster>
          </div>
        </Page>
      );
    }
    return <Fragment key={attempt}>{children}</Fragment>;
  }
}
