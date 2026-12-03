/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

'use strict';

jest.disableAutomock();

const { RuleTester } = require('eslint');
const validStyles = require('../src/stylex-valid-styles').default;
const nonstandardStyles =
  require('../src/stylex-no-nonstandard-styles').default;

const tester = new RuleTester({
  parser: require.resolve('hermes-eslint'),
  parserOptions: { ecmaVersion: 6, sourceType: 'module' },
});
const code = (body) => `import * as stylex from '@stylexjs/stylex'; ${body}`;
const aliases = ['const key0 = "--step-size";'];
for (let index = 1; index <= 250; index += 1) {
  aliases.push(`const key${index} = key${index - 1};`);
}

tester.run('static style values', validStyles, {
  valid: [
    ...[
      'none',
      'forwards',
      'backwards',
      'both',
      'forwards, none',
      'none,backwards,both',
      ' FORWARDS , BOTH ',
      '\tforwards\n,\r\nnone\f',
      'inherit',
    ].map((value) =>
      code(
        `stylex.create({root: {animationFillMode: ${JSON.stringify(value)}}});`,
      ),
    ),
    ...[':dir(ltr)', ':dir(rtl)', ':DIR( RTL )'].map((selector) =>
      code(
        `stylex.create({root: {transform: {default: 'none', ${JSON.stringify(selector)}: {default: 'scaleX(-1)', '[data-expanded]': 'scaleX(-1) rotate(90deg)'}}}});`,
      ),
    ),
    code(`const key = 'color'; stylex.create({root: {[key]: 'red'}});`),
    code(`const key = '--step-size'; const alias = key;
      stylex.create({root: {[alias]: '16px'}});`),
    code(`const key = 'color'; const alias = key;
      function build(key) { return stylex.create({root: {[alias]: 'red'}}); }`),
    code(`const key = 'colro'; { const key = 'color';
      stylex.create({root: {[key]: 'red'}}); }`),
    code(`const key = 'color'; function build() { const alias = key;
      { const key = alias; return stylex.create({root: {[key]: 'red'}}); } }`),
    {
      code: code(`const selector = ':unknown'; { const selector = ':hover';
        stylex.create({root: {[selector]: {color: 'red'}}}); }`),
      options: [{ allowOuterPseudoAndMedia: true }],
    },
    code(`const key = '--step-size';
      stylex.create({root: {[key]: {default: '16px', ':hover': '18px'}}});`),
    code(`${aliases.join(' ')} stylex.create({root: {[key250]: '16px'}});`),
    {
      code: code(`const key = ('--step-size' as const) satisfies string;
        stylex.create({root: {[key]: '16px'}});`),
      parser: require.resolve('@typescript-eslint/parser'),
    },
    code(`stylex.create({root: {zIndex: 'var(--layer, auto)'}});`),
    code('stylex.create({root: {zIndex: `var(--layer, 10)`}});'),
    code(
      'const name = "--layer"; const fallback = 10; const alias = name; ' +
        'stylex.create({root: {zIndex: `var(${alias}, ${fallback})`}});',
    ),
    code(
      'const name = "--layer"; const alias = name; function build(name) { ' +
        'return stylex.create({root: {zIndex: `var(${alias})`}}); }',
    ),
    code(
      'const name = "--weight"; ' +
        'stylex.create({root: {fontWeight: `var(${name}, 400)`}});',
    ),
    code(`stylex.create({root: (layer) => ({zIndex: layer})});`),
    code(`stylex.create({root: {WebkitBackdropFilter: 'blur(12px)'}});`),
    code(
      'const radius = "12px"; ' +
        'stylex.create({root: {WebkitBackdropFilter: `blur(${radius})`}});',
    ),
  ],
  invalid: [
    ...[
      '',
      'forwards,',
      ',none',
      'forwards,,none',
      'forwards none',
      'forwards, inherit',
      'none, bogus',
    ].map((value) => ({
      code: code(
        `stylex.create({root: {animationFillMode: ${JSON.stringify(value)}}});`,
      ),
      errors: 1,
    })),
    ...[':dir()', ':dir(ltr rtl)', ':dir(rtl,ltr)'].map((selector) => ({
      code: code(
        `stylex.create({root: {transform: {default: 'none', ${JSON.stringify(selector)}: {default: 'scaleX(-1)'}}}});`,
      ),
      errors: 1,
    })),
    {
      code: code(`const key = 'color'; function build(key) {
        return stylex.create({root: {[key]: 'red'}}); }`),
      errors: [{ message: 'Computed key cannot depend on function argument' }],
    },
    {
      code: code(`const key = 'color'; { const key = 'colro';
        stylex.create({root: {[key]: 'red'}}); }`),
      errors: [{ message: 'This is not a key that is allowed by stylex' }],
    },
    {
      code: code(
        `const key = getKey(); stylex.create({root: {[key]: 'red'}});`,
      ),
      errors: [{ message: 'Computed key cannot be resolved.' }],
    },
    {
      code: code(`let key = 'color'; key = 'width';
        stylex.create({root: {[key]: 'red'}});`),
      errors: [{ message: 'Computed key cannot be resolved.' }],
    },
    {
      code: code(`const key = alias; const alias = key;
        stylex.create({root: {[key]: 'red'}});`),
      errors: [{ message: 'Computed key cannot be resolved.' }],
    },
    {
      code: code(`const key = alias; const alias = key;
        stylex.create({root: {[key]: {default: 'red'}}});`),
      errors: [{ message: 'Keys must be strings' }],
    },
    {
      code: code(`const key = key as string;
        stylex.create({root: {[key]: 'red'}});`),
      parser: require.resolve('@typescript-eslint/parser'),
      errors: [{ message: 'Computed key cannot be resolved.' }],
    },
    {
      code: code(`const key = 123; stylex.create({root: {[key]: 'red'}});`),
      errors: [{ message: /static literal string values/ }],
    },
    {
      code: code(`const selector = ':hover'; { const selector = ':unknown';
        stylex.create({root: {[selector]: {color: 'red'}}}); }`),
      options: [{ allowOuterPseudoAndMedia: true }],
      errors: [{ message: /Nested styles can only be used/ }],
    },
    {
      code: code(`const key = '--step-size';
        stylex.create({root: {[key]: '16px'}});`),
      options: [{ allowRawCSSVars: false }],
      errors: [{ message: 'This is not a key that is allowed by stylex' }],
    },
    ...[
      'stylex.create({root: {zIndex: "front"}});',
      'stylex.create({root: {zIndex: "var(layer)"}});',
      'stylex.create({root: {zIndex: "var(--layer"}});',
      'const name = "--layer"; stylex.create({root: {zIndex: `other(${name})`}});',
      'const name = getName(); stylex.create({root: {zIndex: `var(${name})`}});',
      'const name = alias; const alias = name; stylex.create({root: {zIndex: `var(${name})`}});',
      'const name = "--layer"; stylex.create({root: (name) => ({zIndex: `var(${name})`})});',
      'stylex.create({root: {WebkitBackdropFilter: 12}});',
      'stylex.create({root: {WebkitBackdropFiltre: "blur(12px)"}});',
    ].map((body) => ({ code: code(body), errors: 1 })),
  ],
});

tester.run('nonstandard computed style keys', nonstandardStyles, {
  valid: [
    code(`const key = 'float'; function build(key) {
      return stylex.create({root: {[key]: 'start'}}); }`),
    code(`const key = alias; const alias = key;
      stylex.create({root: {[key]: {default: 'start'}}});`),
  ],
  invalid: [
    {
      code: code(`const key = 'float';
        stylex.create({root: {[key]: 'start'}});`),
      output: code(`const key = 'float';
        stylex.create({root: {[key]: 'inline-start'}});`),
      errors: [
        {
          message: /inline-start/,
          suggestions: [
            {
              desc: 'Replace "start" with "inline-start"?',
              output: code(`const key = 'float';
        stylex.create({root: {[key]: 'inline-start'}});`),
            },
          ],
        },
      ],
    },
    {
      code: code(`const key = 'color'; { const key = 'float';
        stylex.create({root: {[key]: {default: 'start'}}}); }`),
      output: code(`const key = 'color'; { const key = 'float';
        stylex.create({root: {[key]: {default: 'inline-start'}}}); }`),
      errors: [
        {
          message: /inline-start/,
          suggestions: [
            {
              desc: 'Replace "start" with "inline-start"?',
              output: code(`const key = 'color'; { const key = 'float';
        stylex.create({root: {[key]: {default: 'inline-start'}}}); }`),
            },
          ],
        },
      ],
    },
  ],
});
