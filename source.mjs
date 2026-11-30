// Static input only. Neither parser evaluates expressions or loads the page.
import { parseFragment } from "parse5";
import { parse } from "@babel/parser";

function fromHtml(node) {
  if (node.nodeName === "#text") return node.value;
  if (node.nodeName === "#comment") return "";
  return {
    tag: node.tagName ?? "root",
    attrs: Object.fromEntries(
      (node.attrs ?? []).map(({ name, value }) => [name, value]),
    ),
    line: node.sourceCodeLocation?.startLine ?? 1,
    children: (node.childNodes ?? []).map(fromHtml),
  };
}

function fromJsx(node) {
  if (node.type === "JSXText") return node.value;
  if (node.type === "JSXExpressionContainer") {
    if (node.expression.type === "StringLiteral") return node.expression.value;
    if (node.expression.type === "JSXEmptyExpression") return "";
    return null;
  }
  if (!["JSXElement", "JSXFragment"].includes(node.type)) return null;
  const opening = node.openingElement;
  const tag = opening ? opening.name.name : "root";
  if (typeof tag !== "string" || /^[A-Z]/.test(tag)) {
    // A component is opaque. Keep host subtrees independent across its slots.
    return {
      tag: "component",
      attrs: {},
      line: node.loc.start.line,
      children: node.children.map(fromJsx),
    };
  }
  const attrs = {};
  for (const a of opening?.attributes ?? []) {
    if (a.type !== "JSXAttribute") return null;
    const name = a.name.name;
    if (typeof name !== "string") continue;
    attrs[name === "className" ? "class" : name] =
      a.value?.value ??
      a.value?.expression?.value ??
      (a.value ? "{expression}" : "");
  }
  return {
    tag,
    attrs,
    line: node.loc.start.line,
    children: node.children.map(fromJsx),
  };
}

function jsxRoots(source, format) {
  const ast = parse(source, {
    sourceType: "unambiguous",
    plugins: format === "tsx" ? ["jsx", "typescript"] : ["jsx"],
  });
  const roots = [];
  function visit(node) {
    if (!node || typeof node !== "object") return;
    if (["JSXFragment", "JSXElement"].includes(node.type)) {
      roots.push(fromJsx(node));
      return;
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(visit);
      else if (value?.type) visit(value);
    }
  }
  visit(ast.program);
  return roots;
}

const protectedTags = new Set(
  "script style template noscript head svg pre code q blockquote a button input label select textarea summary option".split(
    " ",
  ),
);
function protectedNode(node) {
  const a = node.attrs;
  return (
    protectedTags.has(node.tag) ||
    Object.keys(a).some((key) => /^on[a-z]/i.test(key)) ||
    /(?:display\s*:\s*none|visibility\s*:\s*(?:hidden|collapse)|content-visibility\s*:\s*hidden)/i.test(
      a.style ?? "",
    ) ||
    a.style === "{expression}" ||
    ["aria-label", "aria-labelledby", "aria-describedby"].some(
      (k) =>
        k in a &&
        !["figure", "section", "main", "article", "div", "nav"].includes(
          node.tag,
        ),
    ) ||
    "aria-live" in a ||
    "hidden" in a ||
    "inert" in a ||
    ("aria-hidden" in a && a["aria-hidden"] !== "false") ||
    "data-second-cut-ignore" in a ||
    "tabindex" in a ||
    "tabIndex" in a ||
    "contenteditable" in a ||
    "contentEditable" in a ||
    /^(button|link|status|alert|checkbox|switch|tab|menuitem|textbox)$/.test(
      a.role ?? "",
    )
  );
}
const inlineTags = new Set("strong b em i span small sub sup".split(" "));
function literalText(node) {
  if (typeof node === "string") return node;
  if (!node || protectedNode(node)) return null;
  const parts = node.children.map((child) =>
    typeof child === "string" ||
    (child && inlineTags.has(child.tag) && !("id" in child.attrs))
      ? literalText(child)
      : null,
  );
  return parts.includes(null) ? null : parts.join("").replace(/\s+/g, " ");
}

// Only compare adjacent siblings in the same container. An unknown component,
// control or skipped block breaks the chain; it cannot become deletion evidence.
export function extractBlocks(source, format) {
  const roots =
    format === "html"
      ? [fromHtml(parseFragment(source, { sourceCodeLocationInfo: true }))]
      : jsxRoots(source, format);
  return collectBlocks(roots);
}

export function collectBlocks(roots) {
  const blocks = [];
  let scopeId = 0;
  let skipped = 0;
  function visit(container) {
    if (!container || protectedNode(container)) return;
    let scope = ++scopeId;
    const children = container.children.filter(
      (n) => typeof n !== "string" || n.trim(),
    );
    for (let i = 0; i < children.length; i++) {
      if (container.tag === "component") scope = ++scopeId;
      const n = children[i];
      if (!n || typeof n === "string" || protectedNode(n)) {
        scope = ++scopeId;
        if (n === null) skipped++;
        continue;
      }
      const text = literalText(n)?.trim();
      const next = children[i + 1];
      if (
        container.tag === "figure" &&
        ["strong", "dt"].includes(n.tag) &&
        text &&
        next &&
        ["span", "dd", "output"].includes(next.tag)
      ) {
        const value = literalText(next)?.trim();
        if (value && /^[-+$€£(0-9]/.test(value)) {
          blocks.push({
            role: "metric",
            text: text + ": " + value,
            line: n.line,
            selector: n.selector,
            scope,
          });
          i++;
          continue;
        }
      }
      let role;
      if (/^h[1-6]$/.test(n.tag)) role = "heading";
      else if (
        n.tag === "figcaption" ||
        ("id" in n.attrs && ["p", "small", "span", "li"].includes(n.tag))
      )
        role = "hint";
      else if (
        /(?:^|\s)(eyebrow|kicker|overline)(?:\s|$)/i.test(n.attrs.class ?? "")
      )
        role = "eyebrow";
      else if (container.tag === "figure" && n.tag === "p") role = "caption";
      else if (["p", "li"].includes(n.tag)) role = "body";
      if (
        role &&
        role !== "heading" &&
        ("id" in n.attrs ||
          "aria-label" in n.attrs ||
          "aria-labelledby" in n.attrs)
      )
        role = "hint";
      if (role && text)
        blocks.push({ role, text, line: n.line, selector: n.selector, scope });
      else {
        scope = ++scopeId;
        if (role && !text) skipped++;
        if (!role) visit(n);
      }
    }
  }
  for (const root of roots) visit({ tag: "root", attrs: {}, children: [root] });
  return { blocks, skipped };
}

// Evaluated in the browser. DOM order and selectors refer to the inspected page.
export function renderedTree() {
  let order = 0;
  function read(el, selector) {
    const style = getComputedStyle(el);
    if (
      ["SCRIPT", "STYLE", "TEMPLATE", "NOSCRIPT", "SVG", "HEAD"].includes(
        el.tagName,
      ) ||
      el.hidden ||
      el.inert ||
      el.getAttribute("aria-hidden") === "true" ||
      style.display === "none" ||
      style.visibility === "hidden" ||
      style.contentVisibility === "hidden"
    )
      return null;
    const node = {
      tag: el.localName,
      attrs: Object.fromEntries(
        Array.from(el.attributes, (a) => [a.name, a.value]),
      ),
      selector,
      line: ++order,
      children: [],
    };
    // Only retain attributes used by the extractor, never control values or URLs.
    for (const key of Object.keys(node.attrs))
      if (
        !/^(?:id|class|role|hidden|inert|tabindex|contenteditable|aria-[\w-]+|data-second-cut-ignore|on[a-z]+)$/.test(
          key,
        )
      )
        delete node.attrs[key];
    if (
      /^(?:button|input|select|textarea|code|pre|q|blockquote|a|label)$/.test(
        node.tag,
      )
    )
      return node;
    let elementIndex = 0;
    for (const child of el.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) node.children.push(child.data);
      else if (child.nodeType === Node.ELEMENT_NODE)
        node.children.push(
          read(child, selector + " > :nth-child(" + ++elementIndex + ")"),
        );
    }
    return node;
  }
  return read(document.body, "body");
}
