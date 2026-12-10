// Shared by webpack (dynamic bundle) and Jest.
module.exports = api => {
  const isTest = api.env('test');
  return {
    presets: [
      // Jest runs on the local Node; the bundle keeps preset-env defaults
      ['@babel/preset-env', isTest ? { targets: { node: 'current' } } : {}],
      '@babel/preset-react',
      '@babel/preset-typescript',
    ],
  };
};
