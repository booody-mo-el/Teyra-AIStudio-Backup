import { useState } from 'react';
import type { BarDigitsPhase } from './BarBuiltDigits';

export interface IntroDiagnosticState {
  requested: boolean;
  triggerReason: 'first-visit' | 'query-param' | 'settings-replay' | 'session-seen';
  mounted: boolean;
  phase: BarDigitsPhase | 'idle';
  completed: boolean;
  skipped: boolean;
}

interface IntroDevDiagnosticProps {
  diagnostic: IntroDiagnosticState;
}

/**
 * Development-only diagnostic HUD for verifying the 404 intro lifecycle and state machine.
 * Automatically omitted in production builds via import.meta.env.DEV.
 */
export function IntroDevDiagnostic({ diagnostic }: IntroDevDiagnosticProps) {
  const [collapsed, setCollapsed] = useState(false);

  if (!import.meta.env.DEV) {
    return null;
  }

  return (
    <aside
      dir="ltr"
      aria-label="Intro Dev Diagnostic"
      className="fixed bottom-4 start-4 z-[120] max-w-[270px] rounded-xl border border-[#25D6A0]/35 bg-[#0B1220]/92 px-3.5 py-2.5 text-[11px] font-mono text-[#E9FFF8] shadow-xl"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-semibold text-[#25D6A0]">DEV · INTRO LIFECYCLE</span>
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="text-[10px] text-[#AAB7C9] hover:text-white underline"
        >
          {collapsed ? 'expand' : 'hide'}
        </button>
      </div>

      {!collapsed && (
        <dl className="mt-2 space-y-1 border-t border-white/10 pt-2 tabular-nums">
          <div className="flex justify-between gap-4">
            <dt className="text-[#AAB7C9]">requested</dt>
            <dd className={diagnostic.requested ? 'text-[#25D6A0]' : 'text-[#AAB7C9]'}>
              {String(diagnostic.requested)} ({diagnostic.triggerReason})
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#AAB7C9]">mounted</dt>
            <dd className={diagnostic.mounted ? 'text-[#62DCEB]' : 'text-[#AAB7C9]'}>
              {String(diagnostic.mounted)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#AAB7C9]">phase</dt>
            <dd className="text-[#E9FFF8]">{diagnostic.phase}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#AAB7C9]">completed</dt>
            <dd className={diagnostic.completed ? 'text-[#25D6A0]' : 'text-[#AAB7C9]'}>
              {String(diagnostic.completed)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#AAB7C9]">skipped</dt>
            <dd className={diagnostic.skipped ? 'text-[#E9A23B]' : 'text-[#AAB7C9]'}>
              {String(diagnostic.skipped)}
            </dd>
          </div>
        </dl>
      )}
    </aside>
  );
}
