# Backend security

Wallet ownership is the only identity mechanism. Roles are agreement-specific: freelancer creates/submits/cancels, client funds/revises/approves. There is no owner, administrator, upgrade mechanism, fee, arbitrary call, or privileged withdrawal.

Release and withdrawal use OpenZeppelin `ReentrancyGuard` and checks-effects-interactions. Approval marks completion before a low-level call with unrestricted forwarded gas. A rejected push becomes a withdrawal credit. Withdrawal zeroes credit before calling; a failed call reverts atomically, restoring the credit.

Known limitations:

- No arbitration, dispute resolution, upgrade path, emergency pause, or administrator recovery.
- Deadline is display metadata only. Once funded, the client cannot recover funds unless the freelancer submits and the client approves. Freelancer abandonment locks funds indefinitely.
- The revision loop is uncapped, so a client may withhold approval indefinitely.
- Public strings must not contain confidential or personal information. Length limits reduce but do not eliminate storage abuse.
- Wallet ID arrays are unbounded and unpaginated.
- Event logs are required for full submission history.
- Deferred payment still depends on the recipient eventually accepting native MON.
- The system has not been independently audited and is not production-ready or suitable for real funds.
