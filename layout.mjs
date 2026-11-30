// Serializable so agents can also call page.evaluate(measurePeerRows, selectors).
export function measurePeerRows({ cards, action }) {
  const rows = [];
  for (const [index, card] of document.querySelectorAll(cards).entries()) {
    const box = card.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    // Centered and bottom-aligned siblings share vertical space, not a top.
    let row = rows.find(
      (r) =>
        r.parent === card.parentElement &&
        Math.min(r.bottom, box.bottom) - Math.max(r.top, box.top) > 1 &&
        r.boxes.every(
          (b) => box.right <= b.left + 1 || box.left >= b.right - 1,
        ),
    );
    if (!row) {
      row = {
        parent: card.parentElement,
        top: box.top,
        bottom: box.bottom,
        boxes: [],
        peers: [],
      };
      rows.push(row);
    }
    row.top = Math.max(row.top, box.top);
    row.bottom = Math.min(row.bottom, box.bottom);
    row.boxes.push(box);
    const button =
      action && card.querySelector(action)?.getBoundingClientRect();
    row.peers.push({
      index,
      height: box.height,
      actionTop: button?.height ? button.top : null,
    });
  }
  const spread = (values) => Math.max(...values) - Math.min(...values);
  return rows
    .filter((r) => r.peers.length > 1)
    .map(({ peers, boxes }) => {
      const top = Math.min(...boxes.map((b) => b.top));
      for (const peer of peers)
        if (peer.actionTop !== null) peer.actionTop -= top;
      return {
        peers,
        heightDifference: spread(peers.map((p) => p.height)),
        actionTopDifference: peers.every((p) => p.actionTop !== null)
          ? spread(peers.map((p) => p.actionTop))
          : null,
      };
    });
}

function titleClipped({ cards, title, index }) {
  const card = document.querySelectorAll(cards)[index];
  let el = card?.querySelector(title);
  if (!el || !el.getClientRects().length) return null;
  while (el) {
    const style = getComputedStyle(el);
    if (
      (/clip|hidden/.test(style.overflowX) &&
        el.scrollWidth > el.clientWidth + 1) ||
      (/clip|hidden/.test(style.overflowY) &&
        el.scrollHeight > el.clientHeight + 1)
    )
      return true;
    if (el === card) break;
    el = el.parentElement;
  }
  return false;
}

// Hold a page-side undo function, retaining the actual text nodes and elements.
function changeTitle({ cards, title, index, text }) {
  const el = document.querySelectorAll(cards)[index]?.querySelector(title);
  if (!el) throw new Error("No title matched the selected card.");
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walk.nextNode()) nodes.push([walk.currentNode, walk.currentNode.data]);
  if (!nodes.length) throw new Error("The selected title contains no text.");
  nodes.forEach(([node], i) => {
    node.data = i === 0 ? text : "";
  });
  return () =>
    nodes.forEach(([node, value]) => {
      node.data = value;
    });
}

function scaleText({ cards, scale }) {
  const nodes = new Set();
  for (const card of document.querySelectorAll(cards)) {
    nodes.add(card);
    for (const el of card.querySelectorAll("*")) if (el.style) nodes.add(el);
  }
  // Animations leave inline declarations and DOM attribute identity untouched.
  const records = Array.from(nodes, (el) => [
    el,
    parseFloat(getComputedStyle(el).fontSize) * scale,
  ]);
  const animations = [];
  try {
    for (const [el, size] of records) {
      animations.push(
        el.animate([{ fontSize: size + "px" }, { fontSize: size + "px" }], {
          duration: 1,
          fill: "both",
        }),
      );
    }
    if (
      records.some(
        ([el, size]) =>
          Math.abs(parseFloat(getComputedStyle(el).fontSize) - size) > 0.1,
      )
    )
      throw new Error(
        "This page overrides the requested font scale. Run at browser text zoom.",
      );
    return () => animations.forEach((animation) => animation.cancel());
  } catch (error) {
    animations.forEach((animation) => animation.cancel());
    throw error;
  }
}

async function undo(handle) {
  if (!handle) return;
  try {
    await handle.evaluate((restore) => restore());
  } finally {
    await handle.dispose();
  }
}

export async function stressPeerRows(
  page,
  {
    cards,
    title,
    action,
    text,
    index = 1,
    widths = [1280, 390],
    scales = [1, 2],
  },
) {
  const viewport = page.viewportSize();
  if (!viewport)
    throw new Error("Use a browser page with an explicit viewport.");
  if (
    ![cards, title, action, text].every(
      (v) => typeof v === "string" && v.trim(),
    ) ||
    !Number.isInteger(index) ||
    index < 0 ||
    !widths.length ||
    !widths.every((w) => Number.isInteger(w) && w > 0) ||
    !scales.length ||
    !scales.every((s) => Number.isFinite(s) && s > 0)
  )
    throw new Error(
      "Supply valid selectors, text, card index, widths and text scales.",
    );
  const options = { cards, title, action, text, index };
  const results = [];
  async function sample() {
    const rows = await page.evaluate(measurePeerRows, options);
    const row = rows.find((r) => r.peers.some((p) => p.index === index));
    return {
      peers: row?.peers.map((p) => p.index) ?? [],
      spread: row?.actionTopDifference ?? null,
      clipped: await page.evaluate(titleClipped, options),
    };
  }
  try {
    for (const width of widths) {
      await page.setViewportSize({ ...viewport, width });
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      for (const scale of scales) {
        let fontUndo, textUndo;
        try {
          if (scale !== 1)
            fontUndo = await page.evaluateHandle(scaleText, { cards, scale });
          const before = await sample();
          textUndo = await page.evaluateHandle(changeTitle, options);
          const after = await sample();
          let status = "aligned";
          if (after.clipped && !before.clipped) status = "new clipping";
          else if (after.clipped || before.clipped)
            status = "existing clipping";
          else if (!before.peers.length) status = "no peer row";
          else if (before.peers.join() !== after.peers.join())
            status = "row changed";
          else if (before.spread === null || after.spread === null)
            status = "missing action";
          else if (before.spread > 2) status = "already staggered";
          else if (after.spread > 2) status = "new misalignment";
          results.push({ width, scale, before, after, status });
        } finally {
          try {
            await undo(textUndo);
          } finally {
            await undo(fontUndo);
          }
        }
      }
    }
  } finally {
    await page.setViewportSize(viewport);
  }
  return { selectors: { cards, title, action }, index, text, results };
}
