import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { Search, ChevronDown, Check, X } from "lucide-react";

const SearchableDropdown = ({ options = [], value, onChange, placeholder = "Select option" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [dropdownPosition, setDropdownPosition] = useState({
    top: undefined,
    bottom: undefined,
    left: 0,
    width: 0,
    maxHeight: 280,
    dropUp: false,
  });

  const containerRef = useRef(null);
  const menuRef = useRef(null);
  const searchInputRef = useRef(null);
  const optionsListRef = useRef(null);

  // Match selected option whether value is an object or primitive ID
  const selectedOption = useMemo(() => {
    if (!value) return null;
    const valKey = typeof value === "object" ? value.value : value;
    return (
      options.find((option) => String(option.value) === String(valKey)) ||
      (typeof value === "object" ? value : null)
    );
  }, [value, options]);

  // Filter options based on search term (name, email, or role)
  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return options;
    const term = searchTerm.toLowerCase().trim();
    return options.filter((option) => {
      const matchLabel = option.label?.toLowerCase().includes(term);
      const matchEmail = option.email?.toLowerCase().includes(term);
      const matchRole = option.role?.toLowerCase().includes(term);
      return matchLabel || matchEmail || matchRole;
    });
  }, [options, searchTerm]);

  // Calculate and update position relative to trigger container
  const updatePosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const viewportWidth = window.innerWidth || document.documentElement.clientWidth;

    const spaceBelow = viewportHeight - rect.bottom;
    const spaceAbove = rect.top;

    // Drop up if space below is less than 240px and space above is greater
    const shouldDropUp = spaceBelow < 240 && spaceAbove > spaceBelow;

    // Available space leaving a 12px margin from viewport edges
    const availableSpace = shouldDropUp ? spaceAbove - 16 : spaceBelow - 16;
    const calculatedMaxHeight = Math.max(160, Math.min(320, availableSpace));

    // Handle horizontal bounds so it stays within viewport
    let left = rect.left;
    let width = rect.width;
    if (left + width > viewportWidth - 8) {
      left = Math.max(8, viewportWidth - width - 8);
    }
    if (left < 8) {
      left = 8;
      width = Math.min(width, viewportWidth - 16);
    }

    setDropdownPosition({
      top: shouldDropUp ? undefined : rect.bottom + 6,
      bottom: shouldDropUp ? viewportHeight - rect.top + 6 : undefined,
      left,
      width,
      maxHeight: calculatedMaxHeight,
      dropUp: shouldDropUp,
    });
  }, []);

  // Update position on open, window resize, and scroll (with capture: true to catch all scrolling parents)
  useEffect(() => {
    if (!isOpen) return;

    updatePosition();

    const handleScrollOrResize = () => {
      updatePosition();
    };

    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("scroll", handleScrollOrResize, true);

    return () => {
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
    };
  }, [isOpen, updatePosition]);

  // Close on click outside (inspecting both trigger container and portal menu)
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event) => {
      const clickedTrigger = containerRef.current && containerRef.current.contains(event.target);
      const clickedMenu = menuRef.current && menuRef.current.contains(event.target);

      if (!clickedTrigger && !clickedMenu) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  // Reset highlight index when filtered options change
  useEffect(() => {
    setHighlightedIndex(0);
  }, [searchTerm, isOpen]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  // Auto-scroll highlighted item into view
  useEffect(() => {
    if (isOpen && optionsListRef.current) {
      const highlightedEl = optionsListRef.current.children[highlightedIndex];
      if (highlightedEl) {
        highlightedEl.scrollIntoView({ block: "nearest" });
      }
    }
  }, [highlightedIndex, isOpen]);

  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === "Enter" || e.key === "ArrowDown" || e.key === " ") {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev < filteredOptions.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : filteredOptions.length - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filteredOptions[highlightedIndex]) {
        handleSelect(filteredOptions[highlightedIndex]);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
      setSearchTerm("");
      containerRef.current?.focus();
    }
  };

  const handleSelect = (option) => {
    onChange(option);
    setSearchTerm("");
    setIsOpen(false);
  };

  return (
    <div className="relative w-full" ref={containerRef} onKeyDown={handleKeyDown}>
      {/* TRIGGER BUTTON */}
      <div
        tabIndex={0}
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-between bg-white px-3 py-2 rounded-lg border text-sm cursor-pointer transition-all ${
          isOpen
            ? "border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs"
            : "border-slate-300 hover:border-slate-400"
        }`}
      >
        <div className="flex items-center gap-2 overflow-hidden pr-2">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <span
            className={`truncate text-sm ${
              selectedOption ? "font-medium text-slate-800" : "text-slate-400"
            }`}
            title={selectedOption ? selectedOption.label : placeholder}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-indigo-600" : ""
          }`}
        />
      </div>

      {/* DROPDOWN MENU VIA PORTAL */}
      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            onKeyDown={handleKeyDown}
            style={{
              position: "fixed",
              top: dropdownPosition.top !== undefined ? `${dropdownPosition.top}px` : "auto",
              bottom: dropdownPosition.bottom !== undefined ? `${dropdownPosition.bottom}px` : "auto",
              left: `${dropdownPosition.left}px`,
              width: `${dropdownPosition.width}px`,
              maxHeight: `${dropdownPosition.maxHeight}px`,
              zIndex: 99999,
            }}
            className="bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150"
          >
            {/* SEARCH HEADER (FIXED TOP) */}
            <div className="p-2 border-b border-slate-100 bg-slate-50/90 shrink-0 flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search team member..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-transparent outline-none text-xs text-slate-700 placeholder:text-slate-400"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="p-1 hover:bg-slate-200 rounded-full text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* OPTIONS LIST (SCROLLABLE ONLY) */}
            <div
              ref={optionsListRef}
              role="listbox"
              style={{
                maxHeight: `${Math.max(100, dropdownPosition.maxHeight - 48)}px`,
              }}
              className="overflow-y-auto overflow-x-hidden p-1 space-y-0.5 scroll-smooth overscroll-contain [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-indigo-400 [&::-webkit-scrollbar-track]:bg-slate-100"
            >
              {filteredOptions.length > 0 ? (
                filteredOptions.map((option, index) => {
                  const isSelected =
                    selectedOption && String(selectedOption.value) === String(option.value);
                  const isHighlighted = highlightedIndex === index;

                  return (
                    <div
                      key={option.value}
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(option)}
                      onMouseEnter={() => setHighlightedIndex(index)}
                      className={`px-3 py-2 rounded-lg text-xs sm:text-sm cursor-pointer transition-colors flex items-center justify-between ${
                        isSelected
                          ? "bg-indigo-600 text-white font-semibold"
                          : isHighlighted
                          ? "bg-indigo-50 text-indigo-900 font-medium"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                      title={option.label}
                    >
                      <div className="flex flex-col min-w-0 pr-2">
                        <span className="truncate">{option.label}</span>
                        {(option.role || option.email) && (
                          <span
                            className={`text-[11px] truncate ${
                              isSelected ? "text-indigo-100" : "text-slate-400"
                            }`}
                          >
                            {[option.role, option.email].filter(Boolean).join(" • ")}
                          </span>
                        )}
                      </div>
                      {isSelected && <Check className="w-4 h-4 shrink-0 text-white" />}
                    </div>
                  );
                })
              ) : (
                <div className="py-6 px-4 text-center text-xs font-medium text-slate-400">
                  No matching team members found
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default SearchableDropdown;
