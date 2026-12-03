const TYPES = ['Feature', 'Enhancement', 'Fix', 'Refactor', 'Test', 'Lint', 'Build', 'Docs', 'Hotfix', 'Revert'];

const TICKET_PATTERN = /^(ENG|ENGDO)-[0-9]{2,5}$/;

module.exports = {
  extends: ['@commitlint/config-conventional'],
  plugins: [
    {
      rules: {
        'scope-ticket': ({ scope }) => [
          typeof scope === 'string' && TICKET_PATTERN.test(scope),
          'scope must be a Linear task id, e.g. Fix(ENG-1234): ... (ENG or ENGDO followed by 2-5 digits)',
        ],
        'subject-starts-capital': ({ subject }) => [
          typeof subject === 'string' && /^[A-Z]/.test(subject),
          'subject must be sentence case, i.e. start with a capital letter',
        ],
      },
    },
  ],
  rules: {
    'type-empty': [2, 'never'],
    'type-enum': [2, 'always', TYPES],
    'type-case': [0],
    'scope-empty': [2, 'never'],
    'scope-case': [0],
    'scope-ticket': [2, 'always'],
    'subject-empty': [2, 'never'],
    'subject-case': [0],
    'subject-starts-capital': [2, 'always'],
    'subject-full-stop': [2, 'never', '.'],
    'subject-min-length': [2, 'always', 10],
    'subject-max-length': [2, 'always', 100],
    'header-max-length': [2, 'always', 126],
  },
};
