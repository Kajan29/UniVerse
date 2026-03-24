import React, { useState, useRef } from 'react';

interface SearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  placeholder?: string;
}

const SearchBar: React.FC<SearchBarProps> = ({
  searchQuery,
  onSearchChange,
  placeholder = "Search facilities...",
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleWrapperClick = () => {
    inputRef.current?.focus();
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500&display=swap');

        .search-wrapper {
          font-family: 'DM Sans', sans-serif;
          position: relative;
          cursor: text;
        }

        .search-shell {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 18px;
          background: #ffffff;
          border: 1.5px solid #e2e8f0;
          border-radius: 16px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.06), 0 0 0 0px rgba(59,130,246,0);
          transition:
            border-color 200ms ease,
            box-shadow 200ms ease,
            background 200ms ease;
        }

        .search-shell:hover {
          border-color: #cbd5e1;
          box-shadow: 0 4px 14px rgba(0,0,0,0.09);
        }

        .search-shell.focused {
          border-color: #3b82f6;
          box-shadow: 0 0 0 4px rgba(59,130,246,0.12), 0 4px 14px rgba(0,0,0,0.08);
          background: #fafcff;
        }

        .search-icon {
          flex-shrink: 0;
          width: 20px;
          height: 20px;
          color: #94a3b8;
          transition: color 200ms ease;
        }

        .search-shell.focused .search-icon {
          color: #3b82f6;
        }

        .search-input {
          flex: 1;
          border: none;
          outline: none;
          background: transparent;
          font-size: 15px;
          font-weight: 400;
          color: #1e293b;
          letter-spacing: -0.01em;
          caret-color: #3b82f6;
        }

        .search-input::placeholder {
          color: #94a3b8;
          font-weight: 400;
        }

        .search-divider {
          width: 1px;
          height: 18px;
          background: #e2e8f0;
          flex-shrink: 0;
          opacity: 0;
          transition: opacity 200ms ease;
        }

        .search-shell.has-value .search-divider {
          opacity: 1;
        }

        .clear-btn {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          background: #f1f5f9;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          color: #64748b;
          transition:
            background 150ms ease,
            color 150ms ease,
            transform 150ms ease,
            opacity 200ms ease;

          /* hidden by default */
          opacity: 0;
          pointer-events: none;
          transform: scale(0.85);
        }

        .search-shell.has-value .clear-btn {
          opacity: 1;
          pointer-events: auto;
          transform: scale(1);
        }

        .clear-btn:hover {
          background: #fee2e2;
          color: #ef4444;
        }

        .clear-btn:active {
          transform: scale(0.92);
        }

        .search-hint {
          margin-top: 8px;
          padding-left: 4px;
          font-size: 12px;
          color: #94a3b8;
          font-family: 'DM Sans', sans-serif;
          letter-spacing: 0.01em;
          min-height: 18px;
          transition: color 200ms ease;
        }

        .search-hint.active {
          color: #3b82f6;
        }
      `}</style>

      <div className="search-wrapper" onClick={handleWrapperClick}>
        <div
          className={[
            'search-shell',
            isFocused ? 'focused' : '',
            searchQuery ? 'has-value' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {/* Search Icon */}
          <svg
            className="search-icon"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>

          {/* Input */}
          <input
            ref={inputRef}
            type="text"
            className="search-input"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder={placeholder}
            aria-label="Search"
          />

          {/* Divider + Clear */}
          <div className="search-divider" aria-hidden="true" />
          <button
            className="clear-btn"
            onClick={(e) => {
              e.stopPropagation();
              onSearchChange('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            tabIndex={searchQuery ? 0 : -1}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
              <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        {/* Subtle hint line */}
        <p className={`search-hint ${isFocused ? 'active' : ''}`}>
          {isFocused
            ? searchQuery
              ? `Searching for "${searchQuery}"`
              : 'Type to search...'
            : ''}
        </p>
      </div>
    </div>
  );
};

export default SearchBar;