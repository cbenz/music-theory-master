# Keyboard contract for representations with Note events

_Status: accepted. Amends ADR 0013 (Representation and Answer control architecture)._

**A shared editing contract.** A **Representation** that exposes **Note events** to editing — the piano roll and Sheet music — gains a **Note events editable** contract: a `snapStep`, a **Keyboard focus** walking the Note events, and one set of shortcuts. The keyboard focus is separate from the **Selection**: shortcuts act on the Selection, and the focused Note event is never the target of an edit by itself. The focus moves only with `Tab`/`Shift+Tab`, in chronological order of `start` then from lowest to highest pitch, and `Space`/`Shift+Space` select or add the focused Note event.

**Every Note event has a stable identity.** Its `id` is an opaque identity distinct from its pitch, preserved when the pitch, time or order changes. Selection, keyboard focus, callbacks and rendered event keys reference that `id`; the caller owns selection state in the same ids. Pitch travels separately (`name`/`accidental`/`octave` on the staff, `note` on the piano roll). In the shared keyboard contract, `item.id` is the Note event identity and `item.note.id` is the pitch id.

**The container owns the focus.** The representation container takes keyboard focus (`tabindex="0"`) and receives the shortcuts; individual Note events lose their own `tabindex`. Clicking the background focuses the container, so `Ctrl+A`/`Ctrl+Shift+A` select or clear the Selection without hijacking the browser when the focus is elsewhere. `Enter` does nothing; `Space` is the only selection key. `Backspace` does nothing; `Delete` removes every selected Note event (readonly events excepted).

**Editing acts on the Selection.** `Ctrl+↑/↓` changes pitch by one step: the piano roll steps to the next or previous visible lane, while Sheet music steps one true semitone even when its note list is diatonically scaled (`semitonePitchStep`). `Ctrl+←/→` moves by one `snapStep`, `Ctrl+Shift+←/→` extends or shortens the end by one `snapStep` (minimum one step). A multi-event edit moves the whole group as one: it is clamped by its leftmost event and by `[0, duration]`, and readonly events are skipped rather than blocking the group. `snapStep = 0` disables time steps and resize. By default, `Ctrl+click` on the piano-roll background creates an event of `defaultDuration` and replaces the Selection, in rhythm mode as in pitched mode. A caller can opt into plain-click creation through the piano roll's `createOnPlainClick` prop where the roll is the only editing surface, such as dictation answers.

**The staff joins progressively.** Sheet music receives pitch, focus and select-all shortcuts now, along with `snapStep` on its pitch step; time movement, resize and creation wait until it has a time model of its own.

## Considered options

- **Let individual Note event buttons own the focus** (the pre-existing piano-roll behaviour): `Ctrl+A` only works after tabbing onto an event, and there is no owner of the focus when several representations share a page. Rejected in favour of a focusable container.
- **Capture shortcuts on `window` and track an active representation**: needs a manual rule for which representation is active when several are on screen. Rejected.
- **Order the keyboard focus by DOM order**: the piano roll groups events by pitch row, so tabbing would jump by pitch instead of time, and screen-reader order would differ from what the user reads. Rejected; chronological order wins, equal `start` sorted from the lowest to the highest pitch.
- **Resize by edge (`←` moves the start, `→` the end)**: matches the pointer handles but splits one shortcut into two opposite effects. Rejected; `→` lengthens the end and `←` shortens it, minimum one `snapStep`.
- **Rebuild the staff as full timed events now**: its rendered time model (positions, beams) is a separate piece of work. Rejected; the staff starts with pitch, focus and select-all, plus `snapStep` on the pitch step.

## Consequences

- The piano roll's and staff's Note event buttons use `tabindex="-1"`; the container is the only tab stop and owns `onkeydown`. Clicking an event must hand focus back to the container: a browser focuses the clicked button, and a lane or note re-render would otherwise drop keyboard focus to the document.
- Existing keyboard behaviour changes: arrows no longer act on the focused event, `Shift` is replaced by `Ctrl` for time moves and resize, and `Enter` stops selecting.
- The keyboard order is a property of the representation, not of its DOM; any renderer must expose it.
- The piano roll's `Space`/`Delete` shortcuts live in the shared keyboard module, not in `PianoRollEditor`.
