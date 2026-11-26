// Nest 12 paketleri ESM-only yayınlanır ve bazı dosyalarında `import.meta.url` vardır.
// Jest CommonJS çalıştığı için bu ifade, ts-jest'e girmeden önce __filename ile değiştirilir.
const { TsJestTransformer } = require('ts-jest');

const duzelt = (src) =>
  src
    .replace(/const require = createRequire\(import\.meta\.url\);?/g, '')
    .replace(/import\.meta\.url/g, "require('url').pathToFileURL(__filename).href");

module.exports = {
  createTransformer(options) {
    const t = new TsJestTransformer(options);
    return {
      process: (src, path, cfg) => t.process(duzelt(src), path, cfg),
      getCacheKey: (src, path, cfg) => t.getCacheKey(duzelt(src), path, cfg),
    };
  },
};
