import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
  componentStack: string;
}

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null, componentStack: '' };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Teyra] Application crashed:', error, info.componentStack);
    this.setState({ componentStack: info.componentStack ?? '' });
  }

  private handleRetry = () => {
    this.setState({ error: null });
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <main
        dir="ltr"
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: '24px',
          color: '#F4F7FB',
          background: 'radial-gradient(ellipse at 20% 15%, rgba(8,126,101,.28), transparent 45%), #0B1220',
          fontFamily: 'Manrope, system-ui, sans-serif',
        }}
      >
        <section
          role="alert"
          style={{
            width: 'min(100%, 560px)',
            padding: '32px',
            border: '1px solid rgba(98,220,235,.22)',
            borderRadius: '24px',
            background: 'rgba(20,34,56,.88)',
            boxShadow: '0 24px 80px rgba(0,0,0,.35)',
          }}
        >
          <div style={{ color: '#25D6A0', fontSize: '13px', fontWeight: 700, letterSpacing: '.18em' }}>
            TEYRA
          </div>
          <h1 style={{ margin: '16px 0 8px', fontSize: 'clamp(24px, 5vw, 32px)' }}>
            We hit an unexpected error
          </h1>
          <p style={{ margin: '0 0 20px', color: '#AAB7C9', lineHeight: 1.7 }}>
            The application could not finish loading. Your data has not been changed. Reload the app to try again.
          </p>
          <pre
            style={{
              overflowX: 'auto',
              whiteSpace: 'pre-wrap',
              overflowWrap: 'anywhere',
              padding: '14px',
              borderRadius: '12px',
              color: '#FFB7B7',
              background: 'rgba(0,0,0,.24)',
              fontSize: '12px',
              lineHeight: 1.6,
            }}
          >
            {this.state.error.message || 'Unknown application error'}
          </pre>
          <details style={{ marginTop: '14px', color: '#AAB7C9', fontSize: '11px' }}>
            <summary style={{ cursor: 'pointer' }}>Technical component trace</summary>
            <pre style={{ marginTop: '8px', maxHeight: '180px', overflow: 'auto', whiteSpace: 'pre-wrap' }}>
              {this.state.componentStack || 'No React component trace was provided.'}
            </pre>
          </details>
          <button
            type="button"
            onClick={this.handleRetry}
            style={{
              marginTop: '20px',
              width: '100%',
              padding: '13px 18px',
              border: 0,
              borderRadius: '12px',
              color: '#06251D',
              background: 'linear-gradient(100deg, #25D6A0, #62DCEB)',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            Reload Teyra
          </button>
        </section>
      </main>
    );
  }
}
