# Decisions

- **Sound blocked by the browser.** The user left this to the agent. The video plays muted with a "Tap for sound" button that restarts it with audio. If muted playback is refused too, the video stays paused with its normal controls.
- **Where it applies.** Videos autoplay only inside `PageVideoAutoplay` (the action timeline, follow-up forms and inline task forms) or `FlowVideoAutoplay` (the open task flow). The admin panel, general updates and submitted answers keep waiting for a tap, since the request named only task forms and action updates.
- **An open task flow holds back the page's videos.** The flow covers the action page without unmounting it, so an update's video could otherwise start talking behind it.
- **A paused or cancelled video still holds the turn while on screen**, so pausing one doesn't start the next one beside it.
- **Reduce motion turns autoplay off.** Agent judgement, extending the rule that nonessential motion stops.
- **Mobile measures the video on a timer.** React Native's IntersectionObserver is behind a flag that is off by default. The timer runs only while a video could count down or holds the turn.
- **Leaving a mobile screen pauses its video**, so sound the member didn't start doesn't follow them.
- **`video_started` carries `automatic`**, so starts by countdown can be told apart from presses of play.
- **The countdown also needs the video's top edge on screen**, since the bar sits there and would otherwise run unseen.
- **The bar's buttons are shorter than a touch target**, so their touch area extends past them to 48 pt in the app and 44 px on the web.
- **The one-row countdown also shows in phone-width browsers** (under 640 px), where the video is as small as in the app. Wider screens keep the ring above the buttons.
