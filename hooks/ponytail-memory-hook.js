#!/usr/bin/env node
// Claude Code / Codex: optional retrieval, never blocks coding if unavailable.
if (process.env.PONYTAIL_MEMORY !== '1') process.exit(0);
const path = require('node:path');
const runtime = require('./ponytail-runtime');
const {isDeactivationCommand} = require('./ponytail-config');
if (runtime.isCopilot || runtime.isQoder || runtime.isCursor || runtime.isCodeBuddy || !runtime.readMode() || runtime.readMode()==='off') process.exit(0);
const memory = require('./ponytail-memory');
let input='', done=false;
const timeout=setTimeout(()=>process.exit(0),6000);
async function finish() {
  if(done) return;
  done=true;
  try {
    const data=JSON.parse(input.replace(/^\uFEFF/,''));
    const prompt=data.prompt;
    if(typeof prompt!=='string'||!prompt.trim()||/^[/$@]ponytail/i.test(prompt)||isDeactivationCommand(prompt)) return;
    const repo=memory.project(data.cwd || process.cwd());
    const db=memory.openStore();
    let matches;
    try {matches=await memory.recall(db,repo,prompt);} finally {db.close();}
    const cli=JSON.stringify(path.join(__dirname,'ponytail-memory.js'));
    const additionalContext=memory.context(prompt,matches)+'\nAfter a completed task with a verified reusable lesson, use node '+cli+' learn with structured JSON on stdin (issue, rootCause, change, evidence, lesson, paths, verified:true). Only capture concise non-secret facts and actual evidence; no transcript, raw source, credentials or speculative outcomes. This is optional; never fabricate evidence.';
    process.stdout.write(JSON.stringify({hookSpecificOutput:{hookEventName:'UserPromptSubmit',additionalContext}}));
  } catch { /* memory is optional */ }
  finally {clearTimeout(timeout);}
}
process.stdin.setEncoding('utf8');
process.stdin.on('data',chunk=>{input+=chunk;if(input.length>65536)process.exit(0);});
process.stdin.on('end',finish);
process.stdin.on('error',()=>process.exit(0));
