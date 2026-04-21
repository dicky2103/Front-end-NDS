interface ButtonProps {
  children?: React.ReactNode
  disabled?: boolean
  onClick?: () => void
  variant?: 'primary' | 'secondary'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const Button = ({ children, disabled = false, onClick, variant = 'primary', size = 'md', className = '' }: ButtonProps) => {
  const sizeClasses = size === 'sm'
    ? 'px-3 py-2 text-sm'
    : size === 'md'
      ? 'px-5 py-4 text-lg'
      : 'px-4 py-3 text-base'

  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`${variant === 'primary'
        ? disabled
          ? 'bg-gray-600 text-white' // Custom gray background when disabled 
          : 'bg-blue-700 text-white hover:bg-blue-800'
        : 'bg-white text-blue-700 border border-primary-blue'} 
        flex gap-2 justify-center items-center disabled:text-gray-400 rounded flex-1 text-center ${sizeClasses} ${className}`}
    >
      {children}
    </button>
  );
};

export default Button;
