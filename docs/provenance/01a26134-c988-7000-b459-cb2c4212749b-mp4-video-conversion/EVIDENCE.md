# Evidence

Checked 2026-12-10. Statuses follow root `AGENTS.md` **Established practice**.

## Price

- Vendor: HD H.264 up to 30 fps is $0.015 a minute in the Basic tier and $0.024 in Professional, in [AWS's us-west-2 price list](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSElementalMediaConvert/current/us-west-2/index.csv). 30 to 60 fps multiplies by 2.5 instead of 2, and the minimum charge is 10 seconds ([pricing page](https://aws.amazon.com/mediaconvert/pricing/)).
- Vendor: captions are a Professional feature. Single-pass QVBR with H.264, H.264 High and rotation are Basic (pricing page).
- Vendor: jobs that end in `ERROR` are [not charged](https://docs.aws.amazon.com/mediaconvert/latest/ug/mediaconvert_error_codes.html).

## Upload

- Vendor: a POST policy's [`content-length-range`](https://docs.aws.amazon.com/AmazonS3/latest/developerguide/sigv4-HTTPPOSTConstructPolicy.html) bounds the size. A single PUT [stops at 5 GB](https://docs.aws.amazon.com/AmazonS3/latest/userguide/upload-objects.html).
- Vendor: AWS recommends [multipart from 100 MB](https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html).

## MediaConvert

- Vendor: [`Probe`](https://docs.aws.amazon.com/mediaconvert/latest/apireference/probe.html) returns container, duration and tracks, and answers 422 for a malformed or corrupt file.
- Vendor: for 720p the [QVBR guide](https://docs.aws.amazon.com/mediaconvert/latest/ug/qvbr-guidelines.html) suggests quality 7.
- Vendor: automatic rotation needs [MOV or MP4, progressive, and 90, 180 or 270 degrees](https://docs.aws.amazon.com/mediaconvert/latest/ug/auto-rotate-requirements.html).
- Vendor: `GetJob` allows [2 requests a second, bursts of 100](https://docs.aws.amazon.com/general/latest/gr/mediaconvert.html).
- Vendor: the service role's trust policy takes `aws:SourceAccount` and `aws:SourceArn`, [the queue's ARN](https://docs.aws.amazon.com/mediaconvert/latest/ug/cross-service-confused-deputy-prevention.html). `CreateJob` depends on `iam:PassRole` with [`iam:PassedToService`](https://docs.aws.amazon.com/service-authorization/latest/reference/list_awselementalmediaconvert.html).

## Replacement

- Formal (informational RFC): a VOD media playlist [must not change](https://www.rfc-editor.org/rfc/rfc8216#section-6.2.1).
- Vendor: CloudFront recommends [versioned file names](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/UpdatingExistingObjects.html) over updating in place.

## Captions

- Formal: [WCAG 2.2 criterion 1.2.2](https://www.w3.org/WAI/WCAG22/Understanding/captions-prerecorded.html), Level A, requires captions for prerecorded audio in synchronized media.

## Repository measurements

- 2026-12-10, this worktree's database: 36 videos, converted size 6.7 MB on average and 13.5 MB at most (`select avg(size), max(size) from video`).

## Real conversions on dev

2026-12-10, with synthetic ffmpeg clips through the local server and the dev bucket, queue and role:

- A 1080p 83 MB clip, portrait, a phone clip stored sideways, 10-bit HDR, silent with an attached `.srt`, mono at 60 fps, 480x360 enlarged to 960x720, and 2048x200 enlarged to 7372x720 all converted, in 16 to 42 seconds. Each master was `playlist.m3u8`, 8-bit H.264 High, listing every segment, none over 6 seconds. HDR came out tagged Rec. 709.
- Noise-filled clips are the worst case for bitrate. The documented ffmpeg command averaged 2.21 and 2.05 Mbps on two of them, audio and packaging included; MediaConvert averaged 2.03 and 2.40.
- A frame capture output of one frame a second wrote `poster.0000000.jpg` and `poster.0000001.jpg`, at the video's size, and only the first for a 0.6 second clip.
- With ffmpeg 9.0.1, `-master_pl_name` writes `playlist.m3u8` without `-var_stream_map`, for a clip with sound and one without. Mapping `0:a:0` fails on one without.
- `CreateJob` refuses an audio selector without `SelectorType`, which its types mark optional.
- `Probe` answers a file that isn't a video with `BadRequestException`, a truncated one with `UnprocessableEntityException`, a missing one with `NotFoundException`, and one it may not read with `ForbiddenException`.
- `Probe` left the colour transfer out for an HLG HEVC `.mov` and reported its 10-bit depth, so bit depth also marks HDR.
- An anonymous request for an uploaded source got 403.
