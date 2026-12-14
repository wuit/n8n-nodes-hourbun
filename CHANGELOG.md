# Changelog

All notable changes to this project will be documented in this file.

## 0.1.1

- Added concrete usage examples to `README.md` covering the **Hourbun** action node (`Time Entry` → `Create`, `Invoice` → `Get Many`) and **Hourbun Trigger** node (`invoice.paid`).

## 0.1.0

- Initial release of `n8n-nodes-hourbun`.
- Added **Hourbun API** credentials (`hourbunApi`).
- Added **Hourbun** action node (`hourbun`) supporting Account, Client, Project, Time Entry, Expense, Invoice, and Estimate resources with AI tool support (`usableAsTool: true`).
- Added **Hourbun Trigger** webhook node (`hourbunTrigger`) with automatic webhook lifecycle management and `Hourbun-Signature` HMAC-SHA256 verification.
