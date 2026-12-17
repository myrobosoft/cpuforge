/* deep.js — the "Deep dive" layer of every lesson (real-world context, worked example, common mistakes, extra quiz).
 * Data lives in src/deep/*.json; Node merges the files, the build inlines them as root.DeepData. */
(function (root, factory) {
  var data;
  if (typeof module === 'object' && module.exports) {
    var fs = require('fs'), path = require('path'), dir = path.join(__dirname, 'deep');
    data = {};
    fs.readdirSync(dir).filter(function (f) { return /\.json$/.test(f); }).sort().forEach(function (f) {
      var part = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      Object.keys(part).forEach(function (k) { if (data[k]) throw new Error('duplicate deep lesson ' + k + ' in ' + f); data[k] = part[k]; });
    });
    module.exports = factory(data);
  } else root.Deep = factory(root.DeepData || {});
})(typeof self !== 'undefined' ? self : this, function (data) { return data; });
