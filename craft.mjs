// Serializable in Playwright. Callers select elements with a known relationship.
export function inspectCraft(probes) {
  const round = n => Math.round(n * 10) / 10;
  function rect(el) {
    return el.getBoundingClientRect();
  }
  function visible(el) {
    return !el.closest("[hidden],[inert],[aria-hidden=true],[data-second-cut-ignore]") &&
      el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && rect(el).width > 0 && rect(el).height > 0;
  }
  function one(selector) {
    const nodes = document.querySelectorAll(selector);
    return nodes.length === 1 && visible(nodes[0]) ? nodes[0] : null;
  }
  function corners(el) {
    const css = getComputedStyle(el);
    if (css.transform !== "none" || css.rotate && css.rotate !== "none" ||
      css.scale && css.scale !== "none" || css.clipPath !== "none") return null;
    const values = ["TopLeft","TopRight","BottomRight","BottomLeft"].map(corner => css["border" + corner + "Radius"]);
    if (new Set(values).size !== 1 || !/^\d+(?:\.\d+)?px$/.test(values[0])) return null;
    const radius = parseFloat(values[0]);
    return 2 * radius <= Math.min(rect(el).width, rect(el).height) ? radius : null;
  }
  // Read ink fragments from text nodes. Element rectangles include empty space,
  // and an inline element with descendants can contribute duplicate rectangles.
  function lines(element) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const tops = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const box of range.getClientRects()) {
        if (box.width && box.height && !tops.some(top => Math.abs(top - box.top) <= 1))
          tops.push(box.top);
      }
    }
    return tops.length;
  }
  return probes.map(probe => {
    const skip = reason => ({ probe, status: "skipped", reason });
    const result = (candidate, measurements) => ({ probe, status: candidate ? "inspect" : "within tolerance", measurements });
    if (probe.rule === "detached-unit") {
      const quantity = one(probe.quantity);
      if (!quantity || !/^[+−-]?[\d.,]+\s+[\p{L}%°µ²³/]+$/u.test(quantity.textContent.trim()))
        return skip("Select one numeric value and its unit, including the space between them.");
      const css = getComputedStyle(quantity);
      if (css.writingMode !== "horizontal-tb" || Array.from(quantity.querySelectorAll("*")).some(el =>
        !visible(el) || getComputedStyle(el).font !== css.font || getComputedStyle(el).verticalAlign !== "baseline"))
        return skip("Inspect mixed baselines or writing directions visually.");
      const lineCount = lines(quantity);
      return lineCount ? result(lineCount > 1, {quantity:quantity.textContent.trim(), lineCount})
        : skip("The quantity has no rendered text.");
    }
    if (probe.rule === "nested-padding") {
      const frames = [one(probe.before), one(probe.after)];
      if (frames.includes(null) || frames[0] === frames[1] || !probe.label)
        return skip("Select two distinct frames and a common label selector.");
      const labels = frames.map(frame => frame.querySelectorAll(probe.label));
      if (labels.some(matches => matches.length !== 1 || !visible(matches[0]) || matches[0].children.length))
        return skip("Choose one visible plain-text label in each frame.");
      const [a, b] = labels.map(matches => matches[0]);
      const sameType = ["font","letterSpacing","wordSpacing","whiteSpace","wordBreak","overflowWrap","textTransform","writingMode"]
        .every(key => getComputedStyle(a)[key] === getComputedStyle(b)[key]);
      if (Math.abs(rect(frames[0]).width - rect(frames[1]).width) > 1 || !sameType ||
          a.textContent.trim() !== b.textContent.trim() || getComputedStyle(a).writingMode !== "horizontal-tb")
        return skip("Compare the same text and type in equal-width frames.");
      const before = {widthPx:round(rect(a).width), lines:lines(a)};
      const after = {widthPx:round(rect(b).width), lines:lines(b)};
      if (!before.lines || !after.lines) return skip("Both labels must have rendered text.");
      return result(before.lines > after.lines && before.widthPx < after.widthPx, {before, after});
    }
    if (probe.rule === "chevron-inset") {
      const field = one(probe.field);
      if (!field || !probe.chevron || !Number.isFinite(probe.minInsetPx) || probe.minInsetPx < 0)
        return skip("Supply one field, its rendered arrow selector and the intended minimum inset.");
      const icons = field.querySelectorAll(probe.chevron);
      const icon = icons[0];
      if (icons.length !== 1 || !icon.checkVisibility({visibilityProperty:true, opacityProperty:true}) ||
          rect(icon).width === 0 || rect(icon).height === 0)
        return skip("Inspect native, background-image and pseudo-element arrows visually.");
      const css = getComputedStyle(field);
      if (css.writingMode !== "horizontal-tb") return skip("Inspect the arrow on the relevant writing axis.");
      const box = rect(field), arrow = rect(icon);
      const inset = css.direction === "rtl" ? arrow.left - box.left : box.right - arrow.right;
      return result(inset < probe.minInsetPx, {inlineEndInsetPx:round(inset), minInsetPx:probe.minInsetPx});
    }
    if (probe.rule === "control-spacing") {
      const controls = Array.from(document.querySelectorAll(probe.controls)).filter(visible);
      if (controls.length < 2 || !Number.isFinite(probe.minGapPx) || probe.minGapPx < 0)
        return skip("Select adjacent control hit areas and a minimum intended gap in CSS pixels.");
      const gaps = [];
      for (let i = 1; i < controls.length; i++) {
        const a = rect(controls[i - 1]), b = rect(controls[i]);
        const horizontal = Math.max(b.left - a.right, a.left - b.right);
        const vertical = Math.max(b.top - a.bottom, a.top - b.bottom);
        gaps.push({ from: i, to: i + 1, gapPx: round(Math.hypot(Math.max(0, horizontal), Math.max(0, vertical))),
          overlap: horizontal < 0 && vertical < 0 });
      }
      return result(gaps.some(g => g.overlap || g.gapPx < probe.minGapPx), {minGapPx:probe.minGapPx, gaps});
    }
    if (probe.rule === "alignment-drift") {
      const peers = Array.from(document.querySelectorAll(probe.peers)).filter(visible);
      if (peers.length < 2 || !peers.every(el => el.parentElement === peers[0].parentElement))
        return skip("Select visible peers with a common parent.");
      const edge = probe.edge ?? "left";
      if (!["left","right"].includes(edge)) return skip("Choose left or right.");
      const boxes = peers.map(rect);
      if (Math.max(...boxes.map(r => r.left)) >= Math.min(...boxes.map(r => r.right))) return skip("Peers occupy different columns.");
      const positions = boxes.map(r => r[edge]);
      const spread = Math.max(...positions) - Math.min(...positions);
      return result(spread > 1, {edge, positionsPx:positions.map(round), spreadPx:round(spread)});
    }
    if (probe.rule === "proximity-inversion") {
      const nodes = [probe.heading, probe.detail, probe.nextHeading].map(one);
      if (nodes.includes(null)) return skip("Each selector must resolve to one visible element.");
      const [h, d, n] = nodes.map(rect);
      const within = d.top - h.bottom;
      const between = n.top - d.bottom;
      if (Math.min(within, between) < 0 || Math.max(h.left,d.left,n.left) >= Math.min(h.right,d.right,n.right))
        return skip("The groups must follow in a common vertical column.");
      return result(within > between + 1, {withinGroupPx:round(within), betweenGroupsPx:round(between)});
    }
    if (probe.rule === "nonconcentric-radius") {
      const outer = one(probe.outer), inner = one(probe.inner);
      if (!outer || !inner || inner.parentElement !== outer || inner.matches("button,a,input,select,textarea,[role=button]"))
        return skip("Choose a matching outer surface and a directly inset surface.");
      const a = rect(outer), b = rect(inner);
      const offsets = [b.top-a.top,a.right-b.right,a.bottom-b.bottom,b.left-a.left];
      const r = corners(outer), s = corners(inner);
      if (r === null || s === null || r <= 0 || Math.min(...offsets) <= 0 || Math.max(...offsets)-Math.min(...offsets) > 1)
        return skip("This measurement needs circular corners and uniform positive inset.");
      const inset = offsets.reduce((sum,n) => sum+n,0) / 4;
      const expected = Math.max(0,r-inset);
      return result(Math.abs(s-expected) > 1, {outerPx:r, insetPx:round(inset), innerPx:s, expectedInnerPx:round(expected)});
    }
    return skip("Unknown rule.");
  });
}
