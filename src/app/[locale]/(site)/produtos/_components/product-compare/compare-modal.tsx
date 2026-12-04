"use client";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useCompareContext } from "./compare-provider";
import { CompareExpanded } from "./compare-expanded";

export function CompareModal() {
  const { mode, closeCompare } = useCompareContext();

  if (mode === "idle") return null;

  return (
    <Dialog open onOpenChange={(open) => !open && closeCompare()}>
      <DialogContent
        showCloseButton={false}
        className="max-w-[calc(100%-1rem)] gap-0 overflow-hidden p-0 sm:max-w-5xl"
      >
        <CompareExpanded />
      </DialogContent>
    </Dialog>
  );
}
