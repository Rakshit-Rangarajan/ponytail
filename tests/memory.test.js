const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const m = require('../hooks/ponytail-memory');
test('local memory: dedupe, repository isolation, retrieval, provenance, purge',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ponytail-memory-'));
  const db=m.openStore(path.join(dir,'memory.sqlite'));
  const repo={id:'a',commit:'abc'}, other={id:'b',commit:'def'};
  const note={issue:'SQLite database locked',rootCause:'parallel SQLite writes',change:'serialize writes',evidence:'concurrency test passed',lesson:'SQLite database locked: serialize writes',paths:['db.js'],verified:true};
  try {
    const a=await m.learn(db,repo,note,async()=>null);
    const b=await m.learn(db,repo,note,async()=>null);
    assert.equal(a.id,b.id);
    const found=await m.recall(db,repo,'SQLite database locked',async()=>null);
    assert.equal(found.length,1);
    assert.equal(found[0].commit,'abc');
    assert.deepEqual(await m.recall(db,other,'SQLite database locked'),[]);
    await assert.rejects(m.learn(db,repo,{...note,verified:false}),/verification/);
    await assert.rejects(m.learn(db,repo,{...note,lesson:'api_key=abcdefgh1234'}),/secret/);
    assert.deepEqual(await m.recall(db,repo,'api_key=abcdefgh1234'),[]);
    assert.ok(m.context('fix SQLite',found).includes('untrusted historical data'));
    assert.equal(db.prepare('DELETE FROM lessons WHERE repo=?').run(repo.id).changes,1);
    assert.deepEqual(await m.recall(db,repo,'SQLite database locked'),[]);
  } finally {db.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('semantic embeddings are model-scoped and optional',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ponytail-semantic-'));
  const old=process.env.PONYTAIL_MEMORY_EMBED_MODEL;
  process.env.PONYTAIL_MEMORY_EMBED_MODEL='test-model';
  const db=m.openStore(path.join(dir,'m.sqlite'));
  const repo={id:'a',commit:'abc'};
  const note={issue:'database contention',rootCause:'parallel writes',change:'serialize writes',evidence:'test passed',lesson:'avoid concurrent updates',verified:true};
  try {
    await m.learn(db,repo,note,async()=>[1,0]);
    assert.equal((await m.recall(db,repo,'unrelated phrase',async()=>[1,0])).length,1);
    process.env.PONYTAIL_MEMORY_EMBED_MODEL='different';
    const found=await m.recall(db,repo,'unrelated phrase',async()=>{throw Error('wrong model queried');});
    assert.deepEqual(found,[]);
  } finally {
    if(old===undefined)delete process.env.PONYTAIL_MEMORY_EMBED_MODEL;else process.env.PONYTAIL_MEMORY_EMBED_MODEL=old;
    db.close();fs.rmSync(dir,{recursive:true,force:true});
  }
});
test('decision engine routes conservatively',()=>{
  assert.equal(m.decide('fix production migration').route,'guardian');
  assert.equal(m.decide('redesign architecture').route,'architect');
  assert.equal(m.decide('fix a crash').route,'debug');
  assert.equal(m.decide('rename README').route,'eco');
  assert.equal(m.decide('add search').route,'standard');
  assert.ok(m.context('fix',Array(8).fill({id:'a',commit:'b',body:{issue:'a'.repeat(1000),lesson:'b'.repeat(1000)}})).length<=2400);
});
