import sys,json,time,os,uuid,urllib.parse as up
from pathlib import Path
from lab import Lab
def run(key):
 base=os.environ.get('DSH_CAP_LAB','cap')
 assert base in ('cap','cap-review')
 a=Lab(base+'/'+key).connect()
 hold=os.environ.get('DSH_TEST_PENDING')=='1'
 path=a.work/'projectcheck'
 (path/'.git').mkdir(parents=True,exist_ok=True)
 ws=a.rpc('workspace/create',request=dict(path=str(path)))['workspace']
 cap='/workspace-capabilities/v1/'
 state=lambda:a.api(cap+'state?workspace='+up.quote(str(path)))
 action=lambda **kw:a.api(cap+'action',dict(**kw,workspace=str(path),revision=state()['revision']))
 row=state()['mcp'][0];name='mcp__'+row['namespace']+'__ping'
 events=lambda:[json.loads(s) for s in (a.data/'mock-events.jsonl').read_text().splitlines()]
 calls=lambda:(a.data/'mock-calls').read_text().count('called') if (a.data/'mock-calls').exists() else 0
 def until(test):
  for _ in range(80):
   value=test()
   if value:return value
   time.sleep(.08)
  raise ValueError('wait timeout')
 report=[]
 scenarios=('standard','ptc','minimal') if hold else ('standard','ptc','minimal','cordis')
 if not hold and os.environ.get('DSH_TEST_CHAT')=='1':
  scenarios+=('chat',)
 for preset in scenarios:
  v=a.rpc('session/create',request={'workspaceId':ws['workspaceId'],'agentPreset':preset,'sessionId':'session-'+str(uuid.uuid4())})
  sid=v['sessionId']
  result=dict(request=preset,preset=v['agentPreset'])
  report.append(result)
  for enable in [True,False]:
   action(action='rule',kind='skills',key='demo-skill',value=enable)
   assert any(s['name']=='demo-skill' for s in a.rpc('skills/list',request={'sessionId':sid})['skills'])==enable
  result['skillPolicy']=True
  def prompt(command):
   if hold:
    release=a.data/'release'
    release.unlink(missing_ok=True)
    command='HOLD_'+command
   marker=f'CAP_REQUEST {command} {name} {str(uuid.uuid4())[:6]}'
   start=len(events())
   a.rpc('session/prompt',request={'sessionId':sid,'requestId':str(uuid.uuid4()),'mode':'queue','content':[{'type':'text','text':marker}]})
   ev=until(lambda:next((e for e in events()[start:] if e.get('key','').startswith('CAP_REQUEST')),None))
   if hold:
    until(lambda:any(e.get('event')=='issued' for e in events()[start:]))
    result['beforeReleaseCalls']=calls()-baseline
    assert result['beforeReleaseCalls']==0
    action(action='rule',kind='mcp',key=row['id'],value=False)
    release.touch()
   until(lambda:not next(r for r in a.rpc('session/list',_request={})['items'] if r['sessionId']==sid)['running'])
   return ev
  row=state()['mcp'][0]
  action(action='rule' if row['approved'] else 'approve',kind='mcp',key=row['id'],value=True,fingerprint=row['fingerprint'])
  until(lambda:state()['mcp'][0]['tools']>0)
  baseline=calls()
  ev=prompt('CALL_PTC' if preset=='ptc' else 'CALL')
  result.update(offered=name in ev['names'],sdk=name in ev['sdk'])
  if hold:
   result['releasedCalls']=calls()-baseline
   assert result['releasedCalls']==0 and (result['offered'] or result['sdk'])
   continue
  result['allowedCalls']=calls()-baseline
  assert result['allowedCalls']==(0 if preset=='chat' else 1)
  if preset=='chat':
   assert not result['offered'] and not result['sdk']
  action(action='rule',kind='mcp',key=row['id'],value=False)
  start=calls()
  # Clean session to avoid an earlier tool result being in the model conversation.
  sid=a.rpc('session/create',request={'workspaceId':ws['workspaceId'],'agentPreset':preset,'sessionId':'session-'+str(uuid.uuid4())})['sessionId']
  ev=prompt('CALL_PTC' if preset=='ptc' else 'CALL')
  result.update(disabledOffered=name in ev['names'],disabledSdk=name in ev['sdk'],disabledCalls=calls()-start)
  print(key,result,flush=True)
  assert not result['disabledOffered'] and not result['disabledSdk'] and not result['disabledCalls']
 output=Path(os.environ.get('DSH_TEST_ARTIFACTS',Path(os.environ['W'])/'report/cap'/key.split('-')[-1]))
 output.mkdir(parents=True,exist_ok=True)
 (output/('inflight.json' if hold else 'presets.json')).write_text(json.dumps(report,indent=2))
for key in sys.argv[1:]:run(key)
