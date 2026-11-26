// Jest (CommonJS) için yedek: Nest 12'nin ESM-only "load-package.util" dosyası
// import.meta kullandığından CommonJS'e çevrilemez. Aynı fonksiyonlar require ile sağlanır.
const yukle = (ad) => require(ad);
exports.loadPackage = async (ad, _ctx, loaderFn) => (loaderFn ? loaderFn() : yukle(ad));
exports.loadPackageSync = (ad, _ctx, loaderFn) => (loaderFn ? loaderFn() : yukle(ad));
exports.loadPackageCached = (ad) => yukle(ad);
exports.tryLoadPackage = async (ad, loaderFn) => {
  try {
    return loaderFn ? await loaderFn() : yukle(ad);
  } catch {
    return undefined;
  }
};
