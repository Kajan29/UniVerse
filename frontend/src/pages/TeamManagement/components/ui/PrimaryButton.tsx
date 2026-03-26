import { ButtonHTMLAttributes } from 'react';

type PrimaryButtonVariant = 'slate' | 'orange';

interface PrimaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PrimaryButtonVariant;
}

export default function PrimaryButton(props: PrimaryButtonProps) {
  const { className = '', children, variant = 'slate', ...rest } = props;
  const variantClass =
    variant === 'orange'
      ? 'bg-orange-500 text-white hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-200'
      : 'bg-slate-950 text-white hover:bg-slate-800 hover:shadow-xl hover:shadow-slate-200';

  return (
    <button
      {...rest}
      className={`
        px-6 py-3 rounded-xl text-xs font-black uppercase tracking-[0.2em]
        transition-all duration-300 transform active:scale-95
        disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed
        ${variantClass}
        flex items-center justify-center gap-2
        ${className}
      `}
    >
      {children}
    </button>
  );
}