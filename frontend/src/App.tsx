
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Send, Clock, Mail, LogOut,
  Search, Plus, RefreshCw, X, ChevronLeft, ChevronRight
} from "lucide-react";
import ComposeCampaign from "./ComposeCampaign";

type User = {
  name: string;
  email: string;
  avatar?: string;
};

type Email = {
  id: string;
  recipientEmail: string;
  subject: string;
  body?: string;
  status: string;
  scheduledAt: string;
  sentAt?: string | null;
};

type Pagination = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [emails, setEmails] = useState<Email[]>([]);
  const [activeTab, setActiveTab] = useState<"SCHEDULED" | "SENT">("SCHEDULED");
  const [loading, setLoading] = useState(true);
  const [emailLoading, setEmailLoading] = useState(false);
  const [error, setError] = useState("");
  const [showCompose, setShowCompose] = useState(false);

  const [counts, setCounts] = useState({
    scheduled: 0,
    sent: 0,
  });

  const [searchInput, setSearchInput] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  });

  const fetchUser = async () => {
    try {
      const res = await fetch("/api/auth/me", {
        credentials: "include",
      });
      const data = await res.json();

      if (data.success) setUser(data.user);
      else setUser(null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmails = async (
    status: "SCHEDULED" | "SENT",
    currentPage = 1,
    query = ""
  ) => {
    setEmailLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        status,
        page: String(currentPage),
        limit: "10",
      });

      const endpoint = query
        ? `/api/search/emails?${params.toString()}&q=${encodeURIComponent(query)}`
        : `/api/emails?${params.toString()}`;

      const res = await fetch(endpoint, {
        credentials: "include",
      });

      const data = await res.json();
      console.log("SEARCH RESPONSE:", data);
console.log("SEARCH QUERY:", query, "STATUS:", status);

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch emails");
      }

      setEmails(data.data || []);
      setPagination(
        data.pagination || {
          total: 0,
          page: currentPage,
          limit: 10,
          totalPages: 0,
        }
      );
    } catch (err) {
      setEmails([]);
      setPagination({
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setEmailLoading(false);
    }
  };

  const fetchCounts = async () => {
    try {
      const [scheduledRes, sentRes] = await Promise.all([
        fetch("/api/emails?status=SCHEDULED&limit=1", {
          credentials: "include",
        }),
        fetch("/api/emails?status=SENT&limit=1", {
          credentials: "include",
        }),
      ]);

      if (!scheduledRes.ok || !sentRes.ok) {
        throw new Error("Unable to fetch email counts");
      }

      const scheduledData = await scheduledRes.json();
      const sentData = await sentRes.json();

      setCounts({
        scheduled: scheduledData.pagination?.total ?? 0,
        sent: sentData.pagination?.total ?? 0,
      });
    } catch (error) {
      console.error("Failed to fetch email counts:", error);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  useEffect(() => {
    if (user) {
      fetchEmails(activeTab, page, submittedSearch);
    }
  }, [user, activeTab, page, submittedSearch]);

  useEffect(() => {
    if (user) {
      fetchCounts();
    }
  }, [user]);

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPage(1);
    setSubmittedSearch(searchInput.trim());
  };

  const clearSearch = () => {
    setSearchInput("");
    setSubmittedSearch("");
    setPage(1);
  };

  const changeTab = (tab: "SCHEDULED" | "SENT") => {
    setActiveTab(tab);
    setPage(1);
  };

  const logout = async () => {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });

    setUser(null);
    window.location.href = "/";
  };

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center text-slate-500">
        Loading ReachInbox...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-50">
        <div className="bg-white p-10 rounded-2xl shadow-sm text-center">
          <h1 className="text-3xl font-bold text-slate-900">ReachInbox</h1>
          <p className="text-slate-500 mt-2 mb-6">
            Your email scheduling workspace
          </p>
          <button
            onClick={() => (window.location.href = "/api/auth/google")}
            className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700"
          >
            Continue with Google
          </button>
        </div>
      </div>
    );
  }

  if (showCompose) {
    return (
      <ComposeCampaign
        onBack={() => setShowCompose(false)}
        onCreated={() => {
          setShowCompose(false);
          setSearchInput("");
          setSubmittedSearch("");
          setPage(1);
          fetchEmails(activeTab, 1, "");
          fetchCounts();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex">
      <aside className="w-64 bg-white border-r border-slate-200 p-6 hidden md:flex flex-col">
        <h1 className="text-2xl font-bold text-indigo-600 mb-10">
          ReachInbox
        </h1>

        <p className="text-xs font-semibold text-slate-400 uppercase mb-3">
          Workspace
        </p>

        <button className="flex items-center gap-3 px-4 py-3 rounded-xl bg-indigo-50 text-indigo-700 font-medium text-left">
          <LayoutDashboard size={19} /> Dashboard
        </button>

        <button
          onClick={() => changeTab("SCHEDULED")}
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 hover:bg-slate-100 mt-2 text-left"
        >
          <Clock size={19} /> Scheduled Emails
        </button>

        <button
          onClick={() => changeTab("SENT")}
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 hover:bg-slate-100 mt-2 text-left"
        >
          <Send size={19} /> Sent Emails
        </button>

        <div className="mt-auto border-t pt-5">
          <div className="flex items-center gap-3 mb-4">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt="Profile"
                className="w-10 h-10 rounded-full"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-indigo-100 grid place-items-center text-indigo-700 font-semibold">
                {user.name?.charAt(0)}
              </div>
            )}

            <div className="min-w-0">
              <p className="font-medium text-sm truncate">{user.name}</p>
              <p className="text-xs text-slate-500 truncate">{user.email}</p>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-2 text-sm text-slate-500 hover:text-red-600"
          >
            <LogOut size={17} /> Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <header className="bg-white border-b border-slate-200 px-5 md:px-8 py-5 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-semibold">Dashboard</h2>
            <p className="text-sm text-slate-500">
              Manage your email campaigns
            </p>
          </div>

          <button
            onClick={() => {
              fetchEmails(activeTab, page, submittedSearch);
              fetchCounts();
            }}
            className="p-2 rounded-lg border hover:bg-slate-50"
            title="Refresh emails"
          >
            <RefreshCw size={18} />
          </button>
        </header>

        <div className="p-5 md:p-8 max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
            <div>
              <h2 className="text-2xl font-bold">
                Welcome, {user.name.split(" ")[0]}
              </h2>
              <p className="text-slate-500 mt-1">
                Here's what's happening with your emails.
              </p>
            </div>

            <button
              onClick={() => setShowCompose(true)}
              className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl font-medium"
            >
              <Plus size={19} /> Compose Campaign
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex justify-between items-center">
                <p className="text-sm text-slate-500">Scheduled Emails</p>
                <Clock className="text-indigo-600" size={20} />
              </div>
              <p className="text-3xl font-bold mt-4">{counts.scheduled}</p>
              <p className="text-xs text-slate-400 mt-2">
                Total scheduled emails
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex justify-between items-center">
                <p className="text-sm text-slate-500">Sent Emails</p>
                <Send className="text-emerald-600" size={20} />
              </div>
              <p className="text-3xl font-bold mt-4">{counts.sent}</p>
              <p className="text-xs text-slate-400 mt-2">
                Total sent emails
              </p>
            </div>
          </div>

          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-5 md:p-6 border-b border-slate-200 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-lg">Email Activity</h3>
                  <p className="text-sm text-slate-500">
                    Track your scheduled and sent emails
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => changeTab("SCHEDULED")}
                    className={`px-4 py-2 rounded-lg text-sm font-medium ${
                      activeTab === "SCHEDULED"
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Scheduled
                  </button>

                  <button
                    onClick={() => changeTab("SENT")}
                    className={`px-4 py-2 rounded-lg text-sm font-medium ${
                      activeTab === "SENT"
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Sent
                  </button>
                </div>
              </div>

              <form
                onSubmit={handleSearch}
                className="flex flex-col sm:flex-row gap-2"
              >
                <div className="relative flex-1">
                  <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search recipient, subject or email body..."
                    className="w-full border border-slate-200 rounded-lg pl-10 pr-10 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400"
                  />

                  {searchInput && (
                    <button
                      type="button"
                      onClick={clearSearch}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      title="Clear search"
                    >
                      <X size={17} />
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
                >
                  Search
                </button>

                {submittedSearch && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    className="px-4 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50"
                  >
                    Clear
                  </button>
                )}
              </form>
            </div>

            <div className="p-5 md:p-6">
              {emailLoading ? (
                <div className="py-12 text-center text-slate-500">
                  Loading emails...
                </div>
              ) : error ? (
                <div className="py-12 text-center text-red-600">{error}</div>
              ) : emails.length === 0 ? (
                <div className="py-14 text-center">
                  <Mail className="mx-auto text-slate-300 mb-3" size={36} />
                  <p className="font-medium text-slate-700">
                    {submittedSearch
                      ? "No matching emails found"
                      : `No ${activeTab.toLowerCase()} emails yet`}
                  </p>
                  <p className="text-sm text-slate-500 mt-1">
                    {submittedSearch
                      ? "Try a different search term."
                      : "Your email activity will appear here."}
                  </p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="text-xs uppercase text-slate-400 border-b">
                          <th className="py-3 pr-4">Recipient</th>
                          <th className="py-3 pr-4">Subject</th>
                          <th className="py-3 pr-4">Status</th>
                          <th className="py-3">Date</th>
                        </tr>
                      </thead>

                      <tbody>
                        {emails.map((email) => (
                          <tr
                            key={email.id}
                            className="border-b last:border-0 hover:bg-slate-50"
                          >
                            <td className="py-4 pr-4 text-sm">
                              {email.recipientEmail}
                            </td>
                            <td className="py-4 pr-4 text-sm font-medium">
                              {email.subject}
                            </td>
                            <td className="py-4 pr-4">
                              <span
                                className={`text-xs px-2.5 py-1 rounded-full ${
                                  email.status === "SENT"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {email.status}
                              </span>
                            </td>
                            <td className="py-4 text-sm text-slate-500 whitespace-nowrap">
                              {new Date(
                                email.sentAt || email.scheduledAt
                              ).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-col sm:flex-row justify-between items-center gap-3 mt-5 pt-4 border-t border-slate-100">
                    <p className="text-sm text-slate-500">
                      Showing {emails.length} of {pagination.total} emails
                    </p>

                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setPage((current) => current - 1)}
                        disabled={page <= 1 || emailLoading}
                        className="flex items-center gap-1 px-3 py-2 rounded-lg border text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
                      >
                        <ChevronLeft size={16} /> Previous
                      </button>

                      <span className="text-sm text-slate-600 whitespace-nowrap">
                        Page {page} of {Math.max(1, pagination.totalPages)}
                      </span>

                      <button
                        onClick={() => setPage((current) => current + 1)}
                        disabled={
                          page >= pagination.totalPages || emailLoading
                        }
                        className="flex items-center gap-1 px-3 py-2 rounded-lg border text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
                      >
                        Next <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default App;
