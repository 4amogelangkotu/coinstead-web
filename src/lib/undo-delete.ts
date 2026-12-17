import type { Dispatch, SetStateAction } from "react";
import { toast } from "sonner";
import { ApiClientError } from "@/lib/api-client";

// How long the Undo toast stays up. The delete is only sent once it closes.
const UNDO_MS = 6000;

type DeleteWithUndo = {
  /** The toast text, e.g. "Budget deleted". */
  message: string;
  /** Takes the item off screen straight away. */
  hide: () => void;
  /** Puts it back, on Undo or when the delete fails. */
  restore: () => void;
  /** Sends the delete. */
  commit: () => Promise<unknown>;
  /** Shown if the delete fails, unless the API gives a message. */
  errorMessage: string;
  /** Runs after a successful delete. */
  onDeleted?: () => void;
};

/**
 * Hides an item now and deletes it only when the Undo toast closes: when it times out or is
 * swiped away. Undo puts the item back and nothing is sent. The toast lives in the root layout,
 * so the delete still goes through if the user moves to another page; closing the tab first
 * leaves the item in place.
 */
export function deleteWithUndo({ message, hide, restore, commit, errorMessage, onDeleted }: DeleteWithUndo) {
  hide();
  let settled = false;
  const send = () => {
    if (settled) return;
    settled = true;
    commit()
      .then(() => onDeleted?.())
      .catch((err) => {
        restore();
        toast.error(err instanceof ApiClientError ? err.message : errorMessage);
      });
  };
  toast(message, {
    duration: UNDO_MS,
    action: {
      label: "Undo",
      onClick: () => {
        if (settled) return;
        settled = true;
        restore();
      },
    },
    onAutoClose: send,
    onDismiss: send,
  });
}

/** Puts `item` back at `index`, unless it is already there (for instance after a reload). */
export function reinsert<T extends { id: string }>(list: T[], item: T, index: number) {
  if (list.some((x) => x.id === item.id)) return list;
  const next = [...list];
  next.splice(Math.max(0, Math.min(index, next.length)), 0, item);
  return next;
}

/** deleteWithUndo for an item kept in a plain array state. */
export function removeWithUndo<T extends { id: string }>(
  item: T,
  setList: Dispatch<SetStateAction<T[]>>,
  options: Omit<DeleteWithUndo, "hide" | "restore">
) {
  let index = -1;
  deleteWithUndo({
    ...options,
    hide: () =>
      setList((prev) => {
        index = prev.findIndex((x) => x.id === item.id);
        return prev.filter((x) => x.id !== item.id);
      }),
    restore: () => setList((prev) => reinsert(prev, item, index)),
  });
}
