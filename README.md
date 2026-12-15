# n8n-nodes-hourbun

This is an n8n community node package for [Hourbun](https://hourbun.com) time tracking and invoicing.

[n8n](https://n8n.io/) is a fair-code licensed workflow automation platform.

- [Installation](#installation)
- [Credentials](#credentials)
- [Operations](#operations)
- [Trigger Events](#trigger-events)
- [Usage](#usage)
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

## Usage

### Example 1: Log time from a Slack message

Automatically create a time entry in Hourbun when a message or slash command arrives from Slack (or any upstream trigger node that outputs a duration and note).

**Workflow:** `Slack Trigger` → `Hourbun`

1. Add a **Slack Trigger** (or **Webhook**) node that emits an item containing the duration and note, for example:
   ```json
   {
     "hours": "1.5",
     "text": "Investigated webhook retries",
     "spentOn": "2026-01-15"
   }
   ```
2. Add an **Hourbun** node with an **Hourbun API** credential (**Read and write** access) and configure:
   - **Resource**: `Time Entry`
   - **Operation**: `Create`
   - **Project Task**: Choose a task via **From List**, or switch to **ID** and supply a project task UUID.
   - **Duration Type**: `Hours` *(or `Duration in Seconds` for exact seconds)*
   - **Hours**: `={{ $json.hours }}` *(accepts decimal hours or shorthand such as `1.5`, `2h`, `1:30`, `90m`)*
   - **Additional Fields** → **Notes**: `={{ $json.text }}`
   - **Additional Fields** → **Spent On** *(optional)*: `={{ $json.spentOn }}` *(YYYY-MM-DD; defaults to workspace today)*

**Example node output (`POST /api/v1/time_entries`):**

```json
{
  "id": "0195a1b2-3c4d-7e5f-8a9b-0c1d2e3f4a5b",
  "spent_on": "2026-01-15",
  "hours": "1.5",
  "duration_seconds": 5400,
  "notes": "Investigated webhook retries",
  "state": "open",
  "client_name": "Acme Corp",
  "project_name": "Website Redesign",
  "task_name": "Engineering"
}
```

**Copy-pasteable n8n workflow JSON:**

```json
{
  "nodes": [
    {
      "parameters": {
        "httpMethod": "POST",
        "path": "log-time"
      },
      "name": "Webhook",
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 2,
      "position": [240, 300]
    },
    {
      "parameters": {
        "resource": "timeEntry",
        "operation": "create",
        "projectTaskId": {
          "mode": "id",
          "value": "00000000-0000-0000-0000-000000000000"
        },
        "durationType": "hours",
        "hours": "={{ $json.body.hours }}",
        "additionalFields": {
          "notes": "={{ $json.body.text }}",
          "spentOn": "={{ $json.body.spentOn }}"
        }
      },
      "name": "Hourbun",
      "type": "n8n-nodes-hourbun.hourbun",
      "typeVersion": 1,
      "position": [480, 300]
    }
  ],
  "connections": {
    "Webhook": {
      "main": [
        [
          {
            "node": "Hourbun",
            "type": "main",
            "index": 0
          }
        ]
      ]
    }
  }
}
```

### Example 2: Post new paid invoices to a channel

Notify a Slack, Discord, or Microsoft Teams channel whenever a client pays an invoice in Hourbun.

**Workflow:** `Hourbun Trigger` → `Slack`

1. Add an **Hourbun Trigger** node with an **Hourbun API** credential (**Read and write** access):
   - **Events**: `Invoice Paid` (`invoice.paid`)
2. When an invoice is marked paid, the trigger emits the verified webhook payload:
   ```json
   {
     "id": "0195a1b2-7f00-7a1b-9c2d-3e4f5a6b7c8d",
     "type": "invoice.paid",
     "created_at": "2026-01-20T14:32:00Z",
     "workspace_id": "0195a000-0000-7000-8000-000000000001",
     "data": {
       "id": "0195a1b0-1111-7222-8333-444444444444",
       "number": "INV-0042",
       "status": "paid",
       "client_name": "Acme Corp",
       "currency": "USD",
       "total": "2400.00",
       "amount_paid": "2400.00"
     }
   }
   ```
3. Connect a **Slack** node (**Resource**: `Message`, **Operation**: `Send`) and set **Message Text** to:
   ```text
   Invoice {{ $json.data.number }} for {{ $json.data.client_name }} was paid ({{ $json.data.currency }} {{ $json.data.total }}).
   ```
4. Activate the workflow. n8n automatically registers the webhook in Hourbun, verifies incoming `Hourbun-Signature` HMAC-SHA256 headers, and removes the webhook if the workflow is deactivated.

**Scheduled alternative (without webhooks):** Pair a **Schedule Trigger** with an **Hourbun** node configured as:

```text
Resource:             Invoice
Operation:            Get Many
Return All:           false (or true to paginate all matching invoices)
Limit:                50
Filters -> Status:    Paid
Filters -> From Date: 2026-01-01
Filters -> To Date:   2026-01-31
```

## Compatibility

- Built with `@n8n/node-cli` for n8n Nodes API v1.
- Compatible with n8n Cloud (zero runtime dependencies).

## Resources

- [Hourbun](https://hourbun.com)
- [Hourbun Developers & API Documentation](https://hourbun.com/developers)
- [n8n Community Nodes Documentation](https://docs.n8n.io/integrations/community-nodes/)

## License

[MIT](LICENSE.md)
