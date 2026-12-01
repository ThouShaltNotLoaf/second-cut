---
name: action-hierarchy
description: Review a page where links, buttons and metadata compete for attention. Use when the next action is hard to spot, icon meanings are unclear, or a row of controls loses its grouping as it wraps.
---

Start with one visible cluster and the reader’s immediate task. Quote each label and identify what activating it actually does. Use markup, a known destination, or a browser preview to distinguish navigation, a file download, a local command and a credit. Avoid triggering submissions or other state changes just to classify a control.

**Group by purpose.** For a project header reading “View on GitHub / Download ZIP / By Alex Voigt / MIT license,” give repository navigation and the download a shared action group. Put the byline and license in a quieter group. A short divider or extra space can mark the boundary. Keep a divider attached to its item if the group wraps. A list of article citations already has one purpose and may work well as plain text links.

**Give the action the right shape.** Keep an anchor and a real destination for navigation or downloads. For an in-place operation such as opening a preview or copying text, use a button, support the keyboard and show the result. An important navigation link can have button styling. Give similar-weight actions similar emphasis unless the reader has a clear first task. Keep author attribution as text unless there is an author destination.

**Choose icons that earn their place.** A repository mark identifies a host, a downward arrow with a tray signals a download and an expand icon signals a larger view. Pair the icon with a verb or destination when the meaning could be ambiguous. Hide purely decorative icons from assistive technology. Preserve a clear name for icon-only controls. Apply icons selectively to clusters where they help someone distinguish the choices.

**Check the result.** Follow a safe action by keyboard, inspect the visible focus and verify the accessible name. On a narrow screen and at increased text size, look for an orphaned divider, overlapping hit areas, a hidden label or a credit that looks actionable. When a version picker sits beside an independent option, group the versions together and verify the option wraps as a whole. Inspect the entire clickable label in its checked, hovered and keyboard-focused states. Look for touching highlights and a second focus ring on the same control. In a browser review, the optional `control-spacing` craft probe measures consecutive hit areas against a gap you specify for that design. Select full labels for labeled inputs. A joined segmented control can intentionally have adjoining edges. If only source is available, identify which behavior still needs a browser check.

For each finding, show the original labels, the grouping or appearance you would change, and the reader task it improves. Keep already coherent clusters intact.
