-- Day 19: Learning Center pronunciation sets (minimal pairs + sentences) are
-- catalogue materials like the other self-study kinds.
alter type public.material_kind add value if not exists 'pronunciation';
