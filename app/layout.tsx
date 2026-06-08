import type { Metadata } from "next";
import "./globals.css";
import { RoleProvider } from "@/components/role-context";
import { Sidebar } from "@/components/sidebar";
import { Header } from "@/components/header";

export const metadata: Metadata = {
  title: "AI Scrum/Kanban Asistanı",
  description:
    "Yapay zeka destekli akıllı Scrum/Kanban asistanı ve yönetim paneli",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr">
      <body>
        <RoleProvider>
          <div className="flex h-screen overflow-hidden">
            <Sidebar />
            <div className="flex flex-1 flex-col overflow-hidden">
              <Header />
              <main className="flex-1 overflow-y-auto scrollbar-thin p-6">
                {children}
              </main>
            </div>
          </div>
        </RoleProvider>
      </body>
    </html>
  );
}
