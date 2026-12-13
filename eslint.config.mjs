import coreWebVitals from 'eslint-config-next/core-web-vitals';

const eslintConfig = [
    {
        ignores: ['node_modules/**', '.next/**', 'out/**', 'public/**', '.demo-build/**'],
    },
    ...coreWebVitals,
];

export default eslintConfig;
