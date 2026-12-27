export default function GooglePlayMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path fill="#4285F4" d="M2.6 1.1C1.7.6.9 1.2.9 2.3v19.4c0 1.1.8 1.7 1.7 1.2L13.5 12Z" />
      <path fill="#34A853" d="M2.6 1.1 17.9 8.6 13.5 12Z" />
      <path fill="#FBBC04" d="m17.9 8.6 3.8 2.2c.9.5.9 1.9 0 2.4l-3.8 2.2L13.5 12Z" />
      <path fill="#EA4335" d="M2.6 22.9 13.5 12l4.4 3.4Z" />
    </svg>
  );
}
