/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow strict
 */

'use strict';

import type {
  RuleCheck,
  RuleResponse,
  Variables,
} from '../stylex-valid-styles';
import type { Expression, Pattern, Property } from 'estree';
/*:: import { Rule } from 'eslint'; */
import makeVariableCheckingRule from '../utils/makeVariableCheckingRule';
import evaluate from '../utils/evaluate';
import getSourceCode from '../utils/getSourceCode';

function isCSSVariable(
  node: Expression | Pattern,
  variables?: Variables,
  _prop?: $ReadOnly<Property>,
  context?: Rule.RuleContext,
): RuleResponse {
  let val = node.type === 'Literal' ? node.value : null;
  if (node.type === 'TemplateLiteral') {
    const sourceCode = context != null ? getSourceCode(context) : undefined;
    val = node.quasis[0].value.cooked;
    for (let index = 0; index < node.expressions.length; index += 1) {
      const resolved = evaluate(node.expressions[index], variables, sourceCode);
      const suffix = node.quasis[index + 1].value.cooked;
      if (
        resolved == null ||
        resolved === 'ARG' ||
        typeof val !== 'string' ||
        suffix == null ||
        (typeof resolved.value !== 'string' &&
          typeof resolved.value !== 'number')
      ) {
        val = null;
        break;
      }
      val += String(resolved.value) + suffix;
    }
  }
  if (
    typeof val === 'string' &&
    val.startsWith('var(') &&
    val.endsWith(')') &&
    val.substring(4, val.length - 1).match(/--\S/) !== null // too many characters are valid css variables, lets just check for --
  ) {
    return undefined;
  }
  return {
    message: 'a CSS Variable',
  };
}

export default makeVariableCheckingRule(isCSSVariable) as RuleCheck;
