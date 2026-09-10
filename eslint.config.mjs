import nx from '@nx/eslint-plugin';

export default [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: [
      '**/dist',
      // Astro writes generated ambient types (content.d.ts, types.d.ts) into
      // `<landing>/.astro/` on every `astro build`. They are gitignored and
      // never authored by us, but they DO trip no-empty-object-type and
      // triple-slash-reference — so a developer who has built the landing
      // locally sees a lint failure CI never reproduces (CI runs no
      // `astro build`). Kept as a repo-wide pattern so future landings are
      // covered too. Matches the directory, not `*.astro` source files.
      '**/.astro',
      '**/vite.config.*.timestamp*',
      '**/vitest.config.*.timestamp*',
    ],
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: ['^.*/eslint(\\.base)?\\.config\\.[cm]?[jt]s$'],
          depConstraints: [
            {
              sourceTag: 'layer:contract',
              onlyDependOnLibsWithTags: ['layer:contract', 'scope:foundation'],
            },
            {
              sourceTag: 'layer:ui',
              onlyDependOnLibsWithTags: [
                'layer:contract',
                'layer:ui',
                'scope:foundation',
              ],
            },
            {
              sourceTag: 'layer:runtime',
              onlyDependOnLibsWithTags: [
                'layer:contract',
                'layer:ui',
                'layer:runtime',
                'scope:foundation',
              ],
            },
            {
              // The app is the composition root and wires the private runtime.
              sourceTag: 'type:app',
              onlyDependOnLibsWithTags: [
                'type:lib',
                'layer:contract',
                'layer:ui',
                'layer:runtime',
              ],
            },
            {
              sourceTag: 'type:e2e',
              onlyDependOnLibsWithTags: ['type:app', 'type:lib'],
            },
            {
              sourceTag: 'type:lib',
              onlyDependOnLibsWithTags: ['type:lib', 'type:contract'],
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      '**/*.ts',
      '**/*.tsx',
      '**/*.cts',
      '**/*.mts',
      '**/*.js',
      '**/*.jsx',
      '**/*.cjs',
      '**/*.mjs',
    ],
    // Override or add rules here
    rules: {},
  },
];
