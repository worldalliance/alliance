# Decisions

- **Shared with pull request 1191.** Which videos autoplay, one video at a time, an open task flow holding back the page's videos, reduce motion turning autoplay off, and `automatic` on `video_started` match it, so the comparison is about the countdown. The code that marks autoplay areas is the same.
- **A video that started by itself pauses when it leaves the screen and picks up on return.** Without a countdown, scrolling past a video is enough to start it, so this is what keeps the requirement that nobody hears a video they can't see. A video the member started keeps playing. Switching browser tabs doesn't pause one, and neither does picture-in-picture.
- **The once-per-device record is written when playback begins**, so a video the browser refuses, or that fails, still gets its turn on a later visit. It is read just before starting, so the same video shown twice on a page starts once.
- **On mobile, a video waiting for data counts as playing.** expo-video reports it as not playing while its status is `loading`. Counting it as paused would let it resume over another video.
- **Mobile measures the video on a timer.** React Native's IntersectionObserver is behind a flag that is off by default.
- **`playsInline` is set on every web video**, because iPhone browsers otherwise open a starting video in full screen.
