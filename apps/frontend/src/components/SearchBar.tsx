// eslint-disable-next-line api-client/named-hooks-only -- one-off request whose result no query cache holds
import { SearchItemDto, searchSaveSelected } from "@alliance/shared/client";
import {
  getSearchCategoriesWithItems,
  getSearchSecondaryText,
  SEARCH_CATEGORY_NAMES,
} from "@alliance/shared/lib/search";
import { useSearchResults } from "@alliance/shared/lib/useSearchResults";
import { cn } from "@alliance/shared/styles/util";
import { isMac } from "@alliance/sharedweb/lib/isMac";
import { AvatarProfile } from "@alliance/sharedweb/ui/Avatar";
import { Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router";
import LoadFailed from "./LoadFailed";

const POPUP =
  "absolute inset-x-0 top-full z-10 mt-1 flex flex-col overflow-y-auto rounded-md bg-white px-2 shadow-lg";

const SearchBar = ({
  autofocus = false,
  shortcut = false,
  className,
}: {
  autofocus?: boolean;
  /** Takes focus on ⌘K or Ctrl+K from anywhere on the page. */
  shortcut?: boolean;
  className?: string;
}) => {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    items,
    itemsByCategory,
    selectedItem,
    setSelectedItem,
    loading,
    error,
    retry,
  } = useSearchResults(search, { debounceMs: 50, autoselectFirst: true });

  const showResults = open && items.length > 0;
  const showEmpty = open && items.length === 0 && search.length > 0 && !loading;

  const optionId = (item: SearchItemDto) => `${listId}-${item.id}`;

  const chooseItem = (item: SearchItemDto) => {
    searchSaveSelected({ body: item });
    inputRef.current?.blur();
    navigate(item.webAppLocation);
    setOpen(false);
    setSearch("");
  };

  useEffect(() => {
    if (autofocus) inputRef.current?.focus();
  }, [autofocus]);

  useEffect(() => {
    if (!shortcut) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [shortcut]);

  const moveSelection = (step: 1 | -1) => {
    const index = items.findIndex((item) => item.id === selectedItem?.id);
    const next = items[index + step];
    if (!next) return;
    setSelectedItem(next);
    document
      .getElementById(optionId(next))
      ?.scrollIntoView({ block: "nearest" });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Enter and arrows belong to an input method while it is composing.
    if (e.nativeEvent.isComposing) return;
    switch (e.key) {
      case "Enter":
        if (showResults && selectedItem) chooseItem(selectedItem);
        break;
      case "Escape":
        if (showResults || showEmpty) setOpen(false);
        else setSearch("");
        break;
      case "ArrowUp":
      case "ArrowDown":
        e.preventDefault();
        if (showResults) moveSelection(e.key === "ArrowDown" ? 1 : -1);
        else setOpen(true);
        break;
    }
  };

  // Keeps focus in the field, so pressing a result or the space around it
  // doesn't close the results before the click lands.
  const keepFocus = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div
      role="search"
      className={cn("relative flex h-12 min-w-0 flex-1", className)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div
        className="flex min-w-0 flex-1 cursor-text items-center gap-2 rounded-md bg-grey-1 px-3 text-(--search-muted) [--search-muted:oklch(51.5%_0.016_286)] focus-within:bg-grey-2 hover:bg-grey-2"
        onMouseDown={(e) => {
          if (e.target instanceof HTMLInputElement) return;
          keepFocus(e);
          inputRef.current?.focus();
        }}
      >
        <Search size={20} className="shrink-0" aria-hidden />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label="Search"
          aria-autocomplete="list"
          aria-expanded={showResults}
          aria-controls={showResults ? listId : undefined}
          aria-activedescendant={
            showResults && selectedItem ? optionId(selectedItem) : undefined
          }
          aria-keyshortcuts={shortcut ? "Meta+K Control+K" : undefined}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          placeholder="Search for members, actions, posts..."
          className="h-full min-w-0 flex-1 bg-transparent! text-base text-ellipsis text-black outline-hidden placeholder:text-(--search-muted)"
          value={search}
          onChange={(e) => {
            setOpen(true);
            setSearch(e.target.value);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={handleKeyDown}
        />
        {search.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              inputRef.current?.focus();
            }}
            className="-mr-1 shrink-0 rounded p-1 outline-hidden hover:text-black focus-visible:ring-2 focus-visible:ring-green"
            aria-label="Clear search"
            title="Clear search"
          >
            <X size={18} aria-hidden />
          </button>
        ) : (
          shortcut && (
            <kbd className="hidden shrink-0 text-xs lg:block" aria-hidden>
              {isMac() ? "⌘K" : "Ctrl+K"}
            </kbd>
          )
        )}
      </div>

      <p role="status" className="sr-only">
        {showResults
          ? `${items.length} ${items.length === 1 ? "result" : "results"}`
          : showEmpty && !error
            ? "No results found"
            : ""}
      </p>

      {showEmpty && (
        <div
          className={cn(POPUP, "max-h-[min(calc(100vh-120px),400px)] py-3")}
          onMouseDown={keepFocus}
        >
          {error ? (
            <LoadFailed
              message="Couldn't search."
              onRetry={retry}
              retrying={false}
            />
          ) : (
            <p className="px-3 text-sm font-medium text-black" aria-hidden>
              No results found
            </p>
          )}
        </div>
      )}
      {showResults && (
        <div
          id={listId}
          role="listbox"
          aria-label="Search results"
          className={cn(
            POPUP,
            "max-h-[min(calc(100vh-120px),400px)] divide-y divide-zinc-200",
          )}
          onMouseDown={keepFocus}
        >
          {getSearchCategoriesWithItems(itemsByCategory).map((category) => (
            <div
              key={category}
              role="group"
              aria-labelledby={`${listId}-${category}`}
              className="w-full py-3"
            >
              <p
                id={`${listId}-${category}`}
                className="text-zinc-500 uppercase tracking-wide text-xs font-medium pl-3 pb-1 w-full"
              >
                {SEARCH_CATEGORY_NAMES[category]}
              </p>
              {itemsByCategory[category]?.map((item) => {
                const secondaryText = getSearchSecondaryText(
                  item.secondaryData,
                );
                return (
                  <div
                    key={item.id}
                    id={optionId(item)}
                    role="option"
                    aria-selected={selectedItem?.id === item.id}
                    onClick={() => chooseItem(item)}
                    className={cn(
                      "text-black hover:bg-grey-1 p-3 rounded-md flex flex-row justify-start cursor-pointer items-center",
                      selectedItem?.id === item.id && "bg-grey-1",
                    )}
                  >
                    {item.type === "user" ? (
                      <AvatarProfile
                        pfp={item.image ?? null}
                        size="small"
                        className="mr-2"
                      />
                    ) : (
                      item.image !== undefined && (
                        <img
                          src={item.image}
                          alt=""
                          className="aspect-square h-8 rounded-md object-cover mr-2"
                        />
                      )
                    )}
                    <div className="flex min-w-0 flex-col">
                      <span>{item.name}</span>
                      {secondaryText && (
                        <span className="text-xs text-zinc-500">
                          {secondaryText}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
