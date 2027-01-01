# Capability Desk · Skills and MCP

[简体中文](https://github.com/ousiqwq/dsh-capability-desk/blob/main/README.md) | **English**

Manage Skills and MCP servers in DeepSeek Harness. Organize entries into folders, set workspace rules, and read or translate descriptions.

## Installation

The GitHub build **1.4.0-local.5** was tested with **DSH Web 0.4.1-alpha.1** and **Node.js 26.13.1**. Run either command on the DSH host.

**With the DSH CLI**

```sh
dsh plugin --profile web add https://github.com/ousiqwq/dsh-capability-desk/archive/refs/heads/main.tar.gz
```

**With npx**

```sh
npx --yes --package=@deepseek-ai/dsh@0.4.1-alpha.1 --package=pnpm@11.28.5 dsh plugin --profile web add https://github.com/ousiqwq/dsh-capability-desk/archive/refs/heads/main.tar.gz
```

Both commands install the plugin from GitHub. Replace `web` with your profile name if needed. Restart that profile and check that the plugin is enabled in Plugin Manager.

## Open and organize the library

Open **Settings → Skills and MCP**. Global defaults lists all discovered entries and controls the default enablement of Skills. Each workspace can inherit or override these rules. Workspaces with the same local root share their rules. Source labels show the workspace, DSH, or external app and a shortened path.

![The folder view highlighting the view switcher and a nested folder](https://raw.githubusercontent.com/ousiqwq/dsh-capability-desk/main/docs/images/skills.en.png?v=readme-20261128)

1. **View switcher** alternates between folders and flat cards.
2. **Folders** can be nested and enabled or disabled as a group. Create a folder, then drag Skills, MCP servers, or subfolders into it. The context menu also offers Move to….

## View MCP connections and tools

The library also lists configured MCP servers that have not connected. Standard and PTC modes apply the active agent and workspace rules. Tool access is checked again before execution, including when you disable a tool while the model is responding.

Choose **MCP** and **Flat cards** to see connection status and tool descriptions. Approve an external MCP configuration before its first connection.

![An MCP card highlighting the view switcher and tool descriptions](https://raw.githubusercontent.com/ousiqwq/dsh-capability-desk/main/docs/images/mcp.en.png?v=readme-20261128)

## List, discovery, and translation settings

Open **Settings → Discovery sources** to control DSH Skill discovery and scanning of other applications' Skills and MCP entries independently. DSH Skill discovery is on by default. Select a workspace scope to see the Skills in its `.dsh/skills/`. Default and per-entry enablement rules govern discovered entries.

Settings also cover saved list expansion and translation. Use **Translation** to set the target language or translate the visible list. In either view, open an entry’s card to translate it or clear its translation.

![Skills and MCP settings highlighting the list expansion option](https://raw.githubusercontent.com/ousiqwq/dsh-capability-desk/main/docs/images/settings.en.png?v=readme-20261128)

Translations are saved locally for display. Workspace rules apply in Standard, PTC, and subagents.

## License

[MIT](https://github.com/ousiqwq/dsh-capability-desk/blob/main/LICENSE)
