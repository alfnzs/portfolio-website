"use client";

import { refreshSite } from "@/lib/admin/actions";
import { btn } from "@/lib/ui";
import { ActionStatus, useAction } from "./ui";

/** Expire every public cache tag — for edits made directly in the Firebase Console. */
export function RefreshSiteButton() {
  const action = useAction();
  return (
    <div className="space-y-2">
      <button
        type="button"
        className={btn.secondary}
        disabled={action.pending}
        onClick={() => action.run(refreshSite, { success: "The public site now shows the latest content." })}
      >
        {action.pending ? "Refreshing…" : "Refresh public site"}
      </button>
      <ActionStatus errors={action.errors} message={action.message} />
    </div>
  );
}
