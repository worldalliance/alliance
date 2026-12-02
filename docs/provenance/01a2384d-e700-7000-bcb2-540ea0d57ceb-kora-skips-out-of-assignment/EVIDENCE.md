# Evidence

## How annotation platforms count skipped work (checked 2026-12-02, by a research subagent)

Question: should items a participant opts out of count in "N reviewed" totals and toward a time budget? No source addresses it directly.

- Prolific (vendor documentation): returned submissions don't count toward the study's places and appear to participants as their own "returned" status. https://researcher-help.prolific.com/en/articles/445208-approving-rejecting-and-returning-submissions, https://participant-help.prolific.com/en/articles/445039-understanding-your-submission-status
- Label Studio (vendor documentation): a skipped task is stored as cancelled and stays incomplete if every annotator skips it. https://labelstud.io/guide/skip
- Amazon Mechanical Turk (vendor documentation, indirect): approval rate is over submitted assignments; the legacy API tracks returned assignments separately. https://docs.aws.amazon.com/AWSMechTurk/latest/RequesterUI/mechanical-turk-concepts.html
- Apple HIG (vendor recommendation): determinate progress indicators should be as accurate as possible. https://developer.apple.com/design/human-interface-guidelines/progress-indicators

Common practice across these platforms is to record skipped work apart from completed work, not merge it into "done".

## Local reproduction (2026-12-02, main @ da31086db)

Method: Playwright on the local frontend as a member; reviewed four conversations and skipped the "sexual content (age-inappropriate)" category once. The Kora home page showed "4 conversations reviewed so far" above "5 reviewed", and the tool showed "5 reviewed"; the assignment's rows were 4 `done` and 1 `opted_out`.
