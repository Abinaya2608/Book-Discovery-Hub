import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useLoginUser } from "@workspace/api-client-react";
import { useAuthStore } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { BookOpen, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function Login() {
  const [, setLocation] = useLocation();
  const { setAuth } = useAuthStore();
  const { toast } = useToast();
  
  const [email, setEmail] = useState("reader@example.com");
  const [password, setPassword] = useState("password123");

  const { mutate: login, isPending } = useLoginUser({
    mutation: {
      onSuccess: (data) => {
        setAuth(data.token, data.user);
        toast({
          title: "Welcome back",
          description: `Signed in successfully as ${data.user.name}`,
        });
        setLocation("/");
      },
      onError: (error) => {
        toast({
          title: "Login failed",
          description: error.message || "Invalid credentials",
          variant: "destructive"
        });
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login({ data: { email, password } });
  };

  const authBg = `${import.meta.env.BASE_URL}images/auth-bg.png`;

  return (
    <div className="min-h-screen w-full flex bg-background">
      {/* Left side form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 relative z-10">
        
        <Link href="/" className="absolute top-8 left-8 flex items-center gap-2 opacity-70 hover:opacity-100 transition-opacity">
           <BookOpen className="w-6 h-6 text-primary" />
           <span className="font-serif text-xl font-bold tracking-tight">Book<span className="text-primary">Discovery</span></span>
        </Link>

        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-md"
        >
          <div className="mb-8 text-center sm:text-left">
            <h1 className="text-4xl font-serif font-bold text-foreground mb-2">Welcome back</h1>
            <p className="text-muted-foreground">Enter your details to continue your literary journey.</p>
          </div>

          <Card className="border-white/10 bg-card/60 backdrop-blur-xl shadow-2xl">
            <CardContent className="p-6 sm:p-8">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground/90">Email</label>
                    <Input 
                      type="email" 
                      required 
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="reader@example.com"
                      className="bg-background/50 border-white/10 focus-visible:ring-primary/40 h-12"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-sm font-medium text-foreground/90">Password</label>
                      <a href="#" className="text-xs text-primary hover:underline">Forgot password?</a>
                    </div>
                    <Input 
                      type="password" 
                      required 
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
                  {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Sign In"}
                </Button>
              </form>

              <div className="mt-8 text-center text-sm text-muted-foreground">
                Don't have an account?{" "}
                <Link href="/register" className="text-primary hover:underline font-medium">
                  Create an account
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Right side image */}
      <div className="hidden lg:block w-1/2 relative border-l border-white/5">
        <div className="absolute inset-0 bg-gradient-to-r from-background via-transparent to-transparent z-10" />
        <img 
          src={authBg} 
          alt="Antique book cover" 
          className="w-full h-full object-cover"
        />
      </div>
    </div>
  );
}
