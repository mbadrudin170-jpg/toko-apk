'use strict';

const { declare } = require('@babel/helper-plugin-utils');
const t = require('@babel/types');
const path = require('path');

const LOG_LEVELS = new Set(['debug', 'info', 'warn', 'error']);

function isLogCall(node) {
  return (
    t.isMemberExpression(node.callee) &&
    t.isIdentifier(node.callee.object) &&
    node.callee.object.name === 'log' &&
    t.isIdentifier(node.callee.property) &&
    LOG_LEVELS.has(node.callee.property.name)
  );
}

function getRelativePath(filename, projectRoot) {
  if (!filename) return 'unknown:0';
  try {
    const relative = path.relative(projectRoot, filename);
    return relative || path.basename(filename);
  } catch {
    return filename;
  }
}

module.exports = declare((api, options = {}) => {
  api.assertVersion(7);

  const projectRoot = options.projectRoot || process.cwd();

  return {
    name: 'babel-plugin-lokasi-log',
    visitor: {
      CallExpression(callPath, state) {
        const node = callPath.node;
        if (!isLogCall(node)) return;
        if (node.arguments.length === 0) return;

        const firstArg = node.arguments[0];
        const filename =
          state.filename ||
          (state.file && state.file.opts && state.file.opts.filename);
        const relativeFile = getRelativePath(filename, projectRoot);
        const line = node.loc && node.loc.start ? node.loc.start.line : 0;
        const lokasi = `${relativeFile}:${line}`;

        if (t.isObjectExpression(firstArg)) {
          const hasLokasi = firstArg.properties.some(
            (prop) =>
              t.isObjectProperty(prop) &&
              t.isIdentifier(prop.key) &&
              prop.key.name === 'lokasi'
          );
          if (!hasLokasi) {
            firstArg.properties.unshift(
              t.objectProperty(t.identifier('lokasi'), t.stringLiteral(lokasi))
            );
          }
        } else {
          callPath.node.arguments[0] = t.objectExpression([
            t.objectProperty(t.identifier('nilai'), firstArg),
            t.objectProperty(t.identifier('lokasi'), t.stringLiteral(lokasi)),
          ]);
        }
      },
    },
  };
});
