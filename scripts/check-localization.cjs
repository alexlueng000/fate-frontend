const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'app/lib/i18n');
const hans = require(path.join(dir, 'zh-Hans.json'));
const hant = require(path.join(dir, 'zh-Hant.json'));
assert.deepEqual(Object.keys(hans).sort(), Object.keys(hant).sort());
for (const key of Object.keys(hans)) {
  const variables = text => [...text.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort();
  assert.deepEqual(variables(hans[key]), variables(hant[key]), key);
}
function load(file) {
  const source = ts.transpileModule(fs.readFileSync(file,'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2020}}).outputText;
  const result={exports:{}};
  const localRequire = name => name.startsWith('.') ? (name.endsWith('.json') ? require(path.resolve(path.dirname(file),name)) : load(path.resolve(path.dirname(file),name+'.ts'))) : require(name);
  new Function('require','module','exports',source)(localRequire,result,result.exports);
  return result.exports;
}
delete process.env.NEXT_PUBLIC_LOCALE;
const display = load(path.join(dir,'display.ts'));
assert.equal(display.displayText('八字 六爻 变卦 本卦 之卦 世爻 应爻 月建 日辰 用神 忌神 仇神 原神'), '八字 六爻 變卦 本卦 之卦 世爻 應爻 月建 日辰 用神 忌神 仇神 原神');
assert.equal(display.displayText('丑 己丑 丑时 藏干 明干 月干 年干 时干'), '丑 己丑 丑時 藏干 明干 月干 年干 時干');
assert.equal(display.displayText('丑陋'), '醜陋');
const tree={type:'root',children:[{type:'element',tagName:'a',properties:{href:'/简体路径'},children:[{type:'text',value:'解读记录'}]},{type:'element',tagName:'code',children:[{type:'text',value:'业务键值'}]}]};
display.rehypeTraditionalText()(tree);
assert.equal(tree.children[0].children[0].value,'解讀記錄');
assert.equal(tree.children[0].properties.href,'/简体路径');
assert.equal(tree.children[1].children[0].value,'业务键值');
process.env.NEXT_PUBLIC_LOCALE='zh-Hans';
assert.equal(load(path.join(dir,'display.ts')).displayText('解读记录'),'解读记录');
console.log(`Validated ${Object.keys(hant).length} paired messages, placeholders, terminology and display boundaries.`);
