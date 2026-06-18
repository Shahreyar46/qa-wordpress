module.exports = {
    testEnvironment: 'jsdom',
    setupFilesAfterFramework: ['<rootDir>/jest/setup.js'],
    moduleNameMapper: {
        '@wordpress/api-fetch': '<rootDir>/jest/__mocks__/@wordpress/api-fetch.js',
        '@wordpress/i18n': '<rootDir>/jest/__mocks__/@wordpress/i18n.js',
        '@wordpress/element': '<rootDir>/jest/__mocks__/@wordpress/element.js',
        '\\.(css|scss)$': '<rootDir>/jest/__mocks__/style-mock.js',
    },
    transform: {
        '^.+\\.[jt]sx?$': 'babel-jest',
    },
    testMatch: ['**/jest/**/*.test.{js,jsx,ts,tsx}'],
    collectCoverageFrom: [
        '../archive-master/src/**/*.{js,jsx}',
        '../archive-master-pro/src/**/*.{js,jsx}',
        '!**/node_modules/**',
        '!**/vendor/**',
    ],
    coverageThreshold: {
        global: {
            lines: 70,
            functions: 70,
        },
    },
};
