const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = fs.readFileSync(path.join(__dirname, "../overrides/bettbox.js"), "utf8");
const main = vm.runInNewContext(`${script}\nmain`);

test("keeps rule providers referenced alongside ordinary DNS policy domains", () => {
  const policy = {
    "+.example.com,rule-set:work,rule-set:office": ["1.1.1.1"],
    "rule-set:lan,private": ["system"],
  };
  const result = main({
    dns: { "nameserver-policy": policy },
    "rule-providers": { work: {}, office: {}, lan: {}, private: {}, reject: {} },
    rules: ["RULE-SET,reject,REJECT", "MATCH,PROXY"],
  });

  assert.deepEqual(result.dns["nameserver-policy"], policy);
  assert.deepEqual(Object.keys(result["rule-providers"]).sort(), ["lan", "nfgood-direct", "office", "private", "work"]);
  assert.deepEqual(Array.from(result.rules), ["RULE-SET,nfgood-direct,DIRECT", "MATCH,节点选择"]);
});
