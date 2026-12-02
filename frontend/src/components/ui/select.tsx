import * as React from "react";
import { cn } from "cn";

/**
 * A plain native <select>, styled to match Input (checklist step 387).
 *
 * Native on purpose: phones render it as the OS picker, which is far easier to use with a thumb
 * than a custom listbox, and it needs no JavaScript.
 *
 * Why this exists: the same class string was copy-pasted into twelve files, all of them with
 * `text-sm`. iOS Safari zooms the whole page in whenever a control's text is under 16px, so on
 * an iPhone, tapping the sort dropdown on the search page zoomed the layout and left it zoomed.
 * `text-base md:text-sm` is the fix — 16px on phones, back to 14px from the `md` breakpoint up,
 * where there's a mouse and no zoom behaviour. Input and Textarea already did this.
 */
function Select({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="select"
      className={cn(
        "h-8 rounded-lg border border-input bg-transparent px-2.5 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30",
        className,
      )}
      {...props}
    />
  );
}

export { Select };
