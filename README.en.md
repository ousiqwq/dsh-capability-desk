# Capability Desk · Skills and MCP

[简体中文](https://github.com/ousiqwq/dsh-capability-desk/blob/main/README.md) | **English**

Manage Skills and MCP servers in DeepSeek Harness. Organize entries into folders, set workspace rules, and read or translate descriptions.

## Isolated installation

Local release **1.4.0-local.5** targets DSH Web **0.4.1-alpha.1** and Node 26.13.1. Set HOME, DSH_HOME and the temporary and cache directories to a disposable profile. Use the target dsh CLI. Build in the source directory or run just the last command beside the packaged tarball.

~~~sh
npm ci --ignore-scripts --no-fund --no-audit
npm run check
npm test
npm pack
dsh plugin --profile web add "$PWD/dsh-plugin-workspace-capabilities-1.4.0-local.5.tgz"
~~~

Restart the test profile and verify Skills & MCP in Plugin Manager. All runtime JS in dist is generated from TypeScript and TSX. Workspaces sharing a main directory share its rules, with confirmation required for grants. Remote machines and additional directories receive no local grants. For rollback restore the previous host, plugin, profile, policy.json and translations.json from one snapshot. Never share a test home with production.

## Open and organize the library

Open **Settings → Skills and MCP**. Global defaults lists all discovered entries and controls the default enablement of Skills. Each workspace can inherit or override these rules. Source labels show the workspace, DSH, or external app and a shortened path.


1. **View switcher** alternates between folders and flat cards.
2. **Folders** can be nested and enabled or disabled as a group. Create a folder, then drag Skills, MCP servers, or subfolders into it. The context menu also offers Move to….

## View MCP connections and tools

The library also lists configured MCP servers that have not connected. Standard and PTC modes apply the active agent and workspace rules. Tool access is checked again before execution, including when you disable a tool while the model is responding.

Choose **MCP** and **Flat cards** to see connection status and tool descriptions. Approve an external MCP configuration before its first connection.


## List, discovery, and translation settings

Open **Settings → Discovery sources** to control DSH Skill discovery and scanning of other applications' Skills and MCP entries independently. DSH Skill discovery is on by default. Select a workspace scope to see the Skills in its `.dsh/skills/`. Default and per-entry enablement rules govern discovered entries.

Settings also cover saved list expansion and translation. Use **Translation** to set the target language or translate the visible list. In either view, open an entry’s card to translate it or clear its translation.


Translations are saved locally for display. Workspace rules apply in Standard, PTC, and subagents.

## License

[MIT](https://github.com/ousiqwq/dsh-capability-desk/blob/main/LICENSE)
