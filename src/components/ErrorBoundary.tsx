import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let displayMsg = error.message;
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && parsed.error) {
        displayMsg = `Error de permisos o conexión en Firestore (${parsed.operationType} · ${parsed.path || 'colección'}): ${parsed.error}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: displayMsg };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-ivory flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-warmBorder rounded-3xl p-8 text-center shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-full bg-cream border border-warmBorder flex items-center justify-center mx-auto text-goldDark">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="font-editorial text-3xl font-semibold text-espresso">
              Ocurrió un inconveniente
            </h2>
            <p className="text-sm text-mocha/85 leading-relaxed">
              {this.state.message || 'No pudimos completar la operación solicitada.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-espresso text-gold text-xs uppercase tracking-[0.2em] font-semibold hover:bg-mocha transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Recargar aplicación</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
