-- CORRECTED VERSION — uses "searchVector" (quoted, camelCase) to match the
-- actual column Prisma created, instead of the snake_case search_vector
-- assumed in the original file.

-- 1. Backfill (safe even on an empty table)
UPDATE knowledge_articles
SET "searchVector" =
  setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
  setweight(to_tsvector('english', coalesce(content, '')), 'B');

-- 2. Function to keep the column in sync on insert/update
CREATE OR REPLACE FUNCTION knowledge_articles_search_update() RETURNS trigger AS $$
BEGIN
  NEW."searchVector" :=
    setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(NEW.content, '')), 'B');
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

-- 3. Trigger
DROP TRIGGER IF EXISTS knowledge_articles_search_trigger ON knowledge_articles;
CREATE TRIGGER knowledge_articles_search_trigger
  BEFORE INSERT OR UPDATE OF title, content ON knowledge_articles
  FOR EACH ROW
  EXECUTE FUNCTION knowledge_articles_search_update();

-- 4. GIN index — also updated to reference the correct column
CREATE INDEX IF NOT EXISTS knowledge_articles_search_idx
  ON knowledge_articles USING GIN ("searchVector");