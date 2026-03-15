import { useGetTrendingBooks, useGetBooks } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { BookCard } from "@/components/shared/BookCard";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, BookOpen, Compass } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";

export default function Home() {
  const { data: trendingData, isLoading: trendingLoading } = useGetTrendingBooks({ limit: 4 });
  const { data: recentData, isLoading: recentLoading } = useGetBooks({ sortBy: 'newest', limit: 8 });

  const heroImg = `${import.meta.env.BASE_URL}images/hero-library.png`;

  return (
    <AppLayout>
      {/* Hero Section */}
      <section className="relative w-full min-h-[85vh] flex items-center justify-center overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <img 
            src={heroImg} 
            alt="Luxurious grand library" 
            className="w-full h-full object-cover opacity-40 mix-blend-luminosity"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/80 to-background" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0)_0%,rgba(0,0,0,0.8)_100%)]" />
        </div>

        <div className="container relative z-10 mx-auto px-4 text-center mt-20">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="max-w-4xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-8 backdrop-blur-md">
              <Sparkles className="w-4 h-4" />
              <span>AI-Powered Literary Discovery</span>
            </div>
            
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-serif font-bold text-white leading-tight mb-6 drop-shadow-2xl">
              Find the book you <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#FCD34D] to-primary italic">couldn't describe.</span>
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed text-balance">
              Join thousands of readers discovering their next obsession through semantic AI search, personalized taste profiles, and local bookstore availability.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/search">
                <Button size="lg" className="w-full sm:w-auto rounded-full text-lg h-14 px-8 shadow-[0_0_30px_-5px_hsl(var(--primary)/0.5)]">
                  <SearchIcon className="w-5 h-5 mr-2" /> Start Exploring
                </Button>
              </Link>
              <Link href="/recommendations">
                <Button variant="glass" size="lg" className="w-full sm:w-auto rounded-full text-lg h-14 px-8">
                  <Compass className="w-5 h-5 mr-2" /> View Recommendations
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Trending Section */}
      <section className="py-24 relative bg-background border-t border-white/5">
        <div className="container mx-auto px-4 md:px-8">
          <div className="flex items-end justify-between mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-serif font-bold text-foreground flex items-center gap-3">
                Trending Now
                <div className="h-[2px] w-12 bg-primary mt-2 rounded-full" />
              </h2>
              <p className="text-muted-foreground mt-2">The most discussed books across the platform this week.</p>
            </div>
            <Link href="/search?sortBy=trending" className="hidden sm:flex text-primary hover:text-primary/80 items-center font-medium transition-colors">
              View all <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>

          {trendingLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="aspect-[2/3] bg-secondary/50 animate-pulse rounded-2xl border border-white/5" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 xl:gap-8">
              {trendingData?.books?.map((book, idx) => (
                <BookCard key={book.id} book={book} index={idx} />
              ))}
            </div>
          )}
          
          <div className="mt-8 text-center sm:hidden">
             <Link href="/search?sortBy=trending">
                <Button variant="outline" className="w-full rounded-xl">View all trending</Button>
             </Link>
          </div>
        </div>
      </section>

      {/* New Arrivals Section */}
      <section className="py-24 relative bg-card/20 border-t border-white/5">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(245,158,11,0.03),transparent_50%)]" />
        <div className="container mx-auto px-4 md:px-8 relative z-10">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <BookOpen className="w-8 h-8 text-primary mx-auto mb-4 opacity-80" />
            <h2 className="text-3xl md:text-5xl font-serif font-bold text-foreground mb-4">
              Fresh Additions
            </h2>
            <p className="text-muted-foreground text-lg">
              The latest literary works added to our extensive catalog, ready to be reviewed.
            </p>
          </div>

          {recentLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                <div key={i} className="h-64 bg-secondary/50 animate-pulse rounded-2xl border border-white/5" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 lg:gap-8">
              {recentData?.books?.map((book, idx) => (
                <BookCard key={book.id} book={book} index={idx} />
              ))}
            </div>
          )}
        </div>
      </section>
    </AppLayout>
  );
}

function SearchIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  )
}
