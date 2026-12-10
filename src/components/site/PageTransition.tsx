import { ViewTransition, type ReactNode } from "react";

// Page content fades out and rises in on client navigation. Lives in each page (not the layout)
// because layouts persist across navigations, so enter/exit would never fire there.
export default function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
