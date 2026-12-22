import React from 'react';
import { logger } from '../../utils/logger';

/**
 * Reusable React ErrorBoundary
 *
 * Catches rendering errors in subtrees and displays a tactical recovery UI
 * with optional cache/SW reset on hard failure.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    logger.error('ErrorBoundary', 'Uncaught subtree error', error, errorInfo);
  }

  handleReset = () => {
    if (this.props.onReset) {
      this.setState({ hasError: false, error: null });
      this.props.onReset();
      return;
    }

    if (this.props.soft) {
      this.setState({ hasError: false, error: null });
      return;
    }

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        regs.forEach((r) => r.unregister());
      });
    }
    if (typeof window !== 'undefined' && 'caches' in window) {
      caches.keys().then((names) => names.forEach((n) => caches.delete(n)));
    }
    window.location.href = '/app.html?v=' + Date.now();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            height: this.props.compact ? '100%' : '100vh',
            minHeight: this.props.compact ? 260 : undefined,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#0b1325',
            color: '#fff',
            fontFamily: 'Outfit, sans-serif',
            textAlign: 'center',
            padding: 20,
          }}
        >
          <div style={{ fontSize: this.props.compact ? 36 : 56 }}>⚠️</div>
          <h2 style={{ marginTop: 14, color: '#FF9933', fontSize: this.props.compact ? 16 : 22 }}>
            {this.props.title || 'Tactical System Interrupted'}
          </h2>
          <p style={{ color: '#7a8fa8', maxWidth: 400, marginTop: 8, fontSize: 13 }}>
            {this.props.subtitle || 'An unexpected error occurred. Click below to recover.'}
          </p>
          {this.state.error?.message && (
            <pre
              style={{
                color: '#f87171',
                fontSize: 11,
                fontFamily: 'monospace',
                maxWidth: '90vw',
                overflow: 'auto',
                marginTop: 10,
              }}
            >
              {this.state.error.message}
            </pre>
          )}
          <button
            type="button"
            onClick={this.handleReset}
            style={{
              marginTop: 22,
              padding: '10px 22px',
              background: '#FF9933',
              color: '#000',
              border: 'none',
              borderRadius: 10,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            {this.props.actionLabel || (this.props.soft ? 'Retry View' : 'Reboot Command Center')}
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
