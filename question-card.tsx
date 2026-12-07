'use client'

import { Check, Quote, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type Answer, type GradedQuestion, type Question, QUESTION_TYPE_LABELS } from '@/lib/quiz'
import { Bubble, type BubbleState, optionLetter } from './bubble'

type Props = {
  question: Question
  number: number
  answer: Answer | undefined
  grade: GradedQuestion | undefined
  locked: boolean
  onAnswer: (answer: Answer) => void
}

export function QuestionCard({ question, number, answer, grade, locked, onAnswer }: Props) {
  const graded = grade !== undefined
  const promptId = `${question.id}-prompt`

  return (
    <article
      id={question.id}
      aria-labelledby={promptId}
      className={cn(
        'relative scroll-mt-24 rounded-lg border bg-card p-5 sm:p-6',
        graded && !grade.correct ? 'border-mark/40' : 'border-border',
      )}
    >
      <header className="flex items-start gap-4">
        <span className="font-mono text-2xl leading-none font-semibold text-primary tabular-nums">
          {String(number).padStart(2, '0')}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-mono text-[0.7rem] tracking-widest text-muted-foreground uppercase">
            {QUESTION_TYPE_LABELS[question.type]}
          </span>
          <h3 id={promptId} className="text-pretty text-lg leading-snug font-medium">
            {question.type === 'true_false' && (
              <span className="sr-only">True or false: </span>
            )}
            {question.prompt}
          </h3>
        </div>
        {graded && <GradeMark correct={grade.correct} />}
      </header>

      <div className="mt-5 sm:pl-12">
        {question.type === 'short_answer' ? (
          <ShortAnswerInput
            question={question}
            value={answer?.kind === 'text' ? answer.value : ''}
            locked={locked}
            graded={graded}
            correct={grade?.correct}
            onChange={(value) => onAnswer({ kind: 'text', value })}
          />
        ) : (
          <ChoiceOptions
            question={question}
            selected={answer?.kind === 'choice' ? answer.index : undefined}
            locked={locked}
            graded={graded}
            onSelect={(index) => onAnswer({ kind: 'choice', index })}
          />
        )}

        {graded && <Feedback question={question} grade={grade} />}
      </div>
    </article>
  )
}

function GradeMark({ correct }: { correct: boolean }) {
  return (
    <span
      className={cn(
        'flex size-9 shrink-0 -rotate-6 items-center justify-center rounded-full border-2',
        correct ? 'border-primary text-primary' : 'border-mark text-mark',
      )}
    >
      {correct ? <Check className="size-5" strokeWidth={3} /> : <X className="size-5" strokeWidth={3} />}
      <span className="sr-only">{correct ? 'Correct' : 'Incorrect'}</span>
    </span>
  )
}

function ChoiceOptions({
  question,
  selected,
  locked,
  graded,
  onSelect,
}: {
  question: Question
  selected: number | undefined
  locked: boolean
  graded: boolean
  onSelect: (index: number) => void
}) {
  return (
    <div role="radiogroup" aria-labelledby={`${question.id}-prompt`} className="flex flex-col gap-1.5">
      {question.options.map((option, index) => {
        const isSelected = selected === index
        const isCorrect = question.correctIndex === index
        let state: BubbleState = isSelected ? 'filled' : 'empty'
        if (graded) {
          if (isCorrect) state = isSelected ? 'correct' : 'missed'
          else if (isSelected) state = 'incorrect'
        }
        const letter = question.type === 'true_false' ? option.charAt(0) : optionLetter(index)

        return (
          <label
            key={index}
            className={cn(
              'flex items-center gap-3 rounded-md px-2 py-2 text-base leading-relaxed transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/40',
              !locked && 'cursor-pointer hover:bg-muted',
              graded && isCorrect && 'bg-secondary',
            )}
          >
            <input
              type="radio"
              name={question.id}
              value={index}
              checked={isSelected}
              disabled={locked}
              onChange={() => onSelect(index)}
              className="sr-only"
            />
            <Bubble label={letter} state={state} />
            <span className={cn(graded && isSelected && !isCorrect && 'text-mark')}>
              {option}
              {graded && isCorrect && <span className="sr-only"> (correct answer)</span>}
              {graded && isSelected && <span className="sr-only"> (your answer)</span>}
            </span>
          </label>
        )
      })}
    </div>
  )
}

function ShortAnswerInput({
  question,
  value,
  locked,
  graded,
  correct,
  onChange,
}: {
  question: Question
  value: string
  locked: boolean
  graded: boolean
  correct: boolean | undefined
  onChange: (value: string) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={`${question.id}-input`} className="sr-only">
        Your answer
      </label>
      <input
        id={`${question.id}-input`}
        type="text"
        autoComplete="off"
        maxLength={300}
        value={value}
        readOnly={locked}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Write your answer"
        className={cn(
          'h-11 w-full border-0 border-b-2 bg-transparent px-1 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring',
          graded ? (correct ? 'border-primary' : 'border-mark text-mark') : 'border-input',
        )}
      />
      {graded && !correct && (
        <p className="text-sm text-muted-foreground">
          Accepted: <span className="font-medium text-foreground">{question.acceptedAnswers.join(' · ')}</span>
        </p>
      )}
    </div>
  )
}

function Feedback({ question, grade }: { question: Question; grade: GradedQuestion }) {
  const showGraderNote = question.type === 'short_answer' && grade.feedback
  return (
    <div className="mt-4 flex flex-col gap-3 border-t border-dashed border-border pt-4 text-sm leading-relaxed">
      {showGraderNote && (
        <p className={cn('font-medium', grade.correct ? 'text-primary' : 'text-mark')}>{grade.feedback}</p>
      )}
      {question.explanation && <p className="text-pretty text-foreground">{question.explanation}</p>}
      {question.sourceQuote && (
        <blockquote className="flex gap-2 text-muted-foreground italic">
          <Quote className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{question.sourceQuote}</span>
        </blockquote>
      )}
    </div>
  )
}
