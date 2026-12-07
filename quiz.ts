import { z } from 'zod'

export const QUESTION_TYPES = ['multiple_choice', 'true_false', 'short_answer'] as const
export type QuestionType = (typeof QUESTION_TYPES)[number]

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const
export type Difficulty = (typeof DIFFICULTIES)[number]

export const MIN_SOURCE_CHARS = 200
export const MAX_SOURCE_WORDS = 3000
export const MAX_SOURCE_CHARS = 40000
export const SECTION_TARGET_WORDS = 700

export function countWords(text: string) {
  return text.trim().match(/\S+/g)?.length ?? 0
}

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  multiple_choice: 'Multiple choice',
  true_false: 'True / False',
  short_answer: 'Short answer',
}

export const generateRequestSchema = z.object({
  source: z
    .string()
    .trim()
    .min(MIN_SOURCE_CHARS)
    .max(MAX_SOURCE_CHARS)
    .refine((value) => countWords(value) <= MAX_SOURCE_WORDS),
  count: z.number().int().min(3).max(20),
  difficulty: z.enum(DIFFICULTIES),
  types: z.array(z.enum(QUESTION_TYPES)).min(1),
})
export type GenerateRequest = z.infer<typeof generateRequestSchema>

export type TypeCounts = Partial<Record<QuestionType, number>>

export type BatchPlan = {
  sections: string[]
  sectionNumbers: number[]
  counts: TypeCounts
}

export function totalCount(counts: TypeCounts) {
  return Object.values(counts).reduce((sum, value) => sum + (value ?? 0), 0)
}

function packPieces(pieces: string[], target: number, joiner: string) {
  const packed: string[] = []
  let current: string[] = []
  let words = 0
  for (const piece of pieces) {
    const pieceWords = countWords(piece)
    if (current.length > 0 && words + pieceWords > target) {
      packed.push(current.join(joiner))
      current = []
      words = 0
    }
    current.push(piece)
    words += pieceWords
  }
  if (current.length > 0) packed.push(current.join(joiner))
  return packed
}

export function splitIntoSections(text: string, target = SECTION_TARGET_WORDS) {
  const units = text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .flatMap((paragraph) =>
      countWords(paragraph) > target
        ? packPieces(paragraph.split(/(?<=[.!?])\s+/), target, ' ')
        : [paragraph],
    )

  const sections = packPieces(units, target, '\n\n')
  if (sections.length > 1 && countWords(sections[sections.length - 1]) < target * 0.3) {
    const tail = sections.pop()!
    sections[sections.length - 1] += `\n\n${tail}`
  }
  return sections
}

function distributeTypes(types: QuestionType[], count: number) {
  return Array.from({ length: count }, (_, index) => types[index % types.length])
}

function toCounts(slots: QuestionType[]): TypeCounts {
  const counts: TypeCounts = {}
  for (const type of slots) counts[type] = (counts[type] ?? 0) + 1
  return counts
}

export function planBatches(request: GenerateRequest, maxPerBatch: number): BatchPlan[] {
  const sections = splitIntoSections(request.source)
  const batchCount = Math.max(1, Math.ceil(request.count / maxPerBatch))
  const sectionWords = sections.map(countWords)
  const totalWords = sectionWords.reduce((sum, value) => sum + value, 0)

  const groups: number[][] = Array.from({ length: batchCount }, () => [])
  if (batchCount >= sections.length) {
    for (let batch = 0; batch < batchCount; batch++) groups[batch].push(batch % sections.length)
  } else {
    let cumulative = 0
    sections.forEach((_, index) => {
      const midpoint = cumulative + sectionWords[index] / 2
      cumulative += sectionWords[index]
      groups[Math.min(batchCount - 1, Math.floor((midpoint / totalWords) * batchCount))].push(index)
    })
  }

  const nonEmpty = groups.filter((group) => group.length > 0)
  const base = Math.floor(request.count / nonEmpty.length)
  let remainder = request.count % nonEmpty.length
  const slots = distributeTypes(request.types, request.count)
  let cursor = 0

  return nonEmpty.map((group) => {
    const size = base + (remainder-- > 0 ? 1 : 0)
    const batchSlots = slots.slice(cursor, cursor + size)
    cursor += size
    return {
      sections: group.map((index) => sections[index]),
      sectionNumbers: group.map((index) => index + 1),
      counts: toCounts(batchSlots),
    }
  })
}

export function splitCounts(counts: TypeCounts): [TypeCounts, TypeCounts] {
  const slots = QUESTION_TYPES.flatMap((type) => Array.from({ length: counts[type] ?? 0 }, () => type))
  return [toCounts(slots.filter((_, index) => index % 2 === 0)), toCounts(slots.filter((_, index) => index % 2 === 1))]
}

export function deficitCounts(target: TypeCounts, questions: { type: QuestionType }[], limit: number): TypeCounts {
  const slots: QuestionType[] = []
  for (const type of QUESTION_TYPES) {
    const have = questions.filter((question) => question.type === type).length
    for (let index = have; index < (target[type] ?? 0); index++) slots.push(type)
  }
  return toCounts(slots.slice(0, limit))
}

const STOPWORDS = new Set(['what', 'which', 'when', 'where', 'does', 'that', 'this', 'with', 'from', 'according', 'text', 'true', 'false', 'following', 'about', 'into', 'their', 'they', 'were', 'have', 'been'])

function promptTokens(prompt: string) {
  return new Set(
    normalizeAnswer(prompt)
      .split(' ')
      .filter((word) => word.length > 2 && !STOPWORDS.has(word)),
  )
}

export function isDuplicateQuestion(a: string, b: string) {
  const left = promptTokens(a)
  const right = promptTokens(b)
  if (left.size === 0 || right.size === 0) return normalizeAnswer(a) === normalizeAnswer(b)
  let shared = 0
  for (const word of left) if (right.has(word)) shared++
  return shared / (left.size + right.size - shared) >= 0.6
}

export type Question = {
  id: string
  type: QuestionType
  prompt: string
  options: string[]
  correctIndex: number
  acceptedAnswers: string[]
  explanation: string
  sourceQuote: string
}

export type Quiz = {
  title: string
  summary: string
  questions: Question[]
  notice?: string
}

export type Answer = { kind: 'choice'; index: number } | { kind: 'text'; value: string }

export type GradedQuestion = {
  id: string
  correct: boolean
  feedback: string
}

export const shortAnswerGradeRequestSchema = z
  .array(
    z.object({
      id: z.string().max(64),
      prompt: z.string().max(2000),
      acceptedAnswers: z.array(z.string().max(500)).max(10),
      response: z.string().max(2000),
    }),
  )
  .max(20)
export type ShortAnswerGradeRequest = z.infer<typeof shortAnswerGradeRequestSchema>

export function normalizeAnswer(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(a|an|the)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function matchesAcceptedAnswer(response: string, accepted: string[]) {
  const normalized = normalizeAnswer(response)
  if (!normalized) return false
  return accepted.some((candidate) => normalizeAnswer(candidate) === normalized)
}
