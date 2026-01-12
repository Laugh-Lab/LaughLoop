-- Function to increment player points
CREATE OR REPLACE FUNCTION increment_player_points(
  player_id UUID,
  points_to_add INTEGER
)
RETURNS void AS $$
BEGIN
  UPDATE players
  SET points = points + points_to_add
  WHERE id = player_id;
END;
$$ LANGUAGE plpgsql;

