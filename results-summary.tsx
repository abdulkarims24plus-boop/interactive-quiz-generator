import { FilePlus2, RefreshCw, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { QUESTION_TYPE_LABELS, type GradedQuestion, type Question, type QuestionType } from '@/lib/quiz'

type Props = {
  questions: Question[]
  grades: Record<string, GradedQuestion>
  regenerating: boolean
  onRetake: () => void
  onRegenerate: () => void
  onNewSource: () => void
}

function verdict(percent: number) {
  if (percent === 100) return 'Perfect paper.'
  if (percent >= 80) return 'Strong grasp of the material.'
  if (percent >= 60) return 'Solid start — review the misses below.'
  return 'Worth another read before retaking.'
}

export function ResultsSummary({ questions, grades, regenerating, onRetake, onRegenerate, onNewSource }: Props) {
  const correct = questions.filter((question) => grades[question.id]?.correct).length
  const total = questions.length
  const percent = Math.round((correct / total) * 100)

  const byType = (Object.keys(QUESTION_TYPE_LABELS) as QuestionType[])
    .map((type) => {
      const ofType = questions.filter((question) => question.type === type)
      return {
        type,
        total: ofType.length,
        correct: ofType.filter((question) => grades[question.id]?.correct).length,
      }
    })
    .filter((row) => row.total > 0)

  return (
    <section
      aria-labelledby="score-heading"
      className="flex flex-col gap-6 rounded-lg border border-border bg-card p-6 sm:flex-row sm:items-center sm:gap-8 animate-in fade-in slide-in-from-top-2 duration-500"
    >
      <div className="flex items-center gap-6">
        <div
          className="flex size-28 shrink-0 -rotate-6 flex-col items-center justify-center rounded-full border-[3px] border-mark text-mark"
          aria-hidden="true"
        >
          <span className="font-mono text-3xl leading-none font-semibold tabular-nums">
            {correct}/{total}
          </span>
          <span className="mt-1 font-mono text-sm tabular-nums">{percent}%</span>
        </div>
        <div className="flex flex-col gap-1">
          <h2 id="score-heading" className="text-2xl font-semibold text-balance">
            <span className="sr-only">{`Score: ${correct} of ${total}, ${percent} percent. `}</span>
            {verdict(percent)}
          </h2>
          <dl className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
            {byType.map((row) => (
              <div key={row.type} className="flex gap-1">
                <dt>{QUESTION_TYPE_LABELS[row.type]}</dt>
                <dd className="tabular-nums text-foreground">
                  {row.correct}/{row.total}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 sm:ml-auto sm:flex-col sm:items-stretch">
        <Button onClick={onRetake}>
          <RotateCcw aria-hidden="true" />
          Retake
        </Button>
        <Button variant="outline" onClick={onRegenerate} disabled={regenerating}>
          <RefreshCw className={regenerating ? 'animate-spin' : undefined} aria-hidden="true" />
          New questions
        </Button>
        <Button variant="ghost" onClick={onNewSource}>
          <FilePlus2 aria-hidden="true" />
          Different text
        </Button>
      </div>
    </section>
  )
}
