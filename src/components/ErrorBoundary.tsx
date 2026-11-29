import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("VeilGuard UI boundary caught error:", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F6F7F9] p-6 text-slate-900">
          <div className="w-full max-w-md rounded-xl border border-rose-200 bg-white p-6 text-center shadow-lg">
            <AlertTriangle className="mx-auto mb-3 h-8 w-8 text-rose-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Something went wrong
            </h2>
            <p className="mt-1.5 text-xs text-slate-600">
              {this.state.error.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reload VeilGuard</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
