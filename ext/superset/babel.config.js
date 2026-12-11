// Shared by webpack (dynamic bundle) and Jest.
module.exports = api => {
  const isTest = api.env('test');
  return {
    presets: [
      // Jest runs on the local Node. The bundle targets browsers with ES module
      // support (async/await native, no regenerator runtime): Superset's own
      // frontend needs them anyway. Same level as tsconfig's ES2017.
      ['@babel/preset-env', { targets: isTest ? { node: 'current' } : { esmodules: true } }],
      '@babel/preset-react',
      '@babel/preset-typescript',
    ],
  };
};
