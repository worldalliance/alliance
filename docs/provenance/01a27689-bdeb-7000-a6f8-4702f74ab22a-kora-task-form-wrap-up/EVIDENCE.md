# Evidence

Checked 2026-12-14 by a research subagent, for when to show an optional post-task survey and how form builders handle a step embedded between pages.

## When to ask

- Nielsen Norman Group advises "task, then ask": ask after the user finishes a real task, since interrupting prompts get dismissed or answered poorly. It also advises keeping a way to give feedback after a first request is dismissed, and making clear that feedback is voluntary. Research-backed practice (guidance from NN/g's usability research). https://www.nngroup.com/articles/user-feedback/
- Post-task questionnaires in usability testing are given right after each task. Common practice. https://www.nngroup.com/videos/post-task-vs-post-test/ ; https://www.portland.gov/digital-services/playbook/discover/measure-parts-of-an-experience . The one-question post-task questionnaire (SEQ) is evaluated in Sauro & Dumas, CHI 2009. Research-backed. https://measuringu.com/wp-content/uploads/2017/07/Sauro_Dumas_CHI2009.pdf
- The GOV.UK Design System places a feedback link on the confirmation page, below the confirmation panel and "What happens next". Vendor recommendation (government design system). https://design-system.service.gov.uk/patterns/confirmation-pages/
- GDS found that asking for feedback only on a "Done" page biased results toward people who succeeded. Common practice. https://designnotes.blog.gov.uk/2015/08/13/how-good-is-your-service-how-many-users-give-up/
- No source found on surveying people who had nothing to do.

## Length

- A web survey announced as 10 minutes was started by 75% of invitees, against 65% when announced as 20 minutes. Longer questionnaires gave shorter open answers and more uniform answers near the end. Research-backed, though not every study replicates it. Galesic & Bosnjak 2009, Public Opinion Quarterly. https://bibbase.org/network/publication/galesic-bosnjak-effectsofquestionnairelengthonparticipationandindicatorsofresponsequalityinawebsurvey-2009

## Form builders and an embedded step

- Google Forms sections can only route to another section or submit. There is no outside step. Vendor documentation. https://support.google.com/docs/answer/141062
- Qualtrics Survey Flow orders blocks, branches and End of Survey elements. Returning from an outside task relies on community workarounds, such as a redirect plus embedded data and a branch. Vendor documentation plus community practice. https://www.qualtrics.com/support/survey-platform/survey-module/survey-flow/standard-elements/branch-logic/ ; https://community.qualtrics.com/survey-platform-54/redirecting-from-a-qualtrics-survey-to-another-web-site-and-back-to-the-qualtrics-survey-20170
- Typeform's redirect replaces the end screen and can't resume. The workaround is two forms. Vendor documentation plus community practice. https://help.typeform.com/hc/en-us/articles/360060589532 ; https://community.typeform.com/questions/9278
- No builder found has an in-form marker for an outside step. The common pattern is a form before and a form after, run by the host app.
