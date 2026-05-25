import { describe, it, expect } from 'vitest'
import { hashUrl, stripPii, sanitizeMetadata, SENSITIVE_KEYWORDS } from '@/lib/metadata-filter'

describe('metadata-filter', () => {
  describe('hashUrl', () => {
    it('returns a SHA-256 hex string', () => {
      const result = hashUrl('https://example.com/api/data')
      expect(result).toMatch(/^[a-f0-9]{64}$/)
    })

    it('returns consistent results for the same input', () => {
      const a = hashUrl('https://example.com')
      const b = hashUrl('https://example.com')
      expect(a).toBe(b)
    })

    it('returns different results for different inputs', () => {
      const a = hashUrl('https://example.com/a')
      const b = hashUrl('https://example.com/b')
      expect(a).not.toBe(b)
    })
  })

  describe('stripPii', () => {
    it('redacts email addresses', () => {
      const result = stripPii('Contact user@example.com for info')
      expect(result).toBe('Contact [REDACTED_EMAIL] for info')
    })

    it('redacts multiple email addresses', () => {
      const result = stripPii('From a@b.com to c@d.org')
      expect(result).toBe('From [REDACTED_EMAIL] to [REDACTED_EMAIL]')
    })

    it('redacts phone numbers', () => {
      const result = stripPii('Call 555-123-4567 now')
      expect(result).toBe('Call [REDACTED_PHONE] now')
    })

    it('redacts phone numbers with parentheses', () => {
      const result = stripPii('Call (555) 123-4567 now')
      expect(result).toBe('Call [REDACTED_PHONE] now')
    })

    it('redacts phone numbers with international prefix', () => {
      const result = stripPii('Call +1-555-123-4567 now')
      expect(result).toBe('Call [REDACTED_PHONE] now')
    })

    it('does not modify text without PII', () => {
      const text = 'This is a normal description'
      expect(stripPii(text)).toBe(text)
    })
  })

  describe('sanitizeMetadata', () => {
    it('returns sanitized description with PII stripped', () => {
      const result = sanitizeMetadata('Payment to user@example.com')
      expect(result.description).toBe('Payment to [REDACTED_EMAIL]')
      expect(result.blocked).toBe(false)
      expect(result.reasons).toEqual([])
    })

    it('blocks descriptions containing sensitive keywords', () => {
      const result = sanitizeMetadata('Upload bank statement for verification')
      expect(result.blocked).toBe(true)
      expect(result.reasons.length).toBeGreaterThan(0)
      expect(result.reasons[0]).toContain('bank statement')
    })

    it('detects multiple sensitive keywords', () => {
      const result = sanitizeMetadata('Send SSN and credit card info')
      expect(result.blocked).toBe(true)
      expect(result.reasons.length).toBe(2)
    })

    it('is case insensitive for keyword detection', () => {
      const result = sanitizeMetadata('Upload BANK STATEMENT now')
      expect(result.blocked).toBe(true)
    })

    it('sanitizes metadata values that are strings', () => {
      const result = sanitizeMetadata('test', { email: 'user@example.com', count: 5 })
      expect(result.metadata).toEqual({ email: '[REDACTED_EMAIL]', count: 5 })
    })

    it('returns null metadata when no metadata provided', () => {
      const result = sanitizeMetadata('test')
      expect(result.metadata).toBeNull()
    })

    it('has expected sensitive keywords', () => {
      expect(SENSITIVE_KEYWORDS).toContain('SSN')
      expect(SENSITIVE_KEYWORDS).toContain('password')
      expect(SENSITIVE_KEYWORDS).toContain('private key')
    })
  })
})
