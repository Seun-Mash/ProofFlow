# Backend testing

The suite uses Hardhat 2, Mocha, Chai matchers, ethers v6, and `loadFixture`.

Run `npm test`. The final run has 36 passing, 0 failing, and 0 skipped tests. Coverage was not measured.

Tests cover creation validation, sequential IDs, stored fields, every role, exact-value funding, duplicate funding, string limits, submission and uncapped revisions, approval states, balance changes, duplicate release, push failure with successful one-time pull fallback, cancellation rules, invalid IDs across entry points, wallet indexes, and release reentrancy.
