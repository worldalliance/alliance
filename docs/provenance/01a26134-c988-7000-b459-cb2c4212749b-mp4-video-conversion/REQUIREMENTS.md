---
user: Alex Dorey
task: Build a feature that lets admins upload an MP4 and have AWS MediaConvert turn it into the HLS playlist the video player uses, so staff stop running ffmpeg by hand and no media parser runs on the API server beside production secrets.
---

# Requirements

## Upload and conversion

- An admin picks a video file and the server starts an AWS Elemental MediaConvert job that produces the HLS playlist the player uses. (user-originated)
- The browser uploads the file directly to S3. The file never passes through the API or sits in its memory. (user-originated)
- Both `.mp4` and iPhone `.mov` files are accepted. (agent-proposed, user-approved)
- The largest file is 1 GB and the longest video is 10 minutes. (agent-proposed, user-approved)
- The output matches the documented ffmpeg command: 720p 8-bit H.264 High, under 2 Mbps, 128k AAC, segments of about 6 seconds in `.ts`, every segment listed, and a master playlist named `playlist.m3u8`. (user-originated)
- Non-admins are refused. (user-originated)
- Source files are never publicly reachable. (user-originated)
- A corrupt file shows a clear failure, and a failed conversion can be retried. (user-originated)
- An uploaded video larger than 51 MB converts in staging admin and plays on web, Safari and Firefox included, and on mobile. (user-originated)

## Replacing a video

- Replacing an existing video accepts an MP4 or `.mov` too. The old version keeps playing until the new one is ready, a failed conversion leaves it untouched, and the change applies everywhere the video is used. (agent-proposed, user-approved)

## Captions

- Every upload asks about captions: the admin attaches an `.srt` or `.vtt` file, or says the captions are already in the picture, or says the video doesn't need them. (agent-proposed, user-approved)

## Manual upload

- Uploading `.m3u8`, `.ts` and `.vtt` files by hand stays as a secondary option. (agent-proposed, user-approved)

## Environments

- Team laptops convert with the real MediaConvert, through a role limited to development buckets. Thursday does not convert and says so, and its manual upload still works. (agent-proposed, user-approved)
- The user is asked before Terraform is applied and before anything is deployed. (user-originated)
