import type { Config } from 'jest';
import { pathsToModuleNameMapper } from 'ts-jest';
import ts from 'typescript';

// Path aliases (e.g. the ones added by `nest g library`) live in tsconfig.json,
// so they are read from there instead of being duplicated here.
const { config: tsconfig } = ts.readConfigFile(
  './tsconfig.json',
  ts.sys.readFile,
);
const paths = tsconfig?.compilerOptions?.paths ?? {};

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: 'src/.*\\.spec\\.ts$',
  transform: {
    // @nestjs/* paketleri ESM olarak yayınlanıyor; Node 22'de Jest bunları
    // require() edemediği için ts-jest ile CommonJS'e çevrilir (Node 24'te de çalışır).
    '^.+\\.(t|j)s$': [
      '<rootDir>/test/esm-meta-transformer.js',
      {
        tsconfig: {
          ...tsconfig.compilerOptions,
          allowJs: true,
          module: 'commonjs',
          moduleResolution: 'node10',
          ignoreDeprecations: '6.0',
          resolvePackageJsonExports: false,
        },
      },
    ],
  },
  transformIgnorePatterns: ['/node_modules/(?!(@nestjs|class-validator|class-transformer)/)'],
  moduleNameMapper: {
    // Prisma 7 üretilen dosyalar './x.js' ile import eder, gerçek dosya .ts'dir
    // Nest 12 ESM-only: import.meta kullanan dosya için CommonJS yedeği
    '(^|/)load-package\\.util(\\.js)?$': '<rootDir>/test/load-package.stub.js',
    '^(\\.{1,2}/.*)\\.js$': '$1',
    ...pathsToModuleNameMapper(paths, { prefix: '<rootDir>/' }),
  },
  collectCoverageFrom: [
    'src/**/*.(t|j)s',
    'libs/**/*.(t|j)s',
    'apps/**/*.(t|j)s',
  ],
  coverageDirectory: './coverage',
  testEnvironment: 'node',
};

export default config;
