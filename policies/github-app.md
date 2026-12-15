# Factory GitHub App

Agent pull requests must not be authored by the person who approves them. GitHub never counts an author's own review. The [identity probes](../docs/research/starter/2026-12-15-agent-github-identity.md) showed that local and cloud Claude sessions open pull requests as the owner. The `agent` workflow therefore runs the implementer in GitHub Actions under a dedicated GitHub App.

A human with admin rights does every step below. Never paste the private key or tokens into a chat.

## 1. Create the app

Open https://github.com/settings/apps/new (for an organisation: its Settings → Developer settings → GitHub Apps).

| Field | Value |
|---|---|
| GitHub App name | A unique name, for example `<owner>-factory` |
| Homepage URL | The repository URL |
| Webhook | Untick **Active** |
| Repository permissions | Contents: Read and write. Pull requests: Read and write. Issues: Read and write. Metadata: Read-only (set automatically) |
| Every other permission | No access. Leave **Workflows** unset, so the app cannot change `.github/workflows` |
| Where can this app be installed | Only on this account |

After creating the app:
1. Note the **App ID**.
2. Generate a private key. The `.pem` file downloads to your computer.

## 2. Install it on one repository

On the app page, choose **Install App**, then **Only select repositories**, and select only the product repository.

## 3. Store the identity in the `agent` environment

The `agent` environment accepts only the default branch, so pull request branches cannot read its secrets. Run these in a terminal, from the repository folder:

```sh
gh variable set FACTORY_APP_ID --env agent --body "<App ID>"
gh secret set FACTORY_APP_PRIVATE_KEY --env agent < path/to/private-key.pem
```

Then delete the `.pem` file from your downloads.

Commits are attributed to the app's bot user. Find its id with `gh api /users/<app-slug>%5Bbot%5D --jq .id` and store both values:

```sh
gh variable set FACTORY_APP_BOT_NAME --env agent --body "<app-slug>[bot]"
gh variable set FACTORY_APP_BOT_ID --env agent --body "<id>"
```

## 4. Give the agent a model

The cheapest option uses your Claude subscription:

```sh
claude setup-token
gh secret set CLAUDE_CODE_OAUTH_TOKEN --env agent
```

The second command prompts for the token. Paste it there, never into a chat. Model usage then counts against the subscription that created the token. To use API billing instead, set `anthropic_api_key` in the workflow, or use workload identity federation, which needs no stored key.

## 5. Try it

Run the `agent` workflow manually with a small task, for example "Add a sentence to the policies README explaining the agent workflow". Then check:
- the pull request and its commits show the app's bot, not you;
- the commits are verified;
- you can approve the pull request.

Only after this test passes, require pull requests, code owner review and the `ci` check with [`rulesets/main-branch.json`](rulesets/main-branch.json).
