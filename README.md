# Linerclaim

[Open the dispute desk](https://gqzy999.github.io/linerclaim-genlayer/) · [Full-price case](https://gqzy999.github.io/linerclaim-genlayer/#0xd789d7b4ab791ef43d1e29c4a570f274ebd13780/3421072138)

A catalogue contractor invoices a label per transcribed song title. If the label disputes a line, neither party controls the reference response or the credit. GenLayer resolves the whole delivery against the agreed US Apple album edition. The result is an itemized JSON statement with the exact corrections, track IDs and net invoice in USD cents.

## Try a case

1. Open **Case files** without connecting. Select a case, compare the marked position with the full list of defects and save a statement.
2. As the supplier, connect beside the invoice and choose **File delivery**. Enter a different client's address, an Apple album ID, the first 2–8 titles on disc one in order and a rate. Send the case link to that client. Each supplier and invoice number pair is unique.
3. Only the client can challenge a delivered invoice. Select the disputed position. Once disputed, anyone can request resolution. There is no unilateral edit, withdrawal or second resolution.
4. Use the terminal statement for reconciliation. A CREDIT lists the lines to redo. UPHELD leaves the gross amount payable. Payments and repairs happen outside the contract.

## What validators attest

Each validator independently calls the [Apple lookup service](https://itunes.apple.com/lookup?id=1440833098&entity=song&country=us) at resolution. The contract checks the US album ID, types, row count, disc and position coverage, and unique positive song IDs. Validators must reproduce the same canonical album title, artist and ordered ID/title pairs. Unrelated response fields and row order do not affect agreement. A missing edition, incomplete prefix, service error or failed consensus cannot authorize a credit. Retry resolution after availability returns.

After agreement, the contract folds case and collapses whitespace. Punctuation, version labels and sequence matter. Every mismatch earns exactly one line rate, even beyond the challenged line. The source reflects catalogue data at review time. It cannot establish ownership, historical metadata or delivery outside this application. Parties should agree on edition and rate before filing. An undisputed case remains delivered.

## Stable Studionet evidence

Contract `0x3847Ce5459b166cdf3F82f4812c40EF86301448C` · [Deployment](https://explorer-studio.genlayer.com/tx/0xebc0c62009fbd6b43c49b6cfcda4089691164f90960be5ea471d016251868789)

- [Script receipts](evidence/run.json) cover a $75 delivery. The client flagged track 3. Tracks 3 and 5 differed, so the credit was $25 and net due was $50. CLIENT_ONLY and NOT_DISPUTED are finalized execution errors with unchanged records.
- [Browser receipts](evidence/browser.json) cover an Abbey Road challenge. All four titles matched and the full $50 stood.

## Signing and verification

Stable Studionet only, chain 61999, https://studio.genlayer.com/api. All submissions are public. Use a funded testnet account and keep personal data out of submissions. The site discovers injected wallets via EIP-6963 and EIP-1193 (MetaMask or OKX Wallet). Check the address, network and action before signing. If finality or the read fails, retain the transaction link and recheck before sending again. The initial example is a bundled snapshot. Check the live sync label before relying on it.

The browser run used real, temporary SDK accounts in an isolated Chromium integration build. The public site contains no test signer. Physical phones and live extension signing were not tested. [Desktop 1440×950](evidence/1440.png) and [emulated 390×844](evidence/390.png) show the public build. Checks include navigation, creation form, missing wallet handling, evidence and export.

Use Node 24 and Python 3.12 in a virtual environment.

```sh
npm ci --ignore-scripts
npm test
npm run build
python -m pip install genvm-linter==0.11.0
genvm-lint check contract.py
npm run verify
npm run dev
```

The local Python suite substitutes the VM and external responses. [Lint](evidence/lint.txt) uses the dependency declared in [contract.py](contract.py). [Read-only verification](evidence/verification.txt) checks deployed bytes, hashes, senders, decoded calls, FINALIZED, MAJORITY_AGREE, execution success or expected error, and both latest-final records. Intermediate snapshots are observations from the run. CI requires RPC access. The separate scripts/live.mjs integration fixture creates a fresh deployment and writes transactions. It is excluded from verification and CI.

Apache-2.0. Dependencies and bundled fonts retain their own licenses.
