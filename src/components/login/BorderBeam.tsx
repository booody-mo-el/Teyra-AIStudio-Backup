import { useReducedMotion } from 'motion/react';

interface BorderBeamProps {
  className?: string;
}

/**
 * Adapted from 21st.dev / Magic UI BorderBeam component.
 * Renders a restrained traveling mint-to-cyan-to-violet border gleam around the terminal card.
 */
export function BorderBeam({ className = '' }: BorderBeamProps) {
  const reduced = Boolean(useReducedMotion());

  if (reduced) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 rounded-[inherit] p-[1px] overflow-hidden ${className}`}
      style={{
        WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
        WebkitMaskComposite: 'xor',
        maskComposite: 'exclude',
      }}
    >
      <div
        className="absolute -inset-[120%] teyra-border-spin opacity-65"
        style={{
          background:
            'conic-gradient(from 0deg at 50% 50%, transparent 0deg, transparent 255deg, rgba(37, 214, 160, 0.75) 295deg, rgba(98, 220, 235, 0.85) 330deg, rgba(131, 102, 242, 0.55) 352deg, transparent 360deg)',
        }}
      />
    </div>
  );
}
