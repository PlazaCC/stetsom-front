import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import { defineConfig, globalIgnores } from 'eslint/config'

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    '.sonar-local/**',
    '.next/**',
    'coverage/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'types/routes.d.ts',
    'types/cache-life.d.ts',
    'types/validator.ts',
  ]),
])

export default eslintConfig
