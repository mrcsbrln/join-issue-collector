import { Toaster } from "react-hot-toast";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-bg-app">
      <Sidebar />
      <Header />
      <main className="lg:ml-[232px] pt-[96px] pb-20 lg:pb-0 min-h-screen">
        <div className="px-gutter py-6 lg:py-10">{children}</div>
      </main>
      <MobileNav />
      <Toaster
        position="bottom-center"
        toastOptions={{
          duration: 3000,
          style: {
            background: "#2a3647",
            color: "#ffffff",
            borderRadius: "20px",
            padding: "0 1.5rem",
            minHeight: "3.5rem",
            fontSize: "1rem",
            fontWeight: "500",
            boxShadow: "var(--shadow-raised)",
          },
          success: { icon: null },
          error: { icon: null },
        }}
      />
    </div>
  );
}
