'use client'

import { ArrowLeft, Loader2, PencilLine } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Answer, GradedQuestion, Quiz } from '@/lib/quiz'
import { AnswerGrid, isAnswered } from './answer-grid'
import { QuestionCard } from './question-card'
import { ResultsSummary } from './results-summary'

type Props = {
  quiz: Quiz
  answers: Record<string, Answer>
  grades: Record<string, GradedQuestion> | null
  grading: boolean
  regenerating: boolean
  onAnswer: (id: string, answer: Answer) => void
  onSubmit: () => void
  onRetake: () => void
  onRegenerate: () => void
  onNewSource: () => void
}

export function QuizSheet({
  quiz,
  answers,
  grades,
  grading,
  regenerating,
  onAnswer,
  onSubmit,
  onRetake,
  onRegenerate,
  onNewSource,
}: Props) {
  const total = quiz.questions.length
  const answeredCount = quiz.questions.filter((question) => isAnswered(answers[question.id])).length
  const unanswered = total - answeredCount
  const locked = grading || grades !== null

  const submitBlock = (
    <div className="flex flex-col gap-2">
      <Button size="lg" className="h-11 text-base" onClick={onSubmit} disabled={locked}>
        {grading ? (
          <>
            <Loader2 className="animate-spin" aria-hidden="true" />
            Grading…
          </>
        ) : (
          <>
            <PencilLine aria-hidden="true" />
            Submit for grading
          </>
        )}
      </Button>
      {unanswered > 0 && !grading && (
        <p className="text-center font-mono text-xs text-muted-foreground">
          {unanswered} unanswered {unanswered === 1 ? 'question' : 'questions'} will be marked wrong
        </p>
      )}
    </div>
  )

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <button
          type="button"
          onClick={onNewSource}
          className="flex w-fit items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Edit source text
        </button>
        <h1 className="text-3xl font-semibold text-balance sm:text-4xl">{quiz.title}</h1>
        {quiz.summary && <p className="max-w-2xl text-pretty leading-relaxed text-muted-foreground">{quiz.summary}</p>}
      </header>

      {grades && (
        <ResultsSummary
          questions={quiz.questions}
          grades={grades}
          regenerating={regenerating}
          onRetake={onRetake}
          onRegenerate={onRegenerate}
          onNewSource={onNewSource}
        />
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="flex flex-col gap-4">
          <h2 className="sr-only">Questions</h2>
          {quiz.questions.map((question, index) => (
            <QuestionCard
              key={question.id}
              question={question}
              number={index + 1}
              answer={answers[question.id]}
              grade={grades?.[question.id]}
              locked={locked}
              onAnswer={(answer) => onAnswer(question.id, answer)}
            />
          ))}
          {!grades && <div className="pt-2 lg:hidden">{submitBlock}</div>}
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-6 flex flex-col gap-4">
            <div className="flex items-baseline justify-between font-mono text-xs text-muted-foreground">
              <span>Progress</span>
              <span className="tabular-nums text-foreground">
                {answeredCount}/{total}
              </span>
            </div>
            <div
              className="h-1 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label="Questions answered"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={answeredCount}
            >
              <div
                className="h-full bg-primary transition-[width] duration-300"
                style={{ width: `${(answeredCount / total) * 100}%` }}
              />
            </div>
            <AnswerGrid questions={quiz.questions} answers={answers} grades={grades} />
            {!grades && submitBlock}
          </div>
        </aside>
      </div>
    </div>
  )
}

export function GeneratingSheet({ count }: { count: number }) {
  return (
    <div className="flex flex-col gap-6" role="status" aria-live="polite">
      <div className="flex flex-col gap-3">
        <p className="flex items-center gap-2 font-mono text-xs tracking-widest text-primary uppercase">
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          Writing {count} questions from your text
        </p>
        <div className="h-9 w-2/3 animate-pulse rounded-md bg-muted" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
      </div>
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6"
          style={{ animationDelay: `${index * 120}ms` }}
        >
          <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
          <div className="flex flex-col gap-3 pl-12">
            {Array.from({ length: 4 }).map((__, optionIndex) => (
              <div key={optionIndex} className="flex items-center gap-3">
                <span className="h-7 w-9 rounded-[50%] border-[1.5px] border-primary/30" />
                <span className="h-4 w-1/2 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
