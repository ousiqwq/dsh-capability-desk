"""Populate a fresh lab only. This fixture does not start any MCP process."""
import json
import sys
from lab import Lab

def setup(stage, key):
    profile = Lab('cap-review/' + key)
    if stage == 'before':
        assert profile.stopped()
        assert not (profile.data / 'mcp.json').exists()
        (profile.work / '.git').mkdir(exist_ok=True)
        for index in range(150):
            name = f'bench-{index:03d}'
            folder = profile.data / 'skills' / name
            folder.mkdir(parents=True)
            (folder / 'SKILL.md').write_text(
                f'---\nname: {name}\ndescription: A short synthetic description for local performance measurement.\n---\nTest fixture.\n'
            )
        servers = {
            f'fixture-{index}': {'command': 'unapproved-process-placeholder', 'args': []}
            for index in range(45)
        }
        (profile.data / 'mcp.json').write_text(json.dumps({'mcpServers': servers}))
        return
    assert stage == 'after'
    profile.connect()
    for index in range(6):
        path = profile.work / f'sample-{index}'
        (path / '.git').mkdir(parents=True)
        profile.rpc('workspace/create', request={'path': str(path)})

if __name__ == '__main__':
    setup(*sys.argv[1:])
