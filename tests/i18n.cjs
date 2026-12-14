// The VM fixtures assert the simplified Chinese copy from the production catalog.
const messages = require('../app/lib/i18n/zh-Hans.json');
module.exports = function load(name) {
  if (name === '@/app/lib/i18n') return { t: key => messages[key] };
  if (name === '@/app/lib/i18n/display') return { displayLabel: value => value };
  return require(name);
};
