import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { FirestoreErrorInfo } from '../firebase';

interface FirebaseErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  FirebaseErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): FirebaseErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let parsedInfo: FirestoreErrorInfo | null = null;
    if (this.state.error?.message) {
      try {
        const candidate = JSON.parse(
          this.state.error.message
        ) as Partial<FirestoreErrorInfo>;
        if (candidate && typeof candidate.error === 'string') {
          parsedInfo = candidate as FirestoreErrorInfo;
        }
      } catch {
        // Not a serialized FirestoreErrorInfo
      }
    }

    const displayMessage = parsedInfo
      ? `Terjadi kendala akses database (${parsedInfo.operationType}${parsedInfo.path ? ` · ${parsedInfo.path}` : ''}): ${parsedInfo.error}`
      : this.state.error?.message ||
        'Terjadi kesalahan tak terduga saat memuat data aplikasi.';

    const isPermissionError =
      displayMessage.toLowerCase().includes('missing or insufficient permissions') ||
      displayMessage.toLowerCase().includes('permission-denied');

    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 text-slate-900">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-red-200 shadow-lg p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-red-50 text-red-700 shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold text-slate-900">
                Gangguan Sinkronisasi Data
              </h1>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed break-words">
                {displayMessage}
              </p>
              {isPermissionError && (
                <p className="mt-2 text-xs text-red-700 bg-red-50 border border-red-100 rounded-lg p-2.5 leading-relaxed">
                  Izin akses Firestore ditolak. Pastikan Anda masuk menggunakan akun Admin Dinkes yang terotorisasi dan aturan keamanan <code className="font-mono">firestore.rules</code> terbaru telah dipublikasikan ke proyek Firebase.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new Event('firebase-error-reset'));
                this.setState({ hasError: false, error: null });
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Coba Lanjutkan
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
