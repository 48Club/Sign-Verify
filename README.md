# Sign-Verify · Public votes · 0.4.1

[中文](中文参考.md) · [Maintainers](AGENTS.md) · [Historical Safe workflow](legacy.html)

Prepare a redacted motion and check its confidential evidence without connecting a wallet. Use a trusted checkout. Verify SHA256SUMS against a trusted revision. Open index.html with its neighbouring vote.js, ethers.js and vote.css. For live queries use a trusted static server on loopback or HTTPS. Local files may be blocked by browser CORS rules. Never put evidence in the web directory. Only the public chain queries use the network. No voting, signing, access hosting or identity checks take place here.

### Proposer and voter

1. Fix the company reference, action, exact terms, timing and all operative schedules in one private ZIP (up to 64 MiB). Keep unrelated identity documents, reviews and later receipts separate. ZIP is not encryption. Inspect contents, metadata and permissions before sharing.
2. Voter review is optional unless applicable rules require it. If offered, provide secure instructions and protect private data. See [the proposer guide](docs/publish-confidential-proposal.zh.md).
3. In Prepare, enter the neutral reference, redacted material facts (including qualifications, conflicts and effects), and, only if offered, review details. Save the private salt separately with the exact original ZIP. Editing clears the output. Regeneration creates a different commitment. Keep secure backups.
4. Add the public block to the operative motion, replacing any placeholders. Include exactly one standalone ASCII line “Commitment: ” followed by 64 lowercase hex digits. Review every public field before posting. Never publish the salt or ZIP. For a material change, replace the package and seek a fresh vote.
5. An eligible voter can use Compare offline during controlled review to compare the exact bytes and private salt with the independently obtained public commitment. Inspect the actual contents separately. A match cannot prove disclosure, consent or legal effect.

### Recipient

For a public motion with no confidential schedule, read the original first, leave ZIP, salt and offline digest blank and select the no-attachment option. The report records your declaration. This mode checks vote evidence only and rejects a detected commitment. For SV1, use the exact case-sensitive label and lowercase hex. For a nonstandard historical record, preserve the original and use its contemporaneous reader for review.

Use independent records for the authorised Governance V2 address on BSC 56, implementation at the relevant time, creation transaction and proposal ID. Choose two genuinely independent HTTPS RPC providers on different hosts supporting CORS, finalized blocks, historical receipts and calls. Each sees public queries and your IP. Check the full text against the intended entity, action and later resolutions. Lack of node support is inconclusive. An untrusted address, changed implementation or colluding sources can mislead. Do not rely on matching output alone.

[SV1 specification](docs/SV1.md). The reader matches a single ProposalCreated event to the successful creation receipt and canonical block, compares state(uint256) at a common finalized height, and expects enum values Active, Defeated, Succeeded, Invalid, Refunded in that order. The optional JSON and print/PDF reports omit RPC URLs, private filenames, salt and ZIP. They contain the public text, so handle them as untrusted data. Check disclosure and any promised review access, conflicts, delivery, identity, consent and corporate procedures separately. Mock tested only. No audit or live deployment certification.

---

## Historical workflow only · 0.3.0

The following legacy instructions apply only to legacy.html and the old standalone reader. A historical signature cannot prove a public vote. Open the legacy path explicitly for old packages.


[中文使用说明](中文参考.md) · [Maintenance instructions for agents](AGENTS.md) · [Offline verifier and packager](Seal-0.3.0.html)

When one group approves a set of files and another must check it later, a forwarded screenshot cannot tell the recipient which bytes the account recognised. Seal binds a private ZIP to an account on BNB Smart Chain and lets a recipient check the result without connecting a wallet. The network sees a commitment. Exchange the actual files separately over a private channel. **A ZIP is not encryption.** Never upload evidence or credentials to this repository.

### First check, without a wallet

1. Download the standalone HTML from a trusted revision. Check its checksum against a separately trusted copy. Open locally in a modern browser. Do not put private files into an untrusted hosted copy.
2. Obtain the Safe address from independent records and the exact original ZIP from its sender. Open **Verify**, enter the address and select the ZIP. Choose a trusted HTTPS RPC in **Network & privacy**. A live check needs a network connection.
3. Select **Verify on-chain**. On success save the JSON record. Preserve the package separately. Confirm the intended recipient, scope, receipt, historical authority and effective time before relying on the evidence.
4. **No approval** means the queried block showed none. Check file bytes, execution, network and account. **Not confirmed** means inconclusive. Resolve RPC or compatibility issues before relying on the result. A green result by itself establishes neither identity nor legal authority.

### Preparing a new package

Use **Prepare**, specify a recipient, purpose and unique decision ID, add the originals and export once. Distribute identical bytes privately to all reviewers. Repacking changes the digest. For an offline demo use synthetic text only. Run the local test below for a positive case without live funds. To propose an actual approval follow the hosted workflow below. Do not use a production wallet for testing.

### Future maintainers and agents

Start with AGENTS.md. Reproduce the checked-in build before editing, preserve historical protocol compatibility and report exactly which tests ran. Keep real user inputs outside the source tree. No live signing, publishing, deployment or changes to wallet settings are implied by a maintenance task.

## Seal 0.3.0 · review build

Bilingual reference Safe App for private certification on BNB Smart Chain mainnet (56). MIT for original code. Bundled dependency licences are in NOTICES.txt and ETHERS-LICENSE.txt. No independent audit or live Safe Wallet acceptance test has been completed.

## Run and host

The standalone HTML can prepare, review and verify. Verification and transaction review require an HTTPS node supporting finalized blocks, eth_getCode, eth_getStorageAt and eth_call with block tags. A public BNB Chain endpoint is prefilled. Replace it with a trusted endpoint for sensitive work. It sees IP, account and query data. Never put API credentials in a shared distribution. The wallet and its service may log typed data and activity. The ZIP, names, recipient, reference, purpose and salt stay local.

For submission serve only the static distribution over reviewed HTTPS. Set manifest.json and icon access for Safe, allow framing only by https://app.safe.global using the supplied _headers or equivalent HTTP headers. No analytics or third-party scripts. Verify file hashes independently. Add the URL as a custom Safe App in the official wallet. Enable on-chain signing in Safe Apps settings, which can affect other apps. Confirm this mode before sending. Reject off-chain prompts, unexpected calls and mismatches. If a request times out, check the queue before resubmitting. The SDK response is a request identifier. Successful execution and finality require separate checks. Do not publish a folder containing private inputs.

## Reproduction

With Node 26 and Python 3, run npm ci --ignore-scripts --legacy-peer-deps, node build.cjs and python3 standalone.py. Bundled ethers.js is the ethers 6.17.0 UMD distribution. See package-lock.json for pinned Safe dependencies. Safe Apps SDK 9.1.0 requests signTypedMessage. Protocol Kit 8.0.13 calculates both hashes. The SDK includes an upstream deprecated gateway types dependency. Review dependency updates before deployment.

## Seal/2 protocol

1. Create one ZIP with manifest.json and files/. The manifest carries recipient, purpose, unique reference, a fresh random 32-byte salt and original names and SHA-256 digests. Up to 100 files and 50 MiB total. Review originals against the manifest using a trusted reader. Keep exact bytes, including ZIP metadata. The verifier checks the entire byte stream. It does not unpack, validate document contents or determine authority.
2. Let H be SHA-256 of the original ZIP bytes. Compute D by EIP-712 with domain name Seal, version 2 (string), chainId 56, verifyingContract the designated Safe, primary type Document(bytes32 sha256) and sha256 = H. This domain separation avoids approval of an unlabelled digest. Transmit only typed data. Compare the queued zero-value delegatecall to the reviewed canonical SignMessageLib for that version with signMessage(bytes) carrying the 32 bytes D. Check for extra calls, gas refunds and unexpected changes. No direct call to the library and no personal_sign. Execute in Safe.
3. Run node replay.cjs SAFE_ADDRESS ORIGINAL.zip offline to reconstruct D and expected call data without the UI or Safe SDK. K is the Safe EIP-712 hash of SafeMessage(bytes message) with message D under chainId 56 and the Safe as verifyingContract. At a trusted finalized block call signedMessages(K) and isValidSignature(D,0x) on the Safe. Require 1 and decoded bytes4 0x1626ba7e. Recheck block hash. Record the execution receipt with SignMsg(K) and ExecutionSuccess, the correct Safe, historical configuration, mandate, changes and scope separately. The observation block alone cannot date approval. A module or other privileged operation may change storage. A successful check does not identify individual signers.
4. The reference build recognises selected proxy bytecodes and version-matched canonical implementation and compatibility handler hashes for Safe 1.3.0 and 1.4.1. Other deployments require independent review. Test the actual deployment, owner controls, modules, guards and libraries before use. Recheck high-value results against a second node.
5. The optional two-file commitment tab computes SHA-256(salt32 || SHA-256(A) || SHA-256(B)) over binary bytes, output lowercase hex without 0x. Preserve the distinct private salt and ordered originals. It produces no Safe request.

## Tests

The test harness uses local mock wallet messaging and simulated chain 56 with official 1.4.1 contract runtimes and random 3-of-5 keys. In an isolated directory install ganache@7.9.2, ethers@6.17.0 and playwright-core@1.63.0, set NODE_PATH to that node_modules directory and CHROME_BIN to Chrome. Run node integration.cjs from this source directory. No real wallet is required.

[Safe message signatures](https://docs.safe.global/sdk/protocol-kit/guides/signatures/messages) · [Safe Wallet settings](https://help.safe.global/articles/7507962149-what-are-signed-messages) · [ERC-1271](https://eips.ethereum.org/EIPS/eip-1271)
