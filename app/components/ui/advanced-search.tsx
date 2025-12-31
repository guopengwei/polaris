import { useState, useEffect, useMemo, useRef } from "react";
import Fuse from "fuse.js";
import { SearchIcon, XIcon, FilterIcon } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Badge } from "~/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

interface SearchOption<T = any> {
  key: keyof T;
  label: string;
  weight?: number;
  searchable?: boolean;
  filterable?: boolean;
}

interface FilterValue {
  key: string;
  value: any;
  operator?: "eq" | "ne" | "contains" | "startsWith" | "endsWith" | "gt" | "lt" | "gte" | "lte";
}

interface AdvancedSearchProps<T> {
  data: T[];
  options: SearchOption<T>[];
  onResultsChange: (results: T[]) => void;
  placeholder?: string;
  className?: string;
  enableFilters?: boolean;
  enableSuggestions?: boolean;
  maxSuggestions?: number;
  debounceMs?: number;
}

export function AdvancedSearch<T extends Record<string, any>>({
  data,
  options,
  onResultsChange,
  placeholder,
  className,
  enableFilters = true,
  enableSuggestions = true,
  maxSuggestions = 5,
  debounceMs = 300,
}: AdvancedSearchProps<T>) {
  const { common } = useTranslations();
  const resolvedPlaceholder = placeholder ?? `${common.actions.search}…`;
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<FilterValue[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  // Create Fuse instance for fuzzy search
  const fuse = useMemo(() => {
    const fuseOptions = {
      keys: options
        .filter(opt => opt.searchable !== false)
        .map(opt => ({
          name: String(opt.key),
          weight: opt.weight || 1,
        })),
      threshold: 0.3,
      includeScore: true,
      includeMatches: true,
      minMatchCharLength: 1,
      ignoreLocation: true,
    };

    return new Fuse(data, fuseOptions);
  }, [data, options]);

  // Debounced search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      performSearch();
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [query, filters, debounceMs]);

  // Generate suggestions
  useEffect(() => {
    if (!enableSuggestions || !query || query.length < 2) {
      setSuggestions([]);
      return;
    }

    const results = fuse.search(query, { limit: maxSuggestions });
    const suggestionTexts = results
      .map(result => {
        // Find the matched text to suggest
        const matches = result.matches || [];
        if (matches.length > 0) {
          const match = matches[0];
          if (match?.value && match?.indices && match.indices.length > 0) {
            const [start, end] = match.indices?.[0] || [0, 0];
            return match.value.substring(start, end + 1);
          }
        }
        return null;
      })
      .filter(Boolean)
      .slice(0, maxSuggestions) as string[];

    setSuggestions(suggestionTexts);
  }, [query, fuse, maxSuggestions, enableSuggestions]);

  const performSearch = () => {
    let results = data;

    // Apply text search
    if (query.trim()) {
      const searchResults = fuse.search(query);
      results = searchResults.map(result => result.item);
    }

    // Apply filters
    results = results.filter(item => {
      return filters.every(filter => {
        const value = item[filter.key];
        const filterValue = filter.value;

        switch (filter.operator || "eq") {
          case "eq":
            return value === filterValue;
          case "ne":
            return value !== filterValue;
          case "contains":
            return String(value).toLowerCase().includes(String(filterValue).toLowerCase());
          case "startsWith":
            return String(value).toLowerCase().startsWith(String(filterValue).toLowerCase());
          case "endsWith":
            return String(value).toLowerCase().endsWith(String(filterValue).toLowerCase());
          case "gt":
            return Number(value) > Number(filterValue);
          case "lt":
            return Number(value) < Number(filterValue);
          case "gte":
            return Number(value) >= Number(filterValue);
          case "lte":
            return Number(value) <= Number(filterValue);
          default:
            return true;
        }
      });
    });

    onResultsChange(results);
  };

  const addFilter = (key: string, value: any, operator?: FilterValue["operator"]) => {
    setFilters(prev => [...prev, { key, value, operator }]);
  };

  const removeFilter = (index: number) => {
    setFilters(prev => prev.filter((_, i) => i !== index));
  };

  const clearAll = () => {
    setQuery("");
    setFilters([]);
    setSuggestions([]);
  };

  const handleSuggestionClick = (suggestion: string) => {
    setQuery(suggestion);
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const getFilterLabel = (filter: FilterValue) => {
    const option = options.find(opt => String(opt.key) === filter.key);
    const label = option?.label || filter.key;
    const operator = filter.operator || "eq";
    const operatorSymbol = {
      eq: ":",
      ne: "≠",
      contains: "~",
      startsWith: "^",
      endsWith: "$",
      gt: ">",
      lt: "<",
      gte: "≥",
      lte: "≤",
    }[operator];

    return `${label} ${operatorSymbol} ${filter.value}`;
  };

  return (
    <div ref={searchRef} className={cn("relative", className)}>
      {/* Search input */}
      <div className="relative">
        <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={resolvedPlaceholder}
          className="pl-10 pr-10"
          onFocus={() => setShowSuggestions(true)}
        />
        {(query || filters.length > 0) && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-0 top-0 h-full w-10"
            onClick={clearAll}
            aria-label={common.actions.clear}
          >
            <XIcon className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Suggestions dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute top-full z-10 mt-1 w-full rounded-md border bg-popover p-1 shadow-md">
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              className="w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground"
              onClick={() => handleSuggestionClick(suggestion)}
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {/* Active filters */}
      {filters.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {filters.map((filter, index) => (
            <Badge key={index} variant="secondary" className="gap-1">
              {getFilterLabel(filter)}
              <button
                type="button"
                onClick={() => removeFilter(index)}
                className="ml-1 hover:bg-muted-foreground/20 rounded-sm"
                aria-label={common.actions.remove}
              >
                <XIcon className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      {/* Filter dropdown */}
      {enableFilters && (
        <div className="mt-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <FilterIcon className="h-4 w-4" />
                {common.actions.addFilter}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
              {options
                .filter(opt => opt.filterable !== false)
                .map((option) => (
                  <DropdownMenuItem
                    key={String(option.key)}
                    onClick={() => {
                      // For demo purposes, add a simple equality filter
                      // In a real app, you'd show a dialog to select value/operator
                      const sampleValue = data[0]?.[option.key];
                      if (sampleValue !== undefined) {
                        addFilter(String(option.key), sampleValue);
                      }
                    }}
                  >
                    {option.label}
                  </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      {/* Click outside to close suggestions */}
      {showSuggestions && (
        <div
          className="fixed inset-0 z-0"
          onClick={() => setShowSuggestions(false)}
        />
      )}
    </div>
  );
}

// Hook for search with history
export function useSearchHistory(maxItems = 10) {
  const [history, setHistory] = useState<string[]>([]);

  const addToHistory = (query: string) => {
    if (!query.trim()) return;

    setHistory(prev => {
      const filtered = prev.filter(item => item !== query);
      return [query, ...filtered].slice(0, maxItems);
    });
  };

  const clearHistory = () => {
    setHistory([]);
  };

  return { history, addToHistory, clearHistory };
}

// Quick search component with history
interface QuickSearchProps {
  onSearch: (query: string) => void;
  placeholder?: string;
  className?: string;
}

export function QuickSearch({ onSearch, placeholder, className }: QuickSearchProps) {
  const { common } = useTranslations();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const { history, addToHistory, clearHistory } = useSearchHistory();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      addToHistory(query);
      onSearch(query);
      setIsOpen(false);
    }
  };

  return (
    <div className={cn("relative", className)}>
      <form onSubmit={handleSubmit}>
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsOpen(true)}
            placeholder={placeholder ?? common.search.quickPlaceholder}
            className="pl-10"
          />
        </div>
      </form>

      {isOpen && (history.length > 0 || query) && (
        <div className="absolute top-full z-10 mt-1 w-full rounded-md border bg-popover p-2 shadow-md">
          {history.length > 0 && (
            <div className="mb-2">
              <div className="flex items-center justify-between px-2 py-1">
                <span className="text-xs font-medium text-muted-foreground">
                  {common.search.recent}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto p-0 text-xs"
                  onClick={clearHistory}
                >
                  {common.actions.clear}
                </Button>
              </div>
              {history.map((item, index) => (
                <button
                  key={index}
                  className="w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
                  onClick={() => {
                    setQuery(item);
                    addToHistory(item);
                    onSearch(item);
                    setIsOpen(false);
                  }}
                >
                  {item}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
