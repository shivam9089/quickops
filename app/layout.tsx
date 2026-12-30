import "./style.css"

export const metadata = { title: "Ops queue" }

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}
