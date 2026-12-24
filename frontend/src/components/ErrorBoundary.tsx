import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

type Props = { children: ReactNode };
type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="shell page">
          <p className="eyebrow">Something broke</p>
          <h1>That page did not load</h1>
          <p className="lede">Reloading usually fixes it.</p>
          <p>
            <button className="button" type="button" onClick={() => window.location.reload()}>
              Reload
            </button>
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
