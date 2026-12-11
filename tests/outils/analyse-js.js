// Analyse statique : noms déclarés au niveau global d'un script, et identifiants « libres » (utilisés sans être déclarés dans le script).
const acorn = require('./acorn.js');
function analyse(code, opts) {
  opts = opts || {};
  const ast = acorn.parse(code, { ecmaVersion: 2022, locations: true, allowReturnOutsideFunction: !!opts.fonction });
  const top = new Set(), libres = new Map();   // nom -> [lignes]
  // portées : { vars:Set, parent, fn:boolean }
  function nouv(parent, fn) { return { vars: new Set(), parent, fn }; }
  function declPattern(p, sc) {
    if (!p) return;
    switch (p.type) {
      case 'Identifier': sc.vars.add(p.name); break;
      case 'ObjectPattern': p.properties.forEach(q => declPattern(q.type === 'RestElement' ? q.argument : q.value, sc)); break;
      case 'ArrayPattern': p.elements.forEach(q => declPattern(q, sc)); break;
      case 'RestElement': declPattern(p.argument, sc); break;
      case 'AssignmentPattern': declPattern(p.left, sc); break;
    }
  }
  function fnScope(sc) { while (!sc.fn) sc = sc.parent; return sc; }
  // 1re passe par fonction : hisser var et function
  function hoist(node, sc, block) {
    if (!node || typeof node.type !== 'string') return;
    switch (node.type) {
      case 'VariableDeclaration':
        if (node.kind === 'var') node.declarations.forEach(d => declPattern(d.id, fnScope(sc)));
        break;
      case 'FunctionDeclaration': return;   // déclarée par le bloc parent (voir visite)
      case 'FunctionExpression': case 'ArrowFunctionExpression': case 'ClassDeclaration': case 'ClassExpression': return;
    }
    for (const k in node) { const v = node[k]; if (k === 'loc' || k === 'type') continue;
      if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && hoist(c, sc)); else if (v && typeof v.type === 'string') hoist(v, sc); }
  }
  function resolu(name, sc) { for (; sc; sc = sc.parent) if (sc.vars.has(name)) return true; return false; }
  function ref(id, sc) { if (!resolu(id.name, sc)) { if (!libres.has(id.name)) libres.set(id.name, []); libres.get(id.name).push(id.loc.start.line); } }
  function declBlock(body, sc) {   // let/const/class/function du bloc
    body.forEach(n => {
      if (n.type === 'FunctionDeclaration') (sc.fn ? sc : sc).vars.add(n.id.name);
      else if (n.type === 'ClassDeclaration') sc.vars.add(n.id.name);
      else if (n.type === 'VariableDeclaration' && n.kind !== 'var') n.declarations.forEach(d => declPattern(d.id, sc));
    });
  }
  function fonction(node, sc) {
    const f = nouv(sc, true);
    if (node.type === 'FunctionExpression' && node.id) f.vars.add(node.id.name);
    if (node.type !== 'ArrowFunctionExpression') f.vars.add('arguments');
    node.params.forEach(p => declPattern(p, f));
    node.params.forEach(p => visitPattern(p, f));
    if (node.body.type === 'BlockStatement') { hoist(node.body, f); declBlock(node.body.body, f); node.body.body.forEach(n => visit(n, f)); }
    else visit(node.body, f);
  }
  function visitPattern(p, sc) {   // valeurs par défaut, clés calculées
    if (!p) return;
    if (p.type === 'AssignmentPattern') { visitPattern(p.left, sc); visit(p.right, sc); }
    else if (p.type === 'ObjectPattern') p.properties.forEach(q => { if (q.type === 'RestElement') visitPattern(q.argument, sc); else { if (q.computed) visit(q.key, sc); visitPattern(q.value, sc); } });
    else if (p.type === 'ArrayPattern') p.elements.forEach(q => visitPattern(q, sc));
    else if (p.type === 'RestElement') visitPattern(p.argument, sc);
    else if (p.type === 'MemberExpression') visit(p, sc);
  }
  function visit(node, sc) {
    if (!node || typeof node.type !== 'string') return;
    switch (node.type) {
      case 'Identifier': ref(node, sc); return;
      case 'FunctionDeclaration': case 'FunctionExpression': case 'ArrowFunctionExpression': fonction(node, sc); return;
      case 'ClassDeclaration': case 'ClassExpression': {
        const c = nouv(sc, false); if (node.id) c.vars.add(node.id.name);
        if (node.superClass) visit(node.superClass, c);
        node.body.body.forEach(m => { if (m.computed) visit(m.key, c); if (m.value) visit(m.value, c); if (m.type === 'StaticBlock') m.body.forEach(x => visit(x, c)); });
        return; }
      case 'BlockStatement': { const b = nouv(sc, false); declBlock(node.body, b); node.body.forEach(n => visit(n, b)); return; }
      case 'ForStatement': case 'ForInStatement': case 'ForOfStatement': {
        const b = nouv(sc, false); const init = node.init || node.left;
        if (init && init.type === 'VariableDeclaration' && init.kind !== 'var') init.declarations.forEach(d => declPattern(d.id, b));
        ['init', 'test', 'update', 'left', 'right', 'body'].forEach(k => { if (node[k]) visit(node[k], b); }); return; }
      case 'SwitchStatement': { visit(node.discriminant, sc); const b = nouv(sc, false); node.cases.forEach(c => declBlock(c.consequent, b)); node.cases.forEach(c => { if (c.test) visit(c.test, b); c.consequent.forEach(n => visit(n, b)); }); return; }
      case 'CatchClause': { const b = nouv(sc, false); if (node.param) { declPattern(node.param, b); visitPattern(node.param, b); } declBlock(node.body.body, b); node.body.body.forEach(n => visit(n, b)); return; }
      case 'VariableDeclaration': node.declarations.forEach(d => { visitPattern(d.id, sc); if (d.init) visit(d.init, sc); }); return;
      case 'MemberExpression': visit(node.object, sc); if (node.computed) visit(node.property, sc); return;
      case 'Property': if (node.computed) visit(node.key, sc); visit(node.value, sc); return;
      case 'PropertyDefinition': case 'MethodDefinition': if (node.computed) visit(node.key, sc); if (node.value) visit(node.value, sc); return;
      case 'LabeledStatement': visit(node.body, sc); return;
      case 'BreakStatement': case 'ContinueStatement': return;
      case 'AssignmentExpression': if (node.left.type === 'Identifier') ref(node.left, sc); else if (/Pattern/.test(node.left.type)) { visitPattern(node.left, sc); refsPattern(node.left, sc); } else visit(node.left, sc); visit(node.right, sc); return;
    }
    for (const k in node) { const v = node[k]; if (k === 'loc' || k === 'type') continue;
      if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && visit(c, sc)); else if (v && typeof v.type === 'string') visit(v, sc); }
  }
  function refsPattern(p, sc) { if (!p) return; if (p.type === 'Identifier') ref(p, sc); else if (p.type === 'ObjectPattern') p.properties.forEach(q => refsPattern(q.type === 'RestElement' ? q.argument : q.value, sc)); else if (p.type === 'ArrayPattern') p.elements.forEach(q => refsPattern(q, sc)); else if (p.type === 'AssignmentPattern') refsPattern(p.left, sc); else if (p.type === 'RestElement') refsPattern(p.argument, sc); }
  const g = nouv(null, true);
  hoist(ast, g); declBlock(ast.body, g);
  g.vars.forEach(v => top.add(v));
  ast.body.forEach(n => visit(n, g));
  return { ast, top, libres };
}
module.exports = analyse;
