// Dev-only tests. Layers: tests/unit (core/, pure), tests/component (chart/, jsdom).
module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts', '**/*.test.tsx'],
  // The evo comparison (tests/compare) runs only through `npm run test:evo`
  testPathIgnorePatterns: ['/node_modules/', '/tests/compare/'],
};
