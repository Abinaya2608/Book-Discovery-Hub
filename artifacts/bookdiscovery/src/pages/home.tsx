import { useGetTrendingBooks, useGetBooks } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { BookCard } from "@/components/shared/BookCard";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, BookOpen, Compass, Search } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";

export default function Home() {
  const { data: trendingData, isLoading: trendingLoading } = useGetTrendingBooks({ limit: 4 });
  const { data: recentData, isLoading: recentLoading } = useGetBooks({ sortBy: 'newest', limit: 8 });

  return (
    <AppLayout>
      {/* Hero Section */}
      <section className="relative w-full min-h-[82vh] flex items-center justify-center overflow-hidden bg-gradient-to-br from-background via-background to-secondary/40">
        {/* Decorative background pattern */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[60vw] h-[60vw] max-w-3xl max-h-3xl rounded-full bg-primary/5 blur-3xl -translate-y-1/2 translate-x-1/4" />
          <div className="absolute bottom-0 left-0 w-[50vw] h-[50vw] max-w-2xl max-h-2xl rounded-full bg-accent/5 blur-3xl translate-y-1/2 -translate-x-1/4" />
        </div>

        {/* Floating book covers — decorative */}
        <div className="absolute right-8 top-1/2 -translate-y-1/2 hidden xl:flex flex-col gap-4 opacity-30 rotate-6 blur-[0.5px] pointer-events-none z-0">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="w-20 h-28 bg-secondary rounded-lg border border-border book-shadow" style={{ transform: `rotate(${(i - 1) * 5}deg)` }} />
          ))}
        </div>

        <div className="container relative z-10 mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="max-w-4xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/30 text-primary text-sm font-semibold mb-10">
              <Sparkles className="w-4 h-4" />
              <span>AI-Powered Literary Discovery</span>
            </div>
            
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-serif font-bold text-foreground leading-tight mb-6">
              Find the book you<br />
              <span className="text-primary italic font-elegant" style={{ fontFamily: 'Cormorant Garamond, serif', fontStyle: 'italic' }}>
                couldn't describe.
              </span>
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground mb-12 max-w-2xl mx-auto leading-relaxed">
              Join thousands of readers discovering their next obsession through semantic AI search, personalized taste profiles, and local bookstore availability.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/search">
                <Button size="lg" className="w-full sm:w-auto rounded-full text-base h-14 px-8 shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200 wine-glow">
                  <Search className="w-5 h-5 mr-2" /> Start Exploring
                </Button>
              </Link>
              <Link href="/recommendations">
                <Button variant="outline" size="lg" className="w-full sm:w-auto rounded-full text-base h-14 px-8 border-2 border-accent text-accent hover:bg-accent hover:text-primary-foreground transition-all duration-200">
                  <Compass className="w-5 h-5 mr-2" /> View Recommendations
                </Button>
              </Link>
            </div>

            {/* Quick stats */}
            <div className="mt-16 flex flex-wrap justify-center gap-8 text-center">
              {[
                { label: "Books Catalogued", value: "10,000+" },
                { label: "AI Recommendations", value: "Personalised" },
                { label: "Local Bookstores", value: "Mapped" },
              ].map((stat) => (
                <div key={stat.label} className="px-4">
                  <div className="text-2xl font-serif font-bold text-primary">{stat.value}</div>
                  <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Trending Section */}
      <section className="py-24 bg-background border-t border-border">
        <div className="container mx-auto px-4 md:px-8">
          <div className="flex items-end justify-between mb-12">
            <div>
              <p className="text-xs uppercase tracking-widest font-bold text-primary mb-2">Right now</p>
              <h2 className="text-3xl md:text-4xl font-serif font-bold text-foreground">
                Trending This Week
              </h2>
              <p className="text-muted-foreground mt-2">The most discussed books across our community.</p>
            </div>
            <Link href="/search?sortBy=trending" className="hidden sm:flex text-primary hover:text-primary/80 items-center font-semibold transition-colors gap-1 text-sm">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {trendingLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="aspect-[2/3] bg-secondary animate-pulse rounded-2xl border border-border" />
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

      {/* Fresh Additions Section */}
      <section className="py-24 bg-secondary/30 border-t border-border">
        <div className="container mx-auto px-4 md:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-accent/15 border border-accent/30 mb-5">
              <BookOpen className="w-6 h-6 text-accent" />
            </div>
            <h2 className="text-3xl md:text-5xl font-serif font-bold text-foreground mb-4">
              Fresh Additions
            </h2>
            <p className="text-muted-foreground text-lg">
              The latest literary works added to our catalog, ready to be explored.
            </p>
          </div>

          {recentLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                <div key={i} className="h-64 bg-secondary animate-pulse rounded-2xl border border-border" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 lg:gap-8">
              {recentData?.books?.map((book, idx) => (
                <BookCard key={book.id} book={book} index={idx} />
              ))}
            </div>
          )}

          <div className="mt-12 text-center">
            <Link href="/search">
              <Button variant="outline" size="lg" className="rounded-full border-2 border-border hover:border-primary hover:text-primary transition-all duration-200 px-8">
                Browse Full Catalog <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* AI Callout Banner */}
      <section className="py-20 bg-primary relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none"
          style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='1' fill-rule='evenodd'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/svg%3E\")" }}
        />
        <div className="container mx-auto px-4 text-center relative z-10">
          <Sparkles className="w-10 h-10 text-primary-foreground/80 mx-auto mb-4" />
          <h2 className="text-3xl md:text-5xl font-serif font-bold text-primary-foreground mb-4">
            Meet Your BookGuide
          </h2>
          <p className="text-primary-foreground/80 text-lg max-w-xl mx-auto mb-8">
            Describe a mood, a vague memory, a feeling — and our AI will find exactly the right book for you.
          </p>
          <Link href="/chat">
            <Button size="lg" className="rounded-full bg-primary-foreground text-primary hover:bg-primary-foreground/90 font-bold text-base px-10 h-14 shadow-xl hover:scale-105 transition-all duration-200">
              Start a Conversation
            </Button>
          </Link>
        </div>
      </section>
    </AppLayout>
  );
}
