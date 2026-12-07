import { cn } from '@/lib/utils'

export type BubbleState = 'empty' | 'filled' | 'correct' | 'incorrect' | 'missed'

const stateClasses: Record<BubbleState, string> = {
  empty: 'border-primary/60 bg-card text-primary',
  filled: 'border-foreground bg-foreground text-background',
  correct: 'border-primary bg-primary text-primary-foreground',
  incorrect: 'border-mark bg-mark text-mark-foreground line-through',
  missed: 'border-primary border-dashed bg-secondary text-secondary-foreground',
}

export function Bubble({
  label,
  state,
  size = 'md',
  className,
}: {
  label: string
  state: BubbleState
  size?: 'sm' | 'md'
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[50%] border-[1.5px] font-mono font-semibold transition-colors duration-150',
        size === 'md' ? 'h-7 w-9 text-xs' : 'h-4 w-5 text-[0.6rem]',
        stateClasses[state],
        className,
      )}
    >
      {label}
    </span>
  )
}

export function optionLetter(index: number) {
  return String.fromCharCode(65 + index)
}
