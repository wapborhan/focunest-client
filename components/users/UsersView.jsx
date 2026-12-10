"use client";
import { useMemo, useState } from "react";
import { CheckCircle2, Clock, Search, Shield, UserCheck, UserX, Users } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/client-api";
import { useLanguage } from "@/components/layout/LanguageProvider";

export default function UsersView({ initialUsers = [], currentUid }) {
  const { lang } = useLanguage();
  const [users, setUsers] = useState(initialUsers);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [busyUid, setBusyUid] = useState("");

  const stats = useMemo(() => {
    const total = users.length;
    const pending = users.filter((u) => !u.approved).length;
    const approved = total - pending;
    return { total, pending, approved };
  }, [users]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (filter === "pending" && u.approved) return false;
      if (filter === "approved" && !u.approved) return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, filter, query]);

  const toggleApproval = async (u, nextApproved) => {
    setBusyUid(u.uid);
    try {
      const updated = await api("/api/users", {
        method: "PATCH",
        body: {
          uid: u.uid,
          approved: nextApproved,
          ...(nextApproved ? { role: u.role === "admin" ? "admin" : "user" } : {}),
        },
      });
      setUsers((prev) => prev.map((x) => (x.uid === updated.uid ? updated : x)));
      toast.success(
        nextApproved
          ? lang === "bn"
            ? "ব্যবহারকারী অনুমোদিত হয়েছে"
            : "User approved"
          : lang === "bn"
            ? "অনুমোদন বাতিল করা হয়েছে"
            : "Approval revoked"
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyUid("");
    }
  };

  const fmtDate = (iso) => {
    if (!iso) return "—";
    return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted">
              {lang === "bn" ? "মোট ব্যবহারকারী" : "Total Users"}
            </span>
            <Users size={16} className="text-primary" aria-hidden />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-ink">{stats.total}</p>
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted">
              {lang === "bn" ? "অনুমোদন বাকি" : "Pending"}
            </span>
            <Clock size={16} className="text-amber-500" aria-hidden />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {stats.pending}
          </p>
        </div>
        <div className="card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted">
              {lang === "bn" ? "অনুমোদিত" : "Approved"}
            </span>
            <CheckCircle2 size={16} className="text-emerald-600" aria-hidden />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-primary">{stats.approved}</p>
        </div>
      </div>

      {/* Filters + Search */}
      <section className="card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { key: "all", en: "All", bn: "সব" },
              { key: "pending", en: "Pending", bn: "অপেক্ষমাণ" },
              { key: "approved", en: "Approved", bn: "অনুমোদিত" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  filter === tab.key
                    ? "border-primary bg-primary text-white"
                    : "border-line bg-surface-2 text-ink hover:border-primary/40"
                }`}
              >
                {lang === "bn" ? tab.bn : tab.en}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              size={15}
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === "bn" ? "নাম বা ইমেইল খুঁজুন..." : "Search name or email..."}
              className="field pl-9 py-1.5 text-xs"
            />
          </div>
        </div>

        {/* Users List */}
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">
            {lang === "bn" ? "কোনো ব্যবহারকারী পাওয়া যায়নি।" : "No users found."}
          </p>
        ) : (
          <div className="divide-y divide-line">
            {filtered.map((u) => {
              const isSelf = u.uid === currentUid;
              const isAdmin = u.role === "admin";
              const initials = (u.name || u.email || "U").slice(0, 2).toUpperCase();
              return (
                <div
                  key={u.uid}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {u.picture ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={u.picture}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-line"
                      />
                    ) : (
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-xs font-bold text-primary">
                        {initials}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-ink">
                          {u.name || u.email}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            isAdmin
                              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                              : "bg-surface-3 text-muted"
                          }`}
                        >
                          {isAdmin && <Shield size={10} aria-hidden />}
                          {u.role}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            u.approved
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          }`}
                        >
                          {u.approved
                            ? lang === "bn"
                              ? "অনুমোদিত"
                              : "Approved"
                            : lang === "bn"
                              ? "অপেক্ষমাণ"
                              : "Pending"}
                        </span>
                      </div>
                      <p className="truncate text-xs text-muted">{u.email}</p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {lang === "bn" ? "সর্বশেষ লগইন:" : "Last login:"} {fmtDate(u.lastLoginAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {!isAdmin && !isSelf && (
                      u.approved ? (
                        <button
                          type="button"
                          disabled={busyUid === u.uid}
                          onClick={() => toggleApproval(u, false)}
                          className="btn btn-ghost py-1.5 text-xs hover:!border-danger/40 hover:!bg-danger-soft hover:!text-danger"
                        >
                          <UserX size={14} aria-hidden />
                          {lang === "bn" ? "বাতিল করুন" : "Revoke"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyUid === u.uid}
                          onClick={() => toggleApproval(u, true)}
                          className="btn btn-primary py-1.5 text-xs"
                        >
                          <UserCheck size={14} aria-hidden />
                          {lang === "bn" ? "অনুমোদন করুন" : "Approve"}
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
