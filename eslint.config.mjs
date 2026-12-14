import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'kizuna-2-handoff/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
