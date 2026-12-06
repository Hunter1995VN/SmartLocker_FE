/**
 * Biểu tượng "Mở tạm" cùng phong cách với CheckInIcon3D / CheckOutIcon3D:
 * tủ có cửa hé mở và mũi tên hai chiều (lấy ra / bỏ vào).
 */
export function TempOpenIcon3D({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <defs>
        <linearGradient id="tempOpenGrad" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fbbf24" />
          <stop offset="1" stopColor="#d97706" />
        </linearGradient>
      </defs>
      {/* Khung tủ */}
      <rect x="14" y="10" width="36" height="44" rx="4" fill="#0f172a" stroke="url(#tempOpenGrad)" strokeWidth="2.5" />
      <line x1="14" y1="24" x2="50" y2="24" stroke="#334155" strokeWidth="1.5" />
      <line x1="14" y1="38" x2="50" y2="38" stroke="#334155" strokeWidth="1.5" />
      {/* Cửa ngăn giữa hé mở */}
      <path d="M50 24 L58 21 L58 41 L50 38 Z" fill="#fbbf24" fillOpacity="0.25" stroke="#fbbf24" strokeWidth="1.5" strokeLinejoin="round" />
      {/* Mũi tên hai chiều: lấy ra / bỏ vào */}
      <path d="M21 31 L43 31" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
      <path d="M26 27 L20 31 L26 35 Z" fill="#fbbf24" />
      <path d="M38 27 L44 31 L38 35 Z" fill="#fbbf24" />
      <circle cx="44" cy="17" r="1.5" fill="#fbbf24" />
      <circle cx="44" cy="45" r="1.5" fill="#fbbf24" />
    </svg>
  );
}
