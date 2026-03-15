import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useRegisterUser, RegisterUserBodyRole } from "@workspace/api-client-react";
import { useAuthStore } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { BookOpen, Loader2, User, Store } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export default function Register() {
  const [, setLocation] = useLocation();
  const { setAuth } = useAuthStore();
  const { toast } = useToast();
  
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<RegisterUserBodyRole>("reader");

  const { mutate: register, isPending } = useRegisterUser({
    mutation: {
      onSuccess: (data) => {
        setAuth(data.token, data.user);
        toast({
          title: "Account created",
          description: `Welcome to BookDiscovery, ${data.user.name}!`,
        });
        setLocation("/");
      },
      onError: (error) => {
        toast({
          title: "Registration failed",
          description: error.message || "Please check your inputs and try again.",
          variant: "destructive"
        });
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    register({ data: { name, email, password, role } });
  };

  const authBg = `${import.meta.env.BASE_URL}images/auth-bg.png`;

  return (
    <div className="min-h-screen w-full flex bg-background">
      
      {/* Left side image (mirrored from login) */}
      <div className="hidden lg:block w-1/2 relative border-r border-white/5">
        <div className="absolute inset-0 bg-gradient-to-l from-background via-transparent to-transparent z-10" />
        <img 
          src={authBg} 
          alt="Antique book cover" 
          className="w-full h-full object-cover transform -scale-x-100"
        />
      </div>

      {/* Right side form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 relative z-10">
        
        <Link href="/" className="absolute top-8 right-8 flex items-center gap-2 opacity-70 hover:opacity-100 transition-opacity">
           <BookOpen className="w-6 h-6 text-primary" />
           <span className="font-serif text-xl font-bold tracking-tight">Book<span className="text-primary">Discovery</span></span>
        </Link>

        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-md"
        >
          <div className="mb-8 text-center sm:text-left">
            <h1 className="text-4xl font-serif font-bold text-foreground mb-2">Join the Club</h1>
            <p className="text-muted-foreground">Discover, review, and find your next favorite book.</p>
          </div>

          <Card className="border-white/10 bg-card/60 backdrop-blur-xl shadow-2xl">
            <CardContent className="p-6 sm:p-8">
              <form onSubmit={handleSubmit} className="space-y-6">
                
                <div className="grid grid-cols-2 gap-3 mb-6">
                  <button
                    type="button"
                    onClick={() => setRole("reader")}
                    className={cn(
                      "flex flex-col items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all duration-200",
                      role === "reader" 
                        ? "border-primary bg-primary/10 text-primary" 
                        : "border-white/10 bg-background/50 text-muted-foreground hover:border-white/20 hover:text-foreground"
                    )}
                  >
                    <User className="w-6 h-6" />
                    <span className="text-sm font-semibold">Reader</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("bookstore")}
                    className={cn(
                      "flex flex-col items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all duration-200",
                      role === "bookstore" 
                        ? "border-primary bg-primary/10 text-primary" 
                        : "border-white/10 bg-background/50 text-muted-foreground hover:border-white/20 hover:text-foreground"
                    )}
                  >
                    <Store className="w-6 h-6" />
                    <span className="text-sm font-semibold">Bookstore</span>
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground/90">
                      {role === "reader" ? "Full Name" : "Store Name"}
                    </label>
                    <Input 
                      required 
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder={role === "reader" ? "Jane Austen" : "Corner Books"}
                      className="bg-background/50 border-white/10 focus-visible:ring-primary/40 h-12"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground/90">Email Address</label>
                    <Input 
                      type="email" 
                      required 
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="hello@example.com"
                      className="bg-background/50 border-white/10 focus-visible:ring-primary/40 h-12"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground/90">Password (min 6 characters)</label>
                    <Input 
                      type="password" 
                      required 
                      minLength={6}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="bg-background/50 border-white/10 focus-visible:ring-primary/40 h-12"
                    />
                  </div>
                </div>

                <Button 
                  type="submit" 
                  disabled={isPending} 
                  className="w-full h-12 text-base font-semibold shadow-lg shadow-primary/20"
                >
                  {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Create Account"}
                </Button>
              </form>

              <div className="mt-8 text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link href="/login" className="text-primary hover:underline font-medium">
                  Sign In
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

    </div>
  );
}
