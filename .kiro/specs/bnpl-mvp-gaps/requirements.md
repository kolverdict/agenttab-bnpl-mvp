# Requirements Document

## Introduction

This document specifies the requirements for closing the remaining gaps in the AgentTab BNPL MVP. AgentTab is a BNPL and credit-control layer for x402-powered agentic commerce, allowing AI agents to access paid digital resources immediately while settling usage later through controlled credit. The current implementation has a functional policy engine, credit engine, auth, webhooks, and 44+ API routes, but lacks real blockchain integration, proper x402 header compliance, dispute workflows, background job processing, and several other production-readiness features identified through PRD gap analysis.

## Glossary

- **AgentTab_System**: The full-stack BNPL application including Next.js API routes, Prisma data layer, and React dashboards
- **Blockchain_Service**: The viem-based service responsible for submitting and verifying USDC transactions on the Base network
- **Wallet_Auth_Provider**: The authentication provider (Privy or Dynamic) enabling wallet-based login and signature verification
- **x402_Protocol_Handler**: The module responsible for parsing and emitting HTTP headers per the x402 specification (PAYMENT-REQUIRED, PAYMENT-SIGNATURE, PAYMENT-RESPONSE)
- **Settlement_Engine**: The subsystem that verifies on-chain USDC transfers and reconciles merchant settlement wallets
- **Dispute_Service**: The API layer managing dispute creation, evidence submission, and resolution workflows
- **Export_Service**: The module generating CSV exports of transaction and ledger data
- **Notification_Service**: The subsystem delivering notifications for human approval requests and system events
- **Rate_Limiter**: The middleware enforcing per-IP and per-user request rate limits on API routes
- **API_Key_Manager**: The module managing API key issuance, validation, and revocation for SDK authentication
- **Job_Queue**: The Redis/BullMQ-based background job processing system
- **Terms_Service**: The module managing terms-of-service acceptance before first BNPL usage

## Requirements

### Requirement 1: On-Chain USDC Payment Submission

**User Story:** As an agent owner, I want my agent's BNPL transactions to result in real USDC transfers on Base, so that merchants receive actual payment settlement.

#### Acceptance Criteria

1. WHEN a transaction is approved by the policy engine and credit engine, THE Blockchain_Service SHALL submit a USDC ERC-20 transfer on the Base network to the merchant's settlement wallet address for the approved transaction amount using viem, and set the transaction status to "processing"
2. WHEN the on-chain transaction receives at least 1 block confirmation on the Base network, THE Blockchain_Service SHALL update the Transaction record status to "completed" and store the transaction hash in the txHash field
3. IF the on-chain submission fails due to a transaction revert, insufficient gas, or network error, THEN THE AgentTab_System SHALL mark the transaction as "failed", record the failure reason in the rejectionReason field, and restore the user's availableCreditUsdc and outstandingBalanceUsdc to their pre-transaction values
4. IF the on-chain transaction does not receive block confirmation within 300 seconds of submission, THEN THE AgentTab_System SHALL mark the transaction as "failed" and restore the credit reservation to pre-transaction values
5. WHILE the on-chain transaction is pending confirmation (status is "processing"), THE AgentTab_System SHALL maintain the credit reservation against the user's available credit and not permit the reserved amount to be used by other transactions
6. THE Blockchain_Service SHALL validate that the destination wallet address matches the format of a valid Ethereum address (0x prefix followed by 40 hexadecimal characters, EIP-55 checksum-compliant) before submitting a transfer

### Requirement 2: On-Chain Repayment Verification

**User Story:** As a platform operator, I want repayments to be verified on-chain, so that credit balances are only restored when USDC is actually received.

#### Acceptance Criteria

1. WHEN a user submits a repayment transaction hash, THE Settlement_Engine SHALL validate that the hash is a 66-character hexadecimal string (0x-prefixed) and verify the transfer amount, sender, recipient, and token contract on-chain using viem, confirming the recipient matches the configured platform treasury wallet address
2. WHEN the on-chain verification confirms the repayment with at least 12 block confirmations on Base, THE Settlement_Engine SHALL decrease the credit account outstanding balance by the verified transfer amount, increase the available credit by the same amount, and mark the repayment as "confirmed"
3. IF the on-chain verification fails because the transaction is not found, the recipient does not match the treasury wallet, the sender does not match the user's linked wallet address, or the token is not USDC, THEN THE Settlement_Engine SHALL mark the repayment as "failed" and provide a reason indicating the specific verification failure
4. THE Settlement_Engine SHALL reject repayment verification attempts where the transaction hash has already been used for a previous repayment, returning an error indicating duplicate transaction hash
5. IF the verified on-chain transfer amount is less than the user's total outstanding balance, THEN THE Settlement_Engine SHALL apply the repayment as a partial payment, reducing the outstanding balance by the verified amount
6. IF the on-chain transaction status cannot be determined within 120 seconds of the verification request, THEN THE Settlement_Engine SHALL mark the repayment as "failed" with a reason indicating a verification timeout

### Requirement 3: Wallet-Based Authentication

**User Story:** As a user, I want to authenticate using my crypto wallet, so that I can interact with the BNPL system without managing separate credentials.

#### Acceptance Criteria

1. WHEN a user initiates wallet authentication, THE Wallet_Auth_Provider SHALL present a signature challenge containing a unique nonce that expires after 120 seconds, and verify that the signed message recovers to the claimed wallet address
2. WHEN wallet authentication succeeds, THE AgentTab_System SHALL issue a JWT session token containing the user ID, wallet address, and user type, with the same expiration policy as email-based authentication
3. IF wallet signature verification fails or the challenge has expired, THEN THE AgentTab_System SHALL reject the authentication attempt and return an error indicating the reason for failure without revealing internal state
4. WHEN a new wallet address authenticates for the first time, THE AgentTab_System SHALL create a new user account with the wallet address as the primary identifier and a default credit account
5. THE AgentTab_System SHALL support both email/password and wallet-based authentication methods concurrently, allowing users to authenticate via either method independently
6. WHEN an authenticated user links a wallet address to their account, THE AgentTab_System SHALL associate the wallet address with the existing user record, provided the wallet address is not already linked to a different user account
7. IF a user attempts to link a wallet address that is already associated with another account, THEN THE AgentTab_System SHALL reject the request and return an error indicating the wallet is already in use

### Requirement 4: x402 Header Compliance

**User Story:** As an SDK consumer, I want the AgentTab SDK to use proper x402 HTTP headers, so that it is interoperable with other x402-compliant services.

#### Acceptance Criteria

1. WHEN a resource server returns HTTP 402 with an X-Payment-Required header, THE x402_Protocol_Handler SHALL parse the header value as JSON and extract the required fields: price, currency, network, receiver, and description
2. WHEN the AgentTab_System approves a payment, THE x402_Protocol_Handler SHALL construct an x-payment header containing a JSON-serialized object with the transactionId and approval status
3. WHEN retrying the original request after payment, THE x402_Protocol_Handler SHALL include the x-payment header with the transaction proof and SHALL preserve the original request method, body, and non-x402 headers
4. IF a resource server returns HTTP 402 and the X-Payment-Required header is absent or contains invalid JSON, THEN THE x402_Protocol_Handler SHALL fall back to parsing the response body as JSON to extract payment requirements
5. IF both header parsing and JSON body parsing fail to produce a valid payment requirement (missing price, currency, network, or receiver), THEN THE x402_Protocol_Handler SHALL reject the payment flow and throw an error indicating unparseable payment requirements
6. THE x402_Protocol_Handler SHALL serialize outbound payment headers as JSON with fields in alphabetical key order
7. WHEN retrying the original request after payment, THE x402_Protocol_Handler SHALL retry within 30 seconds of receiving payment approval; IF the retry is not initiated within 30 seconds, THEN THE x402_Protocol_Handler SHALL abort the payment flow and throw a timeout error

### Requirement 5: Merchant Settlement Wallet Configuration

**User Story:** As a merchant, I want to configure and validate my settlement wallet address, so that I receive USDC payments to the correct on-chain address.

#### Acceptance Criteria

1. WHEN a merchant submits a settlement wallet address during registration or profile update, THE AgentTab_System SHALL validate that the address is a 42-character hexadecimal string with "0x" prefix and valid EIP-55 mixed-case checksum, and reject the submission with an error message indicating the validation failure reason if invalid
2. IF a merchant without a configured settlement wallet is the recipient of an on-chain payment, THEN THE AgentTab_System SHALL block the payment and return an error indicating that a settlement wallet is required
3. WHEN a merchant sets or updates their settlement wallet address, THE AgentTab_System SHALL require wallet ownership verification by issuing a unique signature challenge that expires after 10 minutes and verifying the merchant signs the challenge with the private key of the submitted wallet address
4. IF a merchant attempts to change their settlement wallet while they have transactions in "pending", "approved", or "processing" status, THEN THE AgentTab_System SHALL reject the change and return an error indicating the number of unsettled transactions that must be completed first

### Requirement 6: Dispute and Refund Workflow

**User Story:** As a user, I want to dispute a transaction and request a refund, so that I can resolve billing errors or service failures.

#### Acceptance Criteria

1. WHEN a user creates a dispute for a completed transaction, THE Dispute_Service SHALL record the dispute with a reason (maximum 500 characters), evidence text (maximum 2000 characters), and set the dispute status to "open" and the associated transaction status to "disputed"
2. WHEN an admin reviews a dispute, THE Dispute_Service SHALL allow resolution with status "approved" or "rejected" and a resolution note (maximum 1000 characters)
3. WHEN a dispute is approved, THE AgentTab_System SHALL initiate a refund by increasing the user's available credit by the original transaction amount, decreasing the outstanding balance by the same amount, creating a "refund" ledger entry linked to the original transaction, and updating the transaction status to "refunded"
4. IF a dispute is created for a transaction older than 30 days, THEN THE Dispute_Service SHALL reject the dispute with reason "outside dispute window"
5. IF a dispute is created for a transaction that already has an "open" or "approved" dispute, THEN THE Dispute_Service SHALL reject the dispute creation with an error message indicating a dispute already exists for that transaction
6. IF a dispute is created for a transaction with a status other than "completed" or "disputed", THEN THE Dispute_Service SHALL reject the dispute creation with an error message indicating the transaction is not eligible for dispute
7. IF a dispute is approved but the user's credit account status is not "active", THEN THE Dispute_Service SHALL set the dispute to "approved" and queue the refund until the credit account is reactivated

### Requirement 7: CSV Transaction Export

**User Story:** As a user or merchant, I want to export my transaction history as CSV, so that I can perform offline analysis and accounting.

#### Acceptance Criteria

1. WHEN a user requests a CSV export, THE Export_Service SHALL generate a CSV file with a header row and data rows containing: transaction ID, date (ISO 8601 format, UTC), amount (USDC, numeric with 2 decimal places), status, merchant name, and agent name
2. WHEN a merchant requests a CSV export, THE Export_Service SHALL include only transactions associated with that merchant, containing: transaction ID, date (ISO 8601 format, UTC), amount (USDC, numeric with 2 decimal places), status, agent name, and endpoint URL
3. WHEN a user or merchant requests a CSV export with start date and end date parameters, THE Export_Service SHALL return only transactions with a created date within the specified range (inclusive)
4. IF a CSV export request omits the date range parameters, THEN THE Export_Service SHALL default to the most recent 30 days of transactions
5. THE Export_Service SHALL set the Content-Disposition header to trigger a file download with a filename in the format "transactions_{start-date}_{end-date}.csv" where dates are in YYYY-MM-DD format
6. IF the export result set exceeds 10,000 rows, THEN THE Export_Service SHALL truncate the output to 10,000 rows and include a final row indicating the results were truncated
7. IF no transactions match the requested filters, THEN THE Export_Service SHALL return a CSV file containing only the header row

### Requirement 8: Notification System for Human Approvals

**User Story:** As a user, I want to receive notifications when my agent requires human approval for a transaction, so that I can respond promptly.

#### Acceptance Criteria

1. WHEN a transaction requires human approval, THE Notification_Service SHALL create an in-app notification for the user that includes the transaction amount, agent name, merchant name, and approval expiration time
2. WHEN the user marks a notification as read via the API, THE Notification_Service SHALL update that notification's status to "read" and exclude it from the unread count
3. THE Notification_Service SHALL provide a count of unread notifications via API, returning 0 when no unread notifications exist
4. WHEN an approval request expires without action, THE Notification_Service SHALL create a notification informing the user of the expiration and referencing the original transaction
5. WHEN an approval request is resolved (approved or rejected), THE Notification_Service SHALL dismiss or mark as resolved any pending notification associated with that approval

### Requirement 9: API Rate Limiting

**User Story:** As a platform operator, I want API routes to be rate-limited, so that the system is protected from abuse and denial-of-service attempts.

#### Acceptance Criteria

1. THE Rate_Limiter SHALL enforce a per-IP request limit of 100 requests per 60-second sliding window on public API routes (authentication, registration, and any unauthenticated endpoints)
2. THE Rate_Limiter SHALL enforce a per-user request limit of 300 requests per 60-second sliding window on authenticated API routes, identified by the authenticated user ID regardless of source IP
3. WHEN a client exceeds the rate limit, THE Rate_Limiter SHALL return HTTP 429 with a Retry-After header indicating the number of seconds until the limit resets, and SHALL include X-RateLimit-Limit, X-RateLimit-Remaining, and X-RateLimit-Reset headers in the response
4. THE Rate_Limiter SHALL use a sliding window algorithm to prevent burst abuse at window boundaries
5. THE Rate_Limiter SHALL exempt health-check and status endpoints from rate limiting
6. IF the Redis store used for rate limit state is unavailable, THEN THE Rate_Limiter SHALL fail open (allow requests) and log the connectivity failure, resuming enforcement once Redis connectivity is restored
7. THE Rate_Limiter SHALL identify client IP addresses using the X-Forwarded-For header (leftmost untrusted entry) when the request passes through a reverse proxy, falling back to the direct connection IP otherwise
8. WHEN an authenticated request is received, THE Rate_Limiter SHALL apply both the per-IP limit and the per-user limit, and SHALL reject the request if either limit is exceeded

### Requirement 10: API Key Authentication for SDK

**User Story:** As a developer integrating the AgentTab SDK, I want to authenticate using an API key, so that my agent can make programmatic requests without managing JWT token refresh.

#### Acceptance Criteria

1. WHEN a user requests a new API key, THE API_Key_Manager SHALL generate a cryptographically random key of at least 32 bytes of entropy with a prefix of "at_live_", and return the plaintext key exactly once in the creation response
2. THE API_Key_Manager SHALL store only the hashed value of the API key and SHALL NOT provide any mechanism to retrieve the plaintext key after creation
3. WHEN an API request includes a valid API key in the Authorization header (Bearer scheme), THE AgentTab_System SHALL authenticate the request with the same permissions as the key's owning user
4. IF an API request includes a malformed, revoked, or unrecognized API key, THEN THE AgentTab_System SHALL reject the request with HTTP 401 and an error message indicating invalid credentials
5. WHEN a user revokes an API key, THE API_Key_Manager SHALL invalidate the key such that any request using that key received after the revocation response is returned SHALL be rejected
6. THE API_Key_Manager SHALL support a maximum of 10 active API keys per user, each with a label between 1 and 64 characters
7. IF a user attempts to create an API key when they already have 10 active keys, THEN THE API_Key_Manager SHALL reject the request with an error message indicating the maximum key limit has been reached

### Requirement 11: PostgreSQL Database Migration

**User Story:** As a platform operator, I want the system to use PostgreSQL, so that it supports production-grade concurrency, reliability, and scalability.

#### Acceptance Criteria

1. THE AgentTab_System SHALL use PostgreSQL as the primary database provider in the Prisma schema datasource block
2. THE AgentTab_System SHALL provide a migration path from the existing SQLite schema to PostgreSQL that preserves all rows across all tables and retains all column values, verified by matching row counts and non-null field counts between source and target databases
3. THE AgentTab_System SHALL replace the following String-typed JSON fields with Prisma's native Json column type: allowedNetworks, allowedTokens, allowedCategories, allowedMerchants, and blockedMerchants in AgentPolicy, and metadata in AuditLog
4. THE AgentTab_System SHALL configure connection pooling with a maximum pool size of no more than 20 connections and a connection timeout of no more than 10 seconds, using an external pooler compatible with serverless deployment
5. IF the migration encounters invalid JSON in any String-typed field being converted to a native Json column, THEN THE AgentTab_System SHALL abort the migration without modifying the target database and report an error message indicating which record and field contain the invalid data
6. IF the migration fails at any point after starting, THEN THE AgentTab_System SHALL leave the source SQLite database unmodified and roll back any partially written data in the target PostgreSQL database

### Requirement 12: Background Job Processing with Redis and BullMQ

**User Story:** As a platform operator, I want background jobs for long-running tasks, so that API responses remain fast and retryable operations are handled reliably.

#### Acceptance Criteria

1. THE Job_Queue SHALL process webhook delivery as background jobs with a retry policy of 3 attempts using exponential backoff with an initial delay of 1 second and a maximum delay of 30 seconds
2. WHEN an on-chain transaction is submitted, THE Job_Queue SHALL enqueue a confirmation polling job that checks transaction status every 5 seconds for a maximum duration of 10 minutes
3. IF the on-chain polling job does not detect confirmation within 10 minutes, THEN THE Job_Queue SHALL mark the polling job as failed and trigger the dead-letter queue flow
4. THE Job_Queue SHALL execute overdue invoice detection and notification as a scheduled recurring job running every 15 minutes
5. IF a background job fails after all retry attempts, THEN THE Job_Queue SHALL record the failure in a dead-letter queue and create an audit log entry including the job type, failure reason, and timestamp
6. THE Job_Queue SHALL expose a health endpoint reporting queue depth per queue, number of active jobs, and worker status as one of: active, idle, or stalled
7. THE Job_Queue SHALL limit concurrent job processing to a maximum of 10 workers per queue

### Requirement 13: Terms of Service Acceptance Flow

**User Story:** As a user, I want to review and accept terms of service before using BNPL, so that I understand the credit obligations.

#### Acceptance Criteria

1. WHEN a user attempts a BNPL transaction without having accepted the current terms version, THE Terms_Service SHALL block the transaction before policy and credit checks, and return a response indicating terms acceptance is required, including the current terms version identifier
2. WHEN a user submits a terms acceptance request specifying a terms version, THE Terms_Service SHALL record the acceptance timestamp, terms version, and user identifier
3. IF a user submits a terms acceptance request specifying a terms version that is not the current version, THEN THE Terms_Service SHALL reject the acceptance and return a response indicating the version is outdated along with the current terms version identifier
4. WHEN the terms version is updated, THE Terms_Service SHALL require re-acceptance from all users who accepted a previous version before allowing their next BNPL transaction, using the same blocking mechanism as criterion 1
5. THE Terms_Service SHALL provide an API endpoint to retrieve the current terms content and version without requiring user authentication

### Requirement 14: UI/UX Production Polish

**User Story:** As a user, I want a polished and responsive interface, so that I can manage my BNPL account with confidence and clarity.

#### Acceptance Criteria

1. WHILE data is being fetched on any dashboard page (user, merchant, or admin), THE AgentTab_System SHALL display loading skeleton placeholders in place of content areas until the data response is received or an error occurs
2. IF a data fetch fails after the loading skeleton is displayed, THEN THE AgentTab_System SHALL replace the skeleton with an error message and a retry action
3. WHEN a user-initiated action (approve, reject, dispute, update, or delete) succeeds, THE AgentTab_System SHALL display a success toast notification that auto-dismisses after 5 seconds
4. WHEN a user-initiated action fails, THE AgentTab_System SHALL display an error toast notification that persists until the user manually dismisses it
5. THE AgentTab_System SHALL render all dashboard layouts without horizontal overflow or loss of interactive functionality on viewport widths from 320px to 1920px
6. WHEN a user submits a form with invalid input, THE AgentTab_System SHALL display inline error messages adjacent to the invalid fields, linked via aria-describedby, without clearing previously entered valid field values
7. WHEN a user triggers an approval or dispute action, THE AgentTab_System SHALL optimistically update the UI to reflect the expected outcome immediately, and IF the server request fails, THEN THE AgentTab_System SHALL revert the UI to the previous state and display an error toast notification
