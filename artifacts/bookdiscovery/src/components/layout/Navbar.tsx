import { Link, useLocation } from "wouter";
import { useAuthStore } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { BookOpen, Search, Compass, MessageSquare, Library, MapPin, User, LogOut, Settings, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGetNotifications } from "@workspace/api-client-react";

export function Navbar() {
  const [location] = useLocation();
  const { user, isAuthenticated, logout } = useAuthStore();
  
  const { data: notificationsData } = useGetNotifications({ unreadOnly: true }, {
    query: { enabled: isAuthenticated }
  });

  const unreadCount = notificationsData?.unreadCount || 0;

  const navLinks = [
    { href: "/", label: "Discover", icon: Compass },
    { href: "/search", label: "Search", icon: Search },
  ];

  if (isAuthenticated) {
    navLinks.push(
      { href: "/recommendations", label: "For You", icon: BookOpen },
      { href: "/chat", label: "BookGuide", icon: MessageSquare },
      { href: "/reading-lists", label: "My Lists", icon: Library },
      { href: "/bookstores", label: "Local Stores", icon: MapPin },
    );
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 md:px-8 h-20 flex items-center justify-between">
        
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-[0_0_15px_-3px_hsl(var(--primary)/0.5)] group-hover:shadow-[0_0_25px_-3px_hsl(var(--primary)/0.7)] transition-all">
              <BookOpen className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-serif text-2xl font-bold tracking-tight text-white hidden sm:block">
              Book<span className="text-primary font-serif">Discovery</span>
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const isActive = location === link.href || (link.href !== "/" && location.startsWith(link.href));
              return (
                <Link 
                  key={link.href} 
                  href={link.href}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200",
                    isActive 
                      ? "bg-primary/10 text-primary" 
                      : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                  )}
                >
                  <link.icon className="w-4 h-4" />
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          {!isAuthenticated ? (
            <div className="flex items-center gap-3">
              <Link href="/login" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-4">
                Sign In
              </Link>
              <Link href="/register">
                <Button className="rounded-full shadow-md hover:shadow-lg hover:shadow-primary/20 transition-all">
                  Get Started
                </Button>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" className="rounded-full relative">
                <Bell className="w-5 h-5 text-muted-foreground" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-primary rounded-full ring-2 ring-background animate-pulse" />
                )}
              </Button>
              
              {user?.role === "bookstore" && (
                <Link href="/bookstore-dashboard">
                  <Button variant="outline" size="sm" className="hidden sm:flex rounded-full border-primary/30 text-primary hover:bg-primary/10">
                    Dashboard
                  </Button>
                </Link>
              )}

              {user?.role === "admin" && (
                <Link href="/admin">
                  <Button variant="outline" size="sm" className="hidden sm:flex rounded-full border-red-500/30 text-red-400 hover:bg-red-500/10">
                    Admin
                  </Button>
                </Link>
              )}

              <div className="h-8 w-[1px] bg-border mx-2 hidden sm:block" />
              
              <Link href={`/profile/${user?.id}`} className="group flex items-center gap-3 pr-2">
                <div className="w-9 h-9 rounded-full bg-secondary border border-white/10 overflow-hidden flex items-center justify-center">
                  {user?.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors leading-none">{user?.name}</p>
                  <p className="text-xs text-muted-foreground mt-1 capitalize leading-none">{user?.role}</p>
                </div>
              </Link>
              
              <Button variant="ghost" size="icon" onClick={logout} className="rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 ml-1">
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          )}
        </div>

      </div>
    </header>
  );
}
