import { TiendaShell } from "@/components/layout/TiendaShell";

export default function TiendaLayout({ children }: LayoutProps<"/">) {
  return <TiendaShell>{children}</TiendaShell>;
}
