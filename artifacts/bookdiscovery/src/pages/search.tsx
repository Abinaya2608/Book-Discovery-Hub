import { useState, useEffect, useCallback } from "react";
import { useGetBooks, useSemanticSearch } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { BookCard } from "@/components/shared/BookCard";
import { ExternalBookCard, type OLBook } from "@/components/shared/ExternalBookCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Search as SearchIcon, Loader2, Globe, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const BASE = import.meta.env.BASE_URL;
const API  = `${BASE}api`;

type SearchMode = "local" | "worldwide" | "ai";

interface WorldwideResult {
  localBooks: any[];
  externalBooks: OLBook[];
  total: number;
}

export default function Search() {
  const [query, setQuery]               = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [mode, setMode]                 = useState<SearchMode>("worldwide");
  const [hasSearchedAi, setHasSearchedAi] = useState(false);
  const [wwData, setWwData]             = useState<WorldwideResult | null>(null);
  const [wwLoading, setWwLoading]       = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 400);
    return () => clearTimeout(t);
  }, [query]);

  const { data: localData, isLoading: localLoading } = useGetBooks(
    { search: debouncedQuery, limit: 20 },
    { query: { enabled: mode === "local" } }
  );

  const { mutate: runAiSearch, data: aiData, isPending: aiLoading } = useSemanticSearch();

  const fetchWorldwide = useCallback(async (q: string) => {
    if (!q.trim()) { setWwData(null); return; }
    setWwLoading(true);
    try {
      const r = await fetch(`${API}/books/search-worldwide?q=${encodeURIComponent(q)}&limit=24`);
      const data = await r.json();
      setWwData(data);
    } catch {
      setWwData(null);
    } finally {
      setWwLoading(false);
    }
  }, []);

  useEffect(() => {
    if (mode === "worldwide") fetchWorldwide(debouncedQuery);
  }, [debouncedQuery, mode, fetchWorldwide]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "ai" && query.trim()) {
      setHasSearchedAi(true);
      runAiSearch({ data: { query: query.trim(), limit: 12 } });
    } else if (mode === "worldwide") {
      fetchWorldwide(query);
    }
  };

  const isLoading =
    mode === "ai" ? aiLoading :
    mode === "worldwide" ? wwLoading :
    localLoading;

  const localResults = mode === "worldwide" ? wwData?.localBooks : localData?.books;
  const externalResults: OLBook[] = mode === "worldwide" ? (wwData?.externalBooks ?? []) : [];
  const aiResults = mode === "ai" ? aiData?.books : undefined;

  const totalResults = mode === "ai"
    ? (aiResults?.length ?? 0)
    : (localResults?.length ?? 0) + externalResults.length;

  const hasQuery = debouncedQuery.length > 0 || (mode === "ai" && hasSearchedAi);
  const showEmpty = !isLoading && hasQuery && totalResults === 0;

  const modeConfig = {
    worldwide: { label: "Worldwide",  icon: Globe,       desc: "Search 20M+ books from Open Library" },
    local:     { label: "In Catalog", icon: BookOpen,    desc: "Search our reviewed catalog" },
    ai:        { label: "AI Mode",    icon: Sparkles,    desc: "Describe a mood, plot, or feeling" },
  };

  return (
    <AppLayout>
      <div className="bg-background border-b border-border py-14">
        <div className="container mx-auto px-4 md:px-8">
          <div className="max-w-3xl mx-auto text-center mb-8">
            <h1 className="text-4xl md:text-5xl font-serif font-bold text-foreground mb-3">
              {mode === "ai" ? "Describe your next read" : mode === "worldwide" ? "Search the world's books" : "Search our catalog"}
            </h1>
            <p className="text-muted-foreground text-lg">
              {modeConfig[mode].desc}
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="max-w-3xl mx-auto mb-6 flex justify-center gap-2">
            {(Object.keys(modeConfig) as SearchMode[]).map((m) => {
              const Icon = modeConfig[m].icon;
              return (
                <button
                  key={m}
                  onClick={() => { setMode(m); setHasSearchedAi(false); }}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 border",
                    mode === m
                      ? m === "ai"
                        ? "bg-primary text-primary-foreground border-primary shadow-md"
                        : m === "worldwide"
                          ? "bg-accent text-primary-foreground border-accent shadow-md"
                          : "bg-secondary text-foreground border-border shadow-md"
                      : "bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {modeConfig[m].label}
                </button>
              );
            })}
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSubmit} className="max-w-3xl mx-auto">
            <div className={cn(
              "flex items-center bg-card border-2 rounded-2xl shadow-sm overflow-hidden transition-all duration-300",
              mode === "ai" ? "border-primary/40 focus-within:border-primary shadow-primary/10 shadow-md" :
              mode === "worldwide" ? "border-accent/30 focus-within:border-accent" :
              "border-border focus-within:border-primary/40"
            )}>
              <div className="pl-5 text-muted-foreground shrink-0">
                {mode === "ai" ? <Sparkles className="w-5 h-5 text-primary" /> :
                 mode === "worldwide" ? <Globe className="w-5 h-5 text-accent" /> :
                 <SearchIcon className="w-5 h-5" />}
              </div>
              <Input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder={
                  mode === "ai"        ? "e.g. A cozy mystery set in a Scottish village..." :
                  mode === "worldwide" ? "Search any book, author, or ISBN..." :
                  "Search by title or author..."
                }
                className="border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-base h-14 px-4 shadow-none"
              />
              <div className="pr-3">
                {mode === "ai" ? (
                  <Button type="submit" disabled={!query.trim() || isLoading} className="rounded-full h-10 px-6">
                    Search
                  </Button>
                ) : (
                  <Button type="submit" variant="ghost" size="icon" className="rounded-full w-10 h-10 text-muted-foreground hover:text-foreground">
                    <SearchIcon className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          </form>

          {/* Quick genre chips */}
          {mode !== "ai" && (
            <div className="max-w-3xl mx-auto mt-5 flex flex-wrap gap-2 justify-center">
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider py-1.5 px-1">Popular:</span>
              {['Harry Potter', 'Dune', 'Agatha Christie', 'Colleen Hoover', 'Stephen King', 'Jane Austen'].map(g => (
                <button key={g} onClick={() => setQuery(g)} className="text-xs bg-secondary hover:bg-border border border-border text-foreground px-3 py-1.5 rounded-full transition-colors font-medium">
                  {g}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-8 py-12">
        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-24 text-muted-foreground"
            >
              <Loader2 className="w-12 h-12 animate-spin mb-4 text-primary" />
              <p className="text-lg font-medium">
                {mode === "ai" ? "Understanding your description…" :
                 mode === "worldwide" ? "Searching millions of books…" :
                 "Searching catalog…"}
              </p>
            </motion.div>

          ) : showEmpty ? (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-24 text-center"
            >
              <div className="w-20 h-20 bg-secondary rounded-full flex items-center justify-center mb-6">
                <SearchIcon className="w-10 h-10 text-muted-foreground" />
              </div>
              <h3 className="text-2xl font-serif font-bold text-foreground mb-2">No books found</h3>
              <p className="text-muted-foreground max-w-md">
                {mode === "worldwide"
                  ? "Try different keywords — we searched over 20 million books!"
                  : "Try switching to Worldwide search to find any book ever published."}
              </p>
            </motion.div>

          ) : mode === "ai" && aiResults && aiResults.length > 0 ? (
            <motion.div key="ai-results" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <ResultsHeader count={aiResults.length} label="AI-matched books" />
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                {aiResults.map((book, idx) => <BookCard key={book.id} book={book} index={idx} />)}
              </div>
            </motion.div>

          ) : (localResults && localResults.length > 0) || externalResults.length > 0 ? (
            <motion.div key="combined-results" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {localResults && localResults.length > 0 && (
                <section className="mb-14">
                  <ResultsHeader count={localResults.length} label="In our catalog" />
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                    {localResults.map((book: any, idx: number) => <BookCard key={book.id} book={book} index={idx} />)}
                  </div>
                </section>
              )}

              {externalResults.length > 0 && (
                <section>
                  <div className="flex items-center gap-3 mb-6">
                    <Globe className="w-5 h-5 text-accent" />
                    <div>
                      <h2 className="text-xl font-serif font-bold text-foreground">
                        From Open Library <span className="text-muted-foreground font-sans text-base font-normal ml-1">({externalResults.length})</span>
                      </h2>
                      <p className="text-sm text-muted-foreground">Click any book to add it to our catalog instantly.</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                    {externalResults.map((book, idx) => <ExternalBookCard key={book.olid} book={book} index={idx} />)}
                  </div>
                </section>
              )}
            </motion.div>

          ) : !hasQuery ? (
            <motion.div key="initial" className="py-24 flex flex-col items-center text-center opacity-60">
              <Globe className="w-16 h-16 text-accent mb-6" />
              <p className="text-2xl font-serif font-bold text-foreground mb-2">Search the world's books</p>
              <p className="text-muted-foreground max-w-sm">
                Type any title, author, or topic above. We'll search over 20 million books from Open Library plus our curated catalog.
              </p>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}

function ResultsHeader({ count, label }: { count: number; label: string }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <BookOpen className="w-5 h-5 text-primary" />
      <h2 className="text-xl font-serif font-bold text-foreground">
        {label} <span className="text-muted-foreground font-sans text-base font-normal ml-1">({count})</span>
      </h2>
    </div>
  );
}
