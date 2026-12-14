import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle, ArrowDownUp, ArrowRight, BookMarked, BookOpen, BookOpenCheck,
  CalendarDays, Check, ChevronDown, ChevronRight, CircleCheck, Clock3,
  Compass, ExternalLink, GraduationCap, LayoutDashboard, Library, LockKeyhole,
  LogOut, Mail, Menu, Pencil, Plus, Search, SlidersHorizontal, Sparkles,
  Trash2, TrendingUp, UsersRound, X, XCircle,
} from "lucide-react";
import { api } from "./api.js";

const categories = ["Literature", "Science", "Technology", "Mathematics", "History", "Education"];
const initialForm = {
  title: "", author: "", isbn: "", category: "Literature", description: "",
  coverUrl: "", totalCopies: 1, availableCopies: 1, digitalUrl: "",
};

function storedSession() {
  try {
    const user = JSON.parse(localStorage.getItem("smart-library-user") || "null");
    const token = localStorage.getItem("smart-library-token");
    return user && token ? { user, token } : null;
  } catch {
    return null;
  }
}

function formatDate(value) {
  return value
    ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value))
    : "—";
}

function Alert({ message, type = "success", onClose }) {
  if (!message) return null;
  const isError = type === "error";
  const Icon = isError ? AlertCircle : CircleCheck;
  return (
    <div role={isError ? "alert" : "status"} className={`fixed right-4 top-20 z-50 flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 shadow-card ${isError ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
      <Icon size={19} className="mt-0.5 shrink-0" />
      <p className="text-sm font-medium">{message}</p>
      <button onClick={onClose} aria-label="Dismiss message" className="ml-1 rounded p-0.5 opacity-70 hover:opacity-100"><X size={16} /></button>
    </div>
  );
}

function Cover({ book, className = "" }) {
  return (
    <div className={`book-cover relative flex items-center justify-center overflow-hidden ${className}`}>
      {book.coverUrl ? (
        <img
          src={book.coverUrl}
          alt={`Cover of ${book.title}`}
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
          onError={(event) => { event.currentTarget.style.display = "none"; }}
        />
      ) : (
        <BookOpen size={42} strokeWidth={1.3} className="text-blue-800/50" />
      )}
      {!book.coverUrl && <span className="sr-only">{book.title}</span>}
    </div>
  );
}

function Header({ user, page, setPage, onLogout, openAuth }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const go = (nextPage) => {
    setPage(nextPage);
    setMenuOpen(false);
  };
  const navItems = [
    { label: "Home", page: "home" },
    { label: "Explore books", page: "books" },
    { label: "About", page: "about" },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 lg:px-8">
        <button onClick={() => go("home")} className="flex items-center gap-2.5 text-left" aria-label="Smart Library home">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-navy text-white"><BookOpenCheck size={21} /></span>
          <span className="leading-tight"><span className="block text-[15px] font-bold tracking-tight text-ink">Smart Library</span><span className="text-[10px] font-semibold uppercase tracking-[.15em] text-slate-400">Campus edition</span></span>
        </button>
        <nav className="hidden items-center gap-8 md:flex">
          {navItems.map((item) => (
            <button key={item.page} onClick={() => go(item.page)} className={`text-sm font-medium transition hover:text-blue ${page === item.page ? "text-blue" : "text-slate-600"}`}>{item.label}</button>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <button onClick={() => go("dashboard")} className="flex items-center gap-2 rounded-full bg-mist py-1.5 pl-1.5 pr-3 text-sm font-semibold text-ink transition hover:bg-blue-50">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-blue-100 text-xs font-bold text-blue-800">{user.name?.slice(0, 1).toUpperCase()}</span>
                <span>{user.role === "admin" ? "Admin panel" : "My library"}</span>
              </button>
              <button onClick={onLogout} aria-label="Sign out" className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-ink"><LogOut size={18} /></button>
            </>
          ) : (
            <>
              <button onClick={() => openAuth("login")} className="px-3 py-2 text-sm font-semibold text-slate-600 transition hover:text-blue">Log in</button>
              <button onClick={() => openAuth("register")} className="rounded-lg bg-blue px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800">Create account</button>
            </>
          )}
        </div>
        <button onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"} className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden">{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
      </div>
      {menuOpen && <div className="border-t border-slate-100 bg-white px-5 py-3 md:hidden">
        {[...navItems, ...(user ? [{ label: "My dashboard", page: "dashboard" }] : [])].map((item) => (
          <button key={item.page} onClick={() => go(item.page)} className="block w-full rounded-lg px-3 py-3 text-left text-sm font-medium text-slate-700 hover:bg-mist">{item.label}</button>
        ))}
        {user ? <button onClick={onLogout} className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-3 text-left text-sm font-medium text-red-700 hover:bg-red-50"><LogOut size={16} /> Sign out</button> : <div className="flex gap-2 px-2 py-2"><button onClick={() => { openAuth("login"); setMenuOpen(false); }} className="flex-1 rounded-lg border px-3 py-2 text-sm font-semibold">Log in</button><button onClick={() => { openAuth("register"); setMenuOpen(false); }} className="flex-1 rounded-lg bg-blue px-3 py-2 text-sm font-semibold text-white">Register</button></div>}
      </div>}
    </header>
  );
}

function SearchBox({ value, onChange, onSubmit, large = false }) {
  return (
    <form onSubmit={onSubmit} className={`flex w-full items-center rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm transition focus-within:border-blue-300 focus-within:ring-4 focus-within:ring-blue-100 ${large ? "max-w-2xl" : ""}`}>
      <Search size={19} className="ml-3 shrink-0 text-slate-400" />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder="Search title, author or ISBN..." aria-label="Search books" className="min-w-0 flex-1 border-0 bg-transparent px-3 py-3 text-sm text-ink outline-none placeholder:text-slate-400" />
      <button type="submit" className="rounded-lg bg-blue px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800">{large ? "Search books" : "Search"}</button>
    </form>
  );
}

function BookCard({ book, user, loan, onBorrow, onEdit, onDelete }) {
  const pending = loan?.status === "pending";
  const borrowed = loan?.status === "approved";
  return (
    <article className="book-card group overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-card">
      <div className="relative h-52 overflow-hidden">
        <Cover book={book} className="h-full w-full" />
        <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold ${book.availableCopies > 0 ? "bg-white/95 text-emerald-700" : "bg-slate-900/80 text-white"}`}>
          {book.availableCopies > 0 ? `${book.availableCopies} available` : "Currently borrowed"}
        </span>
        {user?.role === "admin" && <div className="absolute right-2 top-2 flex gap-1">
          <button onClick={() => onEdit(book)} aria-label={`Edit ${book.title}`} className="rounded-lg bg-white/95 p-2 text-slate-700 shadow hover:text-blue"><Pencil size={15} /></button>
          <button onClick={() => onDelete(book)} aria-label={`Delete ${book.title}`} className="rounded-lg bg-white/95 p-2 text-red-600 shadow hover:bg-red-50"><Trash2 size={15} /></button>
        </div>}
      </div>
      <div className="p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[.12em] text-blue">{book.category}</span>
          {book.popularity > 75 && <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-600"><Sparkles size={12} /> Popular</span>}
        </div>
        <h3 className="line-clamp-1 text-base font-bold text-ink">{book.title}</h3>
        <p className="mt-1 text-sm text-slate-500">by {book.author}</p>
        {book.description && <p className="mt-3 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">{book.description}</p>}
        <div className="mt-4 flex gap-2">
          {book.digitalUrl && <a href={book.digitalUrl} target="_blank" rel="noreferrer" className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-2 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue"><ExternalLink size={14} /> Read online</a>}
          {user?.role !== "admin" && <button onClick={() => onBorrow(book)} disabled={pending || borrowed || book.availableCopies < 1} className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-xs font-semibold transition ${pending || borrowed || book.availableCopies < 1 ? "cursor-not-allowed bg-slate-100 text-slate-400" : "bg-blue text-white hover:bg-blue-800"}`}>
            {pending ? "Requested" : borrowed ? "On loan" : book.availableCopies < 1 ? "Unavailable" : "Request book"}
          </button>}
        </div>
      </div>
    </article>
  );
}

function HomePage({ books, user, loans, onBorrow, openAuth, setPage, search, setSearch, onSearch }) {
  const featured = [...books].sort((a, b) => b.popularity - a.popularity).slice(0, 3);
  return (
    <main>
      <section className="relative overflow-hidden bg-navy">
        <div className="absolute -right-32 -top-44 h-[560px] w-[560px] rounded-full border border-white/10" />
        <div className="absolute -right-10 -top-24 h-[420px] w-[420px] rounded-full border border-white/10" />
        <div className="absolute bottom-0 right-[12%] hidden h-[82%] w-[28%] rotate-6 rounded-t-[45%] bg-gradient-to-br from-blue-400/30 to-transparent lg:block" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 sm:py-20 lg:grid-cols-[1.15fr_.85fr] lg:px-8 lg:py-24">
          <div className="soft-enter max-w-2xl">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200/20 bg-white/10 px-3.5 py-2 text-xs font-semibold tracking-wide text-blue-100"><Sparkles size={14} /> YOUR CAMPUS, ONE BOOK AWAY</span>
            <h1 className="serif max-w-xl text-5xl leading-[1.08] tracking-tight text-white sm:text-6xl">A little curiosity goes a <span className="text-blue-300">long way.</span></h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-blue-100/80">Find the books that move you, keep your reading on track, and explore new ideas — all in one place.</p>
            <div className="mt-8"><SearchBox value={search} onChange={setSearch} onSubmit={onSearch} large /></div>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-blue-100/70"><span>Try:</span>{["science", "design", "a new perspective"].map((term) => <button key={term} onClick={() => { setSearch(term); onSearch(term); }} className="rounded-full border border-white/15 px-3 py-1.5 transition hover:bg-white/10">{term}</button>)}</div>
          </div>
          <div className="relative mx-auto hidden h-[390px] w-full max-w-[470px] lg:block">
            <div className="absolute right-6 top-8 h-[320px] w-[220px] rotate-[7deg] overflow-hidden rounded-2xl border-4 border-white/80 shadow-2xl"><Cover book={books[0] || { title: "Featured reading", coverUrl: "" }} className="h-full w-full" /></div>
            <div className="absolute left-12 top-20 h-[275px] w-[185px] -rotate-[11deg] overflow-hidden rounded-2xl border-4 border-white/80 shadow-2xl"><Cover book={books[1] || { title: "Discover a new book", coverUrl: "" }} className="h-full w-full" /></div>
            <div className="absolute bottom-0 left-0 flex items-center gap-3 rounded-2xl border border-white/60 bg-white px-4 py-3 shadow-xl">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue"><BookMarked size={20} /></span>
              <span><span className="block text-sm font-bold text-ink">A world of ideas</span><span className="text-xs text-slate-500">Waiting on your shelf</span></span>
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8 lg:py-16">
        <div className="mb-7 flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.17em] text-blue">Find your corner</p><h2 className="serif mt-2 text-3xl text-ink">Explore by interest</h2></div><button onClick={() => setPage("books")} className="hidden items-center gap-1 text-sm font-semibold text-blue sm:flex">All books <ArrowRight size={16} /></button></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((category, index) => {
            const icons = [BookOpen, Sparkles, Compass, TrendingUp, Library, GraduationCap];
            const Icon = icons[index];
            return <button key={category} onClick={() => { setSearch(category); onSearch(category); }} className="group rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-card sm:p-5"><span className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue transition group-hover:bg-blue group-hover:text-white"><Icon size={19} /></span><span className="block text-sm font-bold text-ink">{category}</span><span className="mt-1 text-xs text-slate-500">{books.filter((book) => book.category === category).length} books</span></button>;
          })}
        </div>
      </section>
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8 lg:py-16">
          <div className="mb-7 flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.17em] text-blue">Picked for curious minds</p><h2 className="serif mt-2 text-3xl text-ink">Popular this week</h2></div><button onClick={() => setPage("books")} className="flex items-center gap-1 text-sm font-semibold text-blue">Browse all <ArrowRight size={16} /></button></div>
          {featured.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{featured.map((book) => <BookCard key={book._id} book={book} user={user} loan={loans.find((loan) => loan.book?._id === book._id && ["pending", "approved"].includes(loan.status))} onBorrow={onBorrow} />)}</div> : <EmptyState title="Your next favourite is on its way" body="The library catalogue is waiting to be filled. Try again once books have been added." />}
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-14 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-blue-50 p-7 sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-xl"><span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.14em] text-blue"><GraduationCap size={16} /> Made for campus life</span><h2 className="serif mt-3 text-3xl text-ink">Your reading life, a little more organised.</h2><p className="mt-3 text-sm leading-6 text-slate-600">Keep every due date in sight, discover something unexpected, and find your next great read.</p></div>
          <button onClick={() => user ? setPage("dashboard") : openAuth("register")} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-navy px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue">Get started <ArrowRight size={16} /></button>
        </div>
      </section>
    </main>
  );
}

function EmptyState({ title, body, action }) {
  return <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue"><BookOpen size={22} /></span><h3 className="mt-4 font-bold text-ink">{title}</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{body}</p>{action}</div>;
}

function BooksPage({ books, user, loans, search, setSearch, onBorrow, onEdit, onDelete, loading }) {
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("popular");
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return books.filter((book) => (category === "All" || book.category === category) && (!needle || [book.title, book.author, book.isbn, book.category].some((field) => field?.toLowerCase().includes(needle))))
      .sort((a, b) => sort === "available" ? b.availableCopies - a.availableCopies : sort === "popular" ? b.popularity - a.popularity : a.title.localeCompare(b.title));
  }, [books, category, search, sort]);
  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-5 py-10 lg:px-8 lg:py-14">
      <div className="mb-8"><p className="text-xs font-bold uppercase tracking-[.17em] text-blue">The library collection</p><h1 className="serif mt-2 text-4xl text-ink">Find your next read.</h1><p className="mt-2 text-sm text-slate-500">Search across the catalogue and discover something new.</p></div>
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center">
        <SearchBox value={search} onChange={setSearch} onSubmit={(event) => event.preventDefault()} />
        <div className="flex gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm text-slate-500 sm:flex-none"><SlidersHorizontal size={16} /><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category" className="w-full bg-transparent py-3 text-sm text-slate-700 outline-none"><option value="All">All categories</option>{[...new Set([...categories, ...books.map((book) => book.category)])].map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm text-slate-500 sm:flex-none"><ArrowDownUp size={16} /><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort books" className="w-full bg-transparent py-3 text-sm text-slate-700 outline-none"><option value="popular">Most popular</option><option value="available">Availability</option><option value="title">Title A–Z</option></select></label>
        </div>
      </div>
      <div className="mb-5 mt-7 flex items-center justify-between"><p className="text-sm text-slate-500"><span className="font-bold text-ink">{filtered.length}</span> books found</p>{user?.role === "admin" && <span className="text-xs font-semibold text-blue">Select a pencil on any book to edit</span>}</div>
      {loading ? <Loading /> : filtered.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{filtered.map((book) => <BookCard key={book._id} book={book} user={user} loan={loans.find((loan) => loan.book?._id === book._id && ["pending", "approved"].includes(loan.status))} onBorrow={onBorrow} onEdit={onEdit} onDelete={onDelete} />)}</div> : <EmptyState title="No books match that search" body="Try another title or author, or choose a different category." />}
    </main>
  );
}

function Loading() {
  return <div className="grid min-h-48 place-items-center text-blue"><span className="flex items-center gap-2 text-sm font-medium"><span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-200 border-t-blue" /> Loading your library…</span></div>;
}

function MetricCard({ label, value, icon: Icon, tone = "blue", detail }) {
  const tones = { blue: "bg-blue-50 text-blue", amber: "bg-amber-50 text-amber-700", green: "bg-emerald-50 text-emerald-700", violet: "bg-violet-50 text-violet-700" };
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between"><span className="text-sm font-medium text-slate-500">{label}</span><span className={`grid h-10 w-10 place-items-center rounded-xl ${tones[tone]}`}><Icon size={19} /></span></div><div className="mt-4 text-3xl font-bold tracking-tight text-ink">{value}</div>{detail && <p className="mt-1 text-xs text-slate-500">{detail}</p>}</div>;
}

function LoanTable({ loans, user, onReturn, showStudents = false, onReview }) {
  if (!loans.length) return <EmptyState title="Nothing here just yet" body={showStudents ? "New borrowing requests will appear here." : "Your reading journey starts with a book request from the catalogue."} />;
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <table className="w-full min-w-[690px] text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Book</th>{showStudents && <th className="px-4 py-3">Student</th>}<th className="px-4 py-3">Requested</th><th className="px-4 py-3">Due date</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Action</th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {loans.map((loan) => {
            const overdue = loan.status === "approved" && loan.dueAt && new Date(loan.dueAt) < new Date();
            const statusClass = overdue ? "bg-red-50 text-red-700" : loan.status === "approved" ? "bg-emerald-50 text-emerald-700" : loan.status === "pending" ? "bg-amber-50 text-amber-700" : loan.status === "returned" ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-600";
            return <tr key={loan._id} className="hover:bg-slate-50/70">
              <td className="px-4 py-4"><span className="block max-w-[210px] truncate font-semibold text-ink">{loan.book?.title || "Removed book"}</span><span className="mt-0.5 block text-xs text-slate-500">{loan.book?.author || ""}</span></td>
              {showStudents && <td className="px-4 py-4"><span className="block font-medium text-slate-700">{loan.student?.name || "Student"}</span><span className="text-xs text-slate-500">{loan.student?.studentId || loan.student?.email || ""}</span></td>}
              <td className="px-4 py-4 text-slate-600">{formatDate(loan.requestedAt)}</td>
              <td className={`px-4 py-4 ${overdue ? "font-semibold text-red-700" : "text-slate-600"}`}>{loan.dueAt ? formatDate(loan.dueAt) : "—"}{overdue && <span className="ml-1 text-[10px] uppercase">Overdue</span>}</td>
              <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${statusClass}`}>{overdue ? "Overdue" : loan.status}</span></td>
              <td className="px-4 py-4">{showStudents && loan.status === "pending" ? <span className="flex gap-1.5"><button onClick={() => onReview(loan, "approved")} aria-label="Approve request" className="rounded-lg bg-emerald-600 px-2.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"><Check size={14} /></button><button onClick={() => onReview(loan, "rejected")} aria-label="Reject request" className="rounded-lg bg-red-50 px-2.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"><XCircle size={14} /></button></span> : !showStudents && loan.status === "approved" ? <button onClick={() => onReturn(loan)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue">Return</button> : <span className="text-xs text-slate-400">—</span>}</td>
            </tr>;
          })}
        </tbody>
      </table>
    </div>
  );
}

function BookForm({ form, setForm, onSubmit, onCancel, editing, pdfFile, setPdfFile }) {
  const fields = [
    ["title", "Book title", "e.g. The Design of Everyday Things"],
    ["author", "Author", "Full name"],
    ["isbn", "ISBN", "Optional"],
    ["coverUrl", "Cover image URL", "https://…"],
    ["digitalUrl", "Read online URL", "Public PDF or online reader link"],
  ];
  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between"><h3 className="font-bold text-ink">{editing ? "Edit book details" : "Add a book"}</h3>{editing && <button type="button" onClick={onCancel} aria-label="Cancel editing" className="rounded p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>}</div>
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map(([name, label, placeholder]) => <label key={name} className="block text-xs font-semibold text-slate-600">{label}<input required={["title", "author"].includes(name)} type={["coverUrl", "digitalUrl"].includes(name) ? "url" : "text"} maxLength={name === "description" ? 1200 : undefined} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal text-ink outline-none placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100" placeholder={placeholder} value={form[name] ?? ""} onChange={(event) => setForm((current) => ({ ...current, [name]: event.target.value }))} /></label>)}
        <label className="block text-xs font-semibold text-slate-600">Category<select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-ink outline-none focus:border-blue-400">{[...new Set([...categories, form.category])].map((item) => <option key={item}>{item}</option>)}</select></label>
        <div className="grid grid-cols-2 gap-3"><label className="block text-xs font-semibold text-slate-600">Total copies<input required type="number" min="0" max="10000" value={form.totalCopies} onChange={(event) => setForm((current) => ({ ...current, totalCopies: event.target.value, availableCopies: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal text-ink outline-none focus:border-blue-400" /></label><label className="block text-xs font-semibold text-slate-600">Available now<input required type="number" min="0" max={form.totalCopies} value={form.availableCopies} onChange={(event) => setForm((current) => ({ ...current, availableCopies: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal text-ink outline-none focus:border-blue-400" /></label></div>
        <label className="block text-xs font-semibold text-slate-600 sm:col-span-2">Attach a digital PDF <span className="font-normal text-slate-400">(optional, up to 20 MB)</span><input type="file" accept="application/pdf,.pdf" onChange={(event) => setPdfFile(event.target.files?.[0] || null)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-blue hover:file:bg-blue-100" />{pdfFile && <span className="mt-1 block text-xs font-medium text-blue">{pdfFile.name}</span>}</label>
        <label className="block text-xs font-semibold text-slate-600 sm:col-span-2">Description<textarea rows="3" maxLength="1200" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal text-ink outline-none focus:border-blue-400" /></label>
      </div>
      <div className="mt-4 flex gap-2"><button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">{editing ? <Check size={16} /> : <Plus size={16} />}{editing ? "Save changes" : "Add to catalogue"}</button>{editing && <button type="button" onClick={onCancel} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>}</div>
    </form>
  );
}

function DashboardPage({ user, loans, stats, users, onReturn, onReview, onToggleStudent, onAddBook, bookForm, setBookForm, bookEditing, cancelEdit, pdfFile, setPdfFile, loading }) {
  const active = loans.filter((loan) => loan.status === "approved");
  const overdue = active.filter((loan) => loan.dueAt && new Date(loan.dueAt) < new Date());
  const dueSoon = active.filter((loan) => loan.dueAt && new Date(loan.dueAt) >= new Date() && new Date(loan.dueAt) <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
  const pending = loans.filter((loan) => loan.status === "pending");
  const isAdmin = user.role === "admin";
  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-5 py-9 lg:px-8 lg:py-12">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.17em] text-blue">{isAdmin ? "Library administration" : "Your reading space"}</p><h1 className="serif mt-2 text-3xl text-ink sm:text-4xl">{isAdmin ? "Good to see you" : `Welcome back, ${user.name.split(" ")[0]}.`}</h1><p className="mt-2 text-sm text-slate-500">{isAdmin ? "Here’s what’s happening across your library." : "A little time with a book goes a long way."}</p></div>{!isAdmin && <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="inline-flex items-center gap-2 self-start rounded-lg bg-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 sm:self-auto"><Compass size={16} /> Explore books</button>}</div>
      {loading ? <Loading /> : isAdmin ? (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard label="Catalogue titles" value={stats?.books ?? "—"} icon={Library} />
            <MetricCard label="Registered students" value={stats?.students ?? "—"} icon={UsersRound} tone="violet" />
            <MetricCard label="Requests to review" value={stats?.pending ?? "—"} icon={Clock3} tone="amber" />
            <MetricCard label="Books currently issued" value={stats?.approved ?? "—"} icon={BookMarked} tone="green" />
          </div>
          <section><div className="mb-4 flex items-center justify-between"><div><h2 className="text-lg font-bold text-ink">Borrowing requests</h2><p className="mt-1 text-sm text-slate-500">{pending.length} waiting for your review</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">{stats?.overdue ?? 0} overdue</span></div>{loading ? <Loading /> : <LoanTable loans={loans} showStudents onReview={onReview} />}</section>
          <section className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]"><div><h2 className="mb-4 text-lg font-bold text-ink">Catalogue management</h2><BookForm form={bookForm} setForm={setBookForm} onSubmit={onAddBook} editing={bookEditing} onCancel={cancelEdit} pdfFile={pdfFile} setPdfFile={setPdfFile} /></div><div><h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-ink"><UsersRound size={19} /> Students</h2><div className="max-h-[440px] overflow-y-auto rounded-2xl border border-slate-200 bg-white">{users.length ? users.map((student) => <div key={student._id} className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 last:border-0"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-50 text-sm font-bold text-blue">{student.name.slice(0, 1).toUpperCase()}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-ink">{student.name}</span><span className="block truncate text-xs text-slate-500">{student.studentId || student.email}</span></span><button onClick={() => onToggleStudent(student)} className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${student.active ? "bg-red-50 text-red-700 hover:bg-red-100" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}>{student.active ? "Deactivate" : "Reactivate"}</button></div>) : <p className="p-5 text-sm text-slate-500">No student accounts yet.</p>}</div></div></section>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard label="Total borrowed" value={loans.filter((loan) => loan.status === "approved" || loan.status === "returned").length} icon={BookMarked} />
            <MetricCard label="Currently issued" value={active.length} icon={BookOpen} tone="green" />
            <MetricCard label="Due this week" value={dueSoon.length} icon={CalendarDays} tone="amber" />
            <MetricCard label="Overdue books" value={overdue.length} icon={AlertCircle} tone={overdue.length ? "amber" : "green"} detail={overdue.length ? "Please return these soon" : "You’re all caught up"} />
          </div>
          <section><div className="mb-4 flex items-center justify-between"><div><h2 className="text-lg font-bold text-ink">Your books</h2><p className="mt-1 text-sm text-slate-500">Keep an eye on your current reads and upcoming return dates.</p></div></div>{loading ? <Loading /> : <LoanTable loans={loans} user={user} onReturn={onReturn} />}</section>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="mb-4 flex items-center gap-2 text-base font-bold text-ink"><CalendarDays size={18} className="text-blue" /> Your borrowing history</h2>{loans.filter((loan) => loan.status === "returned" || loan.status === "rejected").length ? <div className="divide-y divide-slate-100">{loans.filter((loan) => loan.status === "returned" || loan.status === "rejected").map((loan) => <div key={loan._id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{loan.book?.title || "Removed book"}</p><p className="mt-1 text-xs text-slate-500">{loan.status === "returned" ? `Returned ${formatDate(loan.returnedAt)}` : `Request declined · ${formatDate(loan.requestedAt)}`}</p></div><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${loan.status === "returned" ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-600"}`}>{loan.status}</span></div>)}</div> : <p className="text-sm text-slate-500">Completed loans will show here.</p>}</div>
        </div>
      )}
    </main>
  );
}

function AuthPage({ mode, setMode, onSubmit, loading, onBack }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", studentId: "" });
  const [formError, setFormError] = useState("");
  function submit(event) {
    event.preventDefault();
    setFormError("");
    if (mode === "register" && form.name.trim().length < 2) return setFormError("Please enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setFormError("Enter a valid email address.");
    if (form.password.length < 8) return setFormError("Your password must be at least 8 characters.");
    onSubmit(form, (message) => setFormError(message));
  }
  return (
    <main className="grid min-h-[calc(100vh-72px)] lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-navy p-12 text-white lg:flex lg:flex-col lg:justify-between"><span className="absolute -right-40 top-10 h-[520px] w-[520px] rounded-full border border-white/10" /><span className="absolute -right-20 top-32 h-[360px] w-[360px] rounded-full border border-white/10" /><div className="relative"><button onClick={onBack} className="inline-flex items-center gap-2 text-sm font-semibold text-blue-100 hover:text-white"><ArrowRight className="rotate-180" size={16} /> Back to the library</button><div className="mt-28 max-w-md"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10"><BookOpenCheck size={25} /></span><h1 className="serif mt-7 text-4xl leading-tight">A good book can take you anywhere.</h1><p className="mt-4 text-sm leading-6 text-blue-100/75">Make room for new ideas. Your campus library is ready when you are.</p></div></div><p className="relative text-xs text-blue-100/55">A thoughtful little corner of campus life.</p></section>
      <section className="flex items-center justify-center px-5 py-12"><div className="w-full max-w-md">
        <button onClick={onBack} className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue lg:hidden"><ArrowRight className="rotate-180" size={16} /> Back to books</button>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-blue">{mode === "login" ? "Welcome back" : "Join the library"}</p>
        <h2 className="serif mt-2 text-3xl text-ink">{mode === "login" ? "Sign in to your account" : "Create your student account"}</h2>
        <p className="mt-2 text-sm text-slate-500">{mode === "login" ? "Pick up right where your curiosity left off." : "A whole world of reading is a few details away."}</p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          {mode === "register" && <><label className="block text-sm font-semibold text-slate-700">Full name<input required autoComplete="name" minLength="2" maxLength="100" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Your name" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100" /></label><label className="block text-sm font-semibold text-slate-700">Student ID <span className="font-normal text-slate-400">(optional)</span><input autoComplete="off" maxLength="40" value={form.studentId} onChange={(event) => setForm({ ...form, studentId: event.target.value })} placeholder="e.g. STU2024001" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100" /></label></>}
          <label className="block text-sm font-semibold text-slate-700"><span className="flex items-center gap-2"><Mail size={15} /> Email address</span><input required type="email" autoComplete="email" maxLength="254" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@college.edu" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100" /></label>
          <label className="block text-sm font-semibold text-slate-700"><span className="flex items-center gap-2"><LockKeyhole size={15} /> Password</span><input required type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength="8" maxLength="128" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 8 characters" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100" /></label>
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">{formError}</p>}
          <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue py-3.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60">{loading ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}{!loading && <ArrowRight size={16} />}</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">{mode === "login" ? "New to Smart Library?" : "Already have an account?"} <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setFormError(""); }} className="font-semibold text-blue hover:underline">{mode === "login" ? "Create an account" : "Sign in instead"}</button></p>
        <p className="mt-8 text-center text-xs leading-5 text-slate-400">By continuing, you agree to use your campus library account responsibly.</p>
      </div></section>
    </main>
  );
}

function AboutPage({ setPage }) {
  return <main className="mx-auto min-h-[70vh] max-w-4xl px-5 py-16 lg:py-24"><p className="text-xs font-bold uppercase tracking-[.17em] text-blue">A library for curious people</p><h1 className="serif mt-3 text-4xl leading-tight text-ink sm:text-5xl">We think finding a good book should feel easy.</h1><p className="mt-6 max-w-2xl text-base leading-8 text-slate-600">Smart Library brings the campus collection together in one simple place. Discover a new subject, keep track of the books you’ve borrowed, and read digital resources wherever the day takes you.</p><div className="mt-10 grid gap-4 sm:grid-cols-3">{[{ icon: Search, title: "Find your way", body: "Search the collection by title, author, ISBN, or subject." }, { icon: Clock3, title: "Stay on track", body: "Keep due dates and your borrowing history close at hand." }, { icon: BookOpen, title: "Read anywhere", body: "Open digital reading and learning links right from a book." }].map(({ icon: Icon, title, body }) => <div key={title} className="rounded-2xl border border-slate-200 bg-white p-5"><Icon size={20} className="text-blue" /><h2 className="mt-4 font-bold text-ink">{title}</h2><p className="mt-2 text-sm leading-6 text-slate-500">{body}</p></div>)}</div><button onClick={() => setPage("books")} className="mt-8 inline-flex items-center gap-2 rounded-xl bg-blue px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800">Explore the catalogue <ArrowRight size={16} /></button></main>;
}

function Footer({ setPage, openAuth }) {
  return <footer className="border-t border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-7 sm:flex-row sm:items-center sm:justify-between lg:px-8"><button onClick={() => setPage("home")} className="flex items-center gap-2 text-sm font-bold text-ink"><span className="grid h-8 w-8 place-items-center rounded-lg bg-navy text-white"><BookOpen size={16} /></span> Smart Library</button><div className="flex flex-wrap gap-5 text-xs font-medium text-slate-500"><button onClick={() => setPage("books")} className="hover:text-blue">Browse books</button><button onClick={() => setPage("about")} className="hover:text-blue">About us</button><button onClick={() => openAuth("register")} className="hover:text-blue">Join the library</button></div><p className="text-xs text-slate-400">Made for learning, one page at a time.</p></div></footer>;
}

export default function App() {
  const [session, setSession] = useState(storedSession);
  const user = session?.user || null;
  const [page, setPage] = useState("home");
  const [authMode, setAuthMode] = useState("login");
  const [search, setSearch] = useState("");
  const [books, setBooks] = useState([]);
  const [loans, setLoans] = useState([]);
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [bookForm, setBookForm] = useState({ ...initialForm });
  const [bookEditing, setBookEditing] = useState(null);
  const [bookPdf, setBookPdf] = useState(null);

  const notify = useCallback((message, type = "success") => {
    setNotice({ message, type });
    window.setTimeout(() => setNotice(null), 4200);
  }, []);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api("/books");
      setBooks(result.books);
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setDashboardLoading(true);
    try {
      if (user.role === "admin") {
        const [statsResult, loansResult, usersResult] = await Promise.all([
          api("/admin/stats"), api("/admin/loans"), api("/admin/users"),
        ]);
        setStats(statsResult.stats);
        setLoans(loansResult.loans);
        setUsers(usersResult.users);
      } else {
        const result = await api("/loans/me");
        setLoans(result.loans);
      }
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setDashboardLoading(false);
    }
  }, [notify, refresh, user]);

  useEffect(() => { loadBooks(); }, [loadBooks]);
  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const setCurrentPage = (nextPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const openAuth = (mode) => {
    setAuthMode(mode);
    setCurrentPage("auth");
  };
  const logout = () => {
    localStorage.removeItem("smart-library-token");
    localStorage.removeItem("smart-library-user");
    setSession(null);
    setLoans([]);
    setCurrentPage("home");
    notify("You’ve signed out. See you next time.");
  };
  const submitAuth = async (form, setError) => {
    setAuthLoading(true);
    try {
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const result = await api(endpoint, { method: "POST", body: JSON.stringify(form) });
      localStorage.setItem("smart-library-token", result.token);
      localStorage.setItem("smart-library-user", JSON.stringify(result.user));
      setSession({ user: result.user, token: result.token });
      setCurrentPage(result.user.role === "admin" ? "dashboard" : "home");
      notify(authMode === "login" ? `Welcome back, ${result.user.name.split(" ")[0]}!` : "Your account is ready. Welcome to Smart Library!");
    } catch (error) {
      setError(error.message);
    } finally {
      setAuthLoading(false);
    }
  };
  const borrowBook = async (book) => {
    if (!user) return openAuth("login");
    if (user.role === "admin") return notify("Student accounts can request books; admins review requests.", "error");
    try {
      const result = await api("/loans", { method: "POST", body: JSON.stringify({ bookId: book._id }) });
      notify(result.message);
      setRefresh((value) => value + 1);
    } catch (error) {
      notify(error.message, "error");
    }
  };
  const returnLoan = async (loan) => {
    try {
      const result = await api(`/loans/${loan._id}/return`, { method: "PATCH" });
      notify(result.message);
      setRefresh((value) => value + 1);
      loadBooks();
    } catch (error) {
      notify(error.message, "error");
    }
  };
  const reviewLoan = async (loan, status) => {
    try {
      const result = await api(`/admin/loans/${loan._id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      notify(result.message);
      setRefresh((value) => value + 1);
      loadBooks();
    } catch (error) {
      notify(error.message, "error");
    }
  };
  const toggleStudent = async (student) => {
    const active = !student.active;
    if (!active && !window.confirm(`Deactivate ${student.name}'s account? They must return any issued books first.`)) return;
    try {
      const result = await api(`/admin/users/${student._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ active }),
      });
      notify(result.message);
      setRefresh((value) => value + 1);
    } catch (error) {
      notify(error.message, "error");
    }
  };
  const startEditBook = (book) => {
    setBookEditing(book._id);
    setBookForm({
      title: book.title, author: book.author, isbn: book.isbn || "", category: book.category,
      description: book.description || "", coverUrl: book.coverUrl || "",
      totalCopies: book.totalCopies, availableCopies: book.availableCopies, digitalUrl: book.digitalUrl || "",
    });
    setCurrentPage("dashboard");
  };
  const cancelEdit = () => {
    setBookEditing(null);
    setBookForm({ ...initialForm });
    setBookPdf(null);
  };
  const saveBook = async (event) => {
    event.preventDefault();
    let savedBook;
    try {
      const endpoint = bookEditing ? `/admin/books/${bookEditing}` : "/admin/books";
      const result = await api(endpoint, { method: bookEditing ? "PATCH" : "POST", body: JSON.stringify({ ...bookForm, totalCopies: Number(bookForm.totalCopies), availableCopies: Number(bookForm.availableCopies) }) });
      savedBook = result.book;
      if (bookPdf) {
        const upload = new FormData();
        upload.append("pdf", bookPdf);
        const uploadResult = await api(`/admin/books/${savedBook._id}/digital`, { method: "POST", body: upload });
        notify(`${result.message} ${uploadResult.message}`);
      } else {
        notify(result.message);
      }
      cancelEdit();
      setRefresh((value) => value + 1);
      loadBooks();
    } catch (error) {
      if (savedBook) {
        cancelEdit();
        setRefresh((value) => value + 1);
        loadBooks();
        notify(`Book saved, but PDF upload failed: ${error.message}`, "error");
      } else {
        notify(error.message, "error");
      }
    }
  };
  const deleteBook = async (book) => {
    if (!window.confirm(`Remove “${book.title}” from the catalogue?`)) return;
    try {
      const result = await api(`/admin/books/${book._id}`, { method: "DELETE" });
      notify(result.message);
      setRefresh((value) => value + 1);
      loadBooks();
    } catch (error) {
      notify(error.message, "error");
    }
  };
  const submitSearch = (eventOrTerm) => {
    if (typeof eventOrTerm !== "string") eventOrTerm.preventDefault();
    setCurrentPage("books");
  };

  const isAuth = page === "auth";
  return <>
    {!isAuth && <Header user={user} page={page} setPage={setCurrentPage} onLogout={logout} openAuth={openAuth} />}
    {page === "home" && <HomePage books={books} user={user} loans={loans} onBorrow={borrowBook} openAuth={openAuth} setPage={setCurrentPage} search={search} setSearch={setSearch} onSearch={submitSearch} />}
    {page === "books" && <BooksPage books={books} user={user} loans={loans} search={search} setSearch={setSearch} onBorrow={borrowBook} onEdit={startEditBook} onDelete={deleteBook} loading={loading} />}
    {page === "dashboard" && user && <DashboardPage user={user} loans={loans} stats={stats} users={users} onReturn={returnLoan} onReview={reviewLoan} onToggleStudent={toggleStudent} onAddBook={saveBook} bookForm={bookForm} setBookForm={setBookForm} bookEditing={bookEditing} cancelEdit={cancelEdit} pdfFile={bookPdf} setPdfFile={setBookPdf} loading={dashboardLoading} />}
    {page === "dashboard" && !user && <main className="mx-auto grid min-h-[65vh] max-w-2xl place-items-center px-5"><EmptyState title="Your library is waiting" body="Sign in to see borrowed books, due dates, and your reading history." action={<button onClick={() => openAuth("login")} className="mt-5 rounded-lg bg-blue px-4 py-2.5 text-sm font-semibold text-white">Sign in</button>} /></main>}
    {page === "about" && <AboutPage setPage={setCurrentPage} />}
    {isAuth && <AuthPage mode={authMode} setMode={setAuthMode} onSubmit={submitAuth} loading={authLoading} onBack={() => setCurrentPage("home")} />}
    {!isAuth && <Footer setPage={setCurrentPage} openAuth={openAuth} />}
    <Alert message={notice?.message} type={notice?.type} onClose={() => setNotice(null)} />
  </>;
}
