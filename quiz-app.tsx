'use client'

import { useState, useTransition } from 'react'
import { generateQuiz, gradeShortAnswers } from '@/app/actions'
import type { Answer, GenerateRequest, GradedQuestion, Quiz } from '@/lib/quiz'
import { GeneratingSheet, QuizSheet } from './quiz-sheet'
import { SourceForm } from './source-form'

const DEFAULT_REQUEST: GenerateRequest = {
  source: '',
  count: 10,
  difficulty: 'medium',
  types: ['multiple_choice', 'true_false', 'short_answer'],
}

export function QuizApp() {
  const [request, setRequest] = useState<GenerateRequest>(DEFAULT_REQUEST)
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [answers, setAnswers] = useState<Record<string, Answer>>({})
  const [grades, setGrades] = useState<Record<string, GradedQuestion> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState(true)
  const [generating, startGenerating] = useTransition()
  const [grading, startGrading] = useTransition()

  function scrollTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function generate(next: GenerateRequest) {
    setRequest(next)
    setError(null)
    startGenerating(async () => {
      const result = await generateQuiz(next)
      if (!result.ok) {
        setError(result.error)
        setEditing(true)
        return
      }
      setQuiz(result.data)
      setAnswers({})
      setGrades(null)
      setEditing(false)
      scrollTop()
    })
  }

  function submit() {
    if (!quiz) return
    startGrading(async () => {
      const local: Record<string, GradedQuestion> = {}
      const shortAnswers = []

      for (const question of quiz.questions) {
        const answer = answers[question.id]
        if (question.type === 'short_answer') {
          shortAnswers.push({
            id: question.id,
            prompt: question.prompt,
            acceptedAnswers: question.acceptedAnswers,
            response: answer?.kind === 'text' ? answer.value : '',
          })
        } else {
          const correct = answer?.kind === 'choice' && answer.index === question.correctIndex
          local[question.id] = { id: question.id, correct, feedback: '' }
        }
      }

      if (shortAnswers.length > 0) {
        const result = await gradeShortAnswers(shortAnswers)
        if (result.ok) {
          for (const grade of result.data) local[grade.id] = grade
        } else {
          for (const item of shortAnswers) {
            local[item.id] = { id: item.id, correct: false, feedback: 'Could not be graded.' }
          }
        }
      }

      setGrades(local)
      scrollTop()
    })
  }

  function retake() {
    setAnswers({})
    setGrades(null)
    scrollTop()
  }

  const showForm = editing || !quiz

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6 lg:py-12">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-primary pb-4">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="flex gap-1">
            <span className="h-4 w-5 rounded-[50%] bg-foreground" />
            <span className="h-4 w-5 rounded-[50%] border-[1.5px] border-primary" />
            <span className="h-4 w-5 rounded-[50%] border-[1.5px] border-primary" />
          </span>
          <span className="font-mono text-sm font-semibold tracking-widest uppercase">Answer Sheet</span>
        </div>
        <p className="font-mono text-xs text-muted-foreground">Any text → a graded quiz</p>
      </header>

      <main className="flex flex-col gap-10">
        {generating && !showForm ? (
          <GeneratingSheet count={request.count} />
        ) : showForm ? (
          <>
            <div className="flex max-w-2xl flex-col gap-3">
              <h1 className="text-4xl font-semibold text-balance sm:text-5xl">
                Paste what you&apos;re studying. Get tested on it.
              </h1>
              <p className="text-pretty text-lg leading-relaxed text-muted-foreground">
                Drop in notes, an article, or a chapter. We&apos;ll write questions grounded in your text, then grade
                every answer — including written ones — with explanations for anything you miss.
              </p>
            </div>
            <SourceForm initial={request} pending={generating} error={error} onSubmit={generate} />
          </>
        ) : (
          quiz && (
            <QuizSheet
              quiz={quiz}
              answers={answers}
              grades={grades}
              grading={grading}
              regenerating={generating}
              onAnswer={(id, answer) => setAnswers((current) => ({ ...current, [id]: answer }))}
              onSubmit={submit}
              onRetake={retake}
              onRegenerate={() => generate(request)}
              onNewSource={() => {
                setEditing(true)
                scrollTop()
              }}
            />
          )
        )}
      </main>
    </div>
  )
}
