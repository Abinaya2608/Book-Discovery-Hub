import { useState, useEffect } from "react";
import { useGetBooks, useSemanticSearch } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { BookCard } from "@/components/shared/BookCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Search as SearchIcon, Loader2, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export default function Search() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isAiMode, setIsAiMode] = useState(false);
  const [hasSearchedAi, setHasSearchedAi] = useState(false);

  // Debounce regular search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 500);
    return () => clearTimeout(timer);
  }, [query]);

  // Regular search hook
  const { data: regularData, isLoading: regularLoading } = useGetBooks(
    { search: debouncedQuery, limit: 20 },
    { query: { enabled: !isAiMode } }
  );

  // AI Semantic search mutation (called on demand, not auto-debounced)
  const { mutate: performAiSearch, data: aiData, isPending: aiLoading } = useSemanticSearch();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAiMode && query.trim()) {
      setHasSearchedAi(true);
      performAiSearch({ data: { query: query.trim(), limit: 12 } });
    }
  };

  const isLoading = isAiMode ? aiLoading : regularLoading;
  const results = isAiMode ? aiData?.books : regularData?.books;
  const showEmpty = !isLoading && results && results.length === 0 && (isAiMode ? hasSearchedAi : debouncedQuery.length > 0);

  return (
    <AppLayout>
      <div className="bg-background/50 border-b border-white/5 py-12 relative overflow-hidden">
        {/* Subtle AI glow background */}
        <div className={cn(
          "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[300px] bg-primary/10 blur-[100px] rounded-[100%] transition-opacity duration-1000",
          isAiMode ? "opacity-100" : "opacity-0"
        )} />
        
        <div className="container mx-auto px-4 md:px-8 relative z-10">
          <div className="max-w-3xl mx-auto text-center mb-8">
            <h1 className="text-4xl md:text-5xl font-serif font-bold text-foreground mb-4">
              {isAiMode ? "Describe your next read" : "Search our library"}
            </h1>
            <p className="text-muted-foreground text-lg">
              {isAiMode 
                ? "Our AI understands plot, mood, and tropes. Tell it exactly what you're craving." 
                : "Search by title, author, or ISBN."}
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="max-w-3xl mx-auto relative group">
            <div className={cn(
              "absolute -inset-1 rounded-2xl blur-md transition-all duration-500",
              isAiMode ? "bg-gradient-to-r from-primary/30 to-amber-300/30 opacity-70 group-hover:opacity-100" : "opacity-0"
            )} />
            <div className="relative flex items-center bg-card border border-white/10 rounded-2xl shadow-xl overflow-hidden">
              <div className="pl-6 text-muted-foreground">
                {isAiMode ? <Sparkles className="w-6 h-6 text-primary" /> : <SearchIcon className="w-6 h-6" />}
              </div>
              <Input 
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder={isAiMode ? "e.g. A fantasy novel about political intrigue in a desert empire..." : "Search books..."}
                className="border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-lg h-16 px-4 shadow-none placeholder:text-muted-foreground/60"
              />
              <div className="pr-4 py-2 flex items-center gap-2">
                <Button 
                  type="button"
                  variant="ghost" 
                  size="sm"
                  onClick={() => {
                    setIsAiMode(!isAiMode);
                    if (!isAiMode && query) setHasSearchedAi(false); // Reset AI state when toggling
                  }}
                  className={cn(
                    "rounded-full font-medium transition-colors h-10 px-4",
                    isAiMode ? "bg-primary/20 text-primary hover:bg-primary/30" : "text-muted-foreground hover:text-foreground bg-white/5"
                  )}
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  AI Mode
                </Button>
                
                {isAiMode && (
                  <Button type="submit" disabled={!query.trim() || isLoading} className="h-10 rounded-full px-6 shadow-lg shadow-primary/20">
                    Search
                  </Button>
                )}
              </div>
            </div>
          </form>
          
          {!isAiMode && (
            <div className="max-w-3xl mx-auto mt-6 flex flex-wrap gap-2 justify-center">
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider py-1.5 px-2">Popular genres:</span>
              {['Fantasy', 'Science Fiction', 'Mystery', 'Romance', 'Historical Fiction'].map(genre => (
                <button key={genre} onClick={() => setQuery(genre)} className="text-xs bg-white/5 hover:bg-white/10 border border-white/10 text-foreground px-3 py-1.5 rounded-full transition-colors">
                  {genre}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-8 py-12">
        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.div 
              key="loading"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-20 text-muted-foreground"
            >
              <Loader2 className="w-12 h-12 animate-spin mb-4 text-primary" />
              <p className="text-lg font-medium">{isAiMode ? "Analyzing vast literary dimensions..." : "Searching..."}</p>
            </motion.div>
          ) : showEmpty ? (
            <motion.div 
              key="empty"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-20 text-center"
            >
              <div className="w-20 h-20 bg-secondary/50 rounded-full flex items-center justify-center mb-6">
                <SearchIcon className="w-10 h-10 text-muted-foreground" />
              </div>
              <h3 className="text-2xl font-serif font-bold text-foreground mb-2">No books found</h3>
              <p className="text-muted-foreground max-w-md">
                We couldn't find any books matching your query. Try different keywords or switch search modes.
              </p>
            </motion.div>
          ) : results && results.length > 0 ? (
            <motion.div 
              key="results"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-serif font-bold text-foreground">
                  Results <span className="text-muted-foreground font-sans text-lg font-normal ml-2">({results.length})</span>
                </h2>
                {!isAiMode && (
                  <Button variant="outline" size="sm" className="rounded-full">
                    <SlidersHorizontal className="w-4 h-4 mr-2" /> Filters
                  </Button>
                )}
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6 lg:gap-8">
                {results.map((book, idx) => (
                  <BookCard key={book.id} book={book} index={idx} />
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div key="initial" className="py-20 flex flex-col items-center text-center opacity-50">
               <BookOpen className="w-16 h-16 text-muted-foreground mb-6" />
               <p className="text-xl font-serif">Start searching to discover books</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
