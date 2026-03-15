import { ReactNode } from "react";
import { Navbar } from "./Navbar";

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background selection:bg-primary/30">
      <Navbar />
      <main className="flex-1 w-full flex flex-col">
        {children}
      </main>
      
      <footer className="border-t border-white/5 py-12 mt-20 bg-card/30">
        <div className="container mx-auto px-6 text-center text-muted-foreground">
          <p className="font-serif text-2xl font-bold text-foreground mb-4">
            Book<span className="text-primary">Discovery</span>
          </p>
          <p className="max-w-md mx-auto text-sm">
            AI-powered literary exploration. Discover your next great read, connect with local bookstores, and join the conversation.
          </p>
          <div className="mt-8 pt-8 border-t border-white/5 text-xs flex flex-col sm:flex-row items-center justify-center gap-4 opacity-60">
            <span>© {new Date().getFullYear()} BookDiscovery. All rights reserved.</span>
            <span className="hidden sm:inline">•</span>
            <a href="#" className="hover:text-primary transition-colors">Privacy</a>
            <span className="hidden sm:inline">•</span>
            <a href="#" className="hover:text-primary transition-colors">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
