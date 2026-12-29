import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Something went wrong while loading this view.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; path?: string };
      if (parsed.error && /insufficient permissions/i.test(parsed.error)) {
        readable = `Access denied for ${parsed.path ?? 'this resource'}. Please check your account permissions.`;
      }
    } catch {
      if (error.message) readable = error.message;
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-lg px-4 py-16 text-center">
          <h2 className="font-serif text-2xl font-semibold text-[#0F2A43]">
            Unable to display this page
          </h2>
          <p className="mt-3 text-sm text-[#475569]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded bg-[#0F2A43] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E4F8A]"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
