// Re-mounts on every navigation, so each page fades up on enter.
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
