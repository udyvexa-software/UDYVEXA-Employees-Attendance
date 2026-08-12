import React, { useState, useEffect } from "react";
import { Search, ChevronDown } from "lucide-react";

const SearchableDropdown = ({ options, value, onChange, placeholder }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const selectedOption = value ? options.find((option) => option.value === value.value) : null;

  // Update search term when value changes from parent
  useEffect(() => {
    setSearchTerm(selectedOption ? selectedOption.label : "");
  }, [selectedOption]);

  const filteredOptions = options.filter(
    (option) =>
      option.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      option.value === "all"
  );

  return (
    <div className="relative w-full">
      <div
        className="flex items-center bg-slate-100 px-3 py-2 rounded-lg border border-slate-200 w-full"
        onClick={() => setIsOpen(!isOpen)}
      >
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder={placeholder}
          className="bg-transparent outline-none ml-2 text-sm w-full"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onFocus={() => {
            // When user focuses to search, clear the value to show full list
            onChange(null);
            setSearchTerm("");
          }}
        />
        <ChevronDown
          className={`w-5 h-5 text-slate-400 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </div>
      {isOpen && (
        <div className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-lg mt-1 z-10 max-h-60 overflow-y-auto">
          {filteredOptions.map((option) => (
            <div
              key={option.value}
              className="p-2 hover:bg-slate-100 cursor-pointer"
              onClick={() => {
                onChange(option);
                setSearchTerm(option.label);
                setIsOpen(false);
              }}
            >
              {option.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchableDropdown;
