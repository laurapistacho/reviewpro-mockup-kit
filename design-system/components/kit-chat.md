# Chat (Messaging › Conversations)
Kit names (`kit-chat-*`) for the parts of the Messaging conversations screen (starter 27). The React components behind them in `@reviewpro/ui-components` (the product's messaging app) were not checked when the kit got them, so they are kit classes for now, listed under Kit layout in `../HANDOFF.md`.

## Renaming later
Each class maps to one product part, and no page CSS or script depends on a kit-chat class for anything but that part. When the React names are known:
1. Rename the class in `../foundation/shared.css` (the CHAT section) and move its entry in `../rp-map.json` from `kit` to `components` with its React name, import and props.
2. Replace the class in `../examples/27-messaging-conversations.html` (markup and the page script, which builds the rows and messages from strings) and in this doc.
3. Run `python3 .kiro/scripts/build-docs.py` and `python3 .kiro/scripts/check-mockup.py --all`.

| Part | Classes | Likely product component |
|---|---|---|
| Folders | `kit-chat-folders`, `kit-chat-folder`, `-selected`, `-count` | the conversation filters list |
| Avatar | `kit-chat-avatar` (an `rp-avatar` inside), `-alert`, `-channel` | Avatar with a channel badge |
| Conversation list | `kit-chat-list` (`-compact`, `-mini`), `kit-chat-item` and its parts (`-body`, `-head`, `-name`, `-hub`, `-preview`, `-meta`, `-time`, `-flag`, `-error`, `-service`, `-count`, `-status`), states `-selected`, `-unread`, `-failed` | conversation list item |
| Thread | `kit-chat-thread`, `kit-chat-day`, `kit-chat-event` | message list, date divider, system message |
| Message | `kit-chat-message` (`-outgoing`, `-selecting`, `-select`, `-sender`), `kit-chat-bubble` (`-staff`, `-bot`, `-template`, `-failed`, `-label`, `-meta`), `kit-chat-media`, `kit-chat-audio` (`-track`), `kit-chat-file`, `kit-chat-rating` | message bubble and its content types |
| Composer | `kit-chat-composer` (`-input`, `-actions`, `-tools`), `kit-chat-selection-bar` | message input, selection toolbar |
| Side panel | `kit-chat-panel` (`-head`, `-title`, `-body`, `-section`, `-foot`), `kit-chat-note` | contact info, notes, create case, quick replies |

Everything else on the screen is a library component: `rp-chip` (language, status, tags), `rp-icon-button`, `rp-main-button` (Assign to me, Send), `rp-alert rp-alert-compact` (WhatsApp templates, outbound blocked, forwarded, escalated), `rp-select`, `rp-search`, `rp-text-area`, `rp-radio`, `rp-accordion`, `rp-placeholder`, `rp-menu`, `rp-dialog`.

## Conversation row
```html
<div class="kit-chat-list">
  <div class="kit-chat-item kit-chat-item-unread">
    <span class="kit-chat-avatar"><span class="rp-avatar rp-avatar-round rp-avatar-size-40">MS</span><span class="kit-chat-avatar-channel"><span class="rp-icon rp-icon-whatsapp-color"></span></span></span>
    <span class="kit-chat-item-body">
      <span class="kit-chat-item-head"><button type="button" class="kit-chat-item-open kit-chat-item-name">Mrs Samsa</button><span class="kit-chat-item-hub">· Front Desk</span></span>
      <span class="kit-chat-item-preview">Could we have breakfast in the room?</span>
    </span>
    <span class="kit-chat-item-meta">
      <span class="kit-chat-item-time">2 days ago</span>
      <span class="rp-chip rp-chip-size-small rp-chip-deactivated">English</span>
      <span class="kit-chat-item-status"><span class="rp-chip rp-chip-size-small rp-chip-info">New</span></span>
      <span class="kit-chat-item-service">FD</span>
      <button type="button" class="rp-icon-button rp-icon-button-primary" aria-label="Assign to me"><span class="rp-icon rp-icon-add-user"></span></button>
      <span class="kit-chat-item-count">3</span>
    </span>
  </div>
</div>
```
- The list density is a class on the list: none (the inbox, full width), `kit-chat-list-compact` (next to an open conversation: no status, no service), `kit-chat-list-mini` (a side panel is open: avatar and count).
- The row is a div. Its name is the button (`kit-chat-item-open`) that opens the conversation, stretched over the whole row; the buttons in the meta (assign) sit above it, so no button is inside another.

## Messages
```html
<div class="kit-chat-thread">
  <div class="kit-chat-day">22/11/2026</div>
  <div class="kit-chat-message"><div class="kit-chat-bubble">Could we have breakfast in the room?<span class="kit-chat-bubble-meta">14:44</span></div></div>
  <div class="kit-chat-message kit-chat-message-outgoing"><div class="kit-chat-bubble kit-chat-bubble-bot"><span class="kit-chat-bubble-label">Welcome message</span>Welcome to Grand Marina Resort &amp; Spa.<span class="kit-chat-bubble-meta">14:45 <span class="rp-icon rp-icon-double-check"></span></span></div><span class="kit-chat-message-sender" aria-label="Sent automatically"><span class="rp-icon rp-icon-chatbot"></span></span></div>
  <div class="kit-chat-event">Gregor Samsa assigned this conversation at 14:46</div>
</div>
```
Bubble colours: guest yellow 20, person blue 20, automatic neutral 10, autoreply or template green 20, not delivered red 20. Times are 11px; delivery is the double check icon, a failure the error icon with "Not delivered".
