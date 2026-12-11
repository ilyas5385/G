import React from 'react';

export function ToggleSwitch({
  checked,
  onChange,
  label,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel ?? label}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-3 min-h-[44px] cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mb-accent)]"
    >
      <span
        className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150"
        style={{
          backgroundColor: checked ? 'var(--mb-accent)' : 'var(--mb-input-border)',
        }}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150 ${
            checked
              ? 'ltr:translate-x-6 rtl:-translate-x-6'
              : 'ltr:translate-x-1 rtl:-translate-x-1'
          }`}
        />
      </span>
      {label ? (
        <span className="text-[15px] font-medium" style={{ color: 'var(--mb-text)' }}>
          {label}
        </span>
      ) : null}
    </button>
  );
}

export function Panel({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl p-5 sm:p-6 ${className}`}
      style={{
        backgroundColor: 'var(--mb-surface)',
        border: '1px solid var(--mb-border)',
      }}
    >
      {children}
    </section>
  );
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  danger = false,
  type = 'button',
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  danger?: boolean;
  type?: 'button' | 'submit';
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl text-[14px] font-semibold whitespace-nowrap shrink-0 transition-opacity duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mb-accent)] ${className}`}
      style={{
        backgroundColor: danger ? 'var(--mb-red)' : 'var(--mb-accent)',
        color: danger ? '#ffffff' : 'var(--mb-accent-fg, #ffffff)',
      }}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  onClick,
  disabled,
  tone = 'default',
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  tone?: 'default' | 'accent' | 'danger';
  className?: string;
}) {
  const color =
    tone === 'danger'
      ? 'var(--mb-red)'
      : tone === 'accent'
        ? 'var(--mb-accent)'
        : 'var(--mb-text)';
  const bg = tone === 'accent' ? 'var(--mb-accent-soft)' : 'var(--mb-surface)';
  const border = tone === 'accent' ? 'transparent' : 'var(--mb-border)';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mb-accent)] ${className}`}
      style={{
        backgroundColor: bg,
        color,
        border: `1px solid ${border}`,
      }}
    >
      {children}
    </button>
  );
}

export function TextInput({
  value,
  onChange,
  placeholder,
  type = 'text',
  autoComplete,
  trailing,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: 'text' | 'password';
  autoComplete?: string;
  trailing?: React.ReactNode;
}) {
  return (
    <div
      className="flex items-center rounded-xl transition-colors focus-within:ring-2 focus-within:ring-[var(--mb-accent)]"
      style={{
        backgroundColor: 'var(--mb-surface-alt)',
        border: '1px solid var(--mb-input-border)',
      }}
    >
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="w-full min-h-[48px] px-3.5 py-2.5 bg-transparent text-[15px] outline-none"
        style={{ color: 'var(--mb-text)' }}
      />
      {trailing ? <div className="pe-1.5 flex items-center">{trailing}</div> : null}
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-6 shadow-2xl"
        style={{
          backgroundColor: 'var(--mb-surface)',
          border: '1px solid var(--mb-border)',
          color: 'var(--mb-text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="w-10 h-1 rounded-full mx-auto mb-4 sm:hidden"
          style={{ backgroundColor: 'var(--mb-input-border)' }}
        />
        <h2 className="text-[18px] font-bold mb-2">{title}</h2>
        {children}
      </div>
    </div>
  );
}
