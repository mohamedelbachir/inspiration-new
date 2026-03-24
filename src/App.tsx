import { useState, useEffect, useMemo } from "react";
import {
  Search,
  Star,
  GitFork,
  ExternalLink,
  Github,
  Code2,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Heart,
} from "lucide-react";

// --- Components ---
type Repo = {
  id: number;
  name: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  owner: {
    login: string;
  };
  default_branch: string;
  html_url: string;
  language: string | null;
  fork: boolean;
};

const RepoImage = ({ repo }: { repo: Repo }) => {
  const [imgIndex, setImgIndex] = useState(0);
  const [hasFailed, setHasFailed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const candidateUrls = [
    `https://raw.githubusercontent.com/${repo.owner.login}/${repo.name}/${repo.default_branch}/readme-images/desktop.png`,
    `https://raw.githubusercontent.com/${repo.owner.login}/${repo.name}/${repo.default_branch}/website-demo-image/desktop.png`,
    `https://ik.imagekit.io/${repo.owner.login}/${repo.name}/Thumbnail-github.png`,
    `https://raw.githubusercontent.com/${repo.owner.login}/${repo.name}/${repo.default_branch}/assets/img/preview.png`,
    `https://raw.githubusercontent.com/${repo.owner.login}/${repo.name}/${repo.default_branch}/design/desktop-design.jpg`,
    `https://raw.githubusercontent.com/${repo.owner.login}/${repo.name}/${repo.default_branch}/assets/img/preview.jpg`,
  ];

  const handleError = () => {
    if (imgIndex < candidateUrls.length - 1) {
      setImgIndex((prev) => prev + 1);
    } else {
      setHasFailed(true);
      setIsLoading(false);
    }
  };

  const handleLoad = () => setIsLoading(false);

  if (hasFailed) {
    return (
      <div className="w-full h-full bg-[#1e293b] flex flex-col items-center justify-center p-4">
        <Code2 className="w-8 h-8 text-[#475569] mb-2" />
        <span className="text-[#94a3b8] text-xs font-medium uppercase tracking-tight">
          {repo.name.substring(0, 20)}
        </span>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative bg-[#f8fafc]">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#f1f5f9]">
          <Loader2 className="w-5 h-5 animate-spin text-[#cbd5e1]" />
        </div>
      )}
      <img
        src={candidateUrls[imgIndex]}
        alt=""
        onError={handleError}
        onLoad={handleLoad}
        className={`w-full h-full object-cover transition-opacity duration-200 ${
          isLoading ? "opacity-0" : "opacity-100"
        }`}
      />
    </div>
  );
};

const RepoCard = ({
  repo,
  isFavorite,
  onToggleFavorite,
}: {
  repo: Repo;
  isFavorite: boolean;
  onToggleFavorite: (repo: Repo) => void;
}) => {
  return (
    <div className="flex flex-col bg-white border border-[#e2e8f0] rounded-md overflow-hidden transition-colors hover:border-[#cbd5e1] h-full">
      <div className="h-40 w-full relative border-b border-[#f1f5f9]">
        <RepoImage repo={repo} />
        <button
          onClick={(e) => {
            e.preventDefault();
            onToggleFavorite(repo);
          }}
          className={`absolute top-2 right-2 p-1.5 rounded border transition-all ${
            isFavorite
              ? "bg-[#ef4444] border-[#ef4444] text-white"
              : "bg-white border-[#e2e8f0] text-[#94a3b8] hover:text-[#64748b]"
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavorite ? "fill-current" : ""}`} />
        </button>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex justify-between items-start mb-1">
          <a
            href={repo.html_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[15px] font-semibold text-[#0f172a] hover:text-[#3b82f6] transition-colors line-clamp-1"
          >
            {repo.name}
          </a>
          <ExternalLink className="w-3.5 h-3.5 text-[#94a3b8] mt-1" />
        </div>

        <p className="text-[13px] text-[#64748b] mb-4 line-clamp-2 leading-relaxed flex-1">
          {repo.description || "No description provided."}
        </p>

        <div className="flex items-center justify-between pt-3 border-t border-[#f1f5f9] mt-auto">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-[#64748b] text-[12px]">
              <Star className="w-3.5 h-3.5" />
              <span>{repo.stargazers_count}</span>
            </div>
            <div className="flex items-center gap-1 text-[#64748b] text-[12px]">
              <GitFork className="w-3.5 h-3.5" />
              <span>{repo.forks_count}</span>
            </div>
          </div>
          {repo.language && (
            <span className="text-[11px] font-medium text-[#475569] px-2 py-0.5 bg-[#f1f5f9] border border-[#e2e8f0] rounded">
              {repo.language}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [repos, setRepos] = useState<Repo[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("all");
  const [favorites, setFavorites] = useState<Repo[]>(() => {
    const saved = localStorage.getItem("codewithsadee_favorites");
    return saved ? JSON.parse(saved) : [];
  });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const targetUser = "codewithsadee";

  useEffect(() => {
    localStorage.setItem("codewithsadee_favorites", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    const fetchRepos = async () => {
      try {
        setIsLoading(true);
        const response = await fetch(
          `https://api.github.com/users/${targetUser}/repos?sort=updated&per_page=100`,
        );
        if (!response.ok) throw new Error("Could not fetch repositories.");
        const data = await response.json();
        setRepos(data.filter((repo: Repo) => !repo.fork));
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchRepos();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, activeTab]);

  const toggleFavorite = (repo: Repo) => {
    setFavorites((prev) =>
      prev.some((f) => f.id === repo.id)
        ? prev.filter((f) => f.id !== repo.id)
        : [...prev, repo],
    );
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const filteredRepos = useMemo(() => {
    const source = activeTab === "all" ? repos : favorites;
    return source.filter((repo) => {
      const q = searchQuery.toLowerCase();
      return (
        repo.name.toLowerCase().includes(q) ||
        repo.description?.toLowerCase().includes(q)
      );
    });
  }, [repos, favorites, searchQuery, activeTab]);

  const totalPages = Math.ceil(filteredRepos.length / itemsPerPage);
  const currentItems = filteredRepos.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#0f172a] antialiased">
      {/* Header */}
      <header className="bg-white border-b border-[#e2e8f0] sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Github className="w-5 h-5 text-[#0f172a]" />
              <span className="font-bold text-[14px]">{targetUser}</span>
            </div>
            <nav className="flex items-center ml-4 border-l border-[#e2e8f0] pl-4 h-5 gap-4">
              <button
                onClick={() => setActiveTab("all")}
                className={`text-[13px] font-medium transition-colors ${activeTab === "all" ? "text-[#0f172a]" : "text-[#64748b] hover:text-[#0f172a]"}`}
              >
                Repositories
              </button>
              <button
                onClick={() => setActiveTab("favorites")}
                className={`text-[13px] font-medium transition-colors ${activeTab === "favorites" ? "text-[#0f172a]" : "text-[#64748b] hover:text-[#0f172a]"}`}
              >
                Favorites ({favorites.length})
              </button>
            </nav>
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-2 w-4 h-4 text-[#94a3b8]" />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-[#f8fafc] border border-[#e2e8f0] rounded-md py-1.5 pl-9 pr-3 text-[13px] w-64 focus:outline-none focus:ring-1 focus:ring-[#3b82f6] focus:border-[#3b82f6] transition-all"
            />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {error ? (
          <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] p-4 rounded-md text-[13px] flex items-center gap-2">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="h-72 bg-white border border-[#e2e8f0] rounded-md animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6 border-b border-[#e2e8f0] pb-4">
              <h2 className="text-[16px] font-semibold text-[#0f172a]">
                {activeTab === "all" ? "Repositories" : "Favorites"}
                <span className="ml-2 text-[13px] font-normal text-[#64748b]">
                  {filteredRepos.length}
                </span>
              </h2>
            </div>

            {filteredRepos.length > 0 ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                  {currentItems.map((repo) => (
                    <RepoCard
                      key={repo.id}
                      repo={repo}
                      isFavorite={favorites.some((f) => f.id === repo.id)}
                      onToggleFavorite={toggleFavorite}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-1 border-t border-[#e2e8f0] pt-6">
                    <button
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="p-1.5 border border-[#e2e8f0] rounded bg-white text-[#64748b] disabled:opacity-30 hover:bg-[#f8fafc]"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="flex gap-1 px-4">
                      <span className="text-[13px] font-medium text-[#475569]">
                        Page {currentPage} of {totalPages}
                      </span>
                    </div>
                    <button
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="p-1.5 border border-[#e2e8f0] rounded bg-white text-[#64748b] disabled:opacity-30 hover:bg-[#f8fafc]"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-24 bg-white border border-[#e2e8f0] rounded-md">
                <p className="text-[14px] text-[#64748b]">
                  No repositories found.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setActiveTab("all");
                  }}
                  className="mt-4 text-[13px] text-[#3b82f6] hover:underline font-medium"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
