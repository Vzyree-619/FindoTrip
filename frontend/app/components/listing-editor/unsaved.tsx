import { useEffect, useRef } from "react";
import { useBlocker } from "react-router";

export function UnsavedChanges({ dirty }: { dirty: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Hash navigation within the editor should always work. Saving posts to
  // this same route and follows the server redirect with a new revision.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (blocker.state === "blocked") dialog.current?.showModal();
    else dialog.current?.close();
  }, [blocker.state]);
  return (
    <dialog
      ref={dialog}
      className="draft-exit account-card"
      aria-labelledby="leave-title"
      onCancel={(event) => {
        event.preventDefault();
        blocker.reset?.();
      }}
    >
      <h2 id="leave-title">Leave without saving?</h2>
      <p>
        Changes to this listing will be lost. Completed uploads stay in your
        file library.
      </p>
      <div className="wrap-actions">
        <button type="button" onClick={() => blocker.reset?.()}>
          Keep editing
        </button>
        <button
          className="action secondary"
          type="button"
          onClick={() => blocker.proceed?.()}
        >
          Discard changes
        </button>
      </div>
    </dialog>
  );
}
