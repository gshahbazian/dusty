const collator = new Intl.Collator(undefined, {
  sensitivity: 'base',
  numeric: true,
})

export const compareNames = (a: string, b: string): number =>
  collator.compare(a, b)
