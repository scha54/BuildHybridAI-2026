import * as React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('[Doppelganger ErrorBoundary]', error.message);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-bg-base p-6">
          <div className="max-w-md rounded-2xl border border-accent-rose/30 bg-bg-elevated p-6 text-center shadow-xl">
            <AlertTriangle className="mx-auto h-10 w-10 text-accent-rose" />
            <h1 className="mt-4 text-lg font-semibold text-text-primary">Something went wrong</h1>
            <p className="mt-2 text-sm text-text-muted">{this.state.message}</p>
            <div className="mt-5 flex justify-center gap-3">
              <Button onClick={this.handleReset} variant="secondary">
                <RotateCcw className="h-4 w-4" />
                Try again
              </Button>
              <Button onClick={() => window.location.assign('/')}>Return home</Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
