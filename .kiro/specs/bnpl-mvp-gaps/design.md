# Design Document: BNPL MVP Gaps

## Overview

This design addresses the 14 production-readiness gaps in the AgentTab BNPL MVP. The system currently has a functional policy engine, credit engine, JWT auth, webhooks, and 44+ API routes built on Next.js 16 (App Router), Prisma/SQLite, and React 19. The gaps span real blockchain integration (viem/Base), wallet authentication, x402 header compliance, dispute workflows, background job processing (BullMQ/Redis), PostgreSQL migration, rate limiting, API key auth, notifications, CSV export, terms-of-service enforcement, and UI polish.

The design introduces five new infrastructure layers (Blockchain Service, Job Queue, Rate Limiter, Notification Service, Wallet Auth) while extending existing modules (credit engine, policy engine, SDK, webhook dispatcher) to support on-chain settlement and production operations.

## Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph Client Layer
        SDK[AgentTab SDK]
        UI[React Dashboard]
        WalletUI[Wallet Connect UI]
    end

    subgraph API Layer
        MW[Rate Limiter Middleware]
        AUTH[Auth: JWT + API Key + Wallet]
        ROUTES[Next.js API Routes]
    end

    subgraph Service Layer
        PE[Policy Engine]
        CE[Credit Engine]
        BS[Blockchain Service]
        SE[Settlement Engine]
        DS[Dispute Service]
        ES[Export Service]
        NS[Notification Service]
        TS[Terms Service]
        AKM[API Key Manager]
        X402[x402 Protocol Handler]
    end

    subgraph Infrastructure Layer
        PG[(PostgreSQL)]
        REDIS[(Redis)]
        BQ[BullMQ Workers]
        BASE[Base Network RPC]
    end

    SDK --> MW
    UI --> MW
    WalletUI --> MW
    MW --> AUTH
    AUTH --> ROUTES
    ROUTES --> PE
    ROUTES --> CE
    ROUTES --> BS
    ROUTES --> SE
    ROUTES --> DS
    ROUTES --> ES
    ROUTES --> NS
    ROUTES --> TS
    ROUTES --> AKM
    ROUTES --> X402
    PE --> PG
    CE --> PG
    BS --> BASE
    BS --> BQ
    SE --> BASE
    SE --> PG
    DS --> PG
    ES --> PG
    NS --> PG
    TS --> PG
    AKM --> PG
    BQ --> REDIS
    BQ --> PG
    BQ --> BASE
```

### Request Flow for On-Chain Payment

```mermaid
sequenceDiagram
    participant SDK as AgentTab SDK
    participant API as API Route
    participant RL as Rate Limiter
    participant Auth as Auth (JWT/APIKey)
    participant Terms as Terms Service
    participant PE as Policy Engine
    participant CE as Credit Engine
    participant BS as Blockchain Service
    participant Queue as BullMQ
    participant Base as Base Network

    SDK->>API: POST /api/x402/handle-payment-required
    API->>RL: Check rate limits
    RL-->>API: OK
    API->>Auth: Validate API Key / JWT
    Auth-->>API: User context
    API->>Terms: Check TOS acceptance
    Terms-->>API: Accepted (current version)
    API->>PE: Evaluate policy
    PE-->>API: Approved (or requires human approval)
    API->>CE: Evaluate credit
    CE-->>API: Approved
    API->>BS: Submit USDC transfer
    BS->>Base: sendTransaction (viem)
    BS-->>API: txHash, status=processing
    API-->>SDK: {approved: true, transactionId, txHash}
    BS->>Queue: Enqueue confirmation polling job
    Queue->>Base: Poll getTransactionReceipt
    Base-->>Queue: Confirmed (1+ blocks)
    Queue->>BS: Update tx status=completed
```

## Components and Interfaces

### 1. Blockchain Service (`src/lib/blockchain-service.ts`)

Responsible for submitting USDC ERC-20 transfers on Base and verifying on-chain transactions.

```typescript
interface BlockchainServiceConfig {
  rpcUrl: string;              // Base network RPC endpoint
  usdcContractAddress: `0x${string}`;  // USDC on Base
  platformPrivateKey: `0x${string}`;   // Platform hot wallet key
  treasuryWalletAddress: `0x${string}`; // Platform treasury for repayments
  confirmationBlocks: number;  // Min confirmations (1 for payments, 12 for repayments)
  submissionTimeoutMs: number; // 300_000 for payments
}

interface SubmitTransferParams {
  to: `0x${string}`;
  amountUsdc: number;
  transactionId: string;
}

interface SubmitTransferResult {
  txHash: `0x${string}`;
  status: 'processing' | 'failed';
  failureReason?: string;
}

interface VerifyTransferParams {
  txHash: `0x${string}`;
  expectedSender: `0x${string}`;
  expectedRecipient: `0x${string}`;
  expectedAmountUsdc: number;
  requiredConfirmations: number;
  timeoutMs: number;
}

interface VerifyTransferResult {
  verified: boolean;
  actualAmount?: number;
  failureReason?: string;
}
```

**Key decisions:**
- Uses viem's `createWalletClient` with a platform hot wallet for outbound payments
- Uses viem's `createPublicClient` for read-only verification of repayments
- ERC-20 transfer via the USDC contract's `transfer` function ABI
- Address validation uses viem's `isAddress` and `getAddress` (EIP-55 checksum)

### 2. Settlement Engine (`src/lib/settlement-engine.ts`)

Verifies repayment transactions on-chain and reconciles credit balances.

```typescript
interface RepaymentVerificationParams {
  txHash: `0x${string}`;
  userId: string;
  userWalletAddress: `0x${string}`;
}

interface RepaymentVerificationResult {
  status: 'confirmed' | 'failed';
  verifiedAmount?: number;
  failureReason?: string;
}
```

**Key decisions:**
- Requires 12 block confirmations for repayments (higher security than payments)
- Checks: tx exists, recipient = treasury, sender = user wallet, token = USDC contract
- Deduplication via unique constraint on txHash in Repayment table
- Partial payments supported: reduces outstanding balance by verified amount

### 3. Wallet Auth Provider (`src/lib/wallet-auth.ts`)

Handles wallet-based authentication using SIWE (Sign-In with Ethereum) pattern.

```typescript
interface WalletAuthChallenge {
  nonce: string;
  message: string;
  expiresAt: Date;
}

interface WalletAuthVerification {
  walletAddress: `0x${string}`;
  signature: `0x${string}`;
  nonce: string;
}

interface WalletAuthResult {
  success: boolean;
  userId?: string;
  token?: string;
  error?: string;
}
```

**Key decisions:**
- Nonce stored in Redis with 120-second TTL
- Uses viem's `verifyMessage` to recover signer address
- JWT payload extended with `walletAddress` field
- New users auto-created with `userType: 'user'` and default credit account
- Existing email users can link wallets; wallet-to-wallet conflicts rejected

### 4. x402 Protocol Handler (`src/lib/x402-handler.ts`)

Parses and emits x402-compliant HTTP headers for the SDK.

```typescript
interface ParsedPaymentRequirement {
  price: string;
  currency: string;
  network: string;
  receiver: string;
  description?: string;
}

interface PaymentProofHeader {
  transactionId: string;
  approved: boolean;
}

function parsePaymentRequired(response: Response): ParsedPaymentRequirement;
function buildPaymentHeader(proof: PaymentProofHeader): string;
function retryWithPayment(originalRequest: Request, proof: PaymentProofHeader): Promise<Response>;
```

**Key decisions:**
- Header parsing: first try `X-Payment-Required` header, fallback to response body JSON
- Outbound `x-payment` header serialized with keys in alphabetical order (`JSON.stringify` with sorted keys)
- 30-second retry window enforced; timeout throws `X402TimeoutError`
- Original request method, body, and non-x402 headers preserved on retry

### 5. Dispute Service (`src/lib/dispute-service.ts`)

Manages dispute lifecycle from creation through resolution and refund.

```typescript
interface CreateDisputeParams {
  transactionId: string;
  userId: string;
  reason: string;       // max 500 chars
  evidence: string;     // max 2000 chars
}

interface ResolveDisputeParams {
  disputeId: string;
  adminId: string;
  resolution: 'approved' | 'rejected';
  note: string;         // max 1000 chars
}
```

**Key decisions:**
- New `Dispute` model in Prisma (not reusing Approval)
- 30-day dispute window enforced at creation time
- Refund on approval: credit restored, ledger entry created, tx status → "refunded"
- If credit account is frozen/closed, refund queued (stored as pending refund job)

### 6. Export Service (`src/lib/export-service.ts`)

Generates CSV exports for transaction history.

```typescript
interface ExportParams {
  userId?: string;
  merchantId?: string;
  startDate?: Date;
  endDate?: Date;
}

function generateCsv(params: ExportParams): Promise<{ content: string; filename: string }>;
```

**Key decisions:**
- Streams rows from DB in batches of 1000 to avoid memory pressure
- 10,000 row hard cap with truncation indicator
- Default range: last 30 days
- User CSV columns: id, date, amount, status, merchant, agent
- Merchant CSV columns: id, date, amount, status, agent, endpoint URL
- Content-Disposition header for download trigger

### 7. Notification Service (`src/lib/notification-service.ts`)

In-app notification system for approval requests and system events.

```typescript
interface CreateNotificationParams {
  userId: string;
  type: 'approval_required' | 'approval_expired' | 'approval_resolved' | 'system';
  title: string;
  body: string;
  metadata?: Record<string, unknown>;
  relatedEntityId?: string;
}
```

**Key decisions:**
- New `Notification` model in Prisma
- Unread count endpoint: `GET /api/notifications/count`
- Mark read: `PATCH /api/notifications/:id`
- Approval resolution auto-dismisses related notifications
- No external push (email/SMS) in MVP — in-app only

### 8. Rate Limiter (`src/middleware/rate-limiter.ts`)

Redis-backed sliding window rate limiter as Next.js middleware.

```typescript
interface RateLimitConfig {
  publicLimitPerMinute: number;   // 100
  authenticatedLimitPerMinute: number; // 300
  windowMs: number;               // 60_000
}

interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds?: number;
}
```

**Key decisions:**
- Sliding window via Redis sorted sets (ZRANGEBYSCORE + ZCARD)
- Dual check for authenticated requests: per-IP AND per-user
- Fail-open on Redis unavailability (log error, allow request)
- IP extraction: `X-Forwarded-For` leftmost untrusted, fallback to connection IP
- Health/status endpoints exempted

### 9. API Key Manager (`src/lib/api-key-manager.ts`)

Manages API key lifecycle for SDK authentication.

```typescript
interface CreateApiKeyParams {
  userId: string;
  label: string;  // 1-64 chars
}

interface CreateApiKeyResult {
  id: string;
  key: string;       // "at_live_" + 32 bytes hex = plaintext, returned once
  label: string;
  createdAt: Date;
}
```

**Key decisions:**
- Key format: `at_live_` prefix + 32 bytes crypto random (hex encoded)
- Storage: SHA-256 hash of full key, prefix stored for identification
- Max 10 active keys per user
- New `ApiKey` model in Prisma
- Auth middleware checks `Authorization: Bearer at_live_*` pattern → API key flow

### 10. Job Queue (`src/lib/job-queue.ts`)

BullMQ-based background job processing.

```typescript
type JobType = 
  | 'webhook-delivery'
  | 'tx-confirmation-poll'
  | 'overdue-invoice-check'
  | 'dispute-refund';

interface JobQueueConfig {
  redisUrl: string;
  maxConcurrency: number;  // 10
  webhookRetries: number;  // 3
  pollIntervalMs: number;  // 5000
  pollMaxDurationMs: number; // 600_000
}
```

**Key decisions:**
- Separate queues per job type for isolation
- Webhook delivery: 3 retries, exponential backoff (1s, 2s, 4s, max 30s)
- Tx confirmation polling: repeatable job every 5s, max 10 min
- Overdue invoice: cron-scheduled every 15 minutes
- Dead-letter queue for exhausted retries + audit log entry
- Health endpoint: `GET /api/admin/jobs/health`

### 11. Terms Service (`src/lib/terms-service.ts`)

Manages terms-of-service versioning and acceptance.

```typescript
interface TermsAcceptanceParams {
  userId: string;
  version: string;
}

interface TermsCheckResult {
  accepted: boolean;
  currentVersion: string;
  acceptedVersion?: string;
}
```

**Key decisions:**
- New `TermsVersion` and `TermsAcceptance` models
- Version check happens before policy/credit checks in transaction flow
- Public endpoint for terms content (no auth required)
- Version update invalidates all prior acceptances

## Data Models

### New Prisma Models (PostgreSQL)

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// Existing models updated: AgentPolicy JSON fields become Json type,
// AuditLog.metadata becomes Json type

model Dispute {
  id              String   @id @default(uuid())
  transactionId   String   @map("transaction_id")
  userId          String   @map("user_id")
  reason          String   @db.VarChar(500)
  evidence        String?  @db.VarChar(2000)
  status          String   @default("open") // open, approved, rejected
  resolutionNote  String?  @map("resolution_note") @db.VarChar(1000)
  resolvedBy      String?  @map("resolved_by")
  resolvedAt      DateTime? @map("resolved_at")
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  transaction Transaction @relation(fields: [transactionId], references: [id])
  user        User        @relation(fields: [userId], references: [id])

  @@map("disputes")
}

model Notification {
  id              String   @id @default(uuid())
  userId          String   @map("user_id")
  type            String   // approval_required, approval_expired, approval_resolved, system
  title           String
  body            String
  status          String   @default("unread") // unread, read, dismissed
  metadata        Json?
  relatedEntityId String?  @map("related_entity_id")
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  user User @relation(fields: [userId], references: [id])

  @@index([userId, status])
  @@map("notifications")
}

model ApiKey {
  id          String    @id @default(uuid())
  userId      String    @map("user_id")
  label       String    @db.VarChar(64)
  keyHash     String    @unique @map("key_hash")
  keyPrefix   String    @map("key_prefix") // first 12 chars for display
  status      String    @default("active") // active, revoked
  lastUsedAt  DateTime? @map("last_used_at")
  createdAt   DateTime  @default(now()) @map("created_at")
  revokedAt   DateTime? @map("revoked_at")

  user User @relation(fields: [userId], references: [id])

  @@index([keyHash])
  @@map("api_keys")
}

model TermsVersion {
  id        String   @id @default(uuid())
  version   String   @unique
  content   String   @db.Text
  active    Boolean  @default(true)
  createdAt DateTime @default(now()) @map("created_at")

  acceptances TermsAcceptance[]

  @@map("terms_versions")
}

model TermsAcceptance {
  id        String   @id @default(uuid())
  userId    String   @map("user_id")
  versionId String   @map("version_id")
  acceptedAt DateTime @default(now()) @map("accepted_at")

  user    User         @relation(fields: [userId], references: [id])
  version TermsVersion @relation(fields: [versionId], references: [id])

  @@unique([userId, versionId])
  @@map("terms_acceptances")
}
```

### Schema Changes to Existing Models

```prisma
// AgentPolicy: String JSON fields → native Json
model AgentPolicy {
  // ...existing fields...
  allowedNetworks   Json @default("[]")
  allowedTokens     Json @default("[]")
  allowedCategories Json @default("[]")
  allowedMerchants  Json @default("[]")
  blockedMerchants  Json @default("[]")
}

// AuditLog: metadata String → Json
model AuditLog {
  // ...existing fields...
  metadata Json?
}

// Transaction: add "processing" and "disputed" to status enum comment
// Add relation to Dispute

// User: add relations to Dispute, Notification, ApiKey, TermsAcceptance
```

### PostgreSQL Connection Configuration

```typescript
// prisma/schema.prisma datasource
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
  // Connection pooling via PgBouncer or Prisma Accelerate
}

// Environment: DATABASE_URL includes ?connection_limit=20&connect_timeout=10
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Credit Restoration on Transaction Failure

*For any* approved transaction amount and pre-transaction credit state (availableCreditUsdc, outstandingBalanceUsdc), if the on-chain submission fails or times out, the credit account's availableCreditUsdc and outstandingBalanceUsdc SHALL equal their pre-transaction values.

**Validates: Requirements 1.3, 1.4**

### Property 2: Credit Reservation Invariant

*For any* set of transactions in "processing" status for a given credit account, the availableCreditUsdc SHALL equal creditLimitUsdc minus outstandingBalanceUsdc minus the sum of all processing transaction amounts.

**Validates: Requirements 1.5**

### Property 3: Ethereum Address Validation

*For any* string input, the address validator SHALL return true if and only if the string is exactly 42 characters, starts with "0x", contains only hexadecimal characters after the prefix, and passes EIP-55 mixed-case checksum verification.

**Validates: Requirements 1.6, 5.1**

### Property 4: Repayment Credit Arithmetic

*For any* verified repayment amount A where A > 0 and A ≤ outstandingBalanceUsdc, after applying the repayment the new outstandingBalanceUsdc SHALL equal old outstandingBalanceUsdc minus A, and the new availableCreditUsdc SHALL equal old availableCreditUsdc plus A.

**Validates: Requirements 2.2, 2.5**

### Property 5: Repayment Hash Deduplication

*For any* transaction hash that has been successfully used for a confirmed repayment, a subsequent repayment verification attempt using the same hash SHALL be rejected with a duplicate error.

**Validates: Requirements 2.4**

### Property 6: Transaction Hash Format Validation

*For any* string input, the transaction hash validator SHALL return true if and only if the string is exactly 66 characters, starts with "0x", and all remaining 64 characters are valid hexadecimal digits (0-9, a-f, A-F).

**Validates: Requirements 2.1**

### Property 7: Wallet-to-User Uniqueness

*For any* wallet address that is already linked to a user account, an attempt to link that same wallet address to a different user account SHALL be rejected.

**Validates: Requirements 3.6, 3.7**

### Property 8: JWT Payload Completeness on Wallet Auth

*For any* successful wallet authentication, the issued JWT token payload SHALL contain the userId, walletAddress, and userType fields, all with non-empty string values.

**Validates: Requirements 3.2**

### Property 9: x402 Payment Requirement Round-Trip

*For any* valid PaymentRequirement object (with non-empty price, currency, network, and receiver fields), serializing it to an X-Payment-Required header value and then parsing that header back SHALL produce an object with identical field values.

**Validates: Requirements 4.1, 4.2**

### Property 10: Request Preservation on x402 Retry

*For any* original HTTP request with arbitrary method, body, and headers (excluding x402 headers), the retry request after payment SHALL preserve the original method, body, and all non-x402 headers, and SHALL additionally include the x-payment header.

**Validates: Requirements 4.3**

### Property 11: x402 Header Alphabetical Key Order

*For any* payment proof object serialized to a header string, the JSON keys in the serialized output SHALL appear in strict alphabetical (lexicographic) order.

**Validates: Requirements 4.6**

### Property 12: Merchant Wallet Change Guard

*For any* merchant that has one or more transactions with status "pending", "approved", or "processing", an attempt to change their settlement wallet address SHALL be rejected.

**Validates: Requirements 5.4**

### Property 13: Dispute Eligibility by Transaction Status

*For any* transaction, dispute creation SHALL succeed only when the transaction status is "completed" or "disputed"; for all other statuses (pending, approved, processing, failed, refunded), dispute creation SHALL be rejected.

**Validates: Requirements 6.6**

### Property 14: Dispute Window Enforcement

*For any* transaction, dispute creation SHALL be rejected if the transaction's createdAt timestamp is more than 30 days before the current time, and SHALL be allowed (assuming other criteria are met) if it is within 30 days.

**Validates: Requirements 6.4**

### Property 15: Dispute Uniqueness Per Transaction

*For any* transaction that already has a dispute with status "open" or "approved", an attempt to create a new dispute for that transaction SHALL be rejected.

**Validates: Requirements 6.5**

### Property 16: Refund Credit Restoration

*For any* approved dispute on a transaction with amount A, if the user's credit account is active, the availableCreditUsdc SHALL increase by A, the outstandingBalanceUsdc SHALL decrease by A, and a ledger entry of type "refund" with amount A SHALL be created.

**Validates: Requirements 6.3**

### Property 17: CSV Date Range Filtering

*For any* set of transactions and any date range [startDate, endDate], the CSV export SHALL include exactly those transactions whose createdAt falls within the range (inclusive on both ends) and SHALL exclude all others.

**Validates: Requirements 7.3**

### Property 18: CSV Column Formatting

*For any* transaction included in a CSV export, the date column SHALL be in ISO 8601 UTC format, the amount column SHALL be a numeric value with exactly 2 decimal places, and the column set SHALL match the requester's role (user columns: id, date, amount, status, merchant, agent; merchant columns: id, date, amount, status, agent, endpoint URL).

**Validates: Requirements 7.1, 7.2**

### Property 19: CSV Row Cap

*For any* export result set exceeding 10,000 transactions, the CSV output SHALL contain exactly 10,000 data rows plus the header row, and SHALL include a final row indicating truncation.

**Validates: Requirements 7.6**

### Property 20: CSV Filename Format

*For any* export with start date S and end date E, the Content-Disposition filename SHALL match the pattern "transactions_{S}_{E}.csv" where S and E are in YYYY-MM-DD format.

**Validates: Requirements 7.5**

### Property 21: Notification Unread Count Accuracy

*For any* user with a set of notifications in various states (unread, read, dismissed), the unread count endpoint SHALL return a value equal to the number of notifications with status "unread" for that user.

**Validates: Requirements 8.2, 8.3**

### Property 22: Sliding Window Rate Limiting

*For any* sequence of requests from the same identity (IP or user) with timestamps, the rate limiter SHALL allow request N if and only if the count of requests from that identity within the preceding 60 seconds (sliding window) is less than the configured limit (100 for public/IP, 300 for authenticated/user).

**Validates: Requirements 9.1, 9.2, 9.4**

### Property 23: IP Extraction from X-Forwarded-For

*For any* X-Forwarded-For header value containing a comma-separated list of IP addresses, the rate limiter SHALL extract the leftmost (first) IP address as the client identifier, trimming any whitespace.

**Validates: Requirements 9.7**

### Property 24: Dual Rate Limit Enforcement

*For any* authenticated request, the rate limiter SHALL reject the request if either the per-IP limit OR the per-user limit is exceeded, regardless of the other limit's state.

**Validates: Requirements 9.8**

### Property 25: API Key Format and Uniqueness

*For any* generated API key, the key SHALL start with the prefix "at_live_" followed by exactly 64 hexadecimal characters (representing 32 bytes of entropy), and no two generated keys SHALL be identical.

**Validates: Requirements 10.1**

### Property 26: API Key Authentication Correctness

*For any* API key, authentication SHALL succeed (resolving to the key owner's user context) if and only if the key is active (not revoked) and its hash matches a stored key hash. For all other inputs (malformed, revoked, unknown), authentication SHALL fail with 401.

**Validates: Requirements 10.3, 10.4**

### Property 27: API Key Label and Count Constraints

*For any* API key creation request, the label SHALL be accepted if and only if its length is between 1 and 64 characters (inclusive), and creation SHALL be rejected if the user already has 10 active (non-revoked) keys.

**Validates: Requirements 10.6, 10.7**

### Property 28: Data Migration Row Preservation

*For any* source SQLite database state, after successful migration to PostgreSQL, the row count for every table in the target SHALL equal the row count in the source, and all non-null field values SHALL be preserved.

**Validates: Requirements 11.2**

### Property 29: Exponential Backoff Calculation

*For any* retry attempt number N (0-indexed), the webhook retry delay SHALL equal min(1000 × 2^N, 30000) milliseconds.

**Validates: Requirements 12.1**

### Property 30: Terms Version Enforcement

*For any* user attempting a BNPL transaction, the transaction SHALL be blocked if and only if the user has not accepted the current active terms version. Accepting an outdated version SHALL not satisfy this requirement.

**Validates: Requirements 13.1, 13.3, 13.4**

## Error Handling

### Blockchain Errors

| Error Scenario | Handling Strategy |
|---|---|
| Transaction revert | Mark tx "failed", restore credit, log revert reason |
| Insufficient gas | Mark tx "failed", restore credit, alert ops |
| RPC timeout (300s for payments) | Mark tx "failed", restore credit via BullMQ dead-letter |
| RPC timeout (120s for repayments) | Mark repayment "failed" with timeout reason |
| Invalid address format | Reject before submission with validation error |
| Duplicate repayment hash | Reject with "duplicate transaction hash" error |

### Authentication Errors

| Error Scenario | Handling Strategy |
|---|---|
| Expired wallet challenge nonce | Return 401 with "challenge expired" message |
| Invalid signature | Return 401 with "invalid credentials" (no internal state leak) |
| Wallet already linked to another user | Return 409 with "wallet already in use" |
| Invalid/revoked API key | Return 401 with "invalid credentials" |
| Rate limit exceeded | Return 429 with Retry-After header |

### x402 Protocol Errors

| Error Scenario | Handling Strategy |
|---|---|
| Unparseable payment requirement | Throw `X402ParseError` with details |
| Payment retry timeout (30s) | Throw `X402TimeoutError`, abort flow |
| Missing required fields | Throw `X402ValidationError` listing missing fields |

### Job Queue Errors

| Error Scenario | Handling Strategy |
|---|---|
| Webhook delivery failure | Retry 3x with exponential backoff, then DLQ |
| Confirmation poll timeout (10 min) | Mark tx "failed", restore credit, DLQ entry |
| Worker crash | BullMQ auto-recovery, stalled job detection |
| Redis unavailable (rate limiter) | Fail open, log error, resume on reconnect |
| Redis unavailable (job queue) | Jobs queued in memory briefly, alert ops |

### Data Validation Errors

| Error Scenario | Handling Strategy |
|---|---|
| Dispute reason > 500 chars | Return 400 with field-specific validation error |
| Dispute evidence > 2000 chars | Return 400 with field-specific validation error |
| API key label outside 1-64 chars | Return 400 with validation error |
| CSV export > 10,000 rows | Truncate with indicator row |
| Terms version mismatch | Return 403 with current version identifier |
| Migration invalid JSON | Abort migration, report record/field, leave source intact |

## Testing Strategy

### Property-Based Testing

This feature is well-suited for property-based testing due to extensive pure logic in validation, credit arithmetic, rate limiting, CSV generation, and protocol parsing.

**Library:** [fast-check](https://github.com/dubzzz/fast-check) (TypeScript PBT library, integrates with Vitest)

**Configuration:**
- Minimum 100 iterations per property test
- Each test tagged with: `Feature: bnpl-mvp-gaps, Property {N}: {title}`
- Tests run via `vitest run` (single execution, no watch mode)

**Property tests cover:**
- Credit arithmetic (restoration, reservation, repayment, refund)
- Address and hash validation (EIP-55, tx hash format)
- x402 header round-trip and serialization
- CSV generation (filtering, formatting, capping)
- Rate limiting (sliding window, dual enforcement, IP extraction)
- API key generation and authentication
- Dispute eligibility guards (status, window, uniqueness)
- Terms version enforcement
- Exponential backoff calculation

### Unit Tests (Example-Based)

Unit tests complement property tests for specific scenarios:
- Wallet auth flow (challenge creation, signature verification, user creation)
- Notification lifecycle (creation on approval, dismissal on resolution)
- x402 fallback parsing (missing header → body parsing)
- Dispute resolution (approve/reject state transitions)
- API key revocation (immediate invalidation)
- Migration error handling (invalid JSON abort, rollback on failure)

### Integration Tests

Integration tests verify external service interactions:
- Blockchain Service with mocked viem client (submit transfer, verify receipt)
- BullMQ job processing (enqueue, process, retry, DLQ)
- Redis rate limiter (sliding window with real Redis)
- PostgreSQL migration (end-to-end data transfer)
- Webhook delivery with mocked HTTP endpoints

### UI Tests

- Component tests with Testing Library for loading skeletons, error states, toasts
- Responsive layout tests at 320px, 768px, 1024px, 1920px viewports
- Optimistic update tests (success path and revert on failure)
- Form validation with aria-describedby verification
- Accessibility: keyboard navigation, screen reader compatibility

