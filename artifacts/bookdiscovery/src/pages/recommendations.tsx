import { useGetAiRecommendations } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { BookCard } from "@/components/shared/BookCard";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, BrainCircuit, Heart, Flame } from "lucide-react";
import { motion } from "framer-motion";

export default function Recommendations() {
  const { data, isLoading } = useGetAiRecommendations();

  return (
    <AppLayout>
      <div className="bg-background/50 border-b border-white/5 py-12">
        <div className="container mx-auto px-4 md:px-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/20">
              <BrainCircuit className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground">Curated For You</h1>
              <p className="text-muted-foreground mt-1">AI-generated suggestions based on your unique taste profile.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-8 py-12 space-y-16">
        
        {isLoading ? (
          <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>
        ) : (
          <>
            {/* For You Section */}
            <section>
              <div className="flex items-center gap-2 mb-8">
                <Sparkles className="w-5 h-5 text-primary" />
                <h2 className="text-2xl font-serif font-bold">Top Matches</h2>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {data?.forYou?.map((book, idx) => (
                  <BookCard key={book.id} book={book} index={idx} />
                ))}
              </div>
            </section>

            {/* Because You Liked */}
            <section>
              <div className="flex items-center gap-2 mb-8">
                <Heart className="w-5 h-5 text-rose-500 fill-rose-500/20" />
                <h2 className="text-2xl font-serif font-bold">Because of your reading history</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {data?.becauseYouLiked?.map((item, idx) => (
                  <motion.div 
                    key={item.book.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                  >
                    <Card className="bg-card/40 border-white/5 overflow-hidden flex flex-col sm:flex-row h-full">
                      <div className="w-full sm:w-1/3 aspect-[2/3] sm:aspect-auto sm:h-full bg-secondary shrink-0 relative">
                        <img 
                          src={item.book.coverImage || `${import.meta.env.BASE_URL}images/book-placeholder.png`} 
                          alt={item.book.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <CardContent className="p-6 flex flex-col justify-center">
                        <div className="mb-2 text-xs font-medium text-primary uppercase tracking-widest">
                          Based on {item.basedOn}
                        </div>
                        <h3 className="text-2xl font-serif font-bold mb-1 text-foreground">{item.book.title}</h3>
                        <p className="text-muted-foreground text-sm mb-4">by {item.book.author}</p>
                        <div className="bg-white/5 rounded-xl p-4 border border-white/5 relative">
                          <Sparkles className="w-4 h-4 absolute top-4 left-4 text-primary/50" />
                          <p className="text-sm text-foreground/80 pl-6 italic">"{item.reason}"</p>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </section>

            {/* Trending */}
            <section>
              <div className="flex items-center gap-2 mb-8">
                <Flame className="w-5 h-5 text-orange-500" />
                <h2 className="text-2xl font-serif font-bold">Trending in your genres</h2>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {data?.trending?.map((book, idx) => (
                  <BookCard key={book.id} book={book} index={idx} />
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </AppLayout>
  );
}
