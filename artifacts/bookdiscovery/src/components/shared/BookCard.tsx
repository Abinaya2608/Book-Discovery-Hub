import { Book } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { Star, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

export function BookCard({ book, index = 0 }: { book: Book; index?: number }) {
  const fallbackImg = `${import.meta.env.BASE_URL}images/book-placeholder.png`;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.08 }}
      className="group h-full"
    >
      <Link href={`/books/${book.id}`} className="block h-full">
        <div className="h-full flex flex-col rounded-2xl overflow-hidden bg-card border border-border hover:border-primary/40 transition-all duration-300 book-shadow book-shadow-hover hover:-translate-y-2">
          {/* Book Cover */}
          <div className="relative aspect-[2/3] w-full overflow-hidden bg-secondary">
            <img 
              src={book.coverImage || fallbackImg} 
              alt={book.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              onError={(e) => { (e.target as HTMLImageElement).src = fallbackImg; }}
            />

            {/* Trending badge */}
            {book.trendingScore > 80 && (
              <div className="absolute top-3 right-3">
                <Badge className="bg-primary text-primary-foreground border-none font-bold shadow-md text-[10px]">
                  <TrendingUp className="w-3 h-3 mr-1" /> Hot
                </Badge>
              </div>
            )}

            {/* Year + rating overlay at bottom */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-3 flex justify-between items-end">
              <span className="text-[10px] text-white/80 font-mono font-medium bg-black/30 rounded px-1.5 py-0.5">
                {book.publicationYear}
              </span>
              <div className="flex items-center gap-1 bg-black/40 backdrop-blur-sm rounded-full px-2 py-1">
                <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                <span className="text-[11px] font-bold text-white">{book.averageRating?.toFixed(1) || "New"}</span>
              </div>
            </div>
          </div>
          
          {/* Book Info */}
          <div className="p-4 flex-1 flex flex-col bg-card">
            <h3 className="font-serif text-[15px] font-bold text-foreground leading-tight line-clamp-2 mb-1 group-hover:text-primary transition-colors duration-200">
              {book.title}
            </h3>
            <p className="text-muted-foreground text-xs mb-3 line-clamp-1 font-medium">{book.author}</p>
            
            <div className="mt-auto flex flex-wrap gap-1.5">
              {book.genres?.slice(0, 2).map((genre) => (
                <span key={genre} className="text-[9px] uppercase tracking-widest font-bold text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-sm">
                  {genre}
                </span>
              ))}
              {book.genres && book.genres.length > 2 && (
                <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground bg-secondary px-2 py-0.5 rounded-sm">
                  +{book.genres.length - 2}
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
