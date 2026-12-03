interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'h-7 w-7' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="28" height="28" rx="7" fill="currentColor" fillOpacity="0.14" />
      <path
        d="M16 7L23.5 10.2V15.8C23.5 20.4 20.3 24.4 16 25.6C11.7 24.4 8.5 20.4 8.5 15.8V10.2L16 7Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <rect x="13" y="13.5" width="6" height="5" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M16 11.5V13.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
