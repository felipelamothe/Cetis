import { type VariantProps, cva } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-control font-extrabold transition-colors disabled:cursor-not-allowed disabled:opacity-60',
  {
    variants: {
      variant: {
        primary: 'bg-coral-strong text-white hover:bg-coral-dark',
        secondary:
          'border border-line-strong bg-surface text-coral-dark hover:bg-coral-wash active:bg-coral-soft',
        link: 'text-coral-dark underline underline-offset-4 hover:text-ink',
      },
      size: {
        md: 'min-h-touch px-5 text-base',
        /** El tamaño de /pro: 52 px. */
        lg: 'min-h-touch-pro px-6 text-lg',
      },
      block: { true: 'w-full' },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    /** Aplica el estilo al hijo, p. ej. un <Link>, sin anidar un botón. */
    asChild?: boolean;
  };

export function Button({
  className,
  variant,
  size,
  block,
  asChild = false,
  type = 'button',
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size, block }), className);
  if (asChild) return <Slot.Root className={classes} {...props} />;
  return <button type={type} className={classes} {...props} />;
}
