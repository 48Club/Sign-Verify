# SV1 · Confidential package commitment / 保密包承诺值

Use the exact original ZIP byte stream Z. Generate a fresh 32-byte salt S from a cryptographically secure random source. Compute SHA-256(S || SHA-256(Z)) using raw bytes for both operands (64 bytes total). Encode the result and, separately, S as 64 lowercase hexadecimal digits each, without a prefix. Keep S and Z private and separate.

Publish exactly one standalone ASCII line starting with `Commitment: ` (one space), then the result. To verify, obtain the original proposal independently, reject missing or ambiguous commitment lines, decode the private salt and recompute using the unchanged ZIP. Compare all 32 bytes. A mismatch fails. Missing inputs are inconclusive. Never repackage, normalise or hash hex text. One matching digest proves neither authority nor passage. Check vote evidence separately. Optional review text is outside Z. Preserve this version for earlier proposals.

以原始 ZIP 字节为 Z，每次用安全随机源生成全新 32 字节盐 S。按上式拼接盐和内层摘要的原始字节，共 64 字节，再取摘要。结果和盐分别编码为无前缀的 64 位小写十六进制。原包与盐保密分存。公开正文独占一行写英文标签、一个空格和结果。独立取回原文，排除缺失或重复标签，还原盐字节，按原包复算并逐字节比较。不得重打包或对十六进制文本作摘要。缺件无法判断，不匹配即失败。查阅说明可选，置于包外。另核公决效力。
