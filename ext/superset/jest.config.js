// Dev-only tests. Layers: tests/unit (core/, pure), tests/component (chart/, jsdom).
module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts', '**/*.test.tsx'],
  // On built outputs, through their own scripts: the evo comparison (tests/compare,
  // `npm run test:evo`) and the dynamic/package parity (tests/parity, `npm run test:parity`)
  testPathIgnorePatterns: ['/node_modules/', '/tests/compare/', '/tests/parity/'],
};
