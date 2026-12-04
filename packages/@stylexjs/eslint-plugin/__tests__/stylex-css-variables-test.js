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

tester.run('CSS variable values', validStyles, {
  valid: [
    code(`stylex.create({root: {zIndex: 'var(--layer)'}});`),
    code(`stylex.create({root: {zIndex: 'var(--layer, auto)'}});`),
    code('stylex.create({root: {zIndex: `var(--layer, 100)`}});'),
    code(
      'const name = "--layer"; stylex.create({root: {zIndex: `var(${name}, auto)`}});',
    ),
    code(
      'const name = "--layer"; const alias = name; const fallback = 10; stylex.create({root: {zIndex: `var(${alias}, ${fallback})`}});',
    ),
    code(
      'const name = "invalid"; { const name = "--layer"; stylex.create({root: {zIndex: `var(${name})`}}); }',
    ),
    code(
      'const name = "--layer"; const alias = name; function build(name) { return stylex.create({root: {zIndex: `var(${alias})`}}); }',
    ),
    {
      code: code(
        'const name = "--layer" as const; const alias = name satisfies string; stylex.create({root: {zIndex: `var(${alias}, 100)`}});',
      ),
      parser: require.resolve('@typescript-eslint/parser'),
    },
    code(
      `stylex.create({root: {zIndex: {default: 0, ':hover': 'var(--layer, 1)'}}});`,
    ),
    code(`stylex.create({root: (layer) => ({zIndex: layer})});`),
    code(
      `stylex.create({root: {zIndex: stylex.firstThatWorks('var(--layer)', 'auto')}});`,
    ),
    code(
      'const name = "--weight"; stylex.create({root: {fontWeight: `var(${name}, 400)`}});',
    ),
    code(
      'const name = "--cursor"; stylex.create({root: {cursor: `var(${name}, pointer)`}});',
    ),
    code(
      'const name = "--fallback"; stylex.create({root: {positionTryFallbacks: `var(${name})`}});',
    ),
    code(`stylex.create({root: {WebkitBackdropFilter: 'blur(12px)'}});`),
    code(
      'const radius = "12px"; stylex.create({root: {WebkitBackdropFilter: `blur(${radius})`}});',
    ),
    code(
      `stylex.create({root: {backdropFilter: 'blur(12px)', WebkitBackdropFilter: {default: 'none', ':hover': 'blur(12px)'}}});`,
    ),
  ],
  invalid: [
    ...[
      `stylex.create({root: {zIndex: 'front'}});`,
      `stylex.create({root: {zIndex: 'var(layer)'}});`,
      `stylex.create({root: {zIndex: 'var(--layer'}});`,
      'const name = "--layer"; stylex.create({root: {zIndex: `other(${name})`}});',
      'const name = getName(); stylex.create({root: {zIndex: `var(${name})`}});',
      'const name = alias; const alias = name; stylex.create({root: {zIndex: `var(${name})`}});',
      'const name = "--layer"; function build(name) { return stylex.create({root: {zIndex: `var(${name})`}}); }',
      'const name = "--layer"; { const name = "invalid"; stylex.create({root: {zIndex: `var(${name})`}}); }',
      'let name = "--layer"; name = "invalid"; stylex.create({root: {zIndex: `var(${name})`}});',
      'const name = {}; stylex.create({root: {zIndex: `var(${name})`}});',
    ].map((body) => ({
      code: code(body),
      errors: [{ message: /^zIndex value must be one of:/ }],
    })),
    {
      code: code(
        `stylex.create({root: {WebkitBackdropFiltre: 'blur(12px)'}});`,
      ),
      errors: [{ message: 'This is not a key that is allowed by stylex' }],
    },
    {
      code: code(`stylex.create({root: {WebkitBackdropFilter: 12}});`),
      errors: [{ message: /^WebkitBackdropFilter value must be one of:/ }],
    },
  ],
});

tester.run('CSS variables in nonstandard-style checks', nonstandardStyles, {
  valid: [
    code(
      'const name = "--weight"; stylex.create({root: {fontWeight: `var(${name}, 400)`}});',
    ),
    code(
      'const name = "--fallback"; stylex.create({root: {positionTryFallbacks: `var(${name})`}});',
    ),
    code(`stylex.create({root: {WebkitBackdropFilter: 'blur(12px)'}});`),
  ],
  invalid: [],
});
