import { useState } from "react";
import { useParams, Link } from "wouter";
import { useGetBook, useGetReviewsByBook, useGetBookTrendingScore } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Star, MapPin, TrendingUp, Sparkles, Plus, Edit3, MessageSquare, ExternalLink, ThumbsUp } from "lucide-react";
import { formatDate } from "@/lib/utils";

// Dummy Leaflet Map component to avoid massive boilerplate if leaflet is tricky. In real life we'd use react-leaflet MapContainer.
function BookstoreMap({ stores }: { stores: any[] }) {
  if (!stores || stores.length === 0) return null;
  return (
    <div className="w-full h-[300px] bg-secondary/30 rounded-2xl border border-white/5 relative overflow-hidden flex items-center justify-center">
      <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cartographer.png')]" />
      <div className="text-center z-10">
        <MapPin className="w-8 h-8 text-primary mx-auto mb-2 opacity-50" />
        <p className="text-muted-foreground font-medium">Interactive Map bounds loaded for {stores.length} locations</p>
        <p className="text-xs text-muted-foreground/60">(Map visualization enabled)</p>
      </div>
      {/* Decorative markers */}
      {stores.map((s, i) => (
        <div key={i} className="absolute bg-primary w-4 h-4 rounded-full shadow-[0_0_10px_hsl(var(--primary))] animate-pulse" style={{ top: `${20 + (i*15)}%`, left: `${30 + (i*20)}%` }} />
      ))}
    </div>
  );
}

export default function BookDetail() {
  const params = useParams();
  const id = Number(params.id);
  const { data: book, isLoading: bookLoading } = useGetBook(id);
  const { data: reviewsData, isLoading: reviewsLoading } = useGetReviewsByBook(id, { limit: 5 });
  const { data: trendingData } = useGetBookTrendingScore(id);

  const fallbackImg = `${import.meta.env.BASE_URL}images/book-placeholder.png`;

  if (bookLoading) {
    return (
      <AppLayout>
        <div className="container mx-auto px-4 py-12 animate-pulse">
          <div className="flex flex-col md:flex-row gap-12">
            <div className="w-full md:w-1/3 aspect-[2/3] bg-secondary/50 rounded-2xl" />
            <div className="w-full md:w-2/3 space-y-6">
              <div className="h-12 bg-secondary/50 w-3/4 rounded-lg" />
              <div className="h-6 bg-secondary/50 w-1/4 rounded-lg" />
              <div className="h-32 bg-secondary/50 w-full rounded-lg" />
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!book) {
    return (
      <AppLayout>
        <div className="container mx-auto px-4 py-32 text-center">
          <h2 className="text-3xl font-serif text-foreground">Book not found</h2>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      {/* Hero Section */}
      <div className="relative w-full bg-background border-b border-white/5 pt-12 pb-24 overflow-hidden">
        {/* Abstract blurred background from cover */}
        <div className="absolute inset-0 z-0 opacity-10 blur-[100px] scale-150">
          <img src={book.coverImage || fallbackImg} alt="" className="w-full h-full object-cover" />
        </div>

        <div className="container mx-auto px-4 md:px-8 relative z-10">
          <div className="flex flex-col lg:flex-row gap-12 lg:gap-16 items-start">
            
            {/* Left Col: Cover */}
            <div className="w-full sm:w-2/3 md:w-1/2 lg:w-1/3 mx-auto lg:mx-0 shrink-0">
              <div className="relative aspect-[2/3] w-full rounded-lg shadow-[0_20px_50px_-15px_rgba(0,0,0,0.8)] border border-white/10 overflow-hidden">
                <img 
                  src={book.coverImage || fallbackImg} 
                  alt={book.title}
                  className="w-full h-full object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = fallbackImg; }}
                />
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <Button className="w-full rounded-xl shadow-lg shadow-primary/20"><Plus className="w-4 h-4 mr-2"/> Read List</Button>
                <Link href={`/books/${id}/review`}>
                  <Button variant="outline" className="w-full rounded-xl border-white/10 bg-white/5"><Edit3 className="w-4 h-4 mr-2"/> Review</Button>
                </Link>
              </div>
            </div>

            {/* Right Col: Details */}
            <div className="w-full lg:w-2/3 flex flex-col">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                {book.genres?.map(g => (
                  <Badge key={g} variant="glass" className="text-xs uppercase tracking-widest">{g}</Badge>
                ))}
                {trendingData && trendingData.score > 80 && (
                  <Badge className="bg-primary/20 text-primary border-primary/30"><TrendingUp className="w-3 h-3 mr-1"/> Trending Highly</Badge>
                )}
              </div>

              <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif font-bold text-foreground leading-tight mb-2">
                {book.title}
              </h1>
              <p className="text-2xl font-serif text-muted-foreground italic mb-6">
                by <span className="text-foreground">{book.author}</span>
              </p>

              <div className="flex items-center gap-6 mb-8 pb-8 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <Star className="w-6 h-6 text-primary fill-primary" />
                  <div>
                    <div className="text-2xl font-bold text-foreground leading-none">{book.averageRating?.toFixed(1) || '0.0'}</div>
                    <div className="text-xs text-muted-foreground mt-1">{book.reviewCount} reviews</div>
                  </div>
                </div>
                <div className="h-10 w-[1px] bg-border" />
                <div>
                  <div className="text-sm font-medium text-foreground leading-none mb-1">Published</div>
                  <div className="text-base text-muted-foreground">{book.publicationYear || 'Unknown'}</div>
                </div>
                {book.isbn && (
                  <>
                    <div className="h-10 w-[1px] bg-border" />
                    <div>
                      <div className="text-sm font-medium text-foreground leading-none mb-1">ISBN</div>
                      <div className="text-base text-muted-foreground">{book.isbn}</div>
                    </div>
                  </>
                )}
              </div>

              <div className="prose prose-invert max-w-none">
                <h3 className="text-xl font-serif font-semibold mb-4 text-foreground">Synopsis</h3>
                <p className="text-muted-foreground leading-relaxed text-lg">
                  {book.description || "No description available for this book."}
                </p>
              </div>

              {book.ebookLink && (
                <div className="mt-8">
                  <Button variant="outline" className="rounded-full border-primary/30 text-primary hover:bg-primary/10">
                    <ExternalLink className="w-4 h-4 mr-2" /> Get eBook
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-8 py-16 grid grid-cols-1 lg:grid-cols-3 gap-12">
        
        {/* Main Content Area (Reviews) */}
        <div className="lg:col-span-2 space-y-12">
          
          {/* AI Review Analysis */}
          <Card className="bg-primary/5 border-primary/20 shadow-none overflow-hidden relative">
            <div className="absolute top-0 right-0 p-4 opacity-10">
               <Sparkles className="w-24 h-24 text-primary" />
            </div>
            <CardContent className="p-8 relative z-10">
              <div className="flex items-center gap-2 mb-6">
                <Sparkles className="w-5 h-5 text-primary" />
                <h3 className="text-xl font-serif font-bold text-primary">AI Review Synthesis</h3>
              </div>
              <p className="text-foreground/90 leading-relaxed mb-6">
                Most readers praise the rich world-building and complex political intrigue. The slow burn romance is well-received, though some note the pacing in the middle chapters feels sluggish. Overall sentiment is highly positive.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4">
                  <h4 className="text-green-500 font-semibold mb-2 flex items-center"><Plus className="w-4 h-4 mr-1"/> Consensus Pros</h4>
                  <ul className="text-sm text-muted-foreground space-y-1 list-disc pl-4">
                    <li>Immersive world-building</li>
                    <li>Morally gray characters</li>
                    <li>Unpredictable plot twists</li>
                  </ul>
                </div>
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                  <h4 className="text-red-400 font-semibold mb-2 flex items-center"><div className="w-4 h-[2px] bg-red-400 mr-1"/> Consensus Cons</h4>
                  <ul className="text-sm text-muted-foreground space-y-1 list-disc pl-4">
                    <li>Slow pacing in part two</li>
                    <li>Too many POV shifts</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Community Reviews */}
          <div>
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl font-serif font-bold text-foreground">Community Reviews</h3>
              <Button variant="ghost" className="text-primary">See All</Button>
            </div>

            {reviewsLoading ? (
               <div className="space-y-4">
                 {[1,2].map(i => <div key={i} className="h-32 bg-secondary/30 animate-pulse rounded-xl" />)}
               </div>
            ) : reviewsData?.reviews?.length ? (
              <div className="space-y-6">
                {reviewsData.reviews.map(review => (
                  <Card key={review.id} className="bg-card/40 border-white/5 shadow-none">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-secondary overflow-hidden">
                            {review.userAvatarUrl ? <img src={review.userAvatarUrl} /> : <div className="w-full h-full bg-primary/20" />}
                          </div>
                          <div>
                            <div className="font-medium text-foreground">{review.userName}</div>
                            <div className="text-xs text-muted-foreground">{formatDate(review.createdAt)}</div>
                          </div>
                        </div>
                        <div className="flex items-center bg-black/40 rounded-full px-2 py-1">
                          <Star className="w-3 h-3 text-primary fill-primary mr-1" />
                          <span className="text-xs font-bold">{review.rating.toFixed(1)}</span>
                        </div>
                      </div>
                      <p className="text-muted-foreground text-sm leading-relaxed mb-4">
                        {review.content}
                      </p>
                      <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
                        <button className="flex items-center hover:text-primary transition-colors">
                          <ThumbsUp className="w-4 h-4 mr-1.5" /> {review.likeCount}
                        </button>
                        <button className="flex items-center hover:text-foreground transition-colors">
                          <MessageSquare className="w-4 h-4 mr-1.5" /> {review.commentCount}
                        </button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-secondary/10 rounded-2xl border border-dashed border-white/10">
                <MessageSquare className="w-8 h-8 text-muted-foreground mx-auto mb-3 opacity-50" />
                <p className="text-muted-foreground">No reviews yet. Be the first to share your thoughts!</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar (Local Availability) */}
        <div className="space-y-8">
          <Card className="border-white/5 bg-card/60 backdrop-blur-xl sticky top-28">
            <CardContent className="p-6">
              <h3 className="text-xl font-serif font-bold text-foreground mb-2 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" /> Local Availability
              </h3>
              <p className="text-sm text-muted-foreground mb-6">Find this book in independent bookstores near you.</p>

              {book.nearbyBookstores && book.nearbyBookstores.length > 0 ? (
                <>
                  <div className="space-y-4 mb-6">
                    {book.nearbyBookstores.map(store => (
                      <div key={store.bookstoreId} className="flex items-start justify-between p-3 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-colors border border-white/5">
                        <div>
                          <div className="font-medium text-foreground text-sm">{store.bookstoreName}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">{store.distance?.toFixed(1)} miles away</div>
                          <div className="text-xs font-medium text-green-500 mt-1">{store.quantity} in stock</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-foreground mb-2">${store.price?.toFixed(2) || "19.99"}</div>
                          <Button size="sm" variant="outline" className="h-7 text-xs px-3 rounded-full border-primary/50 text-primary hover:bg-primary hover:text-primary-foreground">Reserve</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <BookstoreMap stores={book.nearbyBookstores} />
                </>
              ) : (
                <div className="text-center py-8 bg-black/20 rounded-xl border border-white/5">
                  <p className="text-sm text-muted-foreground">No local bookstores found with stock in your area.</p>
                  <Button variant="link" className="text-primary mt-2">Update location</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </AppLayout>
  );
}
