import os,json,sys,shutil
from pathlib import Path
from lab import Lab
key=sys.argv[1]
base=os.environ.get('DSH_CAP_LAB','cap')
assert base in ('cap','cap-review')
x=Lab(base+'/'+key)
assert x.stopped()
p=x.profile/'package.json';pkg=json.loads(p.read_text())
name='dsh-plugin-capability-fixture'
plugin=x.profile/'node_modules'/name;plugin.mkdir(exist_ok=True)
if name not in pkg['dsh']['profile']['bundles']:pkg['dsh']['profile']['bundles'].append(name)
p.write_text(json.dumps(pkg))
(plugin/'package.json').write_text(json.dumps(dict(name=name,type='module',version='1.0.0',exports={'.':'./index.js','./cordis.patch.yml':'./cordis.patch.yml','./package.json':'./package.json'},dsh={'bundle':{'patch':'./cordis.patch.yml'}})))
(plugin/'cordis.patch.yml').write_text('- insert:\n    - id: capability-fixture\n      name: '+name+'\n')
shutil.copy(Path(__file__).resolve().parent/'cap-local.mjs',plugin/'index.js')
(x.profile/'cordis.patch.yml').write_text('- id: agent-default-model\n  config:\n    provider: cap-local\n    model: tiny\n')
for i in range(12):
 n='queue-'+str(i).zfill(2)
 d=x.data/'skills'/n;d.mkdir(parents=True,exist_ok=True);(d/'SKILL.md').write_text('---\nname: '+n+'\ndescription: Skill for concurrency checks.\n---\nBody should never enter model payload\n')
(x.data/'mcp.json').write_text(json.dumps({'mcpServers':{'mock':{'command':os.environ['DSH_LAB_NODE'],'args':[str(Path(os.environ['W'])/'src/dsh-capability-desk/tests/fake-mcp.mjs'),str(x.data/'mock-calls')]}}}))
(x.data/'mock-events.jsonl').write_text('')
