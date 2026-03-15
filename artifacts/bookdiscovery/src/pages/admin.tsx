import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAdminGetUsers, useAdminGetReviews, useAdminGetBookstores, useAdminUpdateUser, useAdminDeleteReview } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, ShieldAlert, Trash2, Edit, CheckCircle2, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Admin() {
  const [tab, setTab] = useState<"users" | "reviews" | "bookstores">("users");
  
  return (
    <AppLayout>
      <div className="container mx-auto px-4 py-12 max-w-6xl">
        <div className="mb-8 border-b border-white/10 pb-8">
          <h1 className="text-4xl font-serif font-bold text-foreground flex items-center gap-3">
            <ShieldAlert className="w-8 h-8 text-red-500" /> Admin Command Center
          </h1>
          <p className="text-muted-foreground mt-2 text-lg">System moderation and platform health</p>
        </div>

        <div className="flex gap-4 mb-8 overflow-x-auto pb-2">
          {["users", "reviews", "bookstores"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t as any)}
              className={`px-6 py-3 rounded-xl font-medium capitalize transition-all duration-200 whitespace-nowrap ${
                tab === t 
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" 
                  : "bg-secondary text-muted-foreground hover:bg-secondary/80 hover:text-foreground"
              }`}
            >
              Manage {t}
            </button>
          ))}
        </div>

        <div className="grid gap-6">
          {tab === "users" && <UsersTab />}
          {tab === "reviews" && <ReviewsTab />}
          {tab === "bookstores" && <BookstoresTab />}
        </div>
      </div>
    </AppLayout>
  );
}

function UsersTab() {
  const [search, setSearch] = useState("");
  const { data, isLoading, refetch } = useAdminGetUsers({ search });
  const { mutate: updateUser } = useAdminUpdateUser();
  const { toast } = useToast();

  const handleBanToggle = (id: number, currentBanState: boolean) => {
    updateUser(
      { id, data: { isBanned: !currentBanState } },
      {
        onSuccess: () => {
          toast({ title: `User ${!currentBanState ? 'banned' : 'unbanned'} successfully` });
          refetch();
        }
      }
    );
  };

  return (
    <Card>
      <CardHeader className="flex flex-row justify-between items-center border-b border-white/5 pb-4">
        <CardTitle className="font-serif">User Directory</CardTitle>
        <div className="relative w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input 
            placeholder="Search users..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm rounded-full bg-background"
          />
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50 border-b border-white/5">
              <tr>
                <th className="px-6 py-4 font-medium">User</th>
                <th className="px-6 py-4 font-medium">Role</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Joined</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">Loading directory...</td></tr>
              ) : data?.users?.map((user) => (
                <tr key={user.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-medium text-foreground">{user.name}</div>
                    <div className="text-xs text-muted-foreground">{user.email}</div>
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant="outline" className="capitalize">{user.role}</Badge>
                  </td>
                  <td className="px-6 py-4">
                    {user.isBanned ? (
                      <Badge variant="destructive" className="bg-red-500/20 text-red-500 border-red-500/30">Banned</Badge>
                    ) : (
                      <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">Active</Badge>
                    )}
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => handleBanToggle(user.id, user.isBanned)}
                      className={user.isBanned ? "text-green-500 hover:bg-green-500/10" : "text-red-500 hover:bg-red-500/10"}
                    >
                      {user.isBanned ? <CheckCircle2 className="w-4 h-4 mr-2" /> : <XCircle className="w-4 h-4 mr-2" />}
                      {user.isBanned ? "Unban" : "Ban"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function ReviewsTab() {
  const { data, isLoading, refetch } = useAdminGetReviews({});
  const { mutate: deleteReview } = useAdminDeleteReview();
  const { toast } = useToast();

  const handleDelete = (id: number) => {
    if(confirm("Are you sure you want to permanently delete this review?")) {
      deleteReview({ id }, {
        onSuccess: () => {
          toast({ title: "Review deleted" });
          refetch();
        }
      });
    }
  };

  return (
    <Card>
      <CardHeader className="border-b border-white/5 pb-4">
        <CardTitle className="font-serif">Review Moderation Queue</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
         <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50 border-b border-white/5">
              <tr>
                <th className="px-6 py-4 font-medium">Author</th>
                <th className="px-6 py-4 font-medium">Rating</th>
                <th className="px-6 py-4 font-medium w-1/2">Content Preview</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">Loading reviews...</td></tr>
              ) : data?.reviews?.map((review) => (
                <tr key={review.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-4 font-medium text-foreground">{review.userName}</td>
                  <td className="px-6 py-4 text-primary font-bold">{review.rating.toFixed(1)}</td>
                  <td className="px-6 py-4 text-muted-foreground">
                    <p className="line-clamp-2">{review.content}</p>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(review.id)} className="text-red-500 hover:bg-red-500/10">
                      <Trash2 className="w-4 h-4 mr-2" /> Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function BookstoresTab() {
  const { data, isLoading } = useAdminGetBookstores();

  return (
    <Card>
      <CardHeader className="border-b border-white/5 pb-4">
        <CardTitle className="font-serif">Registered Bookstores</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50 border-b border-white/5">
              <tr>
                <th className="px-6 py-4 font-medium">Store Name</th>
                <th className="px-6 py-4 font-medium">Location</th>
                <th className="px-6 py-4 font-medium">Verification</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">Loading stores...</td></tr>
              ) : data?.bookstores?.map((store) => (
                <tr key={store.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-4 font-medium text-foreground">{store.name}</td>
                  <td className="px-6 py-4 text-muted-foreground">{store.city}, {store.country}</td>
                  <td className="px-6 py-4">
                    {store.isVerified ? (
                      <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20">Verified Partner</Badge>
                    ) : (
                      <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20">Pending</Badge>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Button variant="ghost" size="sm">
                      <Edit className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
              {data?.bookstores?.length === 0 && (
                <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">No bookstores registered yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
