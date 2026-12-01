
import { LoaderCircle } from 'lucide-react'

function Button({
  children,
  variant = 'primary',
  size = 'medium',
  loading = false,
  disabled = false,
  onClick,
  type = 'button',
  className = ''
}) {
  const baseStyles =
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50'

  const variants = {
    primary: 'bg-teal-600 text-white hover:bg-teal-700 shadow-sm',
    secondary: 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
    outline: 'border border-teal-600 text-teal-700 hover:bg-teal-50',
    danger: 'bg-rose-600 text-white hover:bg-rose-700',
  }

  const sizes = {
    small: 'px-4 py-2 text-xs',
    medium: 'px-5 py-3 text-sm',
    large: 'px-7 py-4 text-base',
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {loading && <LoaderCircle size={17} className="animate-spin" />}
      {children}
    </button>
  )
}

export default Button
