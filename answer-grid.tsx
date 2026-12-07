import { cn } from '@/lib/utils'
import type { Answer, GradedQuestion, Question } from '@/lib/quiz'
import { Bubble, type BubbleState, optionLetter } from './bubble'

type Props = {
  questions: Question[]
  answers: Record<string, Answer>
  grades: Record<string, GradedQuestion> | null
}

export function AnswerGrid({ questions, answers, grades }: Props) {
  return (
    <nav aria-label="Answer sheet" className="rounded-lg border border-border bg-card p-4">
      <p className="mb-3 font-mono text-[0.7rem] tracking-widest text-primary uppercase">Answer sheet</p>
      <ol className="flex flex-col gap-1">
        {questions.map((question, index) => {
          const answer = answers[question.id]
          const grade = grades?.[question.id]
          const answered = isAnswered(answer)
          return (
            <li key={question.id}>
              <a
                href={`#${question.id}`}
                className="flex items-center gap-2 rounded px-1.5 py-1 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span
                  className={cn(
                    'w-5 font-mono text-xs tabular-nums',
                    grade ? (grade.correct ? 'text-primary' : 'text-mark') : 'text-muted-foreground',
                  )}
                >
                  {index + 1}
                </span>
                <span className="sr-only">
                  {`Question ${index + 1}: `}
                  {grade ? (grade.correct ? 'correct' : 'incorrect') : answered ? 'answered' : 'unanswered'}
                </span>
                <span className="flex gap-1" aria-hidden="true">
                  {question.type === 'short_answer' ? (
                    <span
                      className={cn(
                        'h-4 w-[6.5rem] rounded-sm border-b-2',
                        grade
                          ? grade.correct
                            ? 'border-primary bg-primary/15'
                            : 'border-mark bg-mark/10'
                          : answered
                            ? 'border-foreground bg-foreground/80'
                            : 'border-primary/50',
                      )}
                    />
                  ) : (
                    question.options.map((option, optionIndex) => (
                      <Bubble
                        key={optionIndex}
                        size="sm"
                        label={question.type === 'true_false' ? option.charAt(0) : optionLetter(optionIndex)}
                        state={gridBubbleState(question, optionIndex, answer, grade)}
                      />
                    ))
                  )}
                </span>
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export function isAnswered(answer: Answer | undefined) {
  if (!answer) return false
  return answer.kind === 'choice' || answer.value.trim().length > 0
}

function gridBubbleState(
  question: Question,
  optionIndex: number,
  answer: Answer | undefined,
  grade: GradedQuestion | undefined,
): BubbleState {
  const selected = answer?.kind === 'choice' && answer.index === optionIndex
  if (!grade) return selected ? 'filled' : 'empty'
  if (question.correctIndex === optionIndex) return selected ? 'correct' : 'missed'
  return selected ? 'incorrect' : 'empty'
}
