/**
 * ESLint rule: every exported declaration has a leading `/** … *\/` doc comment (NFR-MAINT-03).
 * Kept local to avoid a new dependency (doc 02 §2).
 */
const DECLARATION_TYPES = new Set([
  "FunctionDeclaration",
  "ClassDeclaration",
  "VariableDeclaration",
  "TSInterfaceDeclaration",
  "TSTypeAliasDeclaration",
  "TSEnumDeclaration",
]);

/** Returns true when the node is directly preceded by a JSDoc-style block comment. */
function hasDocComment(sourceCode, node) {
  return sourceCode
    .getCommentsBefore(node)
    .some((comment) => comment.type === "Block" && comment.value.startsWith("*"));
}

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Require a TSDoc summary on exported declarations" },
    schema: [],
    messages: { missing: "Exported {{name}} needs a short TSDoc summary (NFR-MAINT-03)." },
  },
  create(context) {
    const sourceCode = context.sourceCode;
    /** Reports the export when neither it nor its declaration carries a doc comment. */
    function check(exportNode) {
      const declaration = exportNode.declaration;
      if (!declaration || !DECLARATION_TYPES.has(declaration.type)) {
        return;
      }
      if (hasDocComment(sourceCode, exportNode) || hasDocComment(sourceCode, declaration)) {
        return;
      }
      const id =
        declaration.id ?? (declaration.declarations && declaration.declarations[0]?.id) ?? null;
      context.report({
        node: exportNode,
        messageId: "missing",
        data: { name: id && id.name ? `'${id.name}'` : "declaration" },
      });
    }
    return {
      ExportNamedDeclaration: check,
      ExportDefaultDeclaration: check,
    };
  },
};
