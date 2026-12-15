# Changelog

All notable changes to this project will be documented in this file.

## 0.1.2

- Expanded `README.md` `Usage` section with structured input/output JSON blocks, webhook payload example, and a copy-pasteable n8n workflow JSON snippet.
- Normalized `repository.url` in `package.json` for clean `npm publish`.
- Upgraded dev tooling (`@n8n/node-cli` 1.5.6, `eslint` 10.17.0, `prettier` 3.10.3, `release-it` 21.2.0, `typescript` 6.0.3 with `nodenext` module resolution) and GitHub Actions (`actions/checkout@v7`, `actions/setup-node@v7`).

## 0.1.1

- Added concrete usage examples to `README.md` covering the **Hourbun** action node (`Time Entry` → `Create`, `Invoice` → `Get Many`) and **Hourbun Trigger** node (`invoice.paid`).

## 0.1.0

- Initial release of `n8n-nodes-hourbun`.
- Added **Hourbun API** credentials (`hourbunApi`).
- Added **Hourbun** action node (`hourbun`) supporting Account, Client, Project, Time Entry, Expense, Invoice, and Estimate resources with AI tool support (`usableAsTool: true`).
- Added **Hourbun Trigger** webhook node (`hourbunTrigger`) with automatic webhook lifecycle management and `Hourbun-Signature` HMAC-SHA256 verification.
