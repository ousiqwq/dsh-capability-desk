// Exercise the actual plugin inside a disposable DSH web profile.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
const cli=process.env.DSH_TEST_CLI;
assert.ok(cli,'Set DSH_TEST_CLI to the DSH runtime lib/bin.js');
const repo=fileURLToPath(new URL('../',import.meta.url));
const rootDir=await mkdtemp(join(tmpdir(),'cap-folders-')),dshHome=join(rootDir,'dsh'),profile=join(dshHome,'profiles','web');
const output=process.env.DSH_TEST_ARTIFACTS;
const socket=createServer();await new Promise(resolve=>socket.listen(0,'127.0.0.1',resolve));const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
const root='http://127.0.0.1:'+port;
let server,b,stopped;
try {
  if(output) await mkdir(output,{recursive:true});
  await mkdir(join(profile,'node_modules'),{recursive:true});
  await symlink(repo,join(profile,'node_modules','dsh-plugin-workspace-capabilities'));
  await writeFile(join(profile,'package.json'),JSON.stringify({name:'dsh-profile-web',private:true,dsh:{profile:{bundles:['@deepseek-ai/dsh-base','@deepseek-ai/dsh-web-app','dsh-plugin-workspace-capabilities']}}}));
  await writeFile(join(profile,'cordis.yml'),'[]\n');
  await writeFile(join(profile,'cordis.patch.yml'),'- id: session-title-llm\n  disabled: true\n');
  await writeFile(join(dshHome,'mcp.json'),JSON.stringify({mcpServers:{'calendar-fixture':{command:'not-launched-by-ui-test'}}}));
  server=spawn(process.execPath,[resolve(cli),'web','--host','127.0.0.1','--port',String(port),'--no-open'],{cwd:rootDir,env:{...process.env,DSH_HOME:dshHome},stdio:['ignore','pipe','pipe']});
  stopped=new Promise(resolve=>server.once('exit',resolve));
  let log='';for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>{log+=chunk;});
  for(let i=0;i<200 && !log.includes('?token=') && server.exitCode===null;i++)await delay(100);
  const token=log.match(/\?token=([\w%.-]+)/)?.[1];assert.ok(token,'Isolated host must start');
  b=await chromium.launch({executablePath:process.env.DSH_TEST_CHROME,headless:true});
  const page=await b.newPage({locale:'zh-CN',viewport:{width:1440,height:960},colorScheme:'dark'}),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const welcome=page.getByRole('dialog',{name:/^(开始使用|Get started)$/});
  await page.addLocatorHandler(welcome,async () => {
    // The sign-in prompt can open behind Settings during reload.
    await welcome.getByRole('button',{name:/^(关闭|Close)$/}).evaluate(button => button.click());
  });
  await page.goto(root+'/?token='+token);page.setDefaultTimeout(10000);
const button=(name,parent=page)=>parent.getByRole('button',{name,exact:true});
await page.getByRole('button',{name:/^(继续|Continue)$/}).click({timeout:1500}).catch(()=>{});
await button('账号菜单').click();await page.getByText('设置',{exact:true}).last().click();await button('Skill 与 MCP').click();
const app=page.locator('.wc-page'), home=app.locator('.wc-section').first(), prefs=page.getByRole('dialog',{name:'Skill 与 MCP 设置',exact:true});
const btn=name=>button(name,app), menu=name=>page.getByRole('menuitem',{name,exact:true}), editor=page.locator('.wc-folder-dialog');
const card=key=>app.locator('article[data-capability="'+key+'"]');
async function checkTranslationControls(item, name) {
  const footer=item.locator('.wc-item-footer');
  await button('去除翻译 '+name,footer).waitFor();
  await button('重新翻译 '+name,footer).waitFor();
}
const state=async()=>{const res=await page.request.get(root+'/workspace-capabilities/v1/state');assert.equal(res.status(),200);return res.json()};
const mutate=async(fn)=>{const resp=page.waitForResponse(r=>r.url().endsWith('/action')&&r.request().method()==='POST');await fn();const r=await resp;if(!r.ok())throw Error(String(r.status())+' '+await r.text());await page.waitForFunction(()=>!document.querySelector('.wc-library-bar button:disabled'));return r.json()};
const idRow=id=>app.locator('[data-node="'+id+'"]');const folderName='数据整理',inner='日历',second='归档';
await btn('文件夹').waitFor();assert.equal(await btn('文件夹').getAttribute('aria-pressed'),'true');
let catalog=await mutate(()=>btn('重新发现').click());const workspace=catalog.workspaces[0].path,leaf=catalog.skills[0].name,mcp=catalog.mcp.find(x=>x.name==='calendar-fixture');assert.ok(mcp);
await btn('规则范围').click();const list=page.locator('.wc-scope-path').filter({hasText:workspace});await list.waitFor();const field=await btn('规则范围').boundingBox(),popup=await page.getByRole('menu').boundingBox();assert.ok(popup.width>=field.width-2);await list.click();
await btn('设置').click();const remember=prefs.getByRole('switch',{name:'记住列表展开状态',exact:true});
await remember.waitFor();
assert.equal(await remember.getAttribute('aria-checked'),'false');
assert.equal(await button('全部收起',prefs).getAttribute('aria-pressed'),'true');
assert.equal(await button('全部展开',prefs).isEnabled(),true);
const init=await prefs.getByRole('switch').evaluateAll(es=>es.map(el=>el.getAttribute('aria-checked')));
assert.deepEqual(init,['false','false','false','false']);
await prefs.getByRole('tab',{name:'翻译',exact:true}).click();await prefs.locator('summary').filter({hasText:'单项翻译'}).click();assert.equal(await prefs.locator('select:visible').count(),1);
await prefs.getByRole('tab',{name:'常规',exact:true}).click();await mutate(()=>prefs.getByRole('switch',{name:'新发现的 Skill 默认启用'}).click());assert.equal((await state()).defaults.skills,true);await mutate(()=>prefs.getByRole('switch',{name:'新发现的 Skill 默认启用'}).click());
await button('完成',prefs).click();assert.notEqual(await btn('规则范围').innerText(),'全局默认');
async function create(name,parent=''){if(parent){await idRow(parent).click({button:'right'});await menu('新建子文件夹').click();}else await btn('新建文件夹').click();await editor.getByLabel('名称',{exact:true}).fill(name);await editor.getByLabel('描述（选填）').fill('用于分组');const data=await mutate(()=>button('创建',editor).click());await editor.waitFor({state:'hidden'});return data.library.find(x=>x.name===name&&x.parent===parent).id;}
const lead=id=>idRow(id).locator('.wc-lead');
async function checkOpen(id,expected){
  assert.equal(await lead(id).getAttribute('aria-expanded'),String(expected),id);
}
const f=await create(folderName), nested=await create(inner,f), f2=await create(second);
await checkOpen(nested,false);await checkOpen(f2,false);
await lead(nested).click();
await btn('设置').click();await remember.click();await button('完成',prefs).click();
async function drag(id,target){const data=await mutate(()=>idRow(id).dragTo(idRow(target)));assert.equal(data.library.find(n=>n.id===id).parent,target)}
await drag('skill:'+leaf,nested);await drag('mcp:'+mcp.id,nested);
await mutate(()=>idRow(f).getByRole('switch').click());
await idRow('skill:'+leaf).locator('.wc-lead').click();assert.ok((await app.locator('[data-capability="'+leaf+'"]').innerText()).includes(folderName));
await checkTranslationControls(card(leaf),leaf);
await mutate(()=>idRow(f).getByRole('switch').click());
await idRow('skill:'+leaf).locator('.wc-lead').click();
if (output) {await home.screenshot({path:join(output,'folders.png')});await btn('设置').click();await prefs.screenshot({path:join(output,'settings.png'),animations:'disabled'});await button('完成',prefs).click();}
const folders=await idRow(f).evaluate(el=>[getComputedStyle(el).borderTopWidth,getComputedStyle(el.parentElement).borderBottomWidth]);assert.deepEqual(folders,['0px','0px']);
await btn('平铺卡片').click();await page.getByRole('searchbox').fill(inner);assert.equal(await app.locator('.wc-flat').count(),2);
await checkTranslationControls(card(leaf),leaf);
await page.getByRole('searchbox').fill('');await page.getByRole('tab',{name:/MCP/}).click();
await checkTranslationControls(card(mcp.id),mcp.name);
await btn('设置').click();await button('完成',prefs).click();assert.equal(await btn('平铺卡片').getAttribute('aria-pressed'),'true');
await page.getByRole('tab',{name:/全部/}).click();await btn('文件夹').click();await idRow(nested).click({button:'right'});await menu('编辑文件夹').click();await editor.getByLabel('名称',{exact:true}).fill(inner+'工具');await mutate(()=>button('保存',editor).click());
await idRow(nested).click({button:'right'});await menu('移动到…').click();await editor.getByLabel('目标文件夹').selectOption(f2);await mutate(()=>button('保存',editor).click());
await idRow(nested).click({button:'right'});await menu('解散文件夹').click();let data=await mutate(()=>button('解散',editor).click());assert.deepEqual(data.library.filter(n=>n.parent===f2).map(n=>n.id).sort(),['skill:'+leaf,'mcp:'+mcp.id].sort());await app.locator('.wc-folder-dialog').waitFor({state:'hidden'});
async function reenter(){
  await page.reload({waitUntil:'domcontentloaded'});
  await button('账号菜单').click();
  await page.getByText('设置',{exact:true}).last().click();
  await button('Skill 与 MCP').click();
  await lead(f2).waitFor();
}
const skillId='skill:'+leaf;
const revision=(await state()).revision;
await lead(skillId).click();
await lead(f2).click();
await reenter();
await checkOpen(f,true);await checkOpen(f2,false);
const search=app.getByRole('searchbox');
await search.fill(leaf);
await checkOpen(f2,true);await checkOpen(skillId,false);
await lead(skillId).click();await lead(f2).click();
await search.fill('');
await checkOpen(f2,false);
await lead(f2).click();await checkOpen(skillId,true);
await btn('设置').click();
await page.keyboard.press('Escape');
await prefs.waitFor({state:'hidden'});
assert.equal(await btn('设置').evaluate(el=>document.activeElement===el),true);
await btn('设置').click();
await remember.click();await button('全部收起',prefs).click();await button('完成',prefs).click();
await checkOpen(f2,true);
await reenter();await checkOpen(f,false);await checkOpen(f2,false);
await lead(f2).click();await checkOpen(skillId,false);
await reenter();await checkOpen(f2,false);
await btn('设置').click();await button('全部展开',prefs).click();await button('完成',prefs).click();
await reenter();await checkOpen(f,true);await checkOpen(f2,true);
await lead(f).click();await btn('设置').click();await remember.click();await button('完成',prefs).click();
await reenter();await checkOpen(f,false);await checkOpen(f2,true);
assert.equal((await state()).revision,revision);
for(const width of [1280,700,390]){await page.setViewportSize({width,height:960});await app.waitFor();let sizes=await app.evaluate(el=>({outer:el.clientWidth,scroll:el.scrollWidth}));assert.ok(sizes.scroll<=sizes.outer+1,JSON.stringify(sizes))}
await btn('设置').click();
const narrow=await prefs.boundingBox();assert.ok(narrow.width<=390);
assert.ok(await prefs.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
await prefs.getByRole('tab',{name:'翻译',exact:true}).click();
for (const width of [390,700,1280]) {
  await page.setViewportSize({width,height:960});
  const inputField=await prefs.locator('.wc-language-input').boundingBox();
  const saveButton=await button('保存语言',prefs).boundingBox();
  assert.ok(saveButton.x-(inputField.x+inputField.width)>=7.5, 'Language input and save button overlap at '+width);
  assert.ok(Math.abs(inputField.y+inputField.height-saveButton.y-saveButton.height)<=1, 'Language controls are vertically misaligned at '+width);
}
if (output) await prefs.screenshot({path:join(output,'translation-settings.png'),animations:'disabled'});
await button('完成',prefs).click();
assert.deepEqual(errors,[]);console.log('PASS on isolated DSH: fresh defaults, workspace selection / same-width path menu, defaults edit from workspace, right-click nested create / edit / move / dissolve, real Skill and MCP drags, nested gates, divider widths, flat search / filter, native settings modal, persisted expansion and item details, temporary search, both unremembered defaults, aligned translation controls at three widths, no page errors.');

} finally {
  try { await b?.close(); }
  finally { if(server && server.exitCode===null){server.kill();await stopped;}await rm(rootDir,{recursive:true,force:true}); }
}
