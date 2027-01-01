# Development

Use Node.js 26 with DSH Web 0.4.1-alpha.1.

```bash
npm ci --ignore-scripts
npm run check
npm test
```

Rebuild the interface dictionaries after editing `src/locales.ts`.

```bash
npm run i18n:build
```

## Browser commands

Use an isolated Harness Web profile with synthetic Skill, MCP and translation data. These tests write to that profile. Set `DSH_TEST_ROOT` to the test instance containing `pid`, `log`, `work`, `user` and `data`. The browser checks verify the running process and use its loopback URL.

```bash
npx playwright install chromium
export DSH_TEST_ROOT=/path/to/test-instance
export DSH_TEST_ARTIFACTS=/path/to/test-output
npm run test:browser
npm run test:workspaces
npm run test:menus
```

Use fresh fixtures for tests that change workspace rules. The optional `npm run test:model` requires the isolated model fixture. See the [0.4.1 test setup](https://github.com/ousiqwq/dsh-capability-desk/blob/7972d70fddc75c8494421cc6dccb41c5be20a688/docs/TESTING.md) for fixture requirements.

The [previous browser tests](https://github.com/ousiqwq/dsh-capability-desk/blob/fd0e2f813a963b960bc297fb3823a933b97a96ea/docs/TESTING.md) cover native controls, translation queues and menu positioning. Their original scripts are preserved as text in [legacy-tests](legacy-tests/). The original [joint acceptance report](NATIVE-UI-MIGRATION-ACCEPTANCE.zh-CN.md) covers the earlier host.
