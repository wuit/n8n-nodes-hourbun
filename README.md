# n8n-nodes-hourbun

This is an n8n community node package for [Hourbun](https://hourbun.com) time tracking and invoicing.

[n8n](https://n8n.io/) is a fair-code licensed workflow automation platform.

- [Installation](#installation)
- [Credentials](#credentials)
- [Operations](#operations)
- [Trigger Events](#trigger-events)
- [Usage Examples](#usage-examples)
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

## Usage Examples

### Log time from a Slack message

Record a time entry in Hourbun whenever a message or slash command arrives from Slack (or any upstream trigger node that supplies a duration and note):

1. Add a **Slack Trigger** (or **Webhook**) node to receive the incoming message, and parse the duration and note if needed.
2. Add an **Hourbun** node using an **Hourbun API** credential with **Read and write** access:
   - **Resource**: `Time Entry`
   - **Operation**: `Create`
   - **Project Task**: Pick a task via **From List**, or switch to **ID** to pass a project task UUID dynamically.
   - **Duration Type**: `Hours` (or `Duration in Seconds` if your upstream node outputs seconds)
   - **Hours**: `={{ $json.hours }}` (accepts decimal hours or shorthand such as `1.5`, `2h`, `1:30`, or `90m`)
   - **Additional Fields** → **Notes**: `={{ $json.text }}`
   - **Additional Fields** → **Spent On** *(optional)*: `YYYY-MM-DD` date (defaults to workspace today)

When executed, the node creates the entry via `POST /api/v1/time_entries` and outputs the created time entry JSON.

### Post new paid invoices to a channel

Notify your team in Slack (or Discord / Microsoft Teams) automatically whenever an invoice is paid in Hourbun:

1. Add an **Hourbun Trigger** node using an **Hourbun API** credential with **Read and write** access:
   - **Events**: Select `Invoice Paid` (`invoice.paid`)
2. Connect a **Slack** node (e.g. **Message** → **Send**) and compose the notification using the webhook payload fields:
   ```text
   Invoice {{ $json.data.number }} for {{ $json.data.client_name }} was paid ({{ $json.data.currency }} {{ $json.data.total }}).
   ```
3. Activate the workflow. n8n automatically registers the webhook in Hourbun, verifies incoming `Hourbun-Signature` headers, and removes the webhook if the workflow is deactivated.

> **Scheduled alternative:** To pull paid invoices on a schedule instead of reacting to webhooks, pair a **Schedule Trigger** with an **Hourbun** node set to **Resource**: `Invoice`, **Operation**: `Get Many`, **Filters → Status**: `Paid`, and **Filters → From Date** / **To Date** in `YYYY-MM-DD` format.

## Compatibility

- Built with `@n8n/node-cli` for n8n Nodes API v1.
- Compatible with n8n Cloud (zero runtime dependencies).

## Resources

- [Hourbun](https://hourbun.com)
- [Hourbun Developers & API Documentation](https://hourbun.com/developers)
- [n8n Community Nodes Documentation](https://docs.n8n.io/integrations/community-nodes/)

## License

[MIT](LICENSE.md)
