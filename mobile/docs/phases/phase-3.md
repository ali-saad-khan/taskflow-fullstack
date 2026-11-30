# Phase 3: Board

## Built

- `src/board/moves.ts`: pure helpers for step up/down and end-of-column positions (tested).
- `src/hooks/use-board.ts`: loads on focus, optimistic move with rollback, delete with undo (the server call happens after 8 seconds, or when leaving the screen).
- `src/app/projects/[id].tsx`: the board. `src/app/tasks/form.tsx`: create and edit.

## Behaviour

- A failed move restores the snapshot and shows an error banner; deleting a second task finalises the first.
- Due dates are typed as YYYY-MM-DD (a native date picker is a polish item).
