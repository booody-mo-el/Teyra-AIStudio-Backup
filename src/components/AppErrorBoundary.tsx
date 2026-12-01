import { Component, type ErrorInfo, type ReactNode } from 'react';
import type { Language } from '../types/atm';

interface AppErrorBoundaryProps {
  children: ReactNode;
  lang?: Language;
  onResetSession?: () => void;
}

interface AppErrorBoundaryState {
  error: Error | null;
  componentStack: string;
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { error: null, componentStack: '' };

  static getDerivedStateFromError(error: Error): Partial<AppErrorBoundaryState> {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Teyra] Application error boundary caught:', error, info.componentStack);
    this.setState({ componentStack: info.componentStack ?? '' });
  }

  private handleRecover = () => {
    this.setState({ error: null, componentStack: '' });
    if (this.props.onResetSession) {
      this.props.onResetSession();
    } else {
      window.location.reload();
    }
  };

  render() {
    if (!this.state.error) return this.props.children;
    const isAr = this.props.lang === 'ar';
    return (
      <main
        dir={isAr ? 'rtl' : 'ltr'}
        className="min-h-screen bg-[#F4F7FB] dark:bg-[#0B1220] text-[#142238] dark:text-[#F4F7FB] flex items-center justify-center p-6"
      >
        <section
          role="alert"
          className="max-w-lg w-full rounded-2xl bg-white dark:bg-[#142238] border border-[#DCE4ED] dark:border-[#2A3A50] p-7 space-y-4 shadow-xl"
        >
          <div className="text-xs font-bold tracking-[0.18em] text-[#087E65] dark:text-[#25D6A0]">
            TEYRA
          </div>
          <h1 className="text-xl font-bold">
            {isAr ? 'حدث خطأ غير متوقع في واجهة تييرا' : 'We hit an unexpected terminal error'}
          </h1>
          <p className="text-xs text-[#526078] dark:text-[#AAB7C9] leading-relaxed">
            {isAr
              ? 'تم حفظ حالة المحاكاة بأمان ولم تتغير بيانات حسابك. يمكنك إعادة الضبط والمتابعة فوراً.'
              : 'Your simulation state is safe and your account data has not changed. Reset the terminal session to return to the login screen.'}
          </p>
          <pre className="overflow-x-auto whitespace-pre-wrap break-words p-3 rounded-xl bg-[#F4F7FB] dark:bg-[#0B1220]/70 border border-[#DCE4ED] dark:border-[#2A3A50] text-[#E45D65] text-xs font-mono">
            {this.state.error.message || 'Unknown application error'}
          </pre>
          {this.state.componentStack && (
            <details className="text-[11px] text-[#526078] dark:text-[#AAB7C9]">
              <summary className="cursor-pointer font-medium">
                {isAr ? 'التفاصيل التقنية' : 'Technical component trace'}
              </summary>
              <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap font-mono text-[10px] opacity-85">
                {this.state.componentStack}
              </pre>
            </details>
          )}
          <button
            type="button"
            onClick={this.handleRecover}
            className="w-full px-5 py-2.5 text-xs font-bold text-[#0B1220] bg-[#25D6A0] rounded-xl hover:bg-[#1fc290] transition-colors"
          >
            {this.props.onResetSession
              ? isAr
                ? 'العودة إلى شاشة الدخول'
                : 'Return to Login'
              : isAr
                ? 'إعادة تحميل تييرا'
                : 'Reload Teyra'}
          </button>
        </section>
      </main>
    );
  }
}
