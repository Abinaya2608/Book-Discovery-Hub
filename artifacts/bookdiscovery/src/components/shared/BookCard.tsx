import { Book } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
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
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="group h-full"
    >
      <Link href={`/books/${book.id}`} className="block h-full">
        <Card className="h-full bg-card/40 border-white/5 hover:border-primary/30 transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.7)] hover:shadow-primary/10 overflow-hidden flex flex-col">
          <div className="relative aspect-[2/3] w-full overflow-hidden bg-secondary/50">
            <img 
              src={book.coverImage || fallbackImg} 
              alt={book.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              onError={(e) => { (e.target as HTMLImageElement).src = fallbackImg; }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-500" />
            
            <div className="absolute top-3 right-3 flex flex-col gap-2 items-end">
              {book.trendingScore > 80 && (
                <Badge className="bg-primary text-primary-foreground border-none font-bold shadow-lg shadow-primary/20 backdrop-blur-md">
                  <TrendingUp className="w-3 h-3 mr-1" /> Trending
                </Badge>
              )}
            </div>
            
            <div className="absolute bottom-3 left-3 right-3 flex justify-between items-end">
              <Badge variant="glass" className="font-mono text-xs">
                {book.publicationYear}
              </Badge>
              <div className="flex items-center bg-black/60 backdrop-blur-md rounded-full px-2 py-1 border border-white/10">
                <Star className="w-3 h-3 text-primary fill-primary mr-1" />
                <span className="text-xs font-bold text-white">{book.averageRating?.toFixed(1) || "New"}</span>
              </div>
            </div>
          </div>
          
          <CardContent className="p-5 flex-1 flex flex-col">
            <h3 className="font-serif text-xl font-bold text-foreground leading-tight line-clamp-2 mb-1 group-hover:text-primary transition-colors">
              {book.title}
            </h3>
            <p className="text-muted-foreground text-sm mb-4 line-clamp-1">{book.author}</p>
            
            <div className="mt-auto pt-4 flex flex-wrap gap-1.5">
              {book.genres?.slice(0, 2).map((genre) => (
                <span key={genre} className="text-[10px] uppercase tracking-wider font-semibold text-primary bg-primary/10 px-2 py-1 rounded-sm">
                  {genre}
                </span>
              ))}
              {book.genres && book.genres.length > 2 && (
                <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground bg-secondary px-2 py-1 rounded-sm">
                  +{book.genres.length - 2}
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  );
}
