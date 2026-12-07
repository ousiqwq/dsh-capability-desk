# Capability Desk · Skills and MCP

[简体中文](https://github.com/ousiqwq/dsh-capability-desk/blob/main/README.md) | **English**

Manage Skills and MCP servers in DeepSeek Harness. Organize entries into folders, set workspace rules, and read or translate descriptions.

## Installation

Use Node.js **26.13.1 or later**. Supports DSH Web **0.2.1-rc.3, 0.2.1-rc.5, 0.2.2-rc.2, and 0.2.3-alpha.2**.

**With the DSH CLI**

```sh
dsh plugin --profile web add github:ousiqwq/dsh-capability-desk
```

**With npx**

```sh
npx --yes --package=@deepseek-ai/dsh@0.2.3-alpha.2 --package=pnpm@11.28.5 dsh plugin --profile web add github:ousiqwq/dsh-capability-desk
```

Run on the DSH host. Replace `web` with your profile name if needed. Enable the plugin in Plugin Manager. If its controls do not appear, restart that DSH profile.

The screenshots below show the GitHub version.

## Open and organize the library

Open **Settings → Skills and MCP**. Global defaults lists all discovered entries and controls the default enablement of Skills. Each workspace can inherit or override these rules. Workspace source labels indicate where a Skill was found.

![The folder view highlighting the view switcher and a nested folder](https://raw.githubusercontent.com/ousiqwq/dsh-capability-desk/main/docs/images/skills.en.png?v=readme-20261128)

1. **View switcher** alternates between folders and flat cards.
2. **Folders** can be nested and enabled or disabled as a group. Create a folder, then drag Skills, MCP servers, or subfolders into it. The context menu also offers Move to….

## View MCP connections and tools

Choose **MCP** and **Flat cards** to see connection status and tool descriptions. Approve an external MCP configuration before its first connection.

![An MCP card highlighting the view switcher and tool descriptions](https://raw.githubusercontent.com/ousiqwq/dsh-capability-desk/main/docs/images/mcp.en.png?v=readme-20261128)

## List, discovery, and translation settings

Open **Settings → Discovery sources** to control DSH Skill discovery and scanning of other applications' Skills and MCP entries independently. DSH Skill discovery is on by default. Select a workspace scope to see the Skills in its `.dsh/skills/`. Default and per-entry enablement rules govern discovered entries.

Settings also cover saved list expansion and translation. Use **Translation** to set the target language or translate the visible list. In either view, open an entry’s card to translate it or clear its translation.

![Skills and MCP settings highlighting the list expansion option](https://raw.githubusercontent.com/ousiqwq/dsh-capability-desk/main/docs/images/settings.en.png?v=readme-20261128)

Translations are saved locally for display. Workspace rules apply in Standard, PTC, and subagents.

## License

[MIT](https://github.com/ousiqwq/dsh-capability-desk/blob/main/LICENSE)
