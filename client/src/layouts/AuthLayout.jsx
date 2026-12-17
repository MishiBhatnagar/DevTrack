import { Logo } from './AppLayout';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950 px-4 py-12">
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.35]"
        style={{ background: 'radial-gradient(600px circle at 50% 0%, rgba(124,108,242,0.18), transparent 60%)' }}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="card p-6 sm:p-7">
          <h1 className="text-lg font-semibold text-ink-100">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-ink-400">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-5 text-center text-sm text-ink-400">{footer}</div>}
      </div>
    </div>
  );
}
