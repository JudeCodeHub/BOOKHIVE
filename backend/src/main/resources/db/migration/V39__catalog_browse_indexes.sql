-- Indexes for the public catalogue's browse, sort and availability paths (checklist step 391).
-- Measured with EXPLAIN (ANALYZE, BUFFERS) on a copy of the database filled to a mid-sized public
-- library: 20k books, 50k copies, 154k loans, 3k members, 14k fines. Every query below was doing a
-- full scan of books or copies and a top-N heapsort; none of them had an index to sort by.
--
-- The circulation, member, report and audit paths were measured at the same time and were already
-- covered (V21, V23, V24, V28, V32, V36), so nothing is added for them.

-- The default search sort, the home page's "newest arrivals" strip and the staff catalogue list all
-- order by newest. Sorting the whole table to return 20 rows: 4.9 -> 0.05 ms, and it no longer gets
-- slower as the catalogue grows. Deep pages benefit most (offset 200: 4.1 -> 0.08 ms).
CREATE INDEX ix_books_created_at ON books (created_at DESC);

-- Sort by title, and the tie-breaker on the other sorts (7.3 -> 0.06 ms). Also serves a search
-- filtered by language, where the planner reads the title order and drops non-matches (2.5 -> 0.06).
CREATE INDEX ix_books_title ON books (title);

-- Sort by year, newest first with undated books last, then title (5.7 -> 0.08 ms)
CREATE INDEX ix_books_year ON books (publish_year DESC NULLS LAST, title);

-- "Available now": every search counts how many results have a copy on the shelf, so this EXISTS
-- runs on every search. The predicate matches SearchService.AVAILABLE_NOW exactly, which lets the
-- planner read it index-only instead of scanning all 50k copies (22 -> 8.9 ms).
-- ix_copies_book_status can't help: it leads on book_id, so filtering by status alone reads it all.
CREATE INDEX ix_copies_available ON copies (book_id)
    WHERE status = 'AVAILABLE' AND lending_type = 'LENDABLE';

-- The home page's "popular now" (most copies currently out). Small index: only the copies on loan.
CREATE INDEX ix_copies_on_loan ON copies (book_id) WHERE status = 'ON_LOAN';
