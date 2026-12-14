-- Optional hardening for the private "materials" bucket (run once in the SQL editor).
-- Limits uploads to 50 MB and to PDF / audio MIME types. The app also validates on the client and server.
update storage.buckets
   set file_size_limit = 52428800,
       allowed_mime_types = array['application/pdf','audio/mpeg','audio/mp4','audio/x-m4a','audio/aac','audio/wav','audio/x-wav','audio/ogg','audio/webm']
 where id = 'materials';
