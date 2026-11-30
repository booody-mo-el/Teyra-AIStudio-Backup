interface TeyraLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  onDark?: boolean;
}

export function TeyraLogo({ size = 'md', showWordmark = true, onDark = false }: TeyraLogoProps) {
  const iconSize = size === 'sm' ? 24 : size === 'lg' ? 34 : 28;
  const wordmarkClass =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0" dir="ltr">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer open circular flow path */}
        <path
          d="M25.5 11.2A11 11 0 1 0 26.8 18"
          stroke={onDark ? '#25D6A0' : '#087E65'}
          strokeWidth="2.75"
          strokeLinecap="round"
          className="dark:stroke-[#25D6A0]"
        />
        {/* Inner forward arc representing continuous movement */}
        <path
          d="M11 16H21.5M21.5 16L18 12.5M21.5 16L18 19.5"
          stroke="#62DCEB"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showWordmark && (
        <span
          className={`font-display font-bold tracking-tight lowercase leading-none ${wordmarkClass} ${
            onDark ? 'text-[#F4F7FB]' : 'text-[#142238] dark:text-[#F4F7FB]'
          }`}
        >
          teyra
          <span className="text-[#25D6A0]">.</span>
        </span>
      )}
    </span>
  );
}
