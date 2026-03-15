import { useState } from "react";
import { Star, Globe, Plus, Loader2, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";

export interface OLBook {
  olid: string;
  title: string;
  author: string;
  coverImage: string | null;
  publicationYear: number | null;
  genres: string[];
  tags: string[];
  isbn: string | null;
  description: string | null;
  averageRating: number | null;
  reviewCount: number;
  trendingScore: number;
  source: "openlibrary";
}

const BASE = import.meta.env.BASE_URL;
const API   = `${BASE}api`;

export function ExternalBookCard({ book, index = 0 }: { book: OLBook; index?: number }) {
  const [importing, setImporting] = useState(false);
  const [, navigate] = useLocation();
  const fallback = `${BASE}images/book-placeholder.png`;

  const handleClick = async () => {
    if (importing) return;
    setImporting(true);
    try {
      const res = await fetch(`${API}/books/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(book),
      });
      if (!res.ok) throw new Error("Import failed");
      const { book: imported } = await res.json();
      navigate(`/books/${imported.id}`);
    } catch {
      setImporting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      className="group h-full"
    >
      <div
        onClick={handleClick}
        className="h-full flex flex-col rounded-2xl overflow-hidden bg-card border-2 border-dashed border-border hover:border-accent/50 transition-all duration-300 cursor-pointer hover:-translate-y-1 hover:shadow-lg relative"
        role="button"
        tabIndex={0}
        onKeyDown={e => e.key === "Enter" && handleClick()}
      >
        {/* Global badge */}
        <div className="absolute top-2 left-2 z-10 flex items-center gap-1 bg-accent text-primary-foreground text-[9px] font-bold uppercase tracking-widest px-2 py-1 rounded-full shadow-md">
          <Globe className="w-2.5 h-2.5" />
          Open Library
        </div>

        {/* Cover */}
        <div className="relative aspect-[2/3] w-full overflow-hidden bg-secondary">
          {importing ? (
            <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-20">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin text-accent mx-auto mb-2" />
                <p className="text-xs font-medium text-foreground">Adding to library…</p>
              </div>
            </div>
          ) : (
            <div className="absolute inset-0 bg-accent/0 group-hover:bg-accent/10 z-10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
              <div className="bg-accent text-primary-foreground rounded-full px-4 py-2 flex items-center gap-2 font-semibold text-sm shadow-lg">
                <Plus className="w-4 h-4" /> Add to Library
              </div>
            </div>
          )}

          <img
            src={book.coverImage || fallback}
            alt={book.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 opacity-90 group-hover:opacity-100"
            onError={(e) => { (e.target as HTMLImageElement).src = fallback; }}
          />

          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent p-3 flex justify-between items-end">
            {book.publicationYear && (
              <span className="text-[10px] text-white/80 font-mono bg-black/30 rounded px-1.5 py-0.5">
                {book.publicationYear}
              </span>
            )}
            {book.averageRating && book.averageRating > 0 ? (
              <div className="flex items-center gap-1 bg-black/40 backdrop-blur-sm rounded-full px-2 py-1">
                <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                <span className="text-[11px] font-bold text-white">{book.averageRating.toFixed(1)}</span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Info */}
        <div className="p-4 flex-1 flex flex-col bg-card">
          <h3 className="font-serif text-[15px] font-bold text-foreground leading-tight line-clamp-2 mb-1 group-hover:text-accent transition-colors duration-200">
            {book.title}
          </h3>
          <p className="text-muted-foreground text-xs mb-3 line-clamp-1 font-medium">{book.author}</p>

          <div className="mt-auto flex flex-wrap gap-1.5">
            {book.genres?.slice(0, 2).map((genre) => (
              <span key={genre} className="text-[9px] uppercase tracking-widest font-bold text-accent bg-accent/10 border border-accent/20 px-2 py-0.5 rounded-sm">
                {genre}
              </span>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
