# Design Scheme Spec

## Product Feel

Inbox Signal should feel like a focused operations console: dense enough to scan quickly, calm enough to reduce cognitive load, and explicit about why something needs attention.

This is not a marketing surface and not a full inbox. The first screen is the working dashboard.

## Layout

- Top bar:
  - Product name
  - Gmail connection action
  - Sync action
  - Summary counters
- Main content:
  - Left and center: Today Queue
  - Right rail or lower section on mobile: Suspicious / Review
  - Secondary full-width band: Grouped Noise

## Sections

### Today Queue

- Highest visual priority.
- Sorted by priority score descending.
- Cards include sender, subject, timestamp, category, priority score, and expandable reasons.

### Grouped Noise

- Collapsed groups by type:
  - newsletters
  - notifications
  - marketing
  - low priority
- Shows count and representative subjects.

### Suspicious / Review

- Clear caution styling.
- Shows risk score and explanations first.
- No destructive action.

## Visual System

- Background: neutral off-white.
- Text: near-black for primary content.
- Accent colors:
  - Priority: blue
  - Suspicious: red
  - Newsletter/noise: muted green
  - Normal: gray
- Border radius: 8px or less.
- Avoid decorative gradients, oversized hero copy, and nested cards.

## Typography

- System font stack.
- Compact headings inside panels.
- Numeric scores should be high-contrast and easy to scan.
- No viewport-based font scaling.
- Letter spacing remains `0`.

## Interaction

- Expand/collapse explanations per message.
- Icon buttons for feedback.
- Loading, empty, and error states are required.
- Sync button should show progress state.

## Accessibility

- Buttons have visible labels or accessible labels.
- Score indicators are not color-only.
- Suspicious messages use text labels and scores in addition to color.
- Layout remains usable at mobile widths without overlap.

