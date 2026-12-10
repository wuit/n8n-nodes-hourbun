# n8n-nodes-hourbun

This is an n8n community node package for [Hourbun](https://hourbun.com) time tracking and invoicing.

[n8n](https://n8n.io/) is a fair-code licensed workflow automation platform.

- [Installation](#installation)
- [Credentials](#credentials)
- [Operations](#operations)
- [Trigger Events](#trigger-events)
- [Compatibility](#compatibility)
- [Resources](#resources)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation and install:

```
n8n-nodes-hourbun
```

## Credentials

To connect n8n to Hourbun, create a personal API token in your Hourbun workspace:

1. Open `/app/api` in your Hourbun workspace (`https://hourbun.com/app/api`).
2. Create a personal API token (prefixed with `hb_`). Choose **Read and write** access if you plan to create, update, or delete records, or register webhooks.
3. In n8n, create a new **Hourbun API** credential:
   - **API Token**: Paste your `hb_...` token.
   - **Base URL**: Leave as `https://hourbun.com` unless connecting to a custom Hourbun deployment.

## Operations

The **Hourbun** node supports the following resources and operations (and can also be used as an AI Agent tool):

- **Account**
  - **Get**: Retrieve authenticated workspace, member, token, and money-visibility details (`GET /api/v1/me`).
- **Client**
  - **Create**: Create a new client.
  - **Get**: Retrieve a client by ID.
  - **Get Many**: List clients with optional status and search filters.
  - **Update**: Update an existing client.
- **Project**
  - **Create**: Create a new project under an active client.
  - **Get**: Retrieve a project with its tasks and team details.
  - **Get Many**: List projects with optional client, status, and search filters.
  - **Update**: Update an existing project.
- **Time Entry**
  - **Create**: Track time against a project task using hours/shorthand or exact seconds.
  - **Delete**: Delete a time entry.
  - **Get**: Retrieve a time entry by ID.
  - **Get Many**: List time entries across a date range with pagination and filters.
  - **Update**: Update an existing time entry.
- **Expense**
  - **Create**: Record an expense on an active project.
  - **Delete**: Delete an expense.
  - **Get**: Retrieve an expense by ID.
  - **Get Many**: List expenses across a date range with pagination and filters.
- **Invoice**
  - **Get**: Retrieve an invoice with its line items.
  - **Get Many**: List invoices with optional status, client, and issued-date filters.
- **Estimate**
  - **Get**: Retrieve an estimate with its line items.
  - **Get Many**: List estimates with optional status and client filters.

## Trigger Events

The **Hourbun Trigger** node automatically registers, verifies, and cleans up Hourbun webhooks via `/api/v1/webhooks` and verifies incoming `Hourbun-Signature` HMAC-SHA256 headers when a signing secret and raw request body are available.

Supported events:

- `time_entry.created`
- `time_entry.updated`
- `time_entry.deleted`
- `expense.created`
- `expense.updated`
- `expense.deleted`
- `invoice.issued`
- `invoice.paid`
- `estimate.accepted`
- `estimate.declined`

## Compatibility

- Built with `@n8n/node-cli` for n8n Nodes API v1.
- Compatible with n8n Cloud (zero runtime dependencies).

## Resources

- [Hourbun](https://hourbun.com)
- [Hourbun Developers & API Documentation](https://hourbun.com/developers)
- [n8n Community Nodes Documentation](https://docs.n8n.io/integrations/community-nodes/)

## License

[MIT](LICENSE.md)
