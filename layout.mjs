// Self-contained so browser automation can serialize this into a rendered page.
export function measurePeerRows({ cards, action }) {
  const rows = [];
  for (const [index, card] of document.querySelectorAll(cards).entries()) {
    const box = card.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    let row = rows.find((item) => Math.abs(item.top - box.top) <= 2);
    if (!row) {
      row = { top: box.top, peers: [] };
      rows.push(row);
    }
    const target = action && card.querySelector(action);
    const button = target && target.getBoundingClientRect();
    row.peers.push({
      index,
      height: box.height,
      actionTop: button?.height ? button.top - row.top : null,
    });
  }
  const spread = (values) => Math.max(...values) - Math.min(...values);
  return rows
    .filter((row) => row.peers.length > 1)
    .map(({ peers }) => ({
      peers,
      heightDifference: spread(peers.map((peer) => peer.height)),
      actionTopDifference: peers.every((peer) => peer.actionTop !== null)
        ? spread(peers.map((peer) => peer.actionTop))
        : null,
    }));
}
