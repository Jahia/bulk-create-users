// The build no longer uses Babel (Vite transforms JSX). @babel/eslint-parser, which
// @jahia/eslint-config sets, still needs the React preset to parse JSX: take the one
// @jahia/eslint-config depends on, instead of a Babel config file.
const presetReact = require.resolve('@babel/preset-react', {paths: [require.resolve('@jahia/eslint-config')]});

module.exports = {
    extends: ['@jahia/eslint-config'],
    parserOptions: {
        requireConfigFile: false,
        babelOptions: {
            presets: [presetReact]
        }
    },
    rules: {
        'react/prop-types': 'off'
    }
};
