export interface Backdrop {
  readonly imageUrl: string
  readonly alt: string
  readonly color: string | null
}

export const FALLBACK_BACKDROP: Backdrop = {
  imageUrl:
    'https://images.unsplash.com/photo-1421790500381-fc9b5996f343?w=1600&q=80&auto=format&fit=crop',
  alt: 'A river surrounded by trees',
  color: null,
}

export const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export const localDay = (date: Date): string =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
