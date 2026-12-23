interface FreshVisionLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', { box: string; icon: string }> = {
  sm: { box: 'h-8 w-8 rounded-lg', icon: 'h-4 w-4' },
  md: { box: 'h-12 w-12 rounded-xl', icon: 'h-6 w-6' },
  lg: { box: 'h-20 w-20 rounded-2xl', icon: 'h-10 w-10' },
};

export function FreshVisionLogo({
  size = 'sm',
  className = '',
}: FreshVisionLogoProps) {
  const { box, icon } = SIZE_CLASSES[size];

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center bg-[#166534] text-white shadow-sm ${box} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={icon}
      >
        {/* Subtle camera scan frame corners */}
        <path d="M4 8V6a2 2 0 0 1 2-2h2" />
        <path d="M16 4h2a2 2 0 0 1 2 2v2" />
        <path d="M20 16v2a2 2 0 0 1-2 2h-2" />
        <path d="M8 20H6a2 2 0 0 1-2-2v-2" />
        {/* Fresh botanical leaf inside viewfinder */}
        <path d="M16.5 7.5c-4.4 0-7.5 2.4-8.3 6.8 4.4-.2 7.5-2.7 8.3-6.8Z" />
        <path d="M8.2 14.3 12.6 10.6" />
      </svg>
    </div>
  );
}
