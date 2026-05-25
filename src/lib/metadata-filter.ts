import { createHash } from 'crypto'

export const SENSITIVE_KEYWORDS = [
  'bank statement',
  'aadhaar',
  'SSN',
  'social security',
  'credit card',
  'password',
  'secret',
  'private key',
]

export function hashUrl(url: string): string {
  return createHash('sha256').update(url).digest('hex')
}

export function stripPii(text: string): string {
  // Redact email addresses
  let result = text.replace(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    '[REDACTED_EMAIL]'
  )
  // Redact phone numbers (various formats)
  result = result.replace(
    /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g,
    '[REDACTED_PHONE]'
  )
  return result
}

export function sanitizeMetadata(
  description: string,
  metadata?: Record<string, unknown>
): {
  description: string
  metadata: Record<string, unknown> | null
  blocked: boolean
  reasons: string[]
} {
  const reasons: string[] = []
  let blocked = false

  // Check for sensitive keywords in description
  const lowerDesc = description.toLowerCase()
  for (const keyword of SENSITIVE_KEYWORDS) {
    if (lowerDesc.includes(keyword.toLowerCase())) {
      blocked = true
      reasons.push(`Description contains sensitive keyword: ${keyword}`)
    }
  }

  // Strip PII from description
  const sanitizedDescription = stripPii(description)

  // Process metadata
  let sanitizedMetadata: Record<string, unknown> | null = null
  if (metadata) {
    sanitizedMetadata = {}
    for (const [key, value] of Object.entries(metadata)) {
      if (typeof value === 'string') {
        sanitizedMetadata[key] = stripPii(value)
      } else {
        sanitizedMetadata[key] = value
      }
    }
  }

  return {
    description: sanitizedDescription,
    metadata: sanitizedMetadata,
    blocked,
    reasons,
  }
}
