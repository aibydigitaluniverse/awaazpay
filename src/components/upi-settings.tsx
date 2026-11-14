import { useState } from "react";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UPI_STORAGE_KEY } from "@/lib/upi";

export function UpiSettings({ upiId, onSave }: { upiId: string; onSave: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");

  function save() {
    const id = draft.trim();
    try {
      localStorage.setItem(UPI_STORAGE_KEY, id);
      onSave(id);
      setOpen(false);
    } catch {
      setError("Couldn't save your UPI ID on this device. Allow browser storage and try again.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        size="icon"
        aria-label="Settings"
        title="Settings"
        className="size-16 shrink-0 bg-primary-foreground/15 text-primary-foreground"
        onClick={() => { setDraft(upiId); setError(""); setOpen(true); }}
      >
        <Settings className="size-6" />
      </Button>
      <DialogContent aria-describedby={undefined} className="w-[calc(100%-2rem)] rounded-lg border-2 border-foreground text-foreground">
        <DialogHeader className="pr-16"><DialogTitle className="text-2xl font-black">UPI Settings</DialogTitle></DialogHeader>
        <form onSubmit={(event) => { event.preventDefault(); save(); }} className="space-y-4">
          <label htmlFor="upi-id" className="block font-bold">
            Your UPI ID (e.g., 9876543210@ybl or name@okicici)
          </label>
          <input
            id="upi-id"
            value={draft}
            onChange={(event) => { setDraft(event.target.value); setError(""); }}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="h-12 w-full min-w-0 rounded-lg border-2 border-foreground bg-background px-3 text-lg"
          />
          {error && <p role="alert" className="text-destructive">{error}</p>}
          <Button type="submit" className="h-16 w-full text-lg font-black">Save</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}