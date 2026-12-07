'use client'

import { useId, useRef, useState } from 'react'
import { FileText, Loader2, Sparkles, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  type Difficulty,
  type GenerateRequest,
  type QuestionType,
  DIFFICULTIES,
  MAX_SOURCE_CHARS,
  MIN_SOURCE_CHARS,
  QUESTION_TYPES,
  QUESTION_TYPE_LABELS,
} from '@/lib/quiz'
import { SAMPLE_TEXT } from '@/lib/sample-text'
import { Bubble } from './bubble'

const COUNTS = [5, 10, 15] as const

type Props = {
  initial: GenerateRequest
  pending: boolean
  error: string | null
  onSubmit: (request: GenerateRequest) => void
}

export function SourceForm({ initial, pending, error, onSubmit }: Props) {
  const [source, setSource] = useState(initial.source)
  const [count, setCount] = useState(initial.count)
  const [difficulty, setDifficulty] = useState<Difficulty>(initial.difficulty)
  const [types, setTypes] = useState<QuestionType[]>(initial.types)
  const [fileError, setFileError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const textareaId = useId()
  const hintId = useId()

  const length = source.trim().length
  const tooShort = length < MIN_SOURCE_CHARS
  const tooLong = length > MAX_SOURCE_CHARS
  const canSubmit = !pending && !tooShort && !tooLong && types.length > 0

  function toggleType(type: QuestionType) {
    setTypes((current) =>
      current.includes(type) ? current.filter((item) => item !== type) : [...current, type],
    )
  }

  async function handleFile(file: File | undefined) {
    setFileError(null)
    if (!file) return
    if (file.size > 1_000_000) {
      setFileError('That file is too large. Use a plain-text file under 1 MB.')
      return
    }
    const text = await file.text()
    setSource(text.slice(0, MAX_SOURCE_CHARS))
  }

  return (
    <form
      className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]"
      onSubmit={(event) => {
        event.preventDefault()
        if (canSubmit) onSubmit({ source: source.trim(), count, difficulty, types })
      }}
    >
      <section className="flex flex-col gap-3" aria-labelledby={`${textareaId}-label`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <label
            id={`${textareaId}-label`}
            htmlFor={textareaId}
            className="font-mono text-xs font-semibold tracking-widest text-primary uppercase"
          >
            Section 1 — Source material
          </label>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
              <Upload aria-hidden="true" />
              Load file
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setSource(SAMPLE_TEXT)}>
              <FileText aria-hidden="true" />
              Use sample
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept=".txt,.md,.markdown,.csv,text/plain,text/markdown"
              className="sr-only"
              tabIndex={-1}
              aria-label="Load a text file"
              onChange={(event) => {
                void handleFile(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-input bg-card focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30">
          <textarea
            id={textareaId}
            value={source}
            onChange={(event) => setSource(event.target.value)}
            aria-describedby={hintId}
            aria-invalid={tooLong || undefined}
            placeholder="Paste lecture notes, a textbook chapter, an article, meeting notes…"
            className="sheet-lines block min-h-80 w-full resize-y bg-transparent px-5 pt-2 font-sans text-base leading-9 text-foreground outline-none placeholder:text-muted-foreground lg:min-h-[28rem]"
          />
        </div>

        <div id={hintId} className="flex flex-wrap justify-between gap-2 font-mono text-xs text-muted-foreground">
          <span>
            {tooShort
              ? `Add at least ${MIN_SOURCE_CHARS - length} more characters.`
              : tooLong
                ? `Trim ${length - MAX_SOURCE_CHARS} characters to continue.`
                : 'Ready to generate.'}
          </span>
          <span className={cn(tooLong && 'text-mark')}>
            {length.toLocaleString()} / {MAX_SOURCE_CHARS.toLocaleString()}
          </span>
        </div>
        {fileError && (
          <p role="alert" className="text-sm text-mark">
            {fileError}
          </p>
        )}
      </section>

      <aside className="flex flex-col gap-6 lg:pt-8">
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 font-mono text-xs font-semibold tracking-widest text-primary uppercase">
            Section 2 — Questions
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {COUNTS.map((value) => (
              <ChoiceChip
                key={value}
                name="count"
                checked={count === value}
                onChange={() => setCount(value)}
                label={String(value)}
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 font-mono text-xs font-semibold tracking-widest text-primary uppercase">
            Section 3 — Difficulty
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {DIFFICULTIES.map((value) => (
              <ChoiceChip
                key={value}
                name="difficulty"
                checked={difficulty === value}
                onChange={() => setDifficulty(value)}
                label={value}
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-3 font-mono text-xs font-semibold tracking-widest text-primary uppercase">
            Section 4 — Question types
          </legend>
          {QUESTION_TYPES.map((type) => {
            const checked = types.includes(type)
            return (
              <label
                key={type}
                className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring/40"
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={checked}
                  onChange={() => toggleType(type)}
                />
                <Bubble label="" state={checked ? 'filled' : 'empty'} />
                <span>{QUESTION_TYPE_LABELS[type]}</span>
              </label>
            )
          })}
          {types.length === 0 && <p className="px-2 text-sm text-mark">Pick at least one type.</p>}
        </fieldset>

        <div className="flex flex-col gap-3 border-t border-border pt-6">
          <Button type="submit" size="lg" disabled={!canSubmit} className="h-11 text-base">
            {pending ? (
              <>
                <Loader2 className="animate-spin" aria-hidden="true" />
                Writing your quiz…
              </>
            ) : (
              <>
                <Sparkles aria-hidden="true" />
                Generate quiz
              </>
            )}
          </Button>
          {error && (
            <p role="alert" className="text-sm leading-relaxed text-mark">
              {error}
            </p>
          )}
        </div>
      </aside>
    </form>
  )
}

function ChoiceChip({
  name,
  checked,
  onChange,
  label,
}: {
  name: string
  checked: boolean
  onChange: () => void
  label: string
}) {
  return (
    <label
      className={cn(
        'flex h-10 cursor-pointer items-center justify-center rounded-md border font-mono text-sm capitalize transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/40',
        checked
          ? 'border-foreground bg-foreground text-background'
          : 'border-input bg-card text-foreground hover:border-primary',
      )}
    >
      <input type="radio" name={name} className="sr-only" checked={checked} onChange={onChange} />
      {label}
    </label>
  )
}
