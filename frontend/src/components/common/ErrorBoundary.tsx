import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from '@/components/common/ClinicalStates';

interface Props {
  children: ReactNode;
  routeLabel?: string;
  resetKey?: string;
}

interface State {
  hasError: boolean;
  message: string;
  failedKey?: string;
}

export class ClinicalErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering exception occurred.',
    };
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    if (state.hasError && props.resetKey && state.failedKey && props.resetKey !== state.failedKey) {
      return { hasError: false, message: '', failedKey: undefined };
    }
    return null;
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('CardioSentinel UI boundary caught error:', error, info);
    if (this.props.resetKey) {
      this.setState({ failedKey: this.props.resetKey });
    }
  }

  render() {
    if (this.state.hasError) {
      const title = this.props.routeLabel
        ? `${this.props.routeLabel} Recovery`
        : 'Clinical Workspace Recovery';
      return (
        <div className="p-6">
          <ErrorState
            title={title}
            message={this.state.message}
            onRetry={() => this.setState({ hasError: false, message: '', failedKey: undefined })}
          />
        </div>
      );
    }
    return this.props.children;
  }
}
