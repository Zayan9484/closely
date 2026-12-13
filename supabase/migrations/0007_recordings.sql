-- Closely — 0007: uploaded recordings and transcript files
--
-- 1. Private Storage bucket `recordings` for audio uploaded from the browser.
--    Uploads go straight from the browser to Storage through signed upload
--    URLs the server creates for `<user id>/<random id>.<ext>`. There are
--    deliberately NO storage.objects policies for this bucket: users can't
--    list, read or delete objects themselves. The server (secret key) creates
--    a short-lived signed download URL for the transcription service and
--    deletes the file once it's transcribed, fails, or is abandoned.
--    50 MB per file: the Supabase Free plan's global cap. Larger files are
--    compressed in the browser first.
--
-- 2. analyses: where the conversation came from, and the transcription stage.
--    A recording's row is inserted with status 'processing' and
--    processing_stage 'transcribing' before its transcript exists, so
--    transcript may be null until then. RLS is unchanged (0002).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recordings', 'recordings', false, 52428800, array['audio/*'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

alter table public.analyses alter column transcript drop not null;

alter table public.analyses
  add column if not exists source text not null default 'paste'
    check (source in ('paste', 'file', 'recording')),
  -- Original file name, shown on the report. Never a storage path.
  add column if not exists source_name text check (char_length(source_name) <= 255),
  -- Groups analyses uploaded together.
  add column if not exists batch_id uuid,
  -- While status = 'processing': 'transcribing' (waiting for the transcript)
  -- or 'analyzing' (the Claude agents are running). Null otherwise.
  add column if not exists processing_stage text
    check (processing_stage in ('transcribing', 'analyzing')),
  -- When the agents started; a stuck analysis is timed from here.
  add column if not exists analysis_started_at timestamptz,
  -- Storage object (bucket `recordings`) while it exists; null once deleted.
  add column if not exists recording_path text check (char_length(recording_path) <= 300),
  add column if not exists recording_seconds integer check (recording_seconds between 0 and 86400),
  -- The transcription service's job id.
  add column if not exists transcription_id text check (char_length(transcription_id) <= 100),
  -- True when only the first 60,000 characters were analyzed.
  add column if not exists transcript_truncated boolean not null default false;

-- A transcript is required once the analysis is past transcription.
alter table public.analyses drop constraint if exists analyses_transcript_present;
alter table public.analyses add constraint analyses_transcript_present
  check (transcript is not null or (status = 'processing' and processing_stage = 'transcribing') or status = 'failed');

create unique index if not exists analyses_transcription_id_idx
  on public.analyses (transcription_id) where transcription_id is not null;
