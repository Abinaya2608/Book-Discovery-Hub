import { useState, useRef, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useChatWithBookGuide } from "@workspace/api-client-react";
import { useAuthStore } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Send, Bot, User as UserIcon, Sparkles, BookOpen } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { Link } from "wouter";

type Message = {
  role: "user" | "assistant";
  content: string;
  suggestions?: any[];
};

export default function Chat() {
  const { user } = useAuthStore();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    { 
      role: "assistant", 
      content: `Hello${user ? ` ${user.name}` : ''}! I'm BookGuide, your AI literary companion. What kind of world do you want to get lost in today?` 
    }
  ]);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { mutate: sendMessage, isPending } = useChatWithBookGuide({
    mutation: {
      onSuccess: (data) => {
        setMessages(prev => [...prev, { 
          role: "assistant", 
          content: data.message,
          suggestions: data.suggestions 
        }]);
      },
      onError: () => {
        setMessages(prev => [...prev, { 
          role: "assistant", 
          content: "I apologize, but my pages seem to be stuck together right now. Could you try asking again?" 
        }]);
      }
    }
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isPending) return;

    const userMessage = input.trim();
    setInput("");
    
    setMessages(prev => [...prev, { role: "user", content: userMessage }]);
    
    // Format history for API
    const history = messages.map(m => ({ role: m.role, content: m.content }));
    sendMessage({ data: { message: userMessage, conversationHistory: history, userId: user?.id } });
  };

  return (
    <AppLayout>
      <div className="flex-1 flex flex-col h-[calc(100vh-80px)] max-h-[calc(100vh-80px)] overflow-hidden bg-background relative">
        {/* Ambient background */}
        <div className="absolute inset-0 opacity-20 pointer-events-none bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.15),transparent_50%)]" />

        {/* Chat Header */}
        <div className="flex-none border-b border-white/5 bg-card/50 backdrop-blur-md px-6 py-4 flex items-center gap-3 z-10">
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center border border-primary/30 shadow-[0_0_15px_-3px_hsl(var(--primary)/0.4)]">
            <Sparkles className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-serif text-xl font-bold text-foreground leading-none">BookGuide</h1>
            <p className="text-xs text-primary mt-1 font-medium tracking-widest uppercase">AI Assistant</p>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 z-10 scroll-smooth">
          <div className="max-w-4xl mx-auto space-y-6 pb-4">
            <AnimatePresence initial={false}>
              {messages.map((msg, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className={cn(
                    "flex gap-4",
                    msg.role === "user" ? "flex-row-reverse" : "flex-row"
                  )}
                >
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center shrink-0 border",
                    msg.role === "user" 
                      ? "bg-secondary border-white/10" 
                      : "bg-primary/20 border-primary/30 text-primary"
                  )}>
                    {msg.role === "user" ? <UserIcon className="w-4 h-4 text-muted-foreground" /> : <Bot className="w-4 h-4" />}
                  </div>
                  
                  <div className={cn(
                    "max-w-[85%] md:max-w-[75%] rounded-2xl p-4 md:p-5",
                    msg.role === "user" 
                      ? "bg-secondary text-foreground border border-white/5 rounded-tr-sm" 
                      : "bg-card border border-primary/20 shadow-lg shadow-primary/5 rounded-tl-sm text-foreground/90"
                  )}>
                    <div className="prose prose-invert prose-p:leading-relaxed prose-sm md:prose-base max-w-none">
                      {msg.content.split('\n').map((para, i) => (
                        <p key={i} className="mb-2 last:mb-0">{para}</p>
                      ))}
                    </div>

                    {/* Book Suggestions UI inside Chat */}
                    {msg.suggestions && msg.suggestions.length > 0 && (
                      <div className="mt-6 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {msg.suggestions.map((book: any) => (
                          <Link key={book.id} href={`/books/${book.id}`}>
                            <div className="flex gap-3 bg-black/20 p-3 rounded-xl hover:bg-black/40 transition-colors border border-white/5 group cursor-pointer h-full">
                              <div className="w-12 h-16 shrink-0 bg-background rounded overflow-hidden">
                                {book.coverImage ? (
                                  <img src={book.coverImage} className="w-full h-full object-cover" />
                                ) : (
                                  <BookOpen className="w-6 h-6 m-auto mt-5 text-muted-foreground/50" />
                                )}
                              </div>
                              <div className="flex flex-col justify-center">
                                <h4 className="font-serif font-bold text-sm text-foreground group-hover:text-primary transition-colors line-clamp-1">{book.title}</h4>
                                <p className="text-xs text-muted-foreground">{book.author}</p>
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
              
              {isPending && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 border bg-primary/20 border-primary/30 text-primary">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="bg-card border border-white/5 rounded-2xl rounded-tl-sm p-5 flex items-center gap-2">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-primary/50 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                      <span className="w-2 h-2 bg-primary/50 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                      <span className="w-2 h-2 bg-primary/50 rounded-full animate-bounce"></span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="flex-none p-4 md:p-6 bg-background/80 backdrop-blur-xl border-t border-white/5 z-20">
          <div className="max-w-4xl mx-auto relative">
            <form onSubmit={handleSubmit} className="relative flex items-center">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask for recommendations, explore tropes, or discuss a book..."
                className="h-14 pl-6 pr-16 rounded-full bg-card border-white/10 focus-visible:ring-primary/40 focus-visible:border-primary shadow-xl text-base"
                disabled={isPending}
              />
              <Button 
                type="submit" 
                size="icon" 
                disabled={!input.trim() || isPending}
                className="absolute right-2 h-10 w-10 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-md transition-transform active:scale-95 disabled:opacity-50"
              >
                <Send className="w-4 h-4 ml-0.5" />
              </Button>
            </form>
            <div className="text-center mt-3 text-xs text-muted-foreground font-medium">
              BookGuide uses AI and can make mistakes. Consider checking important information.
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
