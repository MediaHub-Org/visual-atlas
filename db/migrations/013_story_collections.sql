-- A collection of stories is a book, not a novel or a serialised comic.
ALTER TABLE works DROP CONSTRAINT works_format_check;
ALTER TABLE works ADD CONSTRAINT works_format_check CHECK (format IN ('film', 'short_film', 'motion_comic', 'series', 'season', 'episode', 'comic_series', 'manga_series', 'graphic_novel', 'novel', 'story_collection', 'video_game'));
ALTER TABLE works ADD CONSTRAINT works_story_collection_no_video_flags CHECK (format <> 'story_collection' OR (NOT is_anime AND NOT is_animation));

CREATE OR REPLACE FUNCTION enforce_work_hierarchy() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE parent_format text;
BEGIN
  IF NEW.parent_work_id IS NULL THEN
    IF NEW.format IN ('season', 'episode') THEN
      RAISE EXCEPTION 'a % needs a parent work', NEW.format USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.format IN ('film', 'short_film', 'motion_comic', 'series', 'comic_series', 'manga_series', 'graphic_novel', 'novel', 'story_collection', 'video_game') THEN
    RAISE EXCEPTION 'a % cannot have a parent work', NEW.format USING ERRCODE = 'check_violation';
  END IF;
  SELECT format INTO parent_format FROM works WHERE id = NEW.parent_work_id;
  IF parent_format IS NULL THEN RAISE EXCEPTION 'parent work % does not exist', NEW.parent_work_id USING ERRCODE = 'foreign_key_violation'; END IF;
  IF NEW.format = 'season' AND parent_format <> 'series' THEN RAISE EXCEPTION 'a season belongs to a series, not to a %', parent_format USING ERRCODE = 'check_violation'; END IF;
  IF NEW.format = 'episode' AND parent_format NOT IN ('season', 'series') THEN RAISE EXCEPTION 'an episode belongs to a season or a series, not to a %', parent_format USING ERRCODE = 'check_violation'; END IF;
  RETURN NEW;
END $$;
