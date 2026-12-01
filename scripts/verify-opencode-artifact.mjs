// Registry artifact inspection only. Does not execute the plugin, run an
// OpenCode host, connect a tenant or grant any runtime authority.
import assert from "node:assert/strict";
import {mkdtemp,readFile,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,basename} from "node:path";
import {execFileSync} from "node:child_process";

const versions=JSON.parse(await readFile(new URL("../package-versions.json",import.meta.url),"utf8"));
const name="@tryvira/opencode", version=versions.npm[name];
assert.match(version,/^\d+\.\d+\.\d+$/,"OpenCode version pin missing");
const dir=await mkdtemp(join(tmpdir(),"vira-opencode-artifact-"));
const command=(name,args)=>execFileSync(name,args,{cwd:dir,encoding:"utf8",maxBuffer:32*1024*1024,timeout:120000});
try {
  const pack=JSON.parse(command("npm",["pack",name+"@"+version,"--ignore-scripts","--json","--fetch-retries=1","--fetch-timeout=30000"]));
  assert.equal(pack.length,1);
  assert.equal(pack[0].name,name);
  assert.equal(pack[0].version,version);
  const filename=pack[0].filename;
  assert.equal(basename(filename),filename);
  const archive=join(dir,filename);
  const entries=new Set(command("tar",["-tzf",archive]).trim().split("\n"));
  const manifest=JSON.parse(command("tar",["-xOzf",archive,"package/package.json"]));
  assert.equal(manifest.name,name);
  assert.equal(manifest.version,version);
  assert.equal(manifest.type,"module");
  for (const entry of [".","./server","./tui"]) {
    const target=manifest.exports?.[entry];
    const file=typeof target==="string"?target:target?.import;
    assert.ok(typeof file==="string"&&/^\.\/dist\/[A-Za-z0-9_.-]+\.js$/.test(file),"Missing supported package export "+entry);
    const member="package/"+file.slice(2);
    assert.ok(entries.has(member),"Published export file missing: "+entry);
    const local=join(dir,basename(file)+".mjs");
    await writeFile(local,command("tar",["-xOzf",archive,member]));
    command(process.execPath,["--check",local]);
  }
  console.log("OPENCODE_PUBLISHED_ARTIFACT_PASS version="+version+" exports=3 (package and syntax only; no host execution)");
} finally {
  await rm(dir,{recursive:true,force:true});
}
