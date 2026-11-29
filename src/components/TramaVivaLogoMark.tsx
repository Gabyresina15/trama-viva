export function TramaVivaLogoMark({
  className = "h-10 w-10",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="64" height="64" rx="16" fill="#191310" />
      <path
        d="M32 4.5L33.4 8.1L37 9.5L33.4 10.9L32 14.5L30.6 10.9L27 9.5L30.6 8.1L32 4.5Z"
        fill="#F5EBE0"
      />
      <path
        d="M32 15L51 34L32 53L13 34L32 15Z"
        stroke="#8E2B1D"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M32 19.5L46.5 34L32 48.5L17.5 34L32 19.5Z"
        fill="#191310"
        stroke="#C85A38"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <line
        x1="23"
        y1="31"
        x2="23"
        y2="37"
        stroke="#C85A38"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <line
        x1="27.5"
        y1="27.5"
        x2="27.5"
        y2="40.5"
        stroke="#F5EBE0"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <line
        x1="32"
        y1="24"
        x2="32"
        y2="44"
        stroke="#F5EBE0"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <line
        x1="36.5"
        y1="27.5"
        x2="36.5"
        y2="40.5"
        stroke="#F5EBE0"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <line
        x1="41"
        y1="31"
        x2="41"
        y2="37"
        stroke="#C85A38"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
