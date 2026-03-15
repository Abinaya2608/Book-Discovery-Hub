import { ReactNode } from "react";
import { Navbar } from "./Navbar";
import { BookOpen } from "lucide-react";
import { Link } from "wouter";

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 w-full flex flex-col">
        {children}
      </main>
      
      <footer className="border-t border-border py-16 mt-16 bg-foreground text-primary-foreground">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="font-serif text-2xl font-bold text-primary-foreground">
                  Book<span className="text-primary">Discovery</span>
                </span>
              </div>
              <p className="text-primary-foreground/60 text-sm leading-relaxed max-w-sm">
                AI-powered literary exploration. Discover your next great read, connect with local bookstores, and join a community of passionate readers.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-primary-foreground mb-4 text-sm uppercase tracking-wider">Explore</h4>
              <ul className="space-y-2.5 text-sm text-primary-foreground/60">
                <li><Link href="/search" className="hover:text-primary transition-colors">Book Search</Link></li>
                <li><Link href="/recommendations" className="hover:text-primary transition-colors">Recommendations</Link></li>
                <li><Link href="/chat" className="hover:text-primary transition-colors">BookGuide AI</Link></li>
                <li><Link href="/bookstores" className="hover:text-primary transition-colors">Local Bookstores</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-primary-foreground mb-4 text-sm uppercase tracking-wider">Account</h4>
              <ul className="space-y-2.5 text-sm text-primary-foreground/60">
                <li><Link href="/login" className="hover:text-primary transition-colors">Sign In</Link></li>
                <li><Link href="/register" className="hover:text-primary transition-colors">Get Started</Link></li>
                <li><Link href="/reading-lists" className="hover:text-primary transition-colors">Reading Lists</Link></li>
              </ul>
            </div>
          </div>
          <div className="pt-8 border-t border-primary-foreground/10 text-xs text-primary-foreground/40 flex flex-col sm:flex-row items-center justify-between gap-4">
            <span>© {new Date().getFullYear()} BookDiscovery. All rights reserved.</span>
            <div className="flex gap-6">
              <a href="#" className="hover:text-primary transition-colors">Privacy</a>
              <a href="#" className="hover:text-primary transition-colors">Terms</a>
              <a href="#" className="hover:text-primary transition-colors">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
