-- Ordinary calendar years need no fictional reference event.
ALTER TABLE fictional_calendars DROP CONSTRAINT fictional_calendars_anchor_event_check;
